package com.contacerta.auth;

import com.contacerta.user.UserResponse;
import com.contacerta.user.UserStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank(message = "Informe o nome.") @Size(max = 120, message = "Nome muito longo.") String name,
            @NotBlank(message = "Informe o e-mail.") @Email(message = "E-mail inválido.")
            @Size(max = 180, message = "E-mail muito longo.") String email,
            @NotBlank(message = "Informe a senha.") @Size(min = 6, max = 72, message = "A senha deve ter entre 6 e 72 caracteres.")
            String password) {
    }

    public record LoginRequest(
            @NotBlank(message = "Informe o e-mail.") String email,
            @NotBlank(message = "Informe a senha.") String password) {
    }

    public record AuthResponse(String token, UserResponse user) {
    }

    /** Resultado da solicitação de cadastro: não gera token. */
    public record RegisterResponse(UserStatus status, String message) {
    }
}
