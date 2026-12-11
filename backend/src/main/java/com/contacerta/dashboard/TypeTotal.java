package com.contacerta.dashboard;

import com.contacerta.common.TransactionType;

import java.math.BigDecimal;

public record TypeTotal(TransactionType type, BigDecimal total) {
}
