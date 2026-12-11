package com.contacerta.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, length = 180, unique = true)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private UserRole role = UserRole.USER;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private UserStatus status = UserStatus.PENDING;

    @Column(name = "approved_at")
    private Instant approvedAt;

    @Column(name = "status_changed_at")
    private Instant statusChangedAt;

    protected User() {
    }

    public User(String name, String email, String passwordHash) {
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
        statusChangedAt = createdAt;
    }

    /** Primeiro usuário do sistema: administrador já aprovado. */
    public void makeAdmin() {
        role = UserRole.ADMIN;
        approve();
    }

    public void approve() {
        status = UserStatus.APPROVED;
        approvedAt = Instant.now();
        statusChangedAt = approvedAt;
    }

    public void reject() {
        changeStatus(UserStatus.REJECTED);
    }

    public void revoke() {
        changeStatus(UserStatus.REVOKED);
    }

    private void changeStatus(UserStatus newStatus) {
        status = newStatus;
        statusChangedAt = Instant.now();
    }

    public boolean isAdmin() {
        return role == UserRole.ADMIN;
    }

    public boolean isApproved() {
        return status == UserStatus.APPROVED;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public UserRole getRole() {
        return role;
    }

    public UserStatus getStatus() {
        return status;
    }

    public Instant getApprovedAt() {
        return approvedAt;
    }

    public Instant getStatusChangedAt() {
        return statusChangedAt;
    }
}
