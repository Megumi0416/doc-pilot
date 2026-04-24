package com.docpilot.admin.controller;

import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.docpilot.common.R;
import com.docpilot.admin.mapper.AdminApiLogMapper;
import com.docpilot.admin.model.entity.AdminApiLog;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/logs/api")
@RequiredArgsConstructor
@Tag(name = "log-api", description = "API请求日志查询")
public class ApiLogController {

    private final AdminApiLogMapper apiLogMapper;

    @GetMapping
    @Operation(operationId = "listApiLogs", summary = "API日志列表", description = "分页查询API请求日志，关联权限表展示API名称")
    public R<Page<AdminApiLog>> list(
        @RequestParam(value = "pageNum", defaultValue = "1") Integer pageNum,
        @RequestParam(value = "pageSize", defaultValue = "20") Integer pageSize,
        @RequestParam(value = "keyword", required = false) String keyword,
        @RequestParam(value = "method", required = false) String method,
        @RequestParam(value = "startTime", required = false) String startTime,
        @RequestParam(value = "endTime", required = false) String endTime
    ) {
        Page<AdminApiLog> page = new Page<>(pageNum, pageSize);
        return R.ok(apiLogMapper.selectPageWithApiName(page, keyword, method, startTime, endTime));
    }

    @GetMapping("/{id:\\d+}")
    @Operation(operationId = "getApiLogDetail", summary = "API日志详情", description = "获取单条API日志详情")
    public R<AdminApiLog> getDetail(@PathVariable("id") Long id) {
        AdminApiLog log = apiLogMapper.selectByIdWithApiName(id);
        if (log == null) {
            return R.error(404, "日志不存在");
        }
        return R.ok(log);
    }
}
