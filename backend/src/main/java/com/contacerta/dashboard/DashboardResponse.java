package com.contacerta.dashboard;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record DashboardResponse(
        String month,
        BigDecimal totalIncome,
        BigDecimal totalExpense,
        BigDecimal balance,
        List<CategoryExpense> expensesByCategory,
        List<DailyExpense> expensesByDay,
        MonthComparison previousMonth,
        long uncategorizedCount) {

    public record CategoryExpense(Long categoryId, String name, String color, BigDecimal amount, BigDecimal percentage) {
    }

    public record DailyExpense(int day, LocalDate date, BigDecimal amount) {
    }

    /** variationPercentage é nulo quando o mês anterior não teve despesas. */
    public record MonthComparison(String month, BigDecimal totalExpense, BigDecimal variationPercentage) {
    }
}
