package com.contacerta.rule;

import com.contacerta.common.TransactionType;

import java.time.Instant;

public record RuleResponse(Long id, String pattern, Long categoryId, String categoryName, String categoryColor,
                           TransactionType categoryType, Instant createdAt) {

    public static RuleResponse from(CategoryRule rule) {
        return new RuleResponse(rule.getId(), rule.getPattern(), rule.getCategory().getId(),
                rule.getCategory().getName(), rule.getCategory().getColor(), rule.getCategory().getType(),
                rule.getCreatedAt());
    }
}
