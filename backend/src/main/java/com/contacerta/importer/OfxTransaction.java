package com.contacerta.importer;

import com.contacerta.common.TransactionType;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Transação lida de um bloco STMTTRN. O valor mantém o sinal original do arquivo. */
public record OfxTransaction(String trnType, LocalDate date, BigDecimal amount, String fitId, String description) {

    public TransactionType type() {
        return amount.signum() < 0 ? TransactionType.EXPENSE : TransactionType.INCOME;
    }

    public BigDecimal absoluteAmount() {
        return amount.abs();
    }
}
