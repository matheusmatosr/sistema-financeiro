package com.contacerta.admin;

import com.contacerta.admin.AdminDtos.AdminSummary;
import com.contacerta.admin.AdminDtos.AdminUserResponse;
import com.contacerta.common.ApiException;
import com.contacerta.user.User;
import com.contacerta.user.UserRepository;
import com.contacerta.user.UserStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.function.Consumer;

@Service
public class AdminService {

    private final UserRepository userRepository;

    public AdminService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<AdminUserResponse> list(UserStatus status) {
        List<User> users = status == null
                ? userRepository.findAllByOrderByCreatedAtDesc()
                : userRepository.findAllByStatusOrderByCreatedAtDesc(status);
        return users.stream().map(AdminUserResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public AdminSummary summary() {
        return new AdminSummary(
                userRepository.countByStatus(UserStatus.PENDING),
                userRepository.countByStatus(UserStatus.APPROVED),
                userRepository.countByStatus(UserStatus.REJECTED),
                userRepository.countByStatus(UserStatus.REVOKED));
    }

    @Transactional
    public AdminUserResponse approve(Long adminId, Long userId) {
        return change(adminId, userId, UserStatus.APPROVED, User::approve, "Este usuário já tem acesso.");
    }

    @Transactional
    public AdminUserResponse reject(Long adminId, Long userId) {
        User user = getManageable(adminId, userId);
        if (user.getStatus() != UserStatus.PENDING) {
            throw ApiException.badRequest("Só é possível recusar solicitações pendentes.");
        }
        user.reject();
        return AdminUserResponse.from(user);
    }

    @Transactional
    public AdminUserResponse revoke(Long adminId, Long userId) {
        User user = getManageable(adminId, userId);
        if (user.getStatus() != UserStatus.APPROVED) {
            throw ApiException.badRequest("Só é possível remover o acesso de usuários liberados.");
        }
        user.revoke();
        return AdminUserResponse.from(user);
    }

    private AdminUserResponse change(Long adminId, Long userId, UserStatus target, Consumer<User> action, String sameMessage) {
        User user = getManageable(adminId, userId);
        if (user.getStatus() == target) {
            throw ApiException.badRequest(sameMessage);
        }
        action.accept(user);
        return AdminUserResponse.from(user);
    }

    /** Administradores não alteram o próprio acesso nem o de outro administrador. */
    private User getManageable(Long adminId, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("Usuário não encontrado."));
        if (user.getId().equals(adminId) || user.isAdmin()) {
            throw ApiException.badRequest("Não é possível alterar o acesso de um administrador.");
        }
        return user;
    }
}
