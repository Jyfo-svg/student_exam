package com.exam.service;

import com.exam.entity.SysLog;
import com.exam.repository.SysLogRepository;
import com.exam.security.AuthPrincipal;
import com.exam.util.TimeUtil;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Service
public class AuditService {
    private final SysLogRepository sysLogRepository;

    public AuditService(SysLogRepository sysLogRepository) {
        this.sysLogRepository = sysLogRepository;
    }

    public void log(AuthPrincipal principal, String username, String action, String detail) {
        SysLog log = new SysLog();
        log.setUserId(principal == null ? null : principal.id());
        log.setUsername(principal == null ? username : principal.username());
        log.setAction(action);
        log.setDetail(detail);
        log.setIp(resolveIp());
        log.setCreateTime(TimeUtil.now());
        sysLogRepository.save(log);
    }

    private String resolveIp() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
            HttpServletRequest request = attributes.getRequest();
            String forwarded = request.getHeader("X-Forwarded-For");
            return forwarded == null || forwarded.isBlank()
                    ? request.getRemoteAddr()
                    : forwarded.split(",")[0].trim();
        }
        return null;
    }
}
