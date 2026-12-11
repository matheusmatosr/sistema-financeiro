package com.contacerta.transaction;

import com.contacerta.common.TransactionType;
import org.springframework.data.jpa.domain.Specification;

import java.time.YearMonth;
import java.util.Locale;

final class TransactionSpecifications {

    private TransactionSpecifications() {
    }

    static Specification<Transaction> ofUser(Long userId) {
        return (root, query, cb) -> cb.equal(root.get("userId"), userId);
    }

    static Specification<Transaction> inMonth(YearMonth month) {
        if (month == null) {
            return null;
        }
        return (root, query, cb) -> cb.between(root.get("date"), month.atDay(1), month.atEndOfMonth());
    }

    static Specification<Transaction> withCategory(Long categoryId) {
        if (categoryId == null) {
            return null;
        }
        return (root, query, cb) -> cb.equal(root.get("category").get("id"), categoryId);
    }

    static Specification<Transaction> uncategorized(boolean uncategorized) {
        if (!uncategorized) {
            return null;
        }
        return (root, query, cb) -> cb.isNull(root.get("category"));
    }

    static Specification<Transaction> withType(TransactionType type) {
        if (type == null) {
            return null;
        }
        return (root, query, cb) -> cb.equal(root.get("type"), type);
    }

    static Specification<Transaction> matching(String search) {
        if (search == null || search.isBlank()) {
            return null;
        }
        String like = "%" + search.trim().toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        return (root, query, cb) -> cb.like(cb.lower(root.get("description")), like, '\\');
    }
}
