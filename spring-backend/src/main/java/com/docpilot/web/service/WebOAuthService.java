package com.docpilot.web.service;

import com.docpilot.web.model.dto.OAuthLoginDTO;
import com.docpilot.web.model.vo.WebLoginVO;

public interface WebOAuthService {

    WebLoginVO oauthLogin(OAuthLoginDTO loginDTO);
}
