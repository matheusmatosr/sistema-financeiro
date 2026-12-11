package com.contacerta.common;

import java.util.List;

public record ApiError(int status, String message, List<FieldMessage> errors) {

    public record FieldMessage(String field, String message) {
    }

    public static ApiError of(int status, String message) {
        return new ApiError(status, message, List.of());
    }
}
