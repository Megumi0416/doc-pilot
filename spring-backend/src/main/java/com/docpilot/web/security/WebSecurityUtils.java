package com.docpilot.web.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class WebSecurityUtils {

    private WebSecurityUtils() {
    }

    public static WebUserPrincipal getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            return null;
        }
        Object principal = authentication.getPrincipal();
        if (principal instanceof WebUserPrincipal webUserPrincipal) {
            return webUserPrincipal;
        }
        return null;
    }

    public static Long getCurrentUserId() {
        WebUserPrincipal principal = getCurrentUser();
        return principal != null ? principal.getId() : null;
    }
}
