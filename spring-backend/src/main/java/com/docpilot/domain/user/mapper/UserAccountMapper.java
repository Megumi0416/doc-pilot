package com.docpilot.domain.user.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.docpilot.domain.user.model.entity.UserAccount;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface UserAccountMapper extends BaseMapper<UserAccount> {
}
