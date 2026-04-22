package com.docpilot.web.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.docpilot.web.model.entity.UserOAuthProvider;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface UserOAuthProviderMapper extends BaseMapper<UserOAuthProvider> {
}
