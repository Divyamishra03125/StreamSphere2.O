package com.streamsphere.security;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.User;

import java.util.Collection;

public class TokenVersionedUser extends User {
    private final int tokenVersion;

    public TokenVersionedUser(
            String username,
            String password,
            boolean enabled,
            int tokenVersion,
            Collection<? extends GrantedAuthority> authorities
    ) {
        super(username, password, enabled, true, true, true, authorities);
        this.tokenVersion = tokenVersion;
    }

    public int getTokenVersion() {
        return tokenVersion;
    }
}
