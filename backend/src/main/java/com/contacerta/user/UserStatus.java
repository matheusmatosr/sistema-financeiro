package com.contacerta.user;

/** Situação do acesso: só APPROVED entra no sistema. */
public enum UserStatus {
    PENDING,
    APPROVED,
    REJECTED,
    REVOKED
}
