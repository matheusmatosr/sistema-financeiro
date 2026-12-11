package com.contacerta.common;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Normaliza descrições para comparação: maiúsculas, sem acentos,
 * sem datas ou números de documento e com espaços colapsados.
 */
public final class DescriptionNormalizer {

    private static final Pattern DIACRITICS = Pattern.compile("\\p{M}+");
    private static final Pattern DATE_TOKEN = Pattern.compile("\\d{1,4}[/.-]\\d{1,2}([/.-]\\d{1,4})?");
    private static final Pattern NON_ALPHANUMERIC = Pattern.compile("[^A-Z0-9 ]");
    private static final Pattern SPACES = Pattern.compile("\\s+");
    private static final int DOCUMENT_MIN_DIGITS = 4;

    private DescriptionNormalizer() {
    }

    public static String normalize(String description) {
        if (description == null) {
            return "";
        }
        String text = Normalizer.normalize(description, Normalizer.Form.NFD);
        text = DIACRITICS.matcher(text).replaceAll("").toUpperCase(Locale.ROOT);

        StringBuilder kept = new StringBuilder();
        for (String token : SPACES.split(text.trim())) {
            if (token.isEmpty() || isDateOrDocument(token)) {
                continue;
            }
            kept.append(token).append(' ');
        }

        String cleaned = NON_ALPHANUMERIC.matcher(kept).replaceAll(" ");
        return SPACES.matcher(cleaned).replaceAll(" ").trim();
    }

    private static boolean isDateOrDocument(String token) {
        if (DATE_TOKEN.matcher(token).matches()) {
            return true;
        }
        long digits = token.chars().filter(Character::isDigit).count();
        return digits >= DOCUMENT_MIN_DIGITS;
    }
}
