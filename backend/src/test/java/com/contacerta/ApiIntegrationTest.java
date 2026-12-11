package com.contacerta;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.contacerta.user.User;
import com.contacerta.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class ApiIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper mapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private static final String ADMIN_EMAIL = "admin@teste.com";
    private static final String PASSWORD = "segredo123";

    /** Garante um administrador: assim todo cadastro pela API fica pendente. */
    @BeforeEach
    void ensureAdmin() {
        if (userRepository.findByEmail(ADMIN_EMAIL).isEmpty()) {
            User admin = new User("Admin", ADMIN_EMAIL, passwordEncoder.encode(PASSWORD));
            admin.makeAdmin();
            userRepository.save(admin);
        }
    }

    @Test
    void accessRequestNeedsAdminApprovalAndCanBeRevoked() throws Exception {
        String email = requestAccess();
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON).content(credentials(email)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Sua solicitação de acesso ainda está em análise."));

        String adminToken = login(ADMIN_EMAIL);
        Long userId = userRepository.findByEmail(email).orElseThrow().getId();
        mvc.perform(post("/admin/users/" + userId + "/approve").header("Authorization", bearer(adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andExpect(jsonPath("$.approvedAt").isNotEmpty());

        String userToken = login(email);
        mvc.perform(get("/admin/users").header("Authorization", bearer(userToken)))
                .andExpect(status().isForbidden());

        mvc.perform(post("/admin/users/" + userId + "/revoke").header("Authorization", bearer(adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REVOKED"));
        mvc.perform(get("/dashboard").header("Authorization", bearer(userToken)))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON).content(credentials(email)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Seu acesso ao sistema foi removido."));

        Long adminId = userRepository.findByEmail(ADMIN_EMAIL).orElseThrow().getId();
        mvc.perform(post("/admin/users/" + adminId + "/revoke").header("Authorization", bearer(adminToken)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void registerCreatesDefaultCategoriesAndRejectsAnonymousAccess() throws Exception {
        String token = register();

        JsonNode categories = getJson("/categories", token);
        assertThat(categories).hasSize(13);

        mvc.perform(get("/dashboard"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.errors").isArray());
    }

    @Test
    void validationErrorsUseStandardFormat() throws Exception {
        String token = register();

        mvc.perform(post("/transactions").header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Dados inválidos."))
                .andExpect(jsonPath("$.errors.length()").value(3));
    }

    @Test
    void importsOfxInTwoStepsAndSkipsDuplicates() throws Exception {
        String token = register();

        JsonNode preview = previewImport(token);
        assertThat(preview.get("total").asInt()).isEqualTo(4);
        assertThat(preview.get("duplicates").asInt()).isZero();

        // Nada foi gravado na prévia
        assertThat(getJson("/transactions?month=2026-12", token).get("totalElements").asInt()).isZero();

        JsonNode result = confirmImport(token, preview, true);
        assertThat(result.get("imported").asInt()).isEqualTo(4);
        assertThat(result.get("skipped").asInt()).isZero();

        JsonNode secondPreview = previewImport(token);
        assertThat(secondPreview.get("duplicates").asInt()).isEqualTo(4);

        JsonNode secondResult = confirmImport(token, secondPreview, true);
        assertThat(secondResult.get("imported").asInt()).isZero();
        assertThat(secondResult.get("skipped").asInt()).isEqualTo(4);

        JsonNode dashboard = getJson("/dashboard?month=2026-12", token);
        assertThat(dashboard.get("totalIncome").decimalValue()).isEqualByComparingTo("5000.00");
        assertThat(dashboard.get("totalExpense").decimalValue()).isEqualByComparingTo("199.30");
        assertThat(dashboard.get("balance").decimalValue()).isEqualByComparingTo("4800.70");
        assertThat(dashboard.get("uncategorizedCount").asInt()).isEqualTo(4);
        assertThat(dashboard.get("expensesByDay")).hasSize(31);
    }

    @Test
    void createRuleCategorizesMatchingTransactionsAndSuggestsOnImport() throws Exception {
        String token = register();
        confirmImport(token, previewImport(token), true);
        long transportId = categoryId(token, "Transporte", "EXPENSE");

        JsonNode uber = findTransaction(token, "UBER");
        createTransaction(token, "2026-12-20", "Uber *Trip 9981", "17.80", "EXPENSE");

        JsonNode response = patchJson("/transactions/" + uber.get("id").asLong() + "/category",
                Map.of("categoryId", transportId, "createRule", true), token);
        assertThat(response.get("rulePattern").asText()).isEqualTo("UBER TRIP");
        assertThat(response.get("appliedCount").asInt()).isEqualTo(1);

        JsonNode rules = getJson("/rules", token);
        assertThat(rules).hasSize(1);
        assertThat(rules.get(0).get("categoryName").asText()).isEqualTo("Transporte");

        JsonNode categorized = getJson("/transactions?month=2026-12&categoryId=" + transportId, token);
        assertThat(categorized.get("totalElements").asInt()).isEqualTo(2);

        String otherToken = register();
        JsonNode otherRules = getJson("/rules", otherToken);
        assertThat(otherRules).isEmpty();
    }

    @Test
    void blocksDeletingCategoryInUse() throws Exception {
        String token = register();
        long marketId = categoryId(token, "Mercado", "EXPENSE");
        createTransaction(token, "2026-12-03", "Supermercado", "250.00", "EXPENSE", marketId);

        mvc.perform(delete("/categories/" + marketId).header("Authorization", bearer(token)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("em uso")));
    }

    @Test
    void usersCannotSeeEachOthersData() throws Exception {
        String ownerToken = register();
        JsonNode created = createTransaction(ownerToken, "2026-12-05", "Aluguel", "1800.00", "EXPENSE");
        String intruderToken = register();

        mvc.perform(get("/transactions/" + created.get("id").asLong()).header("Authorization", bearer(intruderToken)))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/transactions/" + created.get("id").asLong()).header("Authorization", bearer(intruderToken)))
                .andExpect(status().isNotFound());
        assertThat(getJson("/transactions", intruderToken).get("totalElements").asInt()).isZero();
        assertThat(getJson("/dashboard?month=2026-12", intruderToken).get("totalExpense").decimalValue())
                .isEqualByComparingTo("0");
    }

    /** Solicita acesso, aprova direto no banco e devolve o token do usuário. */
    private String register() throws Exception {
        String email = requestAccess();
        User user = userRepository.findByEmail(email).orElseThrow();
        user.approve();
        userRepository.save(user);
        return login(email);
    }

    private String requestAccess() throws Exception {
        String email = "user-" + UUID.randomUUID() + "@teste.com";
        Map<String, String> body = Map.of("name", "Teste", "email", email, "password", PASSWORD);
        mvc.perform(post("/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.token").doesNotExist());
        return email;
    }

    private String login(String email) throws Exception {
        MvcResult result = mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(credentials(email)))
                .andExpect(status().isOk())
                .andReturn();
        return mapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }

    private String credentials(String email) throws Exception {
        return mapper.writeValueAsString(Map.of("email", email, "password", PASSWORD));
    }

    private JsonNode previewImport(String token) throws Exception {
        byte[] bytes;
        try (InputStream in = getClass().getResourceAsStream("/ofx/extrato-sgml.ofx")) {
            bytes = in.readAllBytes();
        }
        MockMultipartFile file = new MockMultipartFile("file", "extrato-sgml.ofx", "application/x-ofx", bytes);
        MvcResult result = mvc.perform(multipart("/imports/preview").file(file).header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andReturn();
        return mapper.readTree(result.getResponse().getContentAsString());
    }

    private JsonNode confirmImport(String token, JsonNode preview, boolean selectAll) throws Exception {
        List<Map<String, Object>> items = new ArrayList<>();
        for (JsonNode item : preview.get("items")) {
            Map<String, Object> map = new java.util.HashMap<>();
            map.put("date", item.get("date").asText());
            map.put("description", item.get("description").asText());
            map.put("amount", item.get("amount").decimalValue());
            map.put("type", item.get("type").asText());
            map.put("externalId", item.get("externalId").isNull() ? null : item.get("externalId").asText());
            map.put("categoryId", item.get("suggestedCategoryId").isNull() ? null : item.get("suggestedCategoryId").asLong());
            map.put("selected", selectAll);
            items.add(map);
        }
        Map<String, Object> body = Map.of("fileName", "extrato-sgml.ofx", "items", items);
        MvcResult result = mvc.perform(post("/imports/confirm").header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(body)))
                .andExpect(status().isOk())
                .andReturn();
        return mapper.readTree(result.getResponse().getContentAsString());
    }

    private JsonNode createTransaction(String token, String date, String description, String amount, String type)
            throws Exception {
        return createTransaction(token, date, description, amount, type, null);
    }

    private JsonNode createTransaction(String token, String date, String description, String amount, String type,
                                       Long categoryId) throws Exception {
        Map<String, Object> body = new java.util.HashMap<>();
        body.put("date", date);
        body.put("description", description);
        body.put("amount", amount);
        body.put("type", type);
        body.put("categoryId", categoryId);
        MvcResult result = mvc.perform(post("/transactions").header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andReturn();
        return mapper.readTree(result.getResponse().getContentAsString());
    }

    private JsonNode findTransaction(String token, String search) throws Exception {
        return getJson("/transactions?search=" + search, token).get("content").get(0);
    }

    private long categoryId(String token, String name, String type) throws Exception {
        for (JsonNode category : getJson("/categories?type=" + type, token)) {
            if (category.get("name").asText().equals(name)) {
                return category.get("id").asLong();
            }
        }
        throw new IllegalStateException("Categoria não encontrada: " + name);
    }

    private JsonNode getJson(String url, String token) throws Exception {
        MvcResult result = mvc.perform(get(url).header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andReturn();
        return mapper.readTree(result.getResponse().getContentAsString());
    }

    private JsonNode patchJson(String url, Object body, String token) throws Exception {
        MvcResult result = mvc.perform(patch(url).header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(body)))
                .andExpect(status().isOk())
                .andReturn();
        return mapper.readTree(result.getResponse().getContentAsString());
    }

    private String bearer(String token) {
        return "Bearer " + token;
    }
}
