package com.docpilot.admin.controller;

import com.docpilot.admin.model.dto.AdjustCreditDTO;
import com.docpilot.admin.service.CreditAdminService;
import com.docpilot.common.R;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/credit-center/users")
@RequiredArgsConstructor
@Tag(name = "credit-users", description = "用户积分管理接口")
public class CreditUserController {

    private final CreditAdminService creditAdminService;

    @PostMapping("/adjust")
    @Operation(operationId = "adjustUserCredit", summary = "管理员手动调整用户积分")
    public R<Void> adjustUserCredit(@RequestBody @Valid AdjustCreditDTO dto) {
        creditAdminService.adjustUserCredit(dto);
        return R.ok();
    }
}
