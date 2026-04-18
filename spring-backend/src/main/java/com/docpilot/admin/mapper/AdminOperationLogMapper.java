package com.docpilot.admin.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.docpilot.admin.model.entity.AdminOperationLog;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface AdminOperationLogMapper extends BaseMapper<AdminOperationLog> {
}
