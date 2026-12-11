package com.contacerta.transaction;

import com.contacerta.category.Category;
import com.contacerta.category.CategoryService;
import com.contacerta.common.ApiException;
import com.contacerta.common.DescriptionNormalizer;
import com.contacerta.common.Fingerprints;
import com.contacerta.common.Months;
import com.contacerta.common.PageResponse;
import com.contacerta.common.TransactionType;
import com.contacerta.rule.CategoryRule;
import com.contacerta.rule.RuleService;
import com.contacerta.transaction.TransactionDtos.TransactionRequest;
import com.contacerta.transaction.TransactionDtos.TransactionResponse;
import com.contacerta.transaction.TransactionDtos.UpdateCategoryRequest;
import com.contacerta.transaction.TransactionDtos.UpdateCategoryResponse;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;

@Service
public class TransactionService {

    private static final int MAX_PAGE_SIZE = 100;

    private final TransactionRepository transactionRepository;
    private final CategoryService categoryService;
    private final RuleService ruleService;

    public TransactionService(TransactionRepository transactionRepository, CategoryService categoryService,
                              RuleService ruleService) {
        this.transactionRepository = transactionRepository;
        this.categoryService = categoryService;
        this.ruleService = ruleService;
    }

    @Transactional(readOnly = true)
    public PageResponse<TransactionResponse> list(Long userId, TransactionFilter filter, int page, int size) {
        YearMonth month = filter.month() == null || filter.month().isBlank() ? null : Months.parse(filter.month());
        Specification<Transaction> spec = Specification.allOf(
                TransactionSpecifications.ofUser(userId),
                TransactionSpecifications.inMonth(month),
                TransactionSpecifications.withCategory(filter.categoryId()),
                TransactionSpecifications.uncategorized(filter.uncategorized()),
                TransactionSpecifications.withType(filter.type()),
                TransactionSpecifications.matching(filter.search()));
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, MAX_PAGE_SIZE),
                Sort.by(Sort.Order.desc("date"), Sort.Order.desc("id")));
        return PageResponse.from(transactionRepository.findAll(spec, pageable), TransactionResponse::from);
    }

    @Transactional(readOnly = true)
    public TransactionResponse get(Long userId, Long id) {
        return TransactionResponse.from(getOwned(userId, id));
    }

    @Transactional
    public TransactionResponse create(Long userId, TransactionRequest request) {
        Transaction transaction = new Transaction(userId, TransactionSource.MANUAL, null, null);
        applyRequest(userId, transaction, request);
        transaction.setFingerprint(uniqueFingerprint(userId, transaction, null));
        return TransactionResponse.from(transactionRepository.save(transaction));
    }

    @Transactional
    public TransactionResponse update(Long userId, Long id, TransactionRequest request) {
        Transaction transaction = getOwned(userId, id);
        applyRequest(userId, transaction, request);
        // Importadas mantêm a impressão digital original para continuar bloqueando reimportações
        if (transaction.getSource() == TransactionSource.MANUAL) {
            transaction.setFingerprint(uniqueFingerprint(userId, transaction, id));
        }
        return TransactionResponse.from(transaction);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        transactionRepository.delete(getOwned(userId, id));
    }

    @Transactional
    public UpdateCategoryResponse updateCategory(Long userId, Long id, UpdateCategoryRequest request) {
        Transaction transaction = getOwned(userId, id);
        Category category = resolveCategory(userId, request.categoryId(), transaction.getType());
        transaction.setCategory(category);

        if (!request.createRule()) {
            return new UpdateCategoryResponse(TransactionResponse.from(transaction), null, 0);
        }
        if (category == null) {
            throw ApiException.badRequest("Selecione uma categoria para criar a regra.");
        }
        String pattern = DescriptionNormalizer.normalize(transaction.getDescription());
        if (pattern.isEmpty()) {
            throw ApiException.badRequest("A descrição desta transação não permite criar uma regra.");
        }
        CategoryRule rule = ruleService.upsert(userId, pattern, category);
        int applied = ruleService.applyToUncategorized(userId, rule);
        return new UpdateCategoryResponse(TransactionResponse.from(transaction), rule.getPattern(), applied);
    }

    private Transaction getOwned(Long userId, Long id) {
        return transactionRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Transação não encontrada."));
    }

    private void applyRequest(Long userId, Transaction transaction, TransactionRequest request) {
        Category category = resolveCategory(userId, request.categoryId(), request.type());
        transaction.apply(request.date(), describe(request.description(), category, request.type()),
                request.amount().setScale(2, RoundingMode.HALF_EVEN), request.type(), category);
    }

    // Sem descrição: usa o nome da categoria ou o tipo
    private static String describe(String description, Category category, TransactionType type) {
        if (description != null && !description.isBlank()) {
            return description.trim();
        }
        if (category != null) {
            return category.getName();
        }
        return type == TransactionType.EXPENSE ? "Despesa" : "Receita";
    }

    private Category resolveCategory(Long userId, Long categoryId, TransactionType type) {
        if (categoryId == null) {
            return null;
        }
        Category category = categoryService.getOwned(userId, categoryId);
        if (category.getType() != type) {
            throw ApiException.badRequest("A categoria \"" + category.getName() + "\" não é do mesmo tipo da transação.");
        }
        return category;
    }

    /** Lançamentos manuais idênticos são permitidos: recebem um sufixo para manter a unicidade. */
    private String uniqueFingerprint(Long userId, Transaction t, Long currentId) {
        BigDecimal amount = t.getAmount();
        String base = Fingerprints.of(t.getDate(), amount, t.getType(), t.getDescription(), null);
        String candidate = base;
        int suffix = 1;
        while (fingerprintTaken(userId, candidate, currentId)) {
            candidate = Fingerprints.withSuffix(base, suffix++);
        }
        return candidate;
    }

    private boolean fingerprintTaken(Long userId, String fingerprint, Long currentId) {
        return currentId == null
                ? transactionRepository.existsByUserIdAndFingerprint(userId, fingerprint)
                : transactionRepository.existsByUserIdAndFingerprintAndIdNot(userId, fingerprint, currentId);
    }
}
