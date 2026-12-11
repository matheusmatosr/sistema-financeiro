package com.contacerta.transaction;

import com.contacerta.common.TransactionType;

public record TransactionFilter(String month, Long categoryId, boolean uncategorized, TransactionType type, String search) {
}
