package com.docpilot.infra.security;

public final class SecurityPathConstants {

    public static final String[] GLOBAL_PUBLIC_PATHS = {
        "/health",
        "/swagger-ui/**",
        "/swagger-ui.html",
        "/api-docs/**",
        "/v3/api-docs/**",
        "/webjars/**",
        "/openapi.json",
        "/error"
    };

    public static final String[] ADMIN_PUBLIC_PATHS = {
        "/api/admin/auth/**",
        "/api/admin/system-config/public"
    };

    public static final String[] WEB_PUBLIC_PATHS = {
        "/api/v1/public/**"
    };

    public static final String[] WEB_AUTH_PUBLIC_PATHS = {
        "/api/v1/public/auth/**"
    };

    public static final String[] ADMIN_API_PATHS = {
        "/api/admin/**"
    };

    public static final String[] WEB_API_PATHS = {
        "/api/v1/**"
    };

    private SecurityPathConstants() {
    }
}
