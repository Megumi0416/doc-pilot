package com.docpilot.admin.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.docpilot.admin.annotation.OperationLog;
import com.docpilot.admin.model.dto.CreateFrontUserDTO;
import com.docpilot.admin.model.dto.ResetFrontUserPasswordDTO;
import com.docpilot.admin.model.dto.UpdateFrontUserDTO;
import com.docpilot.admin.model.dto.UpdateFrontUserStatusDTO;
import com.docpilot.admin.model.enums.OperationType;
import com.docpilot.admin.model.vo.FrontUserDetailVO;
import com.docpilot.admin.model.vo.FrontUserOAuthBindingVO;
import com.docpilot.admin.model.vo.FrontUserVO;
import com.docpilot.admin.service.FrontUserAdminService;
import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import com.docpilot.domain.credit.mapper.UserCreditMapper;
import com.docpilot.domain.credit.model.entity.UserCredit;
import com.docpilot.domain.user.mapper.UserAccountMapper;
import com.docpilot.domain.user.mapper.UserOAuthProviderMapper;
import com.docpilot.domain.user.model.entity.UserAccount;
import com.docpilot.domain.user.model.entity.UserOAuthProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FrontUserAdminServiceImpl implements FrontUserAdminService {

    private final UserAccountMapper userAccountMapper;
    private final UserOAuthProviderMapper userOAuthProviderMapper;
    private final UserCreditMapper userCreditMapper;
    private final PasswordEncoder passwordEncoder;

    @Override
    public Page<FrontUserVO> listFrontUsers(Integer pageNum, Integer pageSize, String keyword, Integer status, String provider) {
        Page<UserAccount> page = new Page<>(pageNum, pageSize);
        LambdaQueryWrapper<UserAccount> queryWrapper = new LambdaQueryWrapper<UserAccount>()
            .eq(UserAccount::getIsDeleted, 0)
            .orderByDesc(UserAccount::getCreateTime);

        String normalizedKeyword = normalize(keyword);
        if (normalizedKeyword != null) {
            queryWrapper.and(w -> w
                .like(UserAccount::getUsername, normalizedKeyword)
                .or()
                .like(UserAccount::getNickname, normalizedKeyword)
                .or()
                .like(UserAccount::getEmail, normalizedKeyword)
                .or()
                .like(UserAccount::getPhone, normalizedKeyword)
            );
        }
        if (status != null) {
            queryWrapper.eq(UserAccount::getStatus, status);
        }

        String normalizedProvider = normalize(provider);
        if (normalizedProvider != null) {
            Set<Long> providerUserIds = userOAuthProviderMapper.selectList(
                    new LambdaQueryWrapper<UserOAuthProvider>()
                        .select(UserOAuthProvider::getUserId)
                        .eq(UserOAuthProvider::getProvider, normalizedProvider)
                        .eq(UserOAuthProvider::getIsDeleted, 0)
                ).stream()
                .map(UserOAuthProvider::getUserId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
            if (providerUserIds.isEmpty()) {
                return toFrontUserPage(new Page<>(pageNum, pageSize, 0), Collections.emptyMap(), Collections.emptyMap());
            }
            queryWrapper.in(UserAccount::getId, providerUserIds);
        }

        Page<UserAccount> userPage = userAccountMapper.selectPage(page, queryWrapper);
        Map<Long, List<UserOAuthProvider>> bindings = loadBindings(userPage.getRecords().stream()
            .map(UserAccount::getId)
            .toList());
        Map<Long, UserCredit> creditMap = loadCredits(userPage.getRecords().stream()
            .map(UserAccount::getId)
            .toList());
        return toFrontUserPage(userPage, bindings, creditMap);
    }

    @Override
    public FrontUserDetailVO getFrontUserDetail(Long id) {
        UserAccount user = getExistingUser(id);
        List<UserOAuthProvider> bindings = loadBindings(List.of(id)).getOrDefault(id, Collections.emptyList());
        UserCredit userCredit = loadCredits(List.of(id)).get(id);
        FrontUserDetailVO vo = new FrontUserDetailVO();
        fillFrontUserVO(vo, user, bindings, userCredit);
        vo.setOauthBindings(bindings.stream().map(this::toBindingVO).toList());
        return vo;
    }

    @Override
    public List<FrontUserOAuthBindingVO> listOAuthBindings(Long userId) {
        getExistingUser(userId);
        return loadBindings(List.of(userId)).getOrDefault(userId, Collections.emptyList())
            .stream()
            .map(this::toBindingVO)
            .toList();
    }

    @Override
    @Transactional
    @OperationLog(module = "前台用户管理", type = OperationType.CREATE)
    public FrontUserVO createFrontUser(CreateFrontUserDTO dto) {
        String username = normalize(dto.getUsername());
        String password = normalize(dto.getPassword());
        if (username == null || password == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "用户名和密码不能为空");
        }
        ensureUnique(null, username, normalize(dto.getEmail()), normalize(dto.getPhone()));

        UserAccount user = new UserAccount();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(password));
        user.setNickname(normalize(dto.getNickname()));
        user.setEmail(normalize(dto.getEmail()));
        user.setPhone(normalize(dto.getPhone()));
        user.setAvatar(normalize(dto.getAvatar()));
        user.setStatus(normalizeStatus(dto.getStatus()));
        userAccountMapper.insert(user);
        return toFrontUserVO(user, Collections.emptyList(), null);
    }

    @Override
    @Transactional
    @OperationLog(module = "前台用户管理", type = OperationType.UPDATE)
    public FrontUserVO updateFrontUser(Long id, UpdateFrontUserDTO dto) {
        UserAccount user = getExistingUser(id);
        String email = normalize(dto.getEmail());
        String phone = normalize(dto.getPhone());
        ensureUnique(id, null, email, phone);

        if (dto.getNickname() != null) {
            user.setNickname(normalize(dto.getNickname()));
        }
        if (dto.getEmail() != null) {
            user.setEmail(email);
        }
        if (dto.getPhone() != null) {
            user.setPhone(phone);
        }
        if (dto.getAvatar() != null) {
            user.setAvatar(normalize(dto.getAvatar()));
        }
        userAccountMapper.updateById(user);
        List<UserOAuthProvider> bindings = loadBindings(List.of(id)).getOrDefault(id, Collections.emptyList());
        UserCredit userCredit = loadCredits(List.of(id)).get(id);
        return toFrontUserVO(user, bindings, userCredit);
    }

    @Override
    @Transactional
    @OperationLog(module = "前台用户管理", type = OperationType.UPDATE, description = "更新状态")
    public void updateFrontUserStatus(Long id, UpdateFrontUserStatusDTO dto) {
        UserAccount user = getExistingUser(id);
        user.setStatus(normalizeStatus(dto.getStatus()));
        userAccountMapper.updateById(user);
    }

    @Override
    @Transactional
    @OperationLog(module = "前台用户管理", type = OperationType.UPDATE, description = "重置密码")
    public void resetFrontUserPassword(Long id, ResetFrontUserPasswordDTO dto) {
        UserAccount user = getExistingUser(id);
        String password = normalize(dto.getPassword());
        if (password == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "新密码不能为空");
        }
        user.setPassword(passwordEncoder.encode(password));
        userAccountMapper.updateById(user);
    }

    @Override
    @Transactional
    @OperationLog(module = "前台用户管理", type = OperationType.DELETE)
    public void deleteFrontUser(Long id) {
        getExistingUser(id);
        deleteOAuthBindings(List.of(id));
        userAccountMapper.deleteById(id);
    }

    @Override
    @Transactional
    @OperationLog(module = "前台用户管理", type = OperationType.DELETE, description = "批量删除")
    public void deleteFrontUsers(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return;
        }
        List<Long> validIds = ids.stream().filter(Objects::nonNull).distinct().toList();
        if (validIds.isEmpty()) {
            return;
        }
        deleteOAuthBindings(validIds);
        userAccountMapper.deleteBatchIds(validIds);
    }

    private UserAccount getExistingUser(Long id) {
        UserAccount user = userAccountMapper.selectOne(
            new LambdaQueryWrapper<UserAccount>()
                .eq(UserAccount::getId, id)
                .eq(UserAccount::getIsDeleted, 0)
        );
        if (user == null) {
            throw new BusinessException(ResultCode.NOT_FOUND, "前台用户不存在");
        }
        return user;
    }

    private void ensureUnique(Long currentUserId, String username, String email, String phone) {
        if (username != null && existsValue(currentUserId, UserAccount::getUsername, username)) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "用户名已存在");
        }
        if (email != null && existsValue(currentUserId, UserAccount::getEmail, email)) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "邮箱已存在");
        }
        if (phone != null && existsValue(currentUserId, UserAccount::getPhone, phone)) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "手机号已存在");
        }
    }

    private boolean existsValue(Long currentUserId, com.baomidou.mybatisplus.core.toolkit.support.SFunction<UserAccount, ?> column, String value) {
        LambdaQueryWrapper<UserAccount> wrapper = new LambdaQueryWrapper<UserAccount>().eq(column, value);
        if (currentUserId != null) {
            wrapper.ne(UserAccount::getId, currentUserId);
        }
        Long count = userAccountMapper.selectCount(wrapper);
        return count != null && count > 0;
    }

    private Map<Long, List<UserOAuthProvider>> loadBindings(List<Long> userIds) {
        List<Long> validIds = userIds.stream().filter(Objects::nonNull).distinct().toList();
        if (validIds.isEmpty()) {
            return Collections.emptyMap();
        }
        List<UserOAuthProvider> bindings = userOAuthProviderMapper.selectList(
            new LambdaQueryWrapper<UserOAuthProvider>()
                .in(UserOAuthProvider::getUserId, validIds)
                .eq(UserOAuthProvider::getIsDeleted, 0)
                .orderByAsc(UserOAuthProvider::getProvider)
                .orderByDesc(UserOAuthProvider::getCreateTime)
        );
        return bindings.stream().collect(Collectors.groupingBy(
            UserOAuthProvider::getUserId,
            LinkedHashMap::new,
            Collectors.toList()
        ));
    }

    private void deleteOAuthBindings(List<Long> userIds) {
        userOAuthProviderMapper.delete(
            new LambdaQueryWrapper<UserOAuthProvider>()
                .in(UserOAuthProvider::getUserId, userIds)
        );
    }

    private Map<Long, UserCredit> loadCredits(List<Long> userIds) {
        List<Long> validIds = userIds.stream().filter(Objects::nonNull).distinct().toList();
        if (validIds.isEmpty()) {
            return Collections.emptyMap();
        }
        return userCreditMapper.selectList(
            new LambdaQueryWrapper<UserCredit>()
                .in(UserCredit::getUserId, validIds)
                .eq(UserCredit::getIsDeleted, 0)
        ).stream().collect(Collectors.toMap(
            UserCredit::getUserId,
            credit -> credit,
            (left, right) -> left,
            LinkedHashMap::new
        ));
    }

    private Page<FrontUserVO> toFrontUserPage(
        Page<UserAccount> userPage,
        Map<Long, List<UserOAuthProvider>> bindings,
        Map<Long, UserCredit> creditMap
    ) {
        Page<FrontUserVO> voPage = new Page<>(userPage.getCurrent(), userPage.getSize(), userPage.getTotal());
        voPage.setRecords(userPage.getRecords().stream()
            .map(user -> toFrontUserVO(
                user,
                bindings.getOrDefault(user.getId(), Collections.emptyList()),
                creditMap.get(user.getId())
            ))
            .toList());
        return voPage;
    }

    private FrontUserVO toFrontUserVO(UserAccount user, List<UserOAuthProvider> bindings, UserCredit userCredit) {
        FrontUserVO vo = new FrontUserVO();
        fillFrontUserVO(vo, user, bindings, userCredit);
        return vo;
    }

    private void fillFrontUserVO(
        FrontUserVO vo,
        UserAccount user,
        List<UserOAuthProvider> bindings,
        UserCredit userCredit
    ) {
        BeanUtils.copyProperties(user, vo);
        List<String> providers = bindings.stream()
            .map(UserOAuthProvider::getProvider)
            .filter(Objects::nonNull)
            .distinct()
            .toList();
        vo.setOauthProviders(providers);
        vo.setOauthBindingCount(bindings.size());
        vo.setCreditBalance(userCredit == null || userCredit.getBalance() == null ? BigDecimal.ZERO : userCredit.getBalance());
    }

    private FrontUserOAuthBindingVO toBindingVO(UserOAuthProvider binding) {
        FrontUserOAuthBindingVO vo = new FrontUserOAuthBindingVO();
        BeanUtils.copyProperties(binding, vo);
        return vo;
    }

    private Integer normalizeStatus(Integer status) {
        if (status == null) {
            return 1;
        }
        if (status != 0 && status != 1) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "状态值必须为0或1");
        }
        return status;
    }

    private String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
