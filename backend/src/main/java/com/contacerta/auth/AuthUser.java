package com.contacerta.auth;

/** Usuário autenticado extraído do JWT. */
public record AuthUser(Long id, String email) {
}
