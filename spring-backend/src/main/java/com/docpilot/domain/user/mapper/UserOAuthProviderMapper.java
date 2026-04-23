package com.docpilot.domain.user.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.docpilot.domain.user.model.entity.UserOAuthProvider;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Options;
import org.apache.ibatis.annotations.Update;

@Mapper
public interface UserOAuthProviderMapper extends BaseMapper<UserOAuthProvider> {

    @Insert("""
        INSERT INTO user_oauth_provider
        (user_id, provider, provider_uid, email, nickname, avatar_url, raw_user_meta, create_time, update_time)
        VALUES
        (#{userId}, #{provider}, #{providerUid}, #{email}, #{nickname}, #{avatarUrl}, CAST(#{rawUserMeta} AS jsonb), #{createTime}, #{updateTime})
        """)
    @Options(useGeneratedKeys = true, keyProperty = "id")
    int insertOAuthProvider(UserOAuthProvider entity);

    @Update("""
        UPDATE user_oauth_provider
        SET user_id = #{userId},
            provider = #{provider},
            provider_uid = #{providerUid},
            email = #{email},
            nickname = #{nickname},
            avatar_url = #{avatarUrl},
            raw_user_meta = CAST(#{rawUserMeta} AS jsonb),
            update_time = #{updateTime}
        WHERE id = #{id} AND is_deleted = 0
        """)
    int updateOAuthBinding(UserOAuthProvider entity);
}
