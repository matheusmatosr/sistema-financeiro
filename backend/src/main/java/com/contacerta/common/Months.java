package com.contacerta.common;

import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;

public final class Months {

    public static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");

    private Months() {
    }

    /** Converte "yyyy-MM" em YearMonth; vazio retorna o mês atual. */
    public static YearMonth parseOrCurrent(String month) {
        if (month == null || month.isBlank()) {
            return YearMonth.now(ZONE);
        }
        return parse(month);
    }

    public static YearMonth parse(String month) {
        try {
            return YearMonth.parse(month.trim());
        } catch (DateTimeParseException e) {
            throw ApiException.badRequest("Mês inválido. Use o formato AAAA-MM.");
        }
    }
}
