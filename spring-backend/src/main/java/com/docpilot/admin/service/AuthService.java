package com.docpilot.admin.service;

import com.docpilot.admin.model.dto.LoginDTO;
import com.docpilot.admin.model.dto.RefreshTokenDTO;
import com.docpilot.admin.model.dto.RegisterDTO;
import com.docpilot.admin.model.vo.CaptchaVO;
import com.docpilot.admin.model.vo.LoginVO;

/**
 * 认证服务接口
 */
public interface AuthService {

    /**
     * 生成图形验证码
     */
    CaptchaVO generateCaptcha();

    /**
     * 用户登录
     */
    LoginVO login(LoginDTO loginDTO);

    /**
     * 用户注册
     */
    LoginVO register(RegisterDTO registerDTO);

    /**
     * 刷新Token
     */
    LoginVO refreshToken(RefreshTokenDTO refreshTokenDTO);

    /**
     * 登出
     */
    void logout(String accessToken);
}
