package com.docpilot.common.captcha;

import cn.hutool.core.util.StrUtil;
import com.wf.captcha.SpecCaptcha;
import com.wf.captcha.base.Captcha;
import org.springframework.data.redis.core.RedisTemplate;

import java.util.UUID;
import java.util.concurrent.TimeUnit;

/**
 * 跨 admin/web 共享的验证码工具类。
 */
public final class CaptchaUtil {

    private static final long CAPTCHA_EXPIRATION_MINUTES = 5;
    private static final int DEFAULT_WIDTH = 130;
    private static final int DEFAULT_HEIGHT = 48;
    private static final int DEFAULT_LEN = 4;
    private static final String DEFAULT_TYPE = "png";

    private CaptchaUtil() {
    }

    /**
     * 使用默认配置生成验证码。
     */
    public static CaptchaResult generate(String captchaKeyPrefix, RedisTemplate<String, Object> redisTemplate) {
        return generate(DEFAULT_WIDTH, DEFAULT_HEIGHT, DEFAULT_LEN, DEFAULT_TYPE, captchaKeyPrefix, redisTemplate);
    }

    /**
     * 生成验证码并写入 Redis。
     */
    public static CaptchaResult generate(int width, int height, int len, String type,
                                         String captchaKeyPrefix,
                                         RedisTemplate<String, Object> redisTemplate) {
        String captchaType = StrUtil.blankToDefault(type, DEFAULT_TYPE);
        Captcha captcha = buildCaptcha(width, height, len, captchaType);

        String code = captcha.text();
        String base64Image = captcha.toBase64();
        String captchaKey = UUID.randomUUID().toString().replace("-", "");
        String redisKey = buildCaptchaRedisKey(captchaKeyPrefix, captchaKey);

        redisTemplate.opsForValue().set(redisKey, code, CAPTCHA_EXPIRATION_MINUTES, TimeUnit.MINUTES);
        return new CaptchaResult(captchaKey, base64Image, captchaType);
    }

    /**
     * 校验验证码；校验成功后会删除 Redis 中的值。
     */
    public static boolean verify(String captchaKey, String captchaCode, String captchaKeyPrefix,
                                 RedisTemplate<String, Object> redisTemplate) {
        if (StrUtil.isBlank(captchaKey) || StrUtil.isBlank(captchaCode)) {
            return false;
        }

        String redisKey = buildCaptchaRedisKey(captchaKeyPrefix, captchaKey);
        Object cachedCode = redisTemplate.opsForValue().get(redisKey);
        if (cachedCode == null) {
            return false;
        }

        boolean matches = cachedCode.toString().equalsIgnoreCase(captchaCode.trim());
        if (matches) {
            redisTemplate.delete(redisKey);
        }
        return matches;
    }

    /**
     * 删除验证码。
     */
    public static void delete(String captchaKey, String captchaKeyPrefix, RedisTemplate<String, Object> redisTemplate) {
        if (StrUtil.isBlank(captchaKey)) {
            return;
        }
        redisTemplate.delete(buildCaptchaRedisKey(captchaKeyPrefix, captchaKey));
    }

    private static Captcha buildCaptcha(int width, int height, int len, String type) {
        if ("gif".equalsIgnoreCase(type)) {
            return new com.wf.captcha.GifCaptcha(width, height, len);
        }
        if ("arithmetic".equalsIgnoreCase(type)) {
            com.wf.captcha.ArithmeticCaptcha captcha = new com.wf.captcha.ArithmeticCaptcha(width, height, len);
            if (len > 0) {
                captcha.setLen(len);
            }
            return captcha;
        }
        if ("chinese".equalsIgnoreCase(type)) {
            return new com.wf.captcha.ChineseCaptcha(width, height, len);
        }
        if ("chineseGif".equalsIgnoreCase(type)) {
            return new com.wf.captcha.ChineseGifCaptcha(width, height, len);
        }
        return new SpecCaptcha(width, height, len);
    }

    private static String buildCaptchaRedisKey(String captchaKeyPrefix, String captchaKey) {
        if (StrUtil.isBlank(captchaKeyPrefix)) {
            throw new IllegalArgumentException("captchaKeyPrefix must not be blank");
        }
        return captchaKeyPrefix + ":" + captchaKey;
    }

    /**
     * 验证码返回结果。
     */
    public static class CaptchaResult {
        private final String captchaKey;
        private final String captchaImage;
        private final String type;

        public CaptchaResult(String captchaKey, String captchaImage, String type) {
            this.captchaKey = captchaKey;
            this.captchaImage = captchaImage;
            this.type = type;
        }

        public String getCaptchaKey() {
            return captchaKey;
        }

        public String getCaptchaImage() {
            return captchaImage;
        }

        public String getType() {
            return type;
        }
    }
}
