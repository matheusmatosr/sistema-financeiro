package com.contacerta.importer;

import com.contacerta.category.Category;
import com.contacerta.category.CategoryRepository;
import com.contacerta.common.ApiException;
import com.contacerta.common.Fingerprints;
import com.contacerta.importer.ImportDtos.ConfirmItem;
import com.contacerta.importer.ImportDtos.ConfirmRequest;
import com.contacerta.importer.ImportDtos.ImportResult;
import com.contacerta.importer.ImportDtos.PreviewItem;
import com.contacerta.importer.ImportDtos.PreviewResponse;
import com.contacerta.rule.RuleMatcher;
import com.contacerta.rule.RuleService;
import com.contacerta.transaction.Transaction;
import com.contacerta.transaction.TransactionRepository;
import com.contacerta.transaction.TransactionSource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ImportService {

    static final long MAX_FILE_SIZE = 5L * 1024 * 1024;
    private static final int FINGERPRINT_CHUNK = 1000;

    private final OfxParser parser;
    private final RuleService ruleService;
    private final CategoryRepository categoryRepository;
    private final TransactionRepository transactionRepository;
    private final ImportBatchRepository batchRepository;

    public ImportService(OfxParser parser, RuleService ruleService, CategoryRepository categoryRepository,
                         TransactionRepository transactionRepository, ImportBatchRepository batchRepository) {
        this.parser = parser;
        this.ruleService = ruleService;
        this.categoryRepository = categoryRepository;
        this.transactionRepository = transactionRepository;
        this.batchRepository = batchRepository;
    }

    /** Analisa o arquivo sem gravar nada: sugere categorias e marca duplicadas. */
    @Transactional(readOnly = true)
    public PreviewResponse preview(Long userId, MultipartFile file) {
        validate(file);
        List<OfxTransaction> parsed = parser.parse(readBytes(file));
        if (parsed.isEmpty()) {
            throw ApiException.badRequest("Nenhuma transação encontrada no arquivo.");
        }

        List<String> fingerprints = parsed.stream().map(this::fingerprint).toList();
        Set<String> existing = findExisting(userId, fingerprints);
        RuleMatcher matcher = ruleService.matcherFor(userId);
        Set<String> seen = new HashSet<>();

        List<PreviewItem> items = new ArrayList<>(parsed.size());
        int duplicates = 0;
        for (int i = 0; i < parsed.size(); i++) {
            OfxTransaction tx = parsed.get(i);
            String fingerprint = fingerprints.get(i);
            boolean duplicate = existing.contains(fingerprint) || !seen.add(fingerprint);
            if (duplicate) {
                duplicates++;
            }
            Optional<Category> suggestion = matcher.match(tx.description(), tx.type());
            items.add(new PreviewItem(tx.date(), tx.description(), tx.absoluteAmount(), tx.type(), tx.fitId(),
                    suggestion.map(Category::getId).orElse(null),
                    suggestion.map(Category::getName).orElse(null),
                    duplicate));
        }
        return new PreviewResponse(file.getOriginalFilename(), items.size(), duplicates, items);
    }

    /** Grava os itens selecionados que ainda não existem e registra o lote. */
    @Transactional
    public ImportResult confirm(Long userId, ConfirmRequest request) {
        Map<Long, Category> categories = categoryRepository.findByUserIdOrderByTypeAscNameAsc(userId).stream()
                .collect(Collectors.toMap(Category::getId, Function.identity()));

        List<String> fingerprints = request.items().stream()
                .map(item -> Fingerprints.of(item.date(), item.amount(), item.type(), item.description(), item.externalId()))
                .toList();
        Set<String> existing = findExisting(userId, fingerprints);

        ImportBatch batch = batchRepository.save(new ImportBatch(userId, request.fileName().trim()));
        Set<String> seen = new HashSet<>();
        List<Transaction> toSave = new ArrayList<>();
        int skipped = 0;

        for (int i = 0; i < request.items().size(); i++) {
            ConfirmItem item = request.items().get(i);
            String fingerprint = fingerprints.get(i);
            if (!item.selected() || existing.contains(fingerprint) || !seen.add(fingerprint)) {
                skipped++;
                continue;
            }
            Transaction transaction = new Transaction(userId, TransactionSource.IMPORT,
                    blankToNull(item.externalId()), batch.getId());
            transaction.apply(item.date(), item.description().trim(),
                    item.amount().setScale(2, RoundingMode.HALF_EVEN), item.type(), resolveCategory(categories, item));
            transaction.setFingerprint(fingerprint);
            toSave.add(transaction);
        }

        transactionRepository.saveAll(toSave);
        batch.registerCounts(toSave.size(), skipped);
        return new ImportResult(batch.getId(), toSave.size(), skipped);
    }

    private Category resolveCategory(Map<Long, Category> categories, ConfirmItem item) {
        if (item.categoryId() == null) {
            return null;
        }
        Category category = categories.get(item.categoryId());
        if (category == null) {
            throw ApiException.badRequest("Categoria não encontrada para \"" + item.description() + "\".");
        }
        if (category.getType() != item.type()) {
            throw ApiException.badRequest("A categoria \"" + category.getName() + "\" não é do mesmo tipo de \""
                    + item.description() + "\".");
        }
        return category;
    }

    private String fingerprint(OfxTransaction tx) {
        return Fingerprints.of(tx.date(), tx.absoluteAmount(), tx.type(), tx.description(), tx.fitId());
    }

    private Set<String> findExisting(Long userId, Collection<String> fingerprints) {
        List<String> unique = new ArrayList<>(new HashSet<>(fingerprints));
        Set<String> existing = new HashSet<>();
        for (int start = 0; start < unique.size(); start += FINGERPRINT_CHUNK) {
            List<String> chunk = unique.subList(start, Math.min(start + FINGERPRINT_CHUNK, unique.size()));
            existing.addAll(transactionRepository.findExistingFingerprints(userId, chunk));
        }
        return existing;
    }

    private void validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Selecione um arquivo .ofx.");
        }
        String name = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase(Locale.ROOT);
        if (!name.endsWith(".ofx")) {
            throw ApiException.badRequest("Envie um arquivo com extensão .ofx.");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "O arquivo deve ter no máximo 5 MB.");
        }
    }

    private byte[] readBytes(MultipartFile file) {
        try {
            return file.getBytes();
        } catch (IOException e) {
            throw ApiException.badRequest("Não foi possível ler o arquivo enviado.");
        }
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
