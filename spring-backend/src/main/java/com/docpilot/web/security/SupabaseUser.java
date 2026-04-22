package com.docpilot.web.security;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SupabaseUser {

    private String sub;

    private String provider;

    private String providerUid;

    private String email;

    private String nickname;

    private String avatarUrl;

    private Map<String, Object> userMetadata;
}
