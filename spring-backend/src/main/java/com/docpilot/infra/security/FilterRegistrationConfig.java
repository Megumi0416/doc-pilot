package com.docpilot.infra.security;

import com.docpilot.admin.security.JwtAuthenticationFilter;
import com.docpilot.admin.security.PermissionAuthorizationFilter;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class FilterRegistrationConfig {

    @Bean
    public FilterRegistrationBean<JwtAuthenticationFilter> jwtAuthenticationFilterRegistration(
        JwtAuthenticationFilter jwtAuthenticationFilter
    ) {
        FilterRegistrationBean<JwtAuthenticationFilter> registration = new FilterRegistrationBean<>(jwtAuthenticationFilter);
        registration.setEnabled(false);
        return registration;
    }

    @Bean
    public FilterRegistrationBean<PermissionAuthorizationFilter> permissionAuthorizationFilterRegistration(
        PermissionAuthorizationFilter permissionAuthorizationFilter
    ) {
        FilterRegistrationBean<PermissionAuthorizationFilter> registration =
            new FilterRegistrationBean<>(permissionAuthorizationFilter);
        registration.setEnabled(false);
        return registration;
    }
}
