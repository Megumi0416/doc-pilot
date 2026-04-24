package com.docpilot.admin.controller;

import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.docpilot.admin.model.vo.CreditTransactionAdminVO;
import com.docpilot.admin.service.CreditAdminService;
import com.docpilot.common.R;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/credit-center/transactions")
@RequiredArgsConstructor
@Tag(name = "credit-transactions", description = "积分流水管理接口")
public class CreditTransactionController {

    private final CreditAdminService creditAdminService;

    @GetMapping("/list")
    @Operation(operationId = "listCreditTransactions", summary = "积分流水列表")
    public R<Page<CreditTransactionAdminVO>> listCreditTransactions(
        @RequestParam(value = "pageNum", defaultValue = "1") Integer pageNum,
        @RequestParam(value = "pageSize", defaultValue = "10") Integer pageSize,
        @RequestParam(value = "userId", required = false) Long userId,
        @RequestParam(value = "username", required = false) String username,
        @RequestParam(value = "type", required = false) String type,
        @RequestParam(value = "source", required = false) String source
    ) {
        return R.ok(creditAdminService.listCreditTransactions(pageNum, pageSize, userId, username, type, source));
    }
}
