package com.docpilot.admin.controller;

import com.docpilot.common.R;
import com.docpilot.common.ResultCode;
import com.docpilot.admin.mapper.AdminUserMapper;
import com.docpilot.admin.model.dto.AssignRolesDTO;
import com.docpilot.admin.model.dto.SyncUserOverridesDTO;
import com.docpilot.admin.model.entity.AdminRole;
import com.docpilot.admin.model.entity.AdminUser;
import com.docpilot.admin.model.vo.RoleBaseVO;
import com.docpilot.admin.model.vo.UserMenuOverviewVO;
import com.docpilot.admin.model.vo.UserPermissionOverviewVO;
import com.docpilot.admin.service.MenuService;
import com.docpilot.admin.service.RBACService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/admin-users")
@RequiredArgsConstructor
@Tag(name = "admin-users-permission", description = "用户权限管理相关接口")
public class AdminUserPermissionController {

    private final RBACService rbacService;
    private final MenuService menuService;
    private final AdminUserMapper userMapper;

    @GetMapping("/roles")
    @Operation(operationId = "getUserRoles", summary = "获取用户角色", description = "获取用户的角色列表")
    public R<List<RoleBaseVO>> getUserRoles(@RequestParam("userId") Long userId) {
        AdminUser user = userMapper.selectById(userId);
        if (user == null) {
            return R.error(ResultCode.NOT_FOUND, "用户不存在");
        }

        List<AdminRole> roles = rbacService.getUserRoles(userId);
        List<RoleBaseVO> voList = roles.stream()
            .map(role -> {
                RoleBaseVO vo = new RoleBaseVO();
                vo.setId(role.getId());
                vo.setName(role.getName());
                vo.setCode(role.getCode());
                vo.setDescription(role.getDescription());
                vo.setStatus(role.getStatus());
                vo.setSort(role.getSort());
                return vo;
            })
            .toList();

        return R.ok(voList);
    }

    @PostMapping("/roles")
    @Operation(operationId = "syncUserRoles", summary = "同步用户角色", description = "同步用户角色（全量替换，传入的为最终角色列表）")
    public R<Void> assignUserRoles(@RequestBody @Valid AssignRolesDTO dto) {
        AdminUser user = userMapper.selectById(dto.getUserId());
        if (user == null) {
            return R.error(ResultCode.NOT_FOUND, "用户不存在");
        }
        rbacService.syncUserRoles(dto.getUserId(), dto.getRoleIds());
        return R.ok();
    }

    @GetMapping("/menus")
    @Operation(operationId = "getUserMenuOverview", summary = "用户菜单总览", description = "获取用户所有菜单的完整视图（含来源、目录覆盖状态）")
    public R<UserMenuOverviewVO> getUserMenuOverview(@RequestParam("userId") Long userId) {
        AdminUser user = userMapper.selectById(userId);
        if (user == null) {
            return R.error(ResultCode.NOT_FOUND, "用户不存在");
        }
        return R.ok(menuService.getUserMenuOverview(userId));
    }

    @GetMapping("/permissions")
    @Operation(operationId = "getUserPermissions", summary = "用户权限总览", description = "获取用户所有权限的完整视图（含来源、覆盖状态、操作ID）")
    public R<UserPermissionOverviewVO> getUserPermissions(@RequestParam("userId") Long userId) {
        AdminUser user = userMapper.selectById(userId);
        if (user == null) {
            return R.error(ResultCode.NOT_FOUND, "用户不存在");
        }
        UserPermissionOverviewVO overview = rbacService.getUserPermissionOverview(userId);
        return R.ok(overview);
    }

    @PostMapping("/permission-overrides")
    @Operation(operationId = "syncUserOverrides", summary = "同步用户权限覆盖", description = "同步用户权限覆盖（对比差异，批量增删改）")
    public R<Void> syncUserOverrides(@RequestBody @Valid SyncUserOverridesDTO dto) {
        AdminUser user = userMapper.selectById(dto.getUserId());
        if (user == null) {
            return R.error(ResultCode.NOT_FOUND, "用户不存在");
        }
        rbacService.syncUserOverrides(dto.getUserId(), dto);
        return R.ok();
    }

    @PostMapping("/permission-overrides/delete")
    @Operation(operationId = "removeUserPermissionOverride", summary = "删除用户权限覆盖", description = "删除单个权限覆盖")
    public R<Void> removeUserPermissionOverride(
        @RequestParam("userId") Long userId,
        @RequestParam("overrideId") Long overrideId
    ) {
        rbacService.removeUserPermissionOverride(userId, overrideId);
        return R.ok();
    }

    @PostMapping("/permission-overrides/clear")
    @Operation(operationId = "clearUserPermissionOverrides", summary = "清除用户所有权限覆盖", description = "清除用户所有权限覆盖")
    public R<Void> clearUserPermissionOverrides(@RequestParam("userId") Long userId) {
        rbacService.clearUserPermissionOverrides(userId);
        return R.ok();
    }
}
