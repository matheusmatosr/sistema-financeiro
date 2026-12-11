package com.contacerta.auth;

import com.contacerta.auth.AuthDtos.AuthResponse;
import com.contacerta.auth.AuthDtos.LoginRequest;
import com.contacerta.auth.AuthDtos.RegisterRequest;
import com.contacerta.auth.AuthDtos.RegisterResponse;
import com.contacerta.category.CategoryService;
import com.contacerta.common.ApiException;
import com.contacerta.user.User;
import com.contacerta.user.UserRepository;
import com.contacerta.user.UserResponse;
import com.contacerta.user.UserStatus;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CategoryService categoryService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       JwtService jwtService, CategoryService categoryService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.categoryService = categoryService;
    }

    /** Cria uma solicitação pendente; o primeiro usuário do sistema vira administrador. */
    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw ApiException.conflict("Este e-mail já possui cadastro ou solicitação.");
        }
        User user = new User(request.name().trim(), email, passwordEncoder.encode(request.password()));
        boolean firstUser = userRepository.count() == 0;
        if (firstUser) {
            user.makeAdmin();
        }
        user = userRepository.save(user);
        categoryService.createDefaults(user.getId());
        return firstUser
                ? new RegisterResponse(UserStatus.APPROVED, "Conta de administrador criada. Faça login para continuar.")
                : new RegisterResponse(UserStatus.PENDING,
                        "Solicitação enviada! Você poderá entrar assim que o administrador aprovar seu acesso.");
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(normalizeEmail(request.email()))
                .filter(u -> passwordEncoder.matches(request.password(), u.getPasswordHash()))
                .orElseThrow(() -> new BadCredentialsException("invalid"));
        ensureCanAccess(user);
        return toResponse(user);
    }

    private void ensureCanAccess(User user) {
        switch (user.getStatus()) {
            case APPROVED -> {
            }
            case PENDING -> throw ApiException.forbidden("Sua solicitação de acesso ainda está em análise.");
            case REJECTED -> throw ApiException.forbidden("Sua solicitação de acesso foi recusada.");
            case REVOKED -> throw ApiException.forbidden("Seu acesso ao sistema foi removido.");
        }
    }

    @Transactional(readOnly = true)
    public UserResponse me(Long userId) {
        return userRepository.findById(userId)
                .map(UserResponse::from)
                .orElseThrow(() -> ApiException.unauthorized("Usuário não encontrado. Faça login novamente."));
    }

    private AuthResponse toResponse(User user) {
        return new AuthResponse(jwtService.generate(user.getId(), user.getEmail()), UserResponse.from(user));
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
