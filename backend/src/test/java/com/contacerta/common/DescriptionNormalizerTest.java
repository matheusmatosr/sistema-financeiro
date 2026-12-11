package com.contacerta.common;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class DescriptionNormalizerTest {

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "PADARIA SÃO JOÃO 01/12|PADARIA SAO JOAO",
            "UBER *TRIP 4412|UBER TRIP",
            "Pão de Açúcar loja 123456|PAO DE ACUCAR LOJA",
            "Pix enviado 12/11/2026 doc 998877|PIX ENVIADO DOC",
            "  netflix.com   assinatura |NETFLIX COM ASSINATURA",
            "Compra 123.456.789-00 IFOOD|COMPRA IFOOD",
            "99 FOOD|99 FOOD"
    })
    void normalizes(String input, String expected) {
        assertThat(DescriptionNormalizer.normalize(input)).isEqualTo(expected);
    }

    @Test
    void handlesNull() {
        assertThat(DescriptionNormalizer.normalize(null)).isEmpty();
    }

    @Test
    void fingerprintIgnoresDescriptionNoise() {
        LocalDate date = LocalDate.of(2026, 12, 1);
        String a = Fingerprints.of(date, new BigDecimal("10.5"), TransactionType.EXPENSE, "Padaria São João 01/12", null);
        String b = Fingerprints.of(date, new BigDecimal("10.50"), TransactionType.EXPENSE, "PADARIA SAO JOAO", null);
        assertThat(a).isEqualTo(b).hasSize(64);
    }

    @Test
    void fingerprintUsesFitIdWhenPresent() {
        LocalDate date = LocalDate.of(2026, 12, 1);
        String a = Fingerprints.of(date, BigDecimal.TEN, TransactionType.EXPENSE, "LOJA A", "FIT1");
        String b = Fingerprints.of(date, BigDecimal.TEN, TransactionType.EXPENSE, "LOJA B", "FIT1");
        String c = Fingerprints.of(date, BigDecimal.TEN, TransactionType.EXPENSE, "LOJA A", "FIT2");
        assertThat(a).isEqualTo(b).isNotEqualTo(c);
    }
}
