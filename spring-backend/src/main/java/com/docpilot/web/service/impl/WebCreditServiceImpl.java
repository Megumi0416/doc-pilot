package com.docpilot.web.service.impl;

import cn.hutool.core.util.StrUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.docpilot.common.BusinessException;
import com.docpilot.common.PageResult;
import com.docpilot.common.ResultCode;
import com.docpilot.domain.credit.mapper.CdkCodeMapper;
import com.docpilot.domain.credit.mapper.CreditTransactionMapper;
import com.docpilot.domain.credit.mapper.UserCreditMapper;
import com.docpilot.domain.credit.model.entity.CdkCode;
import com.docpilot.domain.credit.model.entity.CreditTransaction;
import com.docpilot.domain.credit.model.entity.UserCredit;
import com.docpilot.web.model.dto.ActivateCdkDTO;
import com.docpilot.web.model.vo.ActivateCdkResultVO;
import com.docpilot.web.model.vo.CreditBalanceVO;
import com.docpilot.web.model.vo.CreditTransactionVO;
import com.docpilot.web.security.WebSecurityUtils;
import com.docpilot.web.service.WebCreditService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class WebCreditServiceImpl implements WebCreditService {

    private static final String CDK_STATUS_UNUSED = "unused";
    private static final String CDK_STATUS_USED = "used";
    private static final String CDK_STATUS_REVOKED = "revoked";
    private static final String TX_TYPE_RECHARGE = "recharge";
    private static final String TX_SOURCE_CDK = "cdk";
    private static final String CDK_PREFIX = "DP";
    private static final String CDK_ALLOWED_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

    private final UserCreditMapper userCreditMapper;
    private final CreditTransactionMapper creditTransactionMapper;
    private final CdkCodeMapper cdkCodeMapper;

    @Override
    public CreditBalanceVO getCurrentUserBalance() {
        Long userId = requireCurrentUserId();
        UserCredit userCredit = findUserCredit(userId);
        return toBalanceVO(userCredit);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public ActivateCdkResultVO activateCdk(ActivateCdkDTO activateCdkDTO) {
        Long userId = requireCurrentUserId();
        String normalizedCode = normalizeCdkCode(activateCdkDTO.getCode());

        CdkCode cdkCode = cdkCodeMapper.selectOne(
            new LambdaQueryWrapper<CdkCode>()
                .eq(CdkCode::getCode, normalizedCode)
                .eq(CdkCode::getIsDeleted, 0)
                .last("limit 1")
        );
        validateCdkForActivation(cdkCode);

        CdkCode updateTarget = new CdkCode();
        updateTarget.setId(cdkCode.getId());
        updateTarget.setStatus(CDK_STATUS_USED);
        updateTarget.setUsedBy(userId);
        updateTarget.setUsedTime(LocalDateTime.now());
        int updatedRows = cdkCodeMapper.update(
            updateTarget,
            new LambdaQueryWrapper<CdkCode>()
                .eq(CdkCode::getId, cdkCode.getId())
                .eq(CdkCode::getStatus, CDK_STATUS_UNUSED)
                .eq(CdkCode::getIsDeleted, 0)
        );
        if (updatedRows == 0) {
            CdkCode latest = cdkCodeMapper.selectById(cdkCode.getId());
            validateCdkForActivation(latest);
            throw new BusinessException(ResultCode.PARAM_ERROR, "该激活码暂时不可用，请稍后重试");
        }

        UserCredit userCredit = getOrCreateUserCredit(userId);
        BigDecimal beforeBalance = defaultDecimal(userCredit.getBalance());
        BigDecimal credits = BigDecimal.valueOf(defaultLong(cdkCode.getCredits()));
        BigDecimal afterBalance = beforeBalance.add(credits);

        userCredit.setBalance(afterBalance);
        userCredit.setTotalEarned(defaultDecimal(userCredit.getTotalEarned()).add(credits));
        userCreditMapper.updateById(userCredit);

        CreditTransaction creditTransaction = new CreditTransaction();
        creditTransaction.setUserId(userId);
        creditTransaction.setType(TX_TYPE_RECHARGE);
        creditTransaction.setAmount(credits);
        creditTransaction.setBalanceBefore(beforeBalance);
        creditTransaction.setBalanceAfter(afterBalance);
        creditTransaction.setSource(TX_SOURCE_CDK);
        creditTransaction.setReferenceId(normalizedCode);
        creditTransaction.setDescription("CDK充值");
        creditTransactionMapper.insert(creditTransaction);

        return toActivateResultVO(credits, userCredit);
    }

    @Override
    public PageResult<CreditTransactionVO> listMyTransactions(Integer pageNum, Integer pageSize) {
        Long userId = requireCurrentUserId();
        Page<CreditTransaction> page = new Page<>(pageNum, pageSize);
        Page<CreditTransaction> transactionPage = creditTransactionMapper.selectPage(
            page,
            new LambdaQueryWrapper<CreditTransaction>()
                .eq(CreditTransaction::getUserId, userId)
                .eq(CreditTransaction::getIsDeleted, 0)
                .orderByDesc(CreditTransaction::getCreateTime)
        );

        List<CreditTransactionVO> records = transactionPage.getRecords().stream()
            .map(this::toTransactionVO)
            .toList();
        return PageResult.of(transactionPage.getTotal(), records, transactionPage.getCurrent(), transactionPage.getSize());
    }

    private Long requireCurrentUserId() {
        Long userId = WebSecurityUtils.getCurrentUserId();
        if (userId == null) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "未登录");
        }
        return userId;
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

    private CreditBalanceVO toBalanceVO(UserCredit userCredit) {
        CreditBalanceVO vo = new CreditBalanceVO();
        if (userCredit == null) {
            vo.setBalance(BigDecimal.ZERO);
            vo.setTotalEarned(BigDecimal.ZERO);
            vo.setTotalSpent(BigDecimal.ZERO);
            return vo;
        }
        vo.setBalance(defaultDecimal(userCredit.getBalance()));
        vo.setTotalEarned(defaultDecimal(userCredit.getTotalEarned()));
        vo.setTotalSpent(defaultDecimal(userCredit.getTotalSpent()));
        return vo;
    }

    private CreditTransactionVO toTransactionVO(CreditTransaction creditTransaction) {
        CreditTransactionVO vo = new CreditTransactionVO();
        BeanUtils.copyProperties(creditTransaction, vo);
        return vo;
    }

    private ActivateCdkResultVO toActivateResultVO(BigDecimal creditedAmount, UserCredit userCredit) {
        ActivateCdkResultVO vo = new ActivateCdkResultVO();
        vo.setCreditedAmount(creditedAmount == null ? BigDecimal.ZERO : creditedAmount);
        vo.setBalance(defaultDecimal(userCredit.getBalance()));
        vo.setTotalEarned(defaultDecimal(userCredit.getTotalEarned()));
        vo.setTotalSpent(defaultDecimal(userCredit.getTotalSpent()));
        return vo;
    }

    private void validateCdkForActivation(CdkCode cdkCode) {
        if (cdkCode == null) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "无效的激活码");
        }
        if (StrUtil.equals(CDK_STATUS_USED, cdkCode.getStatus())) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "该激活码已被使用");
        }
        if (StrUtil.equals(CDK_STATUS_REVOKED, cdkCode.getStatus())) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "该激活码已失效");
        }
        if (!StrUtil.equals(CDK_STATUS_UNUSED, cdkCode.getStatus())) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "无效的激活码");
        }
    }

    private String normalizeCdkCode(String rawCode) {
        String compactCode = StrUtil.trimToEmpty(rawCode)
            .replace(" ", "")
            .replace("-", "")
            .toUpperCase();
        if (!compactCode.startsWith(CDK_PREFIX) || compactCode.length() != 14) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "无效的激活码");
        }

        String body = compactCode.substring(2);
        for (char c : body.toCharArray()) {
            if (CDK_ALLOWED_CHARS.indexOf(c) < 0) {
                throw new BusinessException(ResultCode.PARAM_ERROR, "无效的激活码");
            }
        }
        return CDK_PREFIX + "-" + body.substring(0, 4) + "-" + body.substring(4, 8) + "-" + body.substring(8, 12);
    }

    private long defaultLong(Long value) {
        return value == null ? 0L : value;
    }

    private BigDecimal defaultDecimal(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }
}
