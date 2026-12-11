package com.contacerta.category;

import com.contacerta.category.CategoryDtos.CategoryRequest;
import com.contacerta.common.ApiException;
import com.contacerta.common.TransactionType;
import com.contacerta.transaction.TransactionRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    private static final Long USER_ID = 1L;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private TransactionRepository transactionRepository;

    @InjectMocks
    private CategoryService categoryService;

    @Test
    void blocksDeletionWhenCategoryIsInUse() {
        Category category = new Category(USER_ID, "Mercado", TransactionType.EXPENSE, "#84CC16");
        when(categoryRepository.findByIdAndUserId(10L, USER_ID)).thenReturn(Optional.of(category));
        when(transactionRepository.countByUserIdAndCategoryId(USER_ID, 10L)).thenReturn(3L);

        assertThatThrownBy(() -> categoryService.delete(USER_ID, 10L))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("em uso por 3 transações")
                .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.CONFLICT));
        verify(categoryRepository, never()).delete(any());
    }

    @Test
    void deletesUnusedCategory() {
        Category category = new Category(USER_ID, "Lazer", TransactionType.EXPENSE, "#EC4899");
        when(categoryRepository.findByIdAndUserId(11L, USER_ID)).thenReturn(Optional.of(category));
        when(transactionRepository.countByUserIdAndCategoryId(USER_ID, 11L)).thenReturn(0L);

        categoryService.delete(USER_ID, 11L);

        verify(categoryRepository).delete(category);
    }

    @Test
    void rejectsDuplicatedName() {
        when(categoryRepository.existsByUserIdAndTypeAndNameIgnoreCase(USER_ID, TransactionType.EXPENSE, "Mercado"))
                .thenReturn(true);

        CategoryRequest request = new CategoryRequest(" Mercado ", TransactionType.EXPENSE, "#000000");
        assertThatThrownBy(() -> categoryService.create(USER_ID, request))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Já existe");
    }

    @Test
    void doesNotFindCategoryOfAnotherUser() {
        when(categoryRepository.findByIdAndUserId(99L, USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> categoryService.getOwned(USER_ID, 99L))
                .isInstanceOf(ApiException.class)
                .hasMessage("Categoria não encontrada.");
    }
}
