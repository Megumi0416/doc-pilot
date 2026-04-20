package com.docpilot.admin.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.servers.Server;
import org.springdoc.core.models.GroupedOpenApi;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class SwaggerConfig {

    @Bean
    public OpenAPI openAPI() {
        return new OpenAPI()
            .info(new Info()
                .title("Admin Backend API")
                .description("后台管理系统后端 API 文档，前端可通过 OpenAPI Schema 自动生成接口调用代码")
                .version("1.0.0")
                .contact(new Contact().name("Admin Team").email("admin@example.com"))
                .license(new License().name("MIT License")))
            .servers(List.of(
                new Server().url("http://localhost:8080").description("开发环境"),
                new Server().url("https://api.example.com").description("生产环境")
            ));
    }

    @Bean
    public GroupedOpenApi adminGroupedOpenApi() {
        return GroupedOpenApi.builder()
            .group("admin")
            .packagesToScan("com.docpilot.admin.controller")
            .pathsToMatch("/api/admin/**")
            .build();
    }

    @Bean
    public GroupedOpenApi webGroupedOpenApi() {
        return GroupedOpenApi.builder()
            .group("web")
            .packagesToScan("com.docpilot.web.controller")
            .pathsToMatch("/api/v1/**")
            .build();
    }
}
