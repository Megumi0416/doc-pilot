package com.docpilot.admin.controller;

import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.docpilot.admin.model.dto.GenerateCdkDTO;
import com.docpilot.admin.model.vo.CdkCodeVO;
import com.docpilot.admin.model.vo.CdkDetailVO;
import com.docpilot.admin.model.vo.CdkGenerateResultVO;
import com.docpilot.admin.service.CreditAdminService;
import com.docpilot.common.R;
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

import java.util.List;

@RestController
@RequestMapping("/api/admin/credit-center/cdk")
@RequiredArgsConstructor
@Tag(name = "credit-cdk", description = "CDK管理接口")
public class CreditCdkController {

    private final CreditAdminService creditAdminService;

    @PostMapping("/generate")
    @Operation(operationId = "generateCdkCodes", summary = "批量生成CDK")
    public R<CdkGenerateResultVO> generateCdkCodes(@RequestBody @Valid GenerateCdkDTO dto) {
        return R.ok(creditAdminService.generateCdkCodes(dto));
    }

    @GetMapping("/list")
    @Operation(operationId = "listCdkCodes", summary = "CDK列表")
    public R<Page<CdkCodeVO>> listCdkCodes(
        @RequestParam(value = "pageNum", defaultValue = "1") Integer pageNum,
        @RequestParam(value = "pageSize", defaultValue = "10") Integer pageSize,
        @RequestParam(value = "keyword", required = false) String keyword,
        @RequestParam(value = "status", required = false) String status,
        @RequestParam(value = "credits", required = false) Long credits
    ) {
        return R.ok(creditAdminService.listCdkCodes(pageNum, pageSize, keyword, status, credits));
    }

    @GetMapping("/detail")
    @Operation(operationId = "getCdkDetail", summary = "CDK详情")
    public R<CdkDetailVO> getCdkDetail(@RequestParam("id") Long id) {
        return R.ok(creditAdminService.getCdkDetail(id));
    }

    @PostMapping("/revoke")
    @Operation(operationId = "revokeCdkCode", summary = "作废单个CDK")
    public R<Void> revokeCdkCode(@RequestParam("id") Long id) {
        creditAdminService.revokeCdkCode(id);
        return R.ok();
    }

    @PostMapping("/batch-revoke")
    @Operation(operationId = "batchRevokeCdkCodes", summary = "批量作废CDK")
    public R<Void> batchRevokeCdkCodes(@RequestBody List<Long> ids) {
        creditAdminService.batchRevokeCdkCodes(ids);
        return R.ok();
    }
}
