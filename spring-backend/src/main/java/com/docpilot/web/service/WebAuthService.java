package com.docpilot.web.service;

import com.docpilot.web.model.dto.WebLoginDTO;
import com.docpilot.web.model.dto.WebRefreshTokenDTO;
import com.docpilot.web.model.dto.WebRegisterDTO;
import com.docpilot.web.model.dto.WebUserProfileUpdateDTO;
import com.docpilot.web.model.vo.WebCaptchaVO;
import com.docpilot.web.model.vo.WebLoginVO;
import com.docpilot.web.model.vo.WebUserVO;
import jakarta.validation.Valid;

public interface WebAuthService {

    WebCaptchaVO generateCaptcha();

    WebLoginVO register(WebRegisterDTO registerDTO);

    WebLoginVO login(WebLoginDTO loginDTO);

    WebLoginVO refreshToken(WebRefreshTokenDTO refreshTokenDTO);

    void logout(String authorization);

    WebUserVO getCurrentUser();

    void updateCurrentUser(@Valid WebUserProfileUpdateDTO webUserProfileUpdateDTO);
}
