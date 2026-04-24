package com.docpilot.admin.service.impl;

import cn.hutool.core.util.StrUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.docpilot.admin.mapper.AdminUserMapper;
import com.docpilot.admin.model.dto.AdjustCreditDTO;
import com.docpilot.admin.model.dto.GenerateCdkDTO;
import com.docpilot.admin.model.entity.AdminUser;
import com.docpilot.admin.model.vo.CdkCodeVO;
import com.docpilot.admin.model.vo.CdkDetailVO;
import com.docpilot.admin.model.vo.CdkGenerateResultVO;
import com.docpilot.admin.model.vo.CreditTransactionAdminVO;
import com.docpilot.admin.service.CreditAdminService;
import com.docpilot.common.BusinessException;
import com.docpilot.common.ResultCode;
import com.docpilot.domain.credit.mapper.CdkCodeMapper;
import com.docpilot.domain.credit.mapper.CreditTransactionMapper;
import com.docpilot.domain.credit.mapper.UserCreditMapper;
import com.docpilot.domain.credit.model.entity.CdkCode;
import com.docpilot.domain.credit.model.entity.CreditTransaction;
import com.docpilot.domain.credit.model.entity.UserCredit;
import com.docpilot.domain.user.mapper.UserAccountMapper;
import com.docpilot.domain.user.model.entity.UserAccount;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CreditAdminServiceImpl implements CreditAdminService {

    private final CdkCodeMapper cdkCodeMapper;
    private final CreditTransactionMapper creditTransactionMapper;
    private final UserCreditMapper userCreditMapper;
    private final UserAccountMapper userAccountMapper;
    private final AdminUserMapper adminUserMapper;

    @Override
    public CdkGenerateResultVO generateCdkCodes(GenerateCdkDTO dto) {
        throw new UnsupportedOperationException("CDK生成功能尚未实现");
    }

    @Override
    public Page<CdkCodeVO> listCdkCodes(Integer pageNum, Integer pageSize, String keyword, String status, Long credits) {
        Page<CdkCode> page = new Page<>(pageNum, pageSize);
        LambdaQueryWrapper<CdkCode> queryWrapper = new LambdaQueryWrapper<CdkCode>()
            .eq(CdkCode::getIsDeleted, 0)
            .orderByDesc(CdkCode::getCreateTime);

        String normalizedKeyword = normalize(keyword);
        if (normalizedKeyword != null) {
            queryWrapper.and(wrapper -> wrapper
                .like(CdkCode::getCode, normalizedKeyword)
                .or()
                .like(CdkCode::getBatchNo, normalizedKeyword)
            );
        }
        String normalizedStatus = normalize(status);
        if (normalizedStatus != null) {
            queryWrapper.eq(CdkCode::getStatus, normalizedStatus);
        }
        if (credits != null) {
            queryWrapper.eq(CdkCode::getCredits, credits);
        }

        Page<CdkCode> cdkPage = cdkCodeMapper.selectPage(page, queryWrapper);
        Map<Long, UserAccount> userMap = loadUserMap(cdkPage.getRecords().stream().map(CdkCode::getUsedBy).toList());
        Map<Long, AdminUser> adminMap = loadAdminMap(cdkPage.getRecords().stream().map(CdkCode::getCreatedBy).toList());

        Page<CdkCodeVO> voPage = new Page<>(cdkPage.getCurrent(), cdkPage.getSize(), cdkPage.getTotal());
        voPage.setRecords(cdkPage.getRecords().stream()
            .map(cdkCode -> toCdkCodeVO(cdkCode, userMap.get(cdkCode.getUsedBy()), adminMap.get(cdkCode.getCreatedBy())))
            .toList());
        return voPage;
    }

    @Override
    public CdkDetailVO getCdkDetail(Long id) {
        CdkCode cdkCode = getExistingCdk(id);
        UserAccount usedUser = cdkCode.getUsedBy() == null ? null : userAccountMapper.selectById(cdkCode.getUsedBy());
        AdminUser createdBy = cdkCode.getCreatedBy() == null ? null : adminUserMapper.selectById(cdkCode.getCreatedBy());
        return toCdkDetailVO(cdkCode, usedUser, createdBy);
    }

    @Override
    public void revokeCdkCode(Long id) {
        throw new UnsupportedOperationException("CDK作废功能尚未实现");
    }

    @Override
    public void batchRevokeCdkCodes(List<Long> ids) {
        throw new UnsupportedOperationException("CDK批量作废功能尚未实现");
    }

    @Override
    public Page<CreditTransactionAdminVO> listCreditTransactions(
        Integer pageNum,
        Integer pageSize,
        Long userId,
        String username,
        String type,
        String source
    ) {
        Page<CreditTransaction> page = new Page<>(pageNum, pageSize);
        LambdaQueryWrapper<CreditTransaction> queryWrapper = new LambdaQueryWrapper<CreditTransaction>()
            .eq(CreditTransaction::getIsDeleted, 0)
            .orderByDesc(CreditTransaction::getCreateTime);

        if (userId != null) {
            queryWrapper.eq(CreditTransaction::getUserId, userId);
        }

        String normalizedUsername = normalize(username);
        if (normalizedUsername != null) {
            List<Long> matchedUserIds = userAccountMapper.selectList(
                new LambdaQueryWrapper<UserAccount>()
                    .select(UserAccount::getId)
                    .eq(UserAccount::getIsDeleted, 0)
                    .like(UserAccount::getUsername, normalizedUsername)
            ).stream().map(UserAccount::getId).toList();
            if (matchedUserIds.isEmpty()) {
                return new Page<>(pageNum, pageSize, 0);
            }
            if (userId != null) {
                if (!matchedUserIds.contains(userId)) {
                    return new Page<>(pageNum, pageSize, 0);
                }
            } else {
                queryWrapper.in(CreditTransaction::getUserId, matchedUserIds);
            }
        }

        String normalizedType = normalize(type);
        if (normalizedType != null) {
            queryWrapper.eq(CreditTransaction::getType, normalizedType);
        }
        String normalizedSource = normalize(source);
        if (normalizedSource != null) {
            queryWrapper.eq(CreditTransaction::getSource, normalizedSource);
        }

        Page<CreditTransaction> transactionPage = creditTransactionMapper.selectPage(page, queryWrapper);
        Map<Long, UserAccount> userMap = loadUserMap(transactionPage.getRecords().stream().map(CreditTransaction::getUserId).toList());
        Map<Long, AdminUser> adminMap = loadAdminMap(transactionPage.getRecords().stream().map(CreditTransaction::getOperatorId).toList());

        Page<CreditTransactionAdminVO> voPage = new Page<>(
            transactionPage.getCurrent(),
            transactionPage.getSize(),
            transactionPage.getTotal()
        );
        voPage.setRecords(transactionPage.getRecords().stream()
            .map(tx -> toCreditTransactionAdminVO(tx, userMap.get(tx.getUserId()), adminMap.get(tx.getOperatorId())))
            .toList());
        return voPage;
    }

    @Override
    public void adjustUserCredit(AdjustCreditDTO dto) {
        throw new UnsupportedOperationException("管理员调整积分功能尚未实现");
    }

    private CdkCode getExistingCdk(Long id) {
        CdkCode cdkCode = cdkCodeMapper.selectOne(
            new LambdaQueryWrapper<CdkCode>()
                .eq(CdkCode::getId, id)
                .eq(CdkCode::getIsDeleted, 0)
                .last("limit 1")
        );
        if (cdkCode == null) {
            throw new BusinessException(ResultCode.NOT_FOUND, "CDK不存在");
        }
        return cdkCode;
    }

    private Map<Long, UserAccount> loadUserMap(List<Long> userIds) {
        List<Long> validIds = userIds.stream().filter(Objects::nonNull).distinct().toList();
        if (validIds.isEmpty()) {
            return Collections.emptyMap();
        }
        return userAccountMapper.selectBatchIds(validIds).stream()
            .filter(Objects::nonNull)
            .collect(Collectors.toMap(UserAccount::getId, user -> user, (left, right) -> left, LinkedHashMap::new));
    }

    private Map<Long, AdminUser> loadAdminMap(List<Long> adminIds) {
        List<Long> validIds = adminIds.stream().filter(Objects::nonNull).distinct().toList();
        if (validIds.isEmpty()) {
            return Collections.emptyMap();
        }
        return adminUserMapper.selectBatchIds(validIds).stream()
            .filter(Objects::nonNull)
            .collect(Collectors.toMap(AdminUser::getId, user -> user, (left, right) -> left, LinkedHashMap::new));
    }

    private CdkCodeVO toCdkCodeVO(CdkCode cdkCode, UserAccount usedUser, AdminUser createdBy) {
        CdkCodeVO vo = new CdkCodeVO();
        vo.setId(cdkCode.getId());
        vo.setCode(maskCdkCode(cdkCode.getCode()));
        vo.setCredits(cdkCode.getCredits());
        vo.setStatus(cdkCode.getStatus());
        vo.setBatchNo(cdkCode.getBatchNo());
        vo.setUsedBy(cdkCode.getUsedBy());
        vo.setUsedUsername(usedUser == null ? null : usedUser.getUsername());
        vo.setUsedTime(cdkCode.getUsedTime());
        vo.setCreatedBy(cdkCode.getCreatedBy());
        vo.setCreatedByName(createdBy == null ? null : createdBy.getUsername());
        vo.setRemark(cdkCode.getRemark());
        vo.setCreateTime(cdkCode.getCreateTime());
        return vo;
    }

    private CdkDetailVO toCdkDetailVO(CdkCode cdkCode, UserAccount usedUser, AdminUser createdBy) {
        CdkDetailVO vo = new CdkDetailVO();
        vo.setId(cdkCode.getId());
        vo.setCode(cdkCode.getCode());
        vo.setCredits(cdkCode.getCredits());
        vo.setStatus(cdkCode.getStatus());
        vo.setBatchNo(cdkCode.getBatchNo());
        vo.setUsedBy(cdkCode.getUsedBy());
        vo.setUsedUsername(usedUser == null ? null : usedUser.getUsername());
        vo.setUsedNickname(usedUser == null ? null : usedUser.getNickname());
        vo.setUsedTime(cdkCode.getUsedTime());
        vo.setCreatedBy(cdkCode.getCreatedBy());
        vo.setCreatedByName(createdBy == null ? null : createdBy.getUsername());
        vo.setRemark(cdkCode.getRemark());
        vo.setCreateTime(cdkCode.getCreateTime());
        return vo;
    }

    private CreditTransactionAdminVO toCreditTransactionAdminVO(
        CreditTransaction transaction,
        UserAccount user,
        AdminUser operator
    ) {
        CreditTransactionAdminVO vo = new CreditTransactionAdminVO();
        vo.setId(transaction.getId());
        vo.setUserId(transaction.getUserId());
        vo.setUsername(user == null ? null : user.getUsername());
        vo.setNickname(user == null ? null : user.getNickname());
        vo.setType(transaction.getType());
        vo.setAmount(transaction.getAmount());
        vo.setBalanceBefore(transaction.getBalanceBefore());
        vo.setBalanceAfter(transaction.getBalanceAfter());
        vo.setSource(transaction.getSource());
        vo.setReferenceId(transaction.getReferenceId());
        vo.setDescription(transaction.getDescription());
        vo.setOperatorId(transaction.getOperatorId());
        vo.setOperatorName(operator == null ? null : operator.getUsername());
        vo.setCreateTime(transaction.getCreateTime());
        return vo;
    }

    private String maskCdkCode(String code) {
        if (StrUtil.isBlank(code) || code.length() < 6) {
            return code;
        }
        return code.substring(0, 5) + "**-****-**" + code.substring(code.length() - 2);
    }

    private String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
