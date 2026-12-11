package com.contacerta.transaction;

import com.contacerta.category.Category;
import com.contacerta.category.CategoryService;
import com.contacerta.common.ApiException;
import com.contacerta.common.TransactionType;
import com.contacerta.rule.CategoryRule;
import com.contacerta.rule.RuleService;
import com.contacerta.transaction.TransactionDtos.TransactionRequest;
import com.contacerta.transaction.TransactionDtos.UpdateCategoryRequest;
import com.contacerta.transaction.TransactionDtos.UpdateCategoryResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TransactionServiceTest {

    private static final Long USER_ID = 7L;

    @Mock
    private TransactionRepository transactionRepository;

    @Mock
    private CategoryService categoryService;

    @Mock
    private RuleService ruleService;

    @InjectMocks
    private TransactionService transactionService;

    @Test
    void createsRuleWithNormalizedDescriptionAndAppliesIt() {
        Transaction transaction = expense("Uber *Trip 4412");
        Category transport = new Category(USER_ID, "Transporte", TransactionType.EXPENSE, "#3B82F6");
        CategoryRule rule = new CategoryRule(USER_ID, "UBER TRIP", transport);
        when(transactionRepository.findByIdAndUserId(1L, USER_ID)).thenReturn(Optional.of(transaction));
        when(categoryService.getOwned(USER_ID, 5L)).thenReturn(transport);
        when(ruleService.upsert(USER_ID, "UBER TRIP", transport)).thenReturn(rule);
        when(ruleService.applyToUncategorized(USER_ID, rule)).thenReturn(4);

        UpdateCategoryResponse response = transactionService.updateCategory(USER_ID, 1L, new UpdateCategoryRequest(5L, true));

        assertThat(transaction.getCategory()).isSameAs(transport);
        assertThat(response.rulePattern()).isEqualTo("UBER TRIP");
        assertThat(response.appliedCount()).isEqualTo(4);
    }

    @Test
    void doesNotCreateRuleWhenNotRequested() {
        Transaction transaction = expense("PADARIA");
        Category food = new Category(USER_ID, "Alimentação", TransactionType.EXPENSE, "#F97316");
        when(transactionRepository.findByIdAndUserId(1L, USER_ID)).thenReturn(Optional.of(transaction));
        when(categoryService.getOwned(USER_ID, 3L)).thenReturn(food);

        UpdateCategoryResponse response = transactionService.updateCategory(USER_ID, 1L, new UpdateCategoryRequest(3L, false));

        assertThat(response.appliedCount()).isZero();
        verify(ruleService, never()).upsert(any(), anyString(), any());
    }

    @Test
    void rejectsCategoryOfDifferentType() {
        Transaction transaction = expense("PADARIA");
        Category salary = new Category(USER_ID, "Salário", TransactionType.INCOME, "#16A34A");
        when(transactionRepository.findByIdAndUserId(1L, USER_ID)).thenReturn(Optional.of(transaction));
        when(categoryService.getOwned(USER_ID, 2L)).thenReturn(salary);

        assertThatThrownBy(() -> transactionService.updateCategory(USER_ID, 1L, new UpdateCategoryRequest(2L, false)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("não é do mesmo tipo");
    }

    @Test
    void allowsIdenticalManualTransactionsWithSuffixedFingerprint() {
        when(transactionRepository.existsByUserIdAndFingerprint(eq(USER_ID), anyString())).thenReturn(true, false);
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        TransactionRequest request = new TransactionRequest(LocalDate.of(2026, 12, 1), "Café", new BigDecimal("8.5"),
                TransactionType.EXPENSE, null);
        transactionService.create(USER_ID, request);

        ArgumentCaptor<Transaction> captor = ArgumentCaptor.forClass(Transaction.class);
        verify(transactionRepository).save(captor.capture());
        assertThat(captor.getValue().getFingerprint()).hasSize(64);
        assertThat(captor.getValue().getAmount()).isEqualByComparingTo("8.50");
        assertThat(captor.getValue().getSource()).isEqualTo(TransactionSource.MANUAL);
    }

    @Test
    void usesCategoryNameOrTypeWhenDescriptionIsBlank() {
        Category food = new Category(USER_ID, "Alimentação", TransactionType.EXPENSE, "#F97316");
        when(categoryService.getOwned(USER_ID, 3L)).thenReturn(food);
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        transactionService.create(USER_ID, new TransactionRequest(LocalDate.of(2026, 12, 1), "  ",
                new BigDecimal("20"), TransactionType.EXPENSE, 3L));
        transactionService.create(USER_ID, new TransactionRequest(LocalDate.of(2026, 12, 1), null,
                new BigDecimal("50"), TransactionType.INCOME, null));

        ArgumentCaptor<Transaction> captor = ArgumentCaptor.forClass(Transaction.class);
        verify(transactionRepository, times(2)).save(captor.capture());
        assertThat(captor.getAllValues()).extracting(Transaction::getDescription).containsExactly("Alimentação", "Receita");
    }

    private Transaction expense(String description) {
        Transaction transaction = new Transaction(USER_ID, TransactionSource.IMPORT, null, null);
        transaction.apply(LocalDate.of(2026, 12, 1), description, new BigDecimal("10.00"), TransactionType.EXPENSE, null);
        return transaction;
    }
}
