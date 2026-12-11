package com.contacerta.dashboard;

import com.contacerta.common.TransactionType;
import com.contacerta.dashboard.DashboardResponse.CategoryExpense;
import com.contacerta.dashboard.DashboardResponse.DailyExpense;
import com.contacerta.dashboard.DashboardResponse.MonthComparison;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    static final String UNCATEGORIZED_NAME = "Sem categoria";
    static final String UNCATEGORIZED_COLOR = "#94A3B8";
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private final DashboardRepository repository;

    public DashboardService(DashboardRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public DashboardResponse get(Long userId, YearMonth month) {
        LocalDate start = month.atDay(1);
        LocalDate end = month.atEndOfMonth();

        Map<TransactionType, BigDecimal> totals = repository.totalsByType(userId, start, end).stream()
                .collect(Collectors.toMap(TypeTotal::type, TypeTotal::total));
        BigDecimal income = totals.getOrDefault(TransactionType.INCOME, BigDecimal.ZERO);
        BigDecimal expense = totals.getOrDefault(TransactionType.EXPENSE, BigDecimal.ZERO);

        return new DashboardResponse(
                month.toString(),
                scale(income),
                scale(expense),
                scale(income.subtract(expense)),
                byCategory(userId, start, end, expense),
                byDay(userId, month),
                comparison(userId, month.minusMonths(1), expense),
                repository.countUncategorized(userId, start, end));
    }

    private List<CategoryExpense> byCategory(Long userId, LocalDate start, LocalDate end, BigDecimal totalExpense) {
        return repository.totalsByCategory(userId, TransactionType.EXPENSE, start, end).stream()
                .map(c -> new CategoryExpense(
                        c.categoryId(),
                        c.categoryId() == null ? UNCATEGORIZED_NAME : c.name(),
                        c.categoryId() == null ? UNCATEGORIZED_COLOR : c.color(),
                        scale(c.total()),
                        percentage(c.total(), totalExpense)))
                .toList();
    }

    private List<DailyExpense> byDay(Long userId, YearMonth month) {
        Map<LocalDate, BigDecimal> totals = repository
                .totalsByDay(userId, TransactionType.EXPENSE, month.atDay(1), month.atEndOfMonth()).stream()
                .collect(Collectors.toMap(DayTotal::date, DayTotal::total));
        List<DailyExpense> days = new ArrayList<>(month.lengthOfMonth());
        for (int day = 1; day <= month.lengthOfMonth(); day++) {
            LocalDate date = month.atDay(day);
            days.add(new DailyExpense(day, date, scale(totals.getOrDefault(date, BigDecimal.ZERO))));
        }
        return days;
    }

    private MonthComparison comparison(Long userId, YearMonth previous, BigDecimal currentExpense) {
        BigDecimal previousExpense = repository.totalsByType(userId, previous.atDay(1), previous.atEndOfMonth()).stream()
                .filter(t -> t.type() == TransactionType.EXPENSE)
                .map(TypeTotal::total)
                .findFirst()
                .orElse(BigDecimal.ZERO);
        BigDecimal variation = previousExpense.signum() == 0
                ? null
                : currentExpense.subtract(previousExpense).multiply(HUNDRED)
                        .divide(previousExpense, 2, RoundingMode.HALF_EVEN);
        return new MonthComparison(previous.toString(), scale(previousExpense), variation);
    }

    private static BigDecimal percentage(BigDecimal part, BigDecimal total) {
        if (total.signum() == 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_EVEN);
        }
        return part.multiply(HUNDRED).divide(total, 2, RoundingMode.HALF_EVEN);
    }

    private static BigDecimal scale(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_EVEN);
    }
}
