package com.docpilot.web.service;

import com.docpilot.domain.user.model.entity.UserAccount;
import com.docpilot.web.security.WebUserPrincipal;

public interface WebUserService {

    WebUserPrincipal loadUserById(Long id);

    UserAccount getById(Long id);

    UserAccount getByUsername(String username);

    boolean isUsernameExists(String username);

    boolean isEmailExists(String email);

    boolean isPhoneExists(String phone);

    void updateLastLoginTime(Long userId);
}
