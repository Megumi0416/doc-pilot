package com.docpilot.domain.credit.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.docpilot.domain.credit.model.entity.UserCredit;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface UserCreditMapper extends BaseMapper<UserCredit> {

    @Select("""
        SELECT id, user_id, balance, total_earned, total_spent, is_deleted, create_time, update_time
        FROM user_credit
        WHERE user_id = #{userId}
          AND is_deleted = 0
        LIMIT 1
        FOR UPDATE
        """)
    UserCredit selectByUserIdForUpdate(@Param("userId") Long userId);
}
