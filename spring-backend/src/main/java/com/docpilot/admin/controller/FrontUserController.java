package com.docpilot.admin.controller;

import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.docpilot.admin.model.dto.CreateFrontUserDTO;
import com.docpilot.admin.model.dto.ResetFrontUserPasswordDTO;
import com.docpilot.admin.model.dto.UpdateFrontUserDTO;
import com.docpilot.admin.model.dto.UpdateFrontUserStatusDTO;
import com.docpilot.admin.model.vo.FrontUserDetailVO;
import com.docpilot.admin.model.vo.FrontUserOAuthBindingVO;
import com.docpilot.admin.model.vo.FrontUserVO;
import com.docpilot.admin.service.FrontUserAdminService;
import com.docpilot.common.R;
import com.docpilot.common.ResultCode;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/front-users")
@RequiredArgsConstructor
@Tag(name = "front-users", description = "前台用户管理相关接口")
public class FrontUserController {

    private final FrontUserAdminService frontUserAdminService;

    @GetMapping
    @Operation(operationId = "listFrontUsers", summary = "前台用户列表", description = "分页获取前台用户列表")
    public R<Page<FrontUserVO>> listFrontUsers(
        @RequestParam(value = "pageNum", defaultValue = "1") Integer pageNum,
        @RequestParam(value = "pageSize", defaultValue = "10") Integer pageSize,
        @RequestParam(value = "keyword", required = false) String keyword,
        @RequestParam(value = "status", required = false) Integer status,
        @RequestParam(value = "provider", required = false) String provider
    ) {
        return R.ok(frontUserAdminService.listFrontUsers(pageNum, pageSize, keyword, status, provider));
    }

    @GetMapping("/{id:\\d+}")
    @Operation(operationId = "getFrontUserDetail", summary = "前台用户详情", description = "获取前台用户详情和第三方绑定")
    public R<FrontUserDetailVO> getFrontUserDetail(@PathVariable("id") Long id) {
        return R.ok(frontUserAdminService.getFrontUserDetail(id));
    }

    @GetMapping("/{id:\\d+}/oauth-bindings")
    @Operation(operationId = "listFrontUserOAuthBindings", summary = "前台用户第三方绑定", description = "获取前台用户第三方绑定列表")
    public R<List<FrontUserOAuthBindingVO>> listOAuthBindings(@PathVariable("id") Long id) {
        return R.ok(frontUserAdminService.listOAuthBindings(id));
    }

    @PostMapping
    @Operation(operationId = "createFrontUser", summary = "创建前台用户", description = "后台创建前台用户")
    public R<FrontUserVO> createFrontUser(@RequestBody @Valid CreateFrontUserDTO dto) {
        return R.ok(frontUserAdminService.createFrontUser(dto));
    }

    @PutMapping("/{id:\\d+}")
    @Operation(operationId = "updateFrontUser", summary = "更新前台用户", description = "更新前台用户资料")
    public R<FrontUserVO> updateFrontUser(@PathVariable("id") Long id, @RequestBody @Valid UpdateFrontUserDTO dto) {
        return R.ok(frontUserAdminService.updateFrontUser(id, dto));
    }

    @PatchMapping("/{id:\\d+}/status")
    @Operation(operationId = "updateFrontUserStatus", summary = "更新前台用户状态", description = "启用或禁用前台用户")
    public R<Void> updateFrontUserStatus(@PathVariable("id") Long id, @RequestBody @Valid UpdateFrontUserStatusDTO dto) {
        frontUserAdminService.updateFrontUserStatus(id, dto);
        return R.ok();
    }

    @PatchMapping("/{id:\\d+}/password")
    @Operation(operationId = "resetFrontUserPassword", summary = "重置前台用户密码", description = "后台重置前台用户密码")
    public R<Void> resetFrontUserPassword(@PathVariable("id") Long id, @RequestBody @Valid ResetFrontUserPasswordDTO dto) {
        frontUserAdminService.resetFrontUserPassword(id, dto);
        return R.ok();
    }

    @DeleteMapping("/{id:\\d+}")
    @Operation(operationId = "deleteFrontUser", summary = "删除前台用户", description = "删除单个前台用户")
    public R<Void> deleteFrontUser(@PathVariable("id") Long id) {
        frontUserAdminService.deleteFrontUser(id);
        return R.ok();
    }

    @DeleteMapping
    @Operation(operationId = "deleteFrontUsersBatch", summary = "批量删除前台用户", description = "批量删除前台用户")
    public R<Void> deleteFrontUsersBatch(@RequestParam("ids") List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return R.error(ResultCode.PARAM_ERROR, "用户ID列表不能为空");
        }
        frontUserAdminService.deleteFrontUsers(ids);
        return R.ok();
    }
}
