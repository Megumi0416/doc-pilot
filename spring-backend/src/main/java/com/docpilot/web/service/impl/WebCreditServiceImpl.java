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

import java.util.List;

@Service
@RequiredArgsConstructor
public class WebCreditServiceImpl implements WebCreditService {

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
    public ActivateCdkResultVO activateCdk(ActivateCdkDTO activateCdkDTO) {
        throw new UnsupportedOperationException("CDK激活能力尚未实现");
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
        newUserCredit.setBalance(0L);
        newUserCredit.setTotalEarned(0L);
        newUserCredit.setTotalSpent(0L);
        userCreditMapper.insert(newUserCredit);
        return newUserCredit;
    }

    private CreditBalanceVO toBalanceVO(UserCredit userCredit) {
        CreditBalanceVO vo = new CreditBalanceVO();
        if (userCredit == null) {
            vo.setBalance(0L);
            vo.setTotalEarned(0L);
            vo.setTotalSpent(0L);
            return vo;
        }
        vo.setBalance(defaultLong(userCredit.getBalance()));
        vo.setTotalEarned(defaultLong(userCredit.getTotalEarned()));
        vo.setTotalSpent(defaultLong(userCredit.getTotalSpent()));
        return vo;
    }

    private CreditTransactionVO toTransactionVO(CreditTransaction creditTransaction) {
        CreditTransactionVO vo = new CreditTransactionVO();
        BeanUtils.copyProperties(creditTransaction, vo);
        return vo;
    }

    private long defaultLong(Long value) {
        return value == null ? 0L : value;
    }
}
