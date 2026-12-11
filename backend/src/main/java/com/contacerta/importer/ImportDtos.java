package com.contacerta.importer;

import com.contacerta.common.TransactionType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class ImportDtos {

    private ImportDtos() {
    }

    public record PreviewItem(LocalDate date, String description, BigDecimal amount, TransactionType type,
                              String externalId, Long suggestedCategoryId, String suggestedCategoryName,
                              boolean duplicate) {
    }

    public record PreviewResponse(String fileName, int total, int duplicates, List<PreviewItem> items) {
    }

    public record ConfirmItem(
            @NotNull(message = "Informe a data.") LocalDate date,
            @NotBlank(message = "Informe a descrição.") @Size(max = 255, message = "Descrição muito longa.") String description,
            @NotNull(message = "Informe o valor.") @DecimalMin(value = "0.01", message = "O valor deve ser positivo.")
            @Digits(integer = 13, fraction = 2, message = "Valor inválido.") BigDecimal amount,
            @NotNull(message = "Informe o tipo.") TransactionType type,
            @Size(max = 255, message = "Identificador muito longo.") String externalId,
            Long categoryId,
            boolean selected) {
    }

    public record ConfirmRequest(
            @NotBlank(message = "Informe o nome do arquivo.") @Size(max = 255, message = "Nome de arquivo muito longo.")
            String fileName,
            @NotEmpty(message = "Nenhuma transação enviada.") @Size(max = 10000, message = "Transações demais em um único lote.")
            List<@Valid ConfirmItem> items) {
    }

    public record ImportResult(Long batchId, int imported, int skipped) {
    }
}
