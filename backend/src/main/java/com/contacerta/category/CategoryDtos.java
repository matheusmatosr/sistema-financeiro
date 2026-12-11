package com.contacerta.category;

import com.contacerta.common.TransactionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class CategoryDtos {

    private CategoryDtos() {
    }

    public record CategoryRequest(
            @NotBlank(message = "Informe o nome.") @Size(max = 60, message = "Nome com no máximo 60 caracteres.") String name,
            @NotNull(message = "Informe o tipo.") TransactionType type,
            @NotBlank(message = "Informe a cor.")
            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Cor deve estar no formato #RRGGBB.") String color) {
    }

    public record CategoryResponse(Long id, String name, TransactionType type, String color, Instant createdAt) {

        public static CategoryResponse from(Category category) {
            return new CategoryResponse(category.getId(), category.getName(), category.getType(),
                    category.getColor(), category.getCreatedAt());
        }
    }
}
