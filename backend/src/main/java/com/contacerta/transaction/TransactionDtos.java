package com.contacerta.transaction;

import com.contacerta.category.Category;
import com.contacerta.common.TransactionType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public final class TransactionDtos {

    private TransactionDtos() {
    }

    public record TransactionRequest(
            @NotNull(message = "Informe a data.") LocalDate date,
            @Size(max = 255, message = "Descrição com no máximo 255 caracteres.")
            String description,
            @NotNull(message = "Informe o valor.") @DecimalMin(value = "0.01", message = "O valor deve ser maior que zero.")
            @Digits(integer = 13, fraction = 2, message = "Valor inválido.") BigDecimal amount,
            @NotNull(message = "Informe o tipo.") TransactionType type,
            Long categoryId) {
    }

    public record UpdateCategoryRequest(Long categoryId, boolean createRule) {
    }

    public record CategorySummary(Long id, String name, String color) {

        static CategorySummary from(Category category) {
            return category == null ? null : new CategorySummary(category.getId(), category.getName(), category.getColor());
        }
    }

    public record TransactionResponse(Long id, LocalDate date, String description, BigDecimal amount,
                                      TransactionType type, CategorySummary category, TransactionSource source,
                                      Instant createdAt) {

        public static TransactionResponse from(Transaction t) {
            return new TransactionResponse(t.getId(), t.getDate(), t.getDescription(), t.getAmount(), t.getType(),
                    CategorySummary.from(t.getCategory()), t.getSource(), t.getCreatedAt());
        }
    }

    public record UpdateCategoryResponse(TransactionResponse transaction, String rulePattern, int appliedCount) {
    }
}
