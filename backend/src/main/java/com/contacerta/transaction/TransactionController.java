package com.contacerta.transaction;

import com.contacerta.auth.AuthUser;
import com.contacerta.common.PageResponse;
import com.contacerta.common.TransactionType;
import com.contacerta.transaction.TransactionDtos.TransactionRequest;
import com.contacerta.transaction.TransactionDtos.TransactionResponse;
import com.contacerta.transaction.TransactionDtos.UpdateCategoryRequest;
import com.contacerta.transaction.TransactionDtos.UpdateCategoryResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/transactions")
public class TransactionController {

    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    @GetMapping
    public PageResponse<TransactionResponse> list(@AuthenticationPrincipal AuthUser user,
                                                  @RequestParam(required = false) String month,
                                                  @RequestParam(required = false) Long categoryId,
                                                  @RequestParam(defaultValue = "false") boolean uncategorized,
                                                  @RequestParam(required = false) TransactionType type,
                                                  @RequestParam(required = false) String search,
                                                  @RequestParam(defaultValue = "0") int page,
                                                  @RequestParam(defaultValue = "20") int size) {
        TransactionFilter filter = new TransactionFilter(month, categoryId, uncategorized, type, search);
        return transactionService.list(user.id(), filter, page, size);
    }

    @GetMapping("/{id}")
    public TransactionResponse get(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        return transactionService.get(user.id(), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TransactionResponse create(@AuthenticationPrincipal AuthUser user,
                                      @Valid @RequestBody TransactionRequest request) {
        return transactionService.create(user.id(), request);
    }

    @PutMapping("/{id}")
    public TransactionResponse update(@AuthenticationPrincipal AuthUser user, @PathVariable Long id,
                                      @Valid @RequestBody TransactionRequest request) {
        return transactionService.update(user.id(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        transactionService.delete(user.id(), id);
    }

    @PatchMapping("/{id}/category")
    public UpdateCategoryResponse updateCategory(@AuthenticationPrincipal AuthUser user, @PathVariable Long id,
                                                 @RequestBody UpdateCategoryRequest request) {
        return transactionService.updateCategory(user.id(), id, request);
    }
}
