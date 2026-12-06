package com.exam.repository;

import com.exam.entity.SysUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SysUserRepository extends JpaRepository<SysUser, Long> {
    Optional<SysUser> findByUsername(String username);

    boolean existsByUsername(String username);

    long countByRole(String role);

    long countByRoleAndStatus(String role, Integer status);
}
