package com.exam.security;

public record AuthPrincipal(
        Long id,
        String username,
        String displayName,
        String role
) {
    public boolean isSuperAdmin() {
        return "SUPER_ADMIN".equals(role);
    }
}
