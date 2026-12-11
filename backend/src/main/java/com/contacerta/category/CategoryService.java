package com.contacerta.category;

import com.contacerta.category.CategoryDtos.CategoryRequest;
import com.contacerta.category.CategoryDtos.CategoryResponse;
import com.contacerta.common.ApiException;
import com.contacerta.common.TransactionType;
import com.contacerta.transaction.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
public class CategoryService {

    private static final List<DefaultCategory> DEFAULTS = List.of(
            new DefaultCategory("Alimentação", TransactionType.EXPENSE, "#F97316"),
            new DefaultCategory("Mercado", TransactionType.EXPENSE, "#84CC16"),
            new DefaultCategory("Transporte", TransactionType.EXPENSE, "#3B82F6"),
            new DefaultCategory("Moradia", TransactionType.EXPENSE, "#8B5CF6"),
            new DefaultCategory("Saúde", TransactionType.EXPENSE, "#EF4444"),
            new DefaultCategory("Lazer", TransactionType.EXPENSE, "#EC4899"),
            new DefaultCategory("Educação", TransactionType.EXPENSE, "#14B8A6"),
            new DefaultCategory("Assinaturas", TransactionType.EXPENSE, "#6366F1"),
            new DefaultCategory("Compras", TransactionType.EXPENSE, "#F59E0B"),
            new DefaultCategory("Outros", TransactionType.EXPENSE, "#64748B"),
            new DefaultCategory("Salário", TransactionType.INCOME, "#16A34A"),
            new DefaultCategory("Freelance", TransactionType.INCOME, "#0EA5E9"),
            new DefaultCategory("Outros", TransactionType.INCOME, "#64748B"));

    private final CategoryRepository categoryRepository;
    private final TransactionRepository transactionRepository;

    public CategoryService(CategoryRepository categoryRepository, TransactionRepository transactionRepository) {
        this.categoryRepository = categoryRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional
    public void createDefaults(Long userId) {
        categoryRepository.saveAll(DEFAULTS.stream()
                .map(d -> new Category(userId, d.name(), d.type(), d.color()))
                .toList());
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> list(Long userId, TransactionType type) {
        List<Category> categories = type == null
                ? categoryRepository.findByUserIdOrderByTypeAscNameAsc(userId)
                : categoryRepository.findByUserIdAndTypeOrderByNameAsc(userId, type);
        return categories.stream().map(CategoryResponse::from).toList();
    }

    @Transactional
    public CategoryResponse create(Long userId, CategoryRequest request) {
        String name = request.name().trim();
        if (categoryRepository.existsByUserIdAndTypeAndNameIgnoreCase(userId, request.type(), name)) {
            throw duplicated();
        }
        Category category = new Category(userId, name, request.type(), normalizeColor(request.color()));
        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Transactional
    public CategoryResponse update(Long userId, Long id, CategoryRequest request) {
        Category category = getOwned(userId, id);
        String name = request.name().trim();
        if (categoryRepository.existsByUserIdAndTypeAndNameIgnoreCaseAndIdNot(userId, request.type(), name, id)) {
            throw duplicated();
        }
        if (category.getType() != request.type() && transactionRepository.existsByUserIdAndCategoryId(userId, id)) {
            throw ApiException.conflict("Não é possível mudar o tipo de uma categoria que já possui transações.");
        }
        category.update(name, request.type(), normalizeColor(request.color()));
        return CategoryResponse.from(category);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        Category category = getOwned(userId, id);
        long inUse = transactionRepository.countByUserIdAndCategoryId(userId, id);
        if (inUse > 0) {
            throw ApiException.conflict("A categoria \"" + category.getName() + "\" está em uso por " + inUse
                    + (inUse == 1 ? " transação" : " transações") + " e não pode ser excluída.");
        }
        categoryRepository.delete(category);
    }

    @Transactional(readOnly = true)
    public Category getOwned(Long userId, Long id) {
        return categoryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Categoria não encontrada."));
    }

    private ApiException duplicated() {
        return ApiException.conflict("Já existe uma categoria com esse nome e tipo.");
    }

    private String normalizeColor(String color) {
        return color.toUpperCase(Locale.ROOT);
    }

    private record DefaultCategory(String name, TransactionType type, String color) {
    }
}
