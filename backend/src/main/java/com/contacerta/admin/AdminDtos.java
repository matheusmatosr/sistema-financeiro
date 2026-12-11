package com.contacerta.admin;

import com.contacerta.user.User;
import com.contacerta.user.UserRole;
import com.contacerta.user.UserStatus;

import java.time.Instant;

public final class AdminDtos {

    private AdminDtos() {
    }

    public record AdminUserResponse(Long id, String name, String email, UserRole role, UserStatus status,
                                    Instant requestedAt, Instant approvedAt, Instant statusChangedAt) {

        static AdminUserResponse from(User user) {
            return new AdminUserResponse(user.getId(), user.getName(), user.getEmail(), user.getRole(),
                    user.getStatus(), user.getCreatedAt(), user.getApprovedAt(), user.getStatusChangedAt());
        }
    }

    public record AdminSummary(long pending, long approved, long rejected, long revoked) {
    }
}
