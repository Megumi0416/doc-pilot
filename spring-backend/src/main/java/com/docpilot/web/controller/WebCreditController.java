package com.docpilot.web.controller;

import com.docpilot.common.PageResult;
import com.docpilot.common.R;
import com.docpilot.web.model.dto.ActivateCdkDTO;
import com.docpilot.web.model.vo.ActivateCdkResultVO;
import com.docpilot.web.model.vo.CreditBalanceVO;
import com.docpilot.web.model.vo.CreditTransactionVO;
import com.docpilot.web.service.WebCreditService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/credits")
@RequiredArgsConstructor
@Tag(name = "web-credit", description = "前台积分接口")
public class WebCreditController {

    private final WebCreditService webCreditService;

    @GetMapping("/balance")
    @Operation(operationId = "getCreditBalance", summary = "获取当前用户积分余额")
    public R<CreditBalanceVO> getCreditBalance() {
        return R.ok(webCreditService.getCurrentUserBalance());
    }

    @PostMapping("/activate")
    @Operation(operationId = "activateCdk", summary = "激活CDK充值积分")
    public R<ActivateCdkResultVO> activateCdk(@RequestBody @Valid ActivateCdkDTO activateCdkDTO) {
        ActivateCdkResultVO resultVO = webCreditService.activateCdk(activateCdkDTO);
        return R.ok("激活成功，已充值" + resultVO.getCreditedAmount() + "积分", resultVO);
    }

    @GetMapping("/transactions")
    @Operation(operationId = "listMyTransactions", summary = "查询当前用户积分流水")
    public R<PageResult<CreditTransactionVO>> listMyTransactions(
        @RequestParam(value = "pageNum", defaultValue = "1") Integer pageNum,
        @RequestParam(value = "pageSize", defaultValue = "10") Integer pageSize
    ) {
        return R.ok(webCreditService.listMyTransactions(pageNum, pageSize));
    }
}
