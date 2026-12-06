package com.exam.service;

import com.exam.common.BusinessException;
import com.exam.dto.AdminDtos;
import com.exam.entity.SysUser;
import com.exam.repository.SysUserRepository;
import com.exam.security.AuthPrincipal;
import com.exam.util.TimeUtil;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserAdminService {
    private final SysUserRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    public UserAdminService(SysUserRepository repository,
                            PasswordEncoder passwordEncoder,
                            AuditService auditService) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<AdminDtos.UserView> list(String keyword, String role, Integer status) {
        return repository.findAll().stream()
                .filter(user -> keyword == null || keyword.isBlank()
                        || user.getUsername().toLowerCase().contains(keyword.trim().toLowerCase())
                        || (user.getRealName() != null && user.getRealName().contains(keyword.trim())))
                .filter(user -> role == null || role.isBlank() || role.equals(user.getRole()))
                .filter(user -> status == null || status.equals(user.getStatus()))
                .map(this::toView)
                .toList();
    }

    @Transactional
    public AdminDtos.UserView create(AuthPrincipal principal, AdminDtos.UserCreateRequest request) {
        if (repository.existsByUsername(request.username().trim())) {
            throw new BusinessException("用户名已存在");
        }
        validateRole(request.role());
        SysUser user = new SysUser();
        user.setUsername(request.username().trim());
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRealName(request.realName().trim());
        user.setRole(request.role());
        user.setStatus(1);
        user.setCreateTime(TimeUtil.now());
        user = repository.save(user);
        auditService.log(principal, principal.username(), "USER_CREATE", "创建管理员账号 " + user.getUsername());
        return toView(user);
    }

    @Transactional
    public AdminDtos.UserView update(AuthPrincipal principal, Long id, AdminDtos.UserUpdateRequest request) {
        SysUser user = require(id);
        validateRole(request.role());
        boolean removesSuper = "SUPER_ADMIN".equals(user.getRole())
                && (!"SUPER_ADMIN".equals(request.role()) || request.status() == 0);
        if (removesSuper && repository.countByRoleAndStatus("SUPER_ADMIN", 1) <= 1) {
            throw new BusinessException("系统必须至少保留一个启用的超级管理员");
        }
        if (principal.id().equals(id) && request.status() == 0) {
            throw new BusinessException("不能禁用当前登录账号");
        }
        user.setRealName(request.realName().trim());
        user.setRole(request.role());
        user.setStatus(request.status());
        user = repository.save(user);
        auditService.log(principal, principal.username(), "USER_UPDATE", "更新管理员账号 " + user.getUsername());
        return toView(user);
    }

    @Transactional
    public void resetPassword(AuthPrincipal principal, Long id, String password) {
        SysUser user = require(id);
        user.setPassword(passwordEncoder.encode(password));
        repository.save(user);
        auditService.log(principal, principal.username(), "USER_RESET_PASSWORD", "重置账号 " + user.getUsername() + " 的密码");
    }

    @Transactional
    public void delete(AuthPrincipal principal, Long id) {
        SysUser user = require(id);
        if (principal.id().equals(id)) {
            throw new BusinessException("不能删除当前登录账号");
        }
        if ("SUPER_ADMIN".equals(user.getRole()) && repository.countByRoleAndStatus("SUPER_ADMIN", 1) <= 1) {
            throw new BusinessException("系统必须至少保留一个启用的超级管理员");
        }
        repository.delete(user);
        auditService.log(principal, principal.username(), "USER_DELETE", "删除管理员账号 " + user.getUsername());
    }

    private SysUser require(Long id) {
        return repository.findById(id).orElseThrow(() -> new BusinessException(404, "管理员账号不存在"));
    }

    private void validateRole(String role) {
        if (!"SUPER_ADMIN".equals(role) && !"ADMIN".equals(role)) {
            throw new BusinessException("管理员角色不合法");
        }
    }

    private AdminDtos.UserView toView(SysUser user) {
        return new AdminDtos.UserView(user.getId(), user.getUsername(), user.getRealName(), user.getRole(),
                user.getStatus(), user.getLastLoginTime(), user.getCreateTime());
    }
}
