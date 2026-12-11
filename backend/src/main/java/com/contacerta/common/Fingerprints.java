package com.contacerta.common;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDate;
import java.util.HexFormat;

/**
 * Gera a impressão digital usada para detectar transações duplicadas.
 */
public final class Fingerprints {

    private Fingerprints() {
    }

    public static String of(LocalDate date, BigDecimal amount, TransactionType type,
                            String description, String externalId) {
        if (externalId != null && !externalId.isBlank()) {
            return sha256("FITID|" + externalId.trim() + "|" + date + "|" + scale(amount));
        }
        return sha256(date + "|" + scale(amount) + "|" + type + "|" + DescriptionNormalizer.normalize(description));
    }

    public static String withSuffix(String fingerprint, int suffix) {
        return sha256(fingerprint + "#" + suffix);
    }

    private static String scale(BigDecimal amount) {
        return amount.abs().setScale(2, RoundingMode.HALF_EVEN).toPlainString();
    }

    private static String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponível", e);
        }
    }
}
