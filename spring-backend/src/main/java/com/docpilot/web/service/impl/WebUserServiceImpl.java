package com.docpilot.web.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import com.docpilot.domain.user.mapper.UserAccountMapper;
import com.docpilot.domain.user.model.entity.UserAccount;
import com.docpilot.web.security.WebUserPrincipal;
import com.docpilot.web.service.WebUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class WebUserServiceImpl implements WebUserService {

    private final UserAccountMapper userAccountMapper;

    @Override
    public WebUserPrincipal loadUserById(Long id) {
        UserAccount userAccount = userAccountMapper.selectById(id);
        if (userAccount == null) {
            throw new BusinessException(ResultCode.NOT_FOUND, "用户不存在");
        }
        return new WebUserPrincipal(userAccount);
    }

    @Override
    public UserAccount getById(Long id) {
        return userAccountMapper.selectById(id);
    }

    @Override
    public UserAccount getByUsername(String username) {
        return userAccountMapper.selectOne(
            new LambdaQueryWrapper<UserAccount>()
                .eq(UserAccount::getUsername, username)
                .eq(UserAccount::getIsDeleted, 0)
        );
    }

    @Override
    public boolean isUsernameExists(String username) {
        Long count = userAccountMapper.selectCount(
            new LambdaQueryWrapper<UserAccount>()
                .eq(UserAccount::getUsername, username)
                .eq(UserAccount::getIsDeleted, 0)
        );
        return count != null && count > 0;
    }

    @Override
    public boolean isEmailExists(String email) {
        Long count = userAccountMapper.selectCount(
            new LambdaQueryWrapper<UserAccount>()
                .eq(UserAccount::getEmail, email)
                .eq(UserAccount::getIsDeleted, 0)
        );
        return count != null && count > 0;
    }

    @Override
    public boolean isPhoneExists(String phone) {
        Long count = userAccountMapper.selectCount(
            new LambdaQueryWrapper<UserAccount>()
                .eq(UserAccount::getPhone, phone)
                .eq(UserAccount::getIsDeleted, 0)
        );
        return count != null && count > 0;
    }

    @Override
    public void updateLastLoginTime(Long userId) {
        UserAccount userAccount = userAccountMapper.selectById(userId);
        if (userAccount == null) {
            throw new BusinessException(ResultCode.NOT_FOUND, "用户不存在");
        }
        userAccount.setLastLoginTime(LocalDateTime.now());
        userAccountMapper.updateById(userAccount);
    }
}
