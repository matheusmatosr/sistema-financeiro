package com.contacerta.admin;

import com.contacerta.admin.AdminDtos.AdminSummary;
import com.contacerta.admin.AdminDtos.AdminUserResponse;
import com.contacerta.auth.AuthUser;
import com.contacerta.user.UserStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/admin/users")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping
    public List<AdminUserResponse> list(@RequestParam(required = false) UserStatus status) {
        return adminService.list(status);
    }

    @GetMapping("/summary")
    public AdminSummary summary() {
        return adminService.summary();
    }

    @PostMapping("/{id}/approve")
    public AdminUserResponse approve(@AuthenticationPrincipal AuthUser admin, @PathVariable Long id) {
        return adminService.approve(admin.id(), id);
    }

    @PostMapping("/{id}/reject")
    public AdminUserResponse reject(@AuthenticationPrincipal AuthUser admin, @PathVariable Long id) {
        return adminService.reject(admin.id(), id);
    }

    @PostMapping("/{id}/revoke")
    public AdminUserResponse revoke(@AuthenticationPrincipal AuthUser admin, @PathVariable Long id) {
        return adminService.revoke(admin.id(), id);
    }
}
