package com.contacerta.dashboard;

import com.contacerta.auth.AuthUser;
import com.contacerta.common.Months;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping
    public DashboardResponse get(@AuthenticationPrincipal AuthUser user,
                                 @RequestParam(required = false) String month) {
        return dashboardService.get(user.id(), Months.parseOrCurrent(month));
    }
}
