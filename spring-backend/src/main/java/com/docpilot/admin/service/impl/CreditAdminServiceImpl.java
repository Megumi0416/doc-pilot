package com.docpilot.admin.service.impl;

import cn.hutool.core.util.StrUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.docpilot.admin.annotation.OperationLog;
import com.docpilot.admin.mapper.AdminUserMapper;
import com.docpilot.admin.model.dto.AdjustCreditDTO;
import com.docpilot.admin.model.dto.GenerateCdkDTO;
import com.docpilot.admin.model.entity.AdminUser;
import com.docpilot.admin.model.enums.OperationType;
import com.docpilot.admin.model.vo.CdkCodeVO;
import com.docpilot.admin.model.vo.CdkDetailVO;
import com.docpilot.admin.model.vo.CdkGenerateResultVO;
import com.docpilot.admin.model.vo.CreditTransactionAdminVO;
import com.docpilot.admin.service.CreditAdminService;
import com.docpilot.admin.util.SecurityUtils;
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
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CreditAdminServiceImpl implements CreditAdminService {

    private static final String CDK_STATUS_UNUSED = "unused";
    private static final String CDK_STATUS_USED = "used";
    private static final String CDK_STATUS_REVOKED = "revoked";
    private static final String CDK_PREFIX = "DP";
    private static final String CDK_ALLOWED_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    private static final String TX_TYPE_ADJUST = "adjust";
    private static final String TX_TYPE_REFUND = "refund";
    private static final String TX_SOURCE_ADMIN = "admin";
    private static final String TX_SOURCE_CDK = "cdk";
    private static final DateTimeFormatter BATCH_TIME_FORMATTER = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final CdkCodeMapper cdkCodeMapper;
    private final CreditTransactionMapper creditTransactionMapper;
    private final UserCreditMapper userCreditMapper;
    private final UserAccountMapper userAccountMapper;
    private final AdminUserMapper adminUserMapper;

    @Override
    @Transactional(rollbackFor = Exception.class)
    @OperationLog(module = "积分中心", type = OperationType.CREATE, description = "生成CDK")
    public CdkGenerateResultVO generateCdkCodes(GenerateCdkDTO dto) {
        Long adminUserId = requireCurrentAdminUserId();
        String batchNo = buildBatchNo();
        String remark = normalize(dto.getRemark());

        List<String> codes = new ArrayList<>(dto.getCount());
        for (int i = 0; i < dto.getCount(); i++) {
            String code = generateUniqueCdkCode();
            CdkCode cdkCode = new CdkCode();
            cdkCode.setCode(code);
            cdkCode.setCredits(dto.getCredits());
            cdkCode.setStatus(CDK_STATUS_UNUSED);
            cdkCode.setBatchNo(batchNo);
            cdkCode.setCreatedBy(adminUserId);
            cdkCode.setRemark(remark);
            cdkCodeMapper.insert(cdkCode);
            codes.add(code);
        }

        CdkGenerateResultVO vo = new CdkGenerateResultVO();
        vo.setBatchNo(batchNo);
        vo.setCount(dto.getCount());
        vo.setCredits(dto.getCredits());
        vo.setCodes(codes);
        return vo;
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
    @Transactional(rollbackFor = Exception.class)
    @OperationLog(module = "积分中心", type = OperationType.UPDATE, description = "作废CDK")
    public void revokeCdkCode(Long id) {
        revokeSingleCdk(id, requireCurrentAdminUserId());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    @OperationLog(module = "积分中心", type = OperationType.UPDATE, description = "批量作废CDK")
    public void batchRevokeCdkCodes(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "CDK ID列表不能为空");
        }
        Long adminUserId = requireCurrentAdminUserId();
        for (Long id : ids.stream().filter(Objects::nonNull).distinct().toList()) {
            revokeSingleCdk(id, adminUserId);
        }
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
    @Transactional(rollbackFor = Exception.class)
    @OperationLog(module = "积分中心", type = OperationType.UPDATE, description = "调整用户积分")
    public void adjustUserCredit(AdjustCreditDTO dto) {
        Long adminUserId = requireCurrentAdminUserId();
        UserAccount user = userAccountMapper.selectOne(
            new LambdaQueryWrapper<UserAccount>()
                .eq(UserAccount::getId, dto.getUserId())
                .eq(UserAccount::getIsDeleted, 0)
                .last("limit 1")
        );
        if (user == null) {
            throw new BusinessException(ResultCode.NOT_FOUND, "前台用户不存在");
        }
        if (dto.getAmount() == null || dto.getAmount() == 0) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "调整数量不能为0");
        }

        UserCredit userCredit = getOrCreateUserCredit(dto.getUserId());
        BigDecimal beforeBalance = defaultDecimal(userCredit.getBalance());
        BigDecimal amount = BigDecimal.valueOf(dto.getAmount());
        BigDecimal afterBalance = beforeBalance.add(amount);
        if (afterBalance.signum() < 0) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "用户积分余额不足");
        }

        userCredit.setBalance(afterBalance);
        if (amount.signum() > 0) {
            userCredit.setTotalEarned(defaultDecimal(userCredit.getTotalEarned()).add(amount));
        }
        userCreditMapper.updateById(userCredit);

        CreditTransaction transaction = new CreditTransaction();
        transaction.setUserId(dto.getUserId());
        transaction.setType(TX_TYPE_ADJUST);
        transaction.setAmount(amount);
        transaction.setBalanceBefore(beforeBalance);
        transaction.setBalanceAfter(afterBalance);
        transaction.setSource(TX_SOURCE_ADMIN);
        transaction.setDescription(dto.getReason().trim());
        transaction.setOperatorId(adminUserId);
        creditTransactionMapper.insert(transaction);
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

    private Long requireCurrentAdminUserId() {
        Long adminUserId = SecurityUtils.getCurrentUserId();
        if (adminUserId == null) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "未登录");
        }
        return adminUserId;
    }

    private UserCredit findUserCredit(Long userId) {
        return userCreditMapper.selectOne(
            new LambdaQueryWrapper<UserCredit>()
                .eq(UserCredit::getUserId, userId)
                .eq(UserCredit::getIsDeleted, 0)
                .last("limit 1")
        );
    }

    private UserCredit getOrCreateUserCredit(Long userId) {
        UserCredit userCredit = findUserCredit(userId);
        if (userCredit != null) {
            return userCredit;
        }

        UserCredit newUserCredit = new UserCredit();
        newUserCredit.setUserId(userId);
        newUserCredit.setBalance(BigDecimal.ZERO);
        newUserCredit.setTotalEarned(BigDecimal.ZERO);
        newUserCredit.setTotalSpent(BigDecimal.ZERO);
        userCreditMapper.insert(newUserCredit);
        return newUserCredit;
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

    private String buildBatchNo() {
        return "B" + LocalDateTime.now().format(BATCH_TIME_FORMATTER);
    }

    private String generateUniqueCdkCode() {
        for (int i = 0; i < 10; i++) {
            String code = buildRandomCdkCode();
            Long count = cdkCodeMapper.selectCount(
                new LambdaQueryWrapper<CdkCode>()
                    .eq(CdkCode::getCode, code)
                    .eq(CdkCode::getIsDeleted, 0)
            );
            if (count == null || count == 0) {
                return code;
            }
        }
        throw new BusinessException(ResultCode.INTERNAL_SERVER_ERROR, "CDK生成失败，请稍后重试");
    }

    private String buildRandomCdkCode() {
        StringBuilder body = new StringBuilder(12);
        for (int i = 0; i < 12; i++) {
            int index = SECURE_RANDOM.nextInt(CDK_ALLOWED_CHARS.length());
            body.append(CDK_ALLOWED_CHARS.charAt(index));
        }
        return CDK_PREFIX + "-" + body.substring(0, 4) + "-" + body.substring(4, 8) + "-" + body.substring(8, 12);
    }

    private void revokeSingleCdk(Long id, Long adminUserId) {
        CdkCode cdkCode = getExistingCdk(id);
        if (StrUtil.equals(CDK_STATUS_REVOKED, cdkCode.getStatus())) {
            return;
        }
        if (StrUtil.equals(CDK_STATUS_UNUSED, cdkCode.getStatus())) {
            cdkCode.setStatus(CDK_STATUS_REVOKED);
            cdkCodeMapper.updateById(cdkCode);
            return;
        }
        if (!StrUtil.equals(CDK_STATUS_USED, cdkCode.getStatus())) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "CDK状态异常，无法作废");
        }
        if (cdkCode.getUsedBy() == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "已使用CDK缺少使用者信息");
        }

        UserCredit userCredit = getOrCreateUserCredit(cdkCode.getUsedBy());
        BigDecimal beforeBalance = defaultDecimal(userCredit.getBalance());
        BigDecimal deductAmount = beforeBalance.min(BigDecimal.valueOf(defaultLong(cdkCode.getCredits())));
        BigDecimal afterBalance = beforeBalance.subtract(deductAmount);
        userCredit.setBalance(afterBalance);
        userCreditMapper.updateById(userCredit);

        CreditTransaction transaction = new CreditTransaction();
        transaction.setUserId(cdkCode.getUsedBy());
        transaction.setType(TX_TYPE_REFUND);
        transaction.setAmount(deductAmount.negate());
        transaction.setBalanceBefore(beforeBalance);
        transaction.setBalanceAfter(afterBalance);
        transaction.setSource(TX_SOURCE_CDK);
        transaction.setReferenceId(cdkCode.getCode());
        transaction.setDescription("CDK作废扣回");
        transaction.setOperatorId(adminUserId);
        creditTransactionMapper.insert(transaction);

        cdkCode.setStatus(CDK_STATUS_REVOKED);
        cdkCodeMapper.updateById(cdkCode);
    }

    private long defaultLong(Long value) {
        return value == null ? 0L : value;
    }

    private BigDecimal defaultDecimal(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
