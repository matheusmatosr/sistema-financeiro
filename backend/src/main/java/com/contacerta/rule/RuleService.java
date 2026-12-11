package com.contacerta.rule;

import com.contacerta.category.Category;
import com.contacerta.common.ApiException;
import com.contacerta.common.DescriptionNormalizer;
import com.contacerta.transaction.Transaction;
import com.contacerta.transaction.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class RuleService {

    private final CategoryRuleRepository ruleRepository;
    private final TransactionRepository transactionRepository;

    public RuleService(CategoryRuleRepository ruleRepository, TransactionRepository transactionRepository) {
        this.ruleRepository = ruleRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional(readOnly = true)
    public List<RuleResponse> list(Long userId) {
        return ruleRepository.findByUserIdOrderByPatternAsc(userId).stream().map(RuleResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public RuleMatcher matcherFor(Long userId) {
        return new RuleMatcher(ruleRepository.findByUserIdOrderByPatternAsc(userId));
    }

    @Transactional
    public void delete(Long userId, Long id) {
        CategoryRule rule = ruleRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Regra não encontrada."));
        ruleRepository.delete(rule);
    }

    /** Cria a regra ou troca a categoria de uma regra existente com o mesmo padrão. */
    @Transactional
    public CategoryRule upsert(Long userId, String pattern, Category category) {
        CategoryRule rule = ruleRepository.findByUserIdAndPattern(userId, pattern)
                .orElseGet(() -> new CategoryRule(userId, pattern, category));
        rule.setCategory(category);
        return ruleRepository.save(rule);
    }

    /** Categoriza as transações sem categoria do mesmo tipo que casam com a regra. */
    @Transactional
    public int applyToUncategorized(Long userId, CategoryRule rule) {
        Category category = rule.getCategory();
        List<Transaction> candidates = transactionRepository.findByUserIdAndTypeAndCategoryIsNull(userId, category.getType());
        int applied = 0;
        for (Transaction transaction : candidates) {
            if (RuleMatcher.matches(DescriptionNormalizer.normalize(transaction.getDescription()), rule.getPattern())) {
                transaction.setCategory(category);
                applied++;
            }
        }
        return applied;
    }
}
