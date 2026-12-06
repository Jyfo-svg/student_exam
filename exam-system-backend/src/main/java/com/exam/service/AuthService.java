package com.exam.service;

import com.exam.common.BusinessException;
import com.exam.dto.AuthDtos;
import com.exam.entity.Student;
import com.exam.entity.SysUser;
import com.exam.repository.StudentRepository;
import com.exam.repository.SysUserRepository;
import com.exam.security.AuthPrincipal;
import com.exam.security.JwtService;
import com.exam.util.TimeUtil;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final SysUserRepository userRepository;
    private final StudentRepository studentRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginAttemptService loginAttemptService;
    private final AuditService auditService;

    public AuthService(SysUserRepository userRepository,
                       StudentRepository studentRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       LoginAttemptService loginAttemptService,
                       AuditService auditService) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.loginAttemptService = loginAttemptService;
        this.auditService = auditService;
    }

    @Transactional
    public AuthDtos.LoginResponse studentLogin(AuthDtos.StudentLoginRequest request) {
        String studentNo = request.studentNo().trim();
        String key = "student:" + studentNo;
        loginAttemptService.check(key);
        Student student = studentRepository.findByStudentNo(studentNo)
                .orElseThrow(() -> {
                    loginAttemptService.failed(key);
                    return new BusinessException(401, "学号或密码错误");
                });
        if (student.getStatus() != 1) {
            throw new BusinessException(403, "该学生账号已被禁用");
        }
        if (!passwordEncoder.matches(request.password(), student.getPassword())) {
            loginAttemptService.failed(key);
            throw new BusinessException(401, "学号或密码错误");
        }
        loginAttemptService.succeeded(key);
        AuthPrincipal principal = new AuthPrincipal(student.getId(), student.getStudentNo(),
                student.getName(), "STUDENT");
        auditService.log(principal, student.getStudentNo(), "STUDENT_LOGIN", "学生登录");
        return loginResponse(principal);
    }

    @Transactional
    public AuthDtos.LoginResponse adminLogin(AuthDtos.AdminLoginRequest request) {
        String username = request.username().trim();
        String key = "admin:" + username;
        loginAttemptService.check(key);
        SysUser user = userRepository.findByUsername(username)
                .orElseThrow(() -> {
                    loginAttemptService.failed(key);
                    return new BusinessException(401, "用户名或密码错误");
                });
        if (user.getStatus() != 1) {
            throw new BusinessException(403, "该管理员账号已被禁用");
        }
        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            loginAttemptService.failed(key);
            throw new BusinessException(401, "用户名或密码错误");
        }
        loginAttemptService.succeeded(key);
        user.setLastLoginTime(TimeUtil.now());
        userRepository.save(user);
        AuthPrincipal principal = new AuthPrincipal(user.getId(), user.getUsername(),
                user.getRealName(), user.getRole());
        auditService.log(principal, user.getUsername(), "ADMIN_LOGIN", "管理员登录");
        return loginResponse(principal);
    }

    private AuthDtos.LoginResponse loginResponse(AuthPrincipal principal) {
        return new AuthDtos.LoginResponse(
                jwtService.createToken(principal),
                principal.username(),
                principal.displayName(),
                principal.role(),
                jwtService.expirationSeconds()
        );
    }
}
