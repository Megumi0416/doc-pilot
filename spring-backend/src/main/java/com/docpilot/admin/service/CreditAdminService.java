package com.docpilot.admin.service;

import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.docpilot.admin.model.dto.AdjustCreditDTO;
import com.docpilot.admin.model.dto.GenerateCdkDTO;
import com.docpilot.admin.model.vo.CdkCodeVO;
import com.docpilot.admin.model.vo.CdkDetailVO;
import com.docpilot.admin.model.vo.CdkGenerateResultVO;
import com.docpilot.admin.model.vo.CreditTransactionAdminVO;

import java.util.List;

public interface CreditAdminService {

    CdkGenerateResultVO generateCdkCodes(GenerateCdkDTO dto);

    Page<CdkCodeVO> listCdkCodes(Integer pageNum, Integer pageSize, String keyword, String status, Long credits);

    CdkDetailVO getCdkDetail(Long id);

    void revokeCdkCode(Long id);

    void batchRevokeCdkCodes(List<Long> ids);

    Page<CreditTransactionAdminVO> listCreditTransactions(
        Integer pageNum,
        Integer pageSize,
        Long userId,
        String username,
        String type,
        String source
    );

    void adjustUserCredit(AdjustCreditDTO dto);
}
