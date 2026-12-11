package com.contacerta.rule;

import com.contacerta.category.Category;
import com.contacerta.common.DescriptionNormalizer;
import com.contacerta.common.TransactionType;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * Aplica regras do tipo "descrição contém" sobre descrições normalizadas.
 * Quando várias regras casam, vence o padrão mais longo (mais específico).
 */
public final class RuleMatcher {

    private final List<CategoryRule> rules;

    public RuleMatcher(List<CategoryRule> rules) {
        this.rules = rules.stream()
                .sorted(Comparator.comparingInt((CategoryRule r) -> r.getPattern().length()).reversed())
                .toList();
    }

    public Optional<Category> match(String description, TransactionType type) {
        String normalized = DescriptionNormalizer.normalize(description);
        if (normalized.isEmpty()) {
            return Optional.empty();
        }
        return rules.stream()
                .filter(rule -> rule.getCategory().getType() == type)
                .filter(rule -> matches(normalized, rule.getPattern()))
                .map(CategoryRule::getCategory)
                .findFirst();
    }

    public static boolean matches(String normalizedDescription, String pattern) {
        return (" " + normalizedDescription + " ").contains(" " + pattern + " ");
    }
}
