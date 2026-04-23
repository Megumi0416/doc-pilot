package com.docpilot.web.service.impl;

import cn.hutool.core.util.StrUtil;
import com.auth0.jwt.interfaces.DecodedJWT;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import com.docpilot.common.captcha.CaptchaUtil;
import com.docpilot.common.redis.RedisKeys;
import com.docpilot.common.util.IpUtils;
import com.docpilot.domain.user.mapper.UserAccountMapper;
import com.docpilot.domain.user.mapper.UserLoginLogMapper;
import com.docpilot.web.model.dto.WebLoginDTO;
import com.docpilot.web.model.dto.WebRefreshTokenDTO;
import com.docpilot.web.model.dto.WebRegisterDTO;
import com.docpilot.web.model.dto.WebUserProfileUpdateDTO;
import com.docpilot.domain.user.model.entity.UserAccount;
import com.docpilot.domain.user.model.entity.UserLoginLog;
import com.docpilot.web.model.vo.WebCaptchaVO;
import com.docpilot.web.model.vo.WebLoginVO;
import com.docpilot.web.model.vo.WebUserVO;
import com.docpilot.web.security.WebJwtTokenProvider;
import com.docpilot.web.security.WebSecurityUtils;
import com.docpilot.web.security.WebUserPrincipal;
import com.docpilot.web.service.WebAuthService;
import com.docpilot.web.service.WebUserService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.BeanUtils;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class WebAuthServiceImpl implements WebAuthService {

    private static final String WEB_CAPTCHA_KEY_PREFIX = RedisKeys.WEB_CAPTCHA.getPrefix();
    private static final int DEFAULT_MAX_LOGIN_FAIL_COUNT = 5;
    private static final long DEFAULT_LOCK_DURATION_MINUTES = 30;

    private final UserAccountMapper userAccountMapper;
    private final UserLoginLogMapper userLoginLogMapper;
    private final WebUserService webUserService;
    private final WebJwtTokenProvider webJwtTokenProvider;
    private final PasswordEncoder passwordEncoder;
    private final RedisTemplate<String, Object> redisTemplate;
    private final HttpServletRequest httpServletRequest;

    @Override
    public WebCaptchaVO generateCaptcha() {
        CaptchaUtil.CaptchaResult result = CaptchaUtil.generate(WEB_CAPTCHA_KEY_PREFIX, redisTemplate);
        WebCaptchaVO vo = new WebCaptchaVO();
        vo.setCaptchaKey(result.getCaptchaKey());
        vo.setCaptchaImage(result.getCaptchaImage());
        vo.setType(result.getType());
        return vo;
    }

    @Override
    @Transactional
    public WebLoginVO register(WebRegisterDTO registerDTO) {
        String username = registerDTO.getUsername().trim();
        String nickname = registerDTO.getNickname().trim();
        String email = normalizeNullable(registerDTO.getEmail());
        String phone = normalizeNullable(registerDTO.getPhone());

        validateRegisterDTO(registerDTO);
        verifyCaptcha(registerDTO.getCaptchaKey(), registerDTO.getCaptchaCode());

        if (webUserService.isUsernameExists(username)) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "用户名已存在");
        }
        if (StrUtil.isNotBlank(email) && webUserService.isEmailExists(email)) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "邮箱已存在");
        }
        if (StrUtil.isNotBlank(phone) && webUserService.isPhoneExists(phone)) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "手机号已存在");
        }

        UserAccount userAccount = new UserAccount();
        userAccount.setUsername(username);
        userAccount.setPassword(passwordEncoder.encode(registerDTO.getPassword()));
        userAccount.setNickname(nickname);
        userAccount.setEmail(email);
        userAccount.setPhone(phone);
        userAccount.setStatus(1);
        userAccountMapper.insert(userAccount);

        String ip = IpUtils.getClientIp(httpServletRequest);
        String userAgent = httpServletRequest.getHeader("User-Agent");
        recordLoginLog(userAccount.getId(), userAccount.getUsername(), "register", ip, userAgent, "注册成功");

        return issueLoginTokens(userAccount, true, ip, userAgent, null);
    }

    @Override
    public WebLoginVO login(WebLoginDTO loginDTO) {
        String username = loginDTO.getUsername().trim();
        String ip = IpUtils.getClientIp(httpServletRequest);
        String userAgent = httpServletRequest.getHeader("User-Agent");

        checkAccountLocked(username);

        if (!CaptchaUtil.verify(
                loginDTO.getCaptchaKey(),
                loginDTO.getCaptchaCode(),
                WEB_CAPTCHA_KEY_PREFIX,
                redisTemplate
        )) {
            recordLoginLog(null, username, "failed", ip, userAgent, "验证码错误");
            incrementLoginFailCount(username);
            throw new BusinessException(ResultCode.PARAM_ERROR, "验证码错误");
        }

        UserAccount userAccount = userAccountMapper.selectOne(
                new LambdaQueryWrapper<UserAccount>()
                        .eq(UserAccount::getUsername, username)
                        .eq(UserAccount::getIsDeleted, 0)
        );
        if (userAccount == null || !passwordEncoder.matches(loginDTO.getPassword(), userAccount.getPassword())) {
            recordLoginLog(null, username, "failed", ip, userAgent, "用户名或密码错误");
            incrementLoginFailCount(username);
            throw new BusinessException(ResultCode.UNAUTHORIZED, "用户名或密码错误");
        }
        if (userAccount.getStatus() == null || userAccount.getStatus() != 1) {
            recordLoginLog(userAccount.getId(), username, "disabled", ip, userAgent, "账户已被禁用");
            throw new BusinessException(ResultCode.ACCOUNT_LOCKED, "账户已被禁用");
        }

        clearLoginFailCount(username);
        return issueLoginTokens(userAccount, true, ip, userAgent, "登录成功");
    }

    @Override
    public WebLoginVO refreshToken(WebRefreshTokenDTO refreshTokenDTO) {
        String refreshToken = refreshTokenDTO.getRefreshToken();
        DecodedJWT jwt = webJwtTokenProvider.verifyToken(refreshToken);
        if (jwt == null || !webJwtTokenProvider.isRefreshToken(jwt)) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "无效的Refresh Token");
        }
        if (webJwtTokenProvider.isInBlacklist(refreshToken)) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "Refresh Token已失效");
        }

        Long userId = webJwtTokenProvider.getUserIdFromJwt(jwt);
        if (userId == null) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "无效的Refresh Token");
        }

        String storedRefreshToken = getStoredRefreshToken(userId);
        if (!refreshToken.equals(storedRefreshToken)) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "Refresh Token已失效");
        }

        UserAccount userAccount = userAccountMapper.selectById(userId);
        if (userAccount == null) {
            throw new BusinessException(ResultCode.NOT_FOUND, "用户不存在");
        }
        if (userAccount.getStatus() == null || userAccount.getStatus() != 1) {
            throw new BusinessException(ResultCode.ACCOUNT_LOCKED, "账户已被禁用");
        }

        webJwtTokenProvider.addToBlacklist(refreshToken);
        return issueLoginTokens(userAccount, false, null, null, null);
    }

    @Override
    public void logout(String authorization) {
        String accessToken = extractBearerToken(authorization);
        if (StrUtil.isBlank(accessToken)) {
            return;
        }

        webJwtTokenProvider.addToBlacklist(accessToken);
        Long userId = webJwtTokenProvider.getUserIdFromToken(accessToken);
        if (userId != null) {
            String storedRefreshToken = getStoredRefreshToken(userId);
            if (StrUtil.isNotBlank(storedRefreshToken)) {
                webJwtTokenProvider.addToBlacklist(storedRefreshToken);
                deleteStoredRefreshToken(userId);
            }
        }
    }

    @Override
    public WebUserVO getCurrentUser() {
        WebUserPrincipal principal = WebSecurityUtils.getCurrentUser();
        if (principal == null) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "未登录");
        }
        WebUserVO userVO = new WebUserVO();
        userVO.setId(principal.getId());
        userVO.setUsername(principal.getUsername());
        userVO.setNickname(principal.getNickname());
        userVO.setEmail(principal.getEmail());
        userVO.setPhone(principal.getPhone());
        userVO.setAvatar(principal.getAvatar());
        return userVO;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void updateCurrentUser(WebUserProfileUpdateDTO webUserProfileUpdateDTO) {
        Long userId = WebSecurityUtils.getCurrentUserId();
        if (userId == null) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "未登录");
        }

        UserAccount user = userAccountMapper.selectById(userId);
        if(user == null){
            throw new BusinessException(ResultCode.UNAUTHORIZED,"用户不存在");
        }

        String nickname = webUserProfileUpdateDTO.getNickname() == null ? null : webUserProfileUpdateDTO.getNickname().trim();
        String email = webUserProfileUpdateDTO.getEmail() == null ? null : webUserProfileUpdateDTO.getEmail().trim();
        String phone = webUserProfileUpdateDTO.getPhone() == null ? null : webUserProfileUpdateDTO.getPhone().trim();
        String avatar = webUserProfileUpdateDTO.getAvatar() == null ? null : webUserProfileUpdateDTO.getAvatar().trim();

        if (webUserProfileUpdateDTO.getEmail() == null){
            UserAccount existUser = userAccountMapper.selectOne(
                    new LambdaQueryWrapper<UserAccount>()
                            .eq(UserAccount::getEmail, email)
                            .ne(UserAccount::getId, userId)
                            .last("limit 1")
            );
            if (existUser != null) {
                throw new BusinessException(ResultCode.PARAM_ERROR, "邮箱已被占用");
            }
        }
        user.setNickname(nickname);
        user.setEmail(email);
        user.setPhone(phone);
        user.setAvatar(avatar);
        user.setUpdateTime(LocalDateTime.now());

        userAccountMapper.updateById(user);
    }

    private void validateRegisterDTO(WebRegisterDTO registerDTO) {
        if (!StrUtil.equals(registerDTO.getPassword(), registerDTO.getConfirmPassword())) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "两次输入的密码不一致");
        }
    }

    private void verifyCaptcha(String captchaKey, String captchaCode) {
        if (!CaptchaUtil.verify(captchaKey, captchaCode, WEB_CAPTCHA_KEY_PREFIX, redisTemplate)) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "验证码错误");
        }
    }

    private WebLoginVO issueLoginTokens(UserAccount userAccount,
                                        boolean updateLastLoginTime,
                                        String ip,
                                        String userAgent,
                                        String successMessage) {
        String accessToken = webJwtTokenProvider.generateAccessToken(userAccount.getId(), userAccount.getUsername());
        String refreshToken = webJwtTokenProvider.generateRefreshToken(userAccount.getId(), userAccount.getUsername());
        storeRefreshToken(userAccount.getId(), refreshToken);

        if (updateLastLoginTime) {
            webUserService.updateLastLoginTime(userAccount.getId());
        }
        if (StrUtil.isNotBlank(successMessage)) {
            recordLoginLog(userAccount.getId(), userAccount.getUsername(), "success", ip, userAgent, successMessage);
        }

        WebLoginVO loginVO = new WebLoginVO();
        loginVO.setAccessToken(accessToken);
        loginVO.setRefreshToken(refreshToken);
        loginVO.setTokenType("Bearer");
        loginVO.setExpiresIn(webJwtTokenProvider.getAccessTokenExpiration());
        loginVO.setUser(buildUserVO(userAccount));
        return loginVO;
    }

    private WebUserVO buildUserVO(UserAccount userAccount) {
        WebUserVO userVO = new WebUserVO();
        BeanUtils.copyProperties(userAccount, userVO);
        return userVO;
    }

    private void checkAccountLocked(String username) {
        Object failCount = redisTemplate.opsForValue().get(RedisKeys.WEB_LOGIN_FAIL.key(username));
        if (failCount != null && Integer.parseInt(failCount.toString()) >= DEFAULT_MAX_LOGIN_FAIL_COUNT) {
            throw new BusinessException(
                    ResultCode.ACCOUNT_LOCKED,
                    "登录失败次数过多，账户已被锁定" + DEFAULT_LOCK_DURATION_MINUTES + "分钟"
            );
        }
    }

    private void incrementLoginFailCount(String username) {
        String key = RedisKeys.WEB_LOGIN_FAIL.key(username);
        Long count = redisTemplate.opsForValue().increment(key);
        if (count != null && count == 1) {
            redisTemplate.expire(key, DEFAULT_LOCK_DURATION_MINUTES, TimeUnit.MINUTES);
        }
    }

    private void clearLoginFailCount(String username) {
        redisTemplate.delete(RedisKeys.WEB_LOGIN_FAIL.key(username));
    }

    private void storeRefreshToken(Long userId, String refreshToken) {
        redisTemplate.opsForValue().set(
                RedisKeys.WEB_USER_REFRESH_TOKEN.key(userId.toString()),
                refreshToken,
                webJwtTokenProvider.getRefreshTokenExpirationMillis(),
                TimeUnit.MILLISECONDS
        );
    }

    private String getStoredRefreshToken(Long userId) {
        Object value = redisTemplate.opsForValue().get(RedisKeys.WEB_USER_REFRESH_TOKEN.key(userId.toString()));
        return value != null ? value.toString() : null;
    }

    private void deleteStoredRefreshToken(Long userId) {
        redisTemplate.delete(RedisKeys.WEB_USER_REFRESH_TOKEN.key(userId.toString()));
    }

    private void recordLoginLog(Long userId, String username, String status, String ip, String userAgent, String message) {
        try {
            UserLoginLog loginLog = new UserLoginLog();
            loginLog.setUserId(userId);
            loginLog.setUsername(username);
            loginLog.setStatus(status);
            loginLog.setIp(ip);
            loginLog.setUserAgent(userAgent);
            loginLog.setMessage(message);
            userLoginLogMapper.insert(loginLog);
        } catch (Exception e) {
            log.error("记录前台登录日志失败", e);
        }
    }

    private String normalizeNullable(String value) {
        String trimmed = StrUtil.trim(value);
        return StrUtil.isBlank(trimmed) ? null : trimmed;
    }

    private String extractBearerToken(String authorization) {
        if (StrUtil.isBlank(authorization)) {
            return null;
        }
        if (authorization.startsWith("Bearer ")) {
            return authorization.substring(7);
        }
        return authorization;
    }
}
