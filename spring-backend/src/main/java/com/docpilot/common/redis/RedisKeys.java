package com.docpilot.common.redis;

/**
 * 跨 admin/web 共享的 Redis Key 前缀枚举。
 */
public enum RedisKeys {

    ADMIN_CAPTCHA("admin:captcha", "后台验证码"),
    ADMIN_TOKEN_BLACKLIST("admin:token:blacklist", "后台Token黑名单"),
    ADMIN_LOGIN_FAIL("admin:login:fail", "后台登录失败计数"),
    ADMIN_USER_REFRESH_TOKEN("admin:user:refresh_token", "后台用户当前有效的Refresh Token"),
    ADMIN_ONLINE_SESSION("admin:online:session", "后台用户在线会话"),
    ADMIN_SYSTEM_CONFIG("admin:system:config", "后台系统配置"),

    WEB_CAPTCHA("web:captcha", "前台验证码"),
    WEB_TOKEN_BLACKLIST("web:token:blacklist", "前台Token黑名单"),
    WEB_LOGIN_FAIL("web:login:fail", "前台登录失败计数"),
    WEB_USER_REFRESH_TOKEN("web:user:refresh_token", "前台用户当前有效的Refresh Token"),
    WEB_USER_CREDIT("web:user:credit", "前台用户积分余额缓存"),
    WEB_ONLINE_SESSION("web:online:session", "前台用户在线会话");

    private final String prefix;
    private final String description;

    RedisKeys(String prefix, String description) {
        this.prefix = prefix;
        this.description = description;
    }

    public String getPrefix() {
        return prefix;
    }

    public String getDescription() {
        return description;
    }

    /**
     * 构建完整的 Redis Key。
     */
    public String key(String... suffixes) {
        if (suffixes == null || suffixes.length == 0) {
            return prefix;
        }
        return prefix + ":" + String.join(":", suffixes);
    }
}
