package com.docpilot.web.service;

import com.docpilot.common.PageResult;
import com.docpilot.web.model.dto.ActivateCdkDTO;
import com.docpilot.web.model.vo.ActivateCdkResultVO;
import com.docpilot.web.model.vo.CreditBalanceVO;
import com.docpilot.web.model.vo.CreditTransactionVO;

public interface WebCreditService {

    CreditBalanceVO getCurrentUserBalance();

    ActivateCdkResultVO activateCdk(ActivateCdkDTO activateCdkDTO);

    PageResult<CreditTransactionVO> listMyTransactions(Integer pageNum, Integer pageSize);
}
