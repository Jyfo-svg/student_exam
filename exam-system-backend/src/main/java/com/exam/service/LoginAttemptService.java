package com.exam.service;

import com.exam.common.BusinessException;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class LoginAttemptService {
    private static final int MAX_ATTEMPTS = 5;
    private static final long LOCK_MINUTES = 10;
    private final Map<String, Attempt> attempts = new ConcurrentHashMap<>();

    public void check(String key) {
        Attempt attempt = attempts.get(key);
        if (attempt == null) {
            return;
        }
        if (attempt.lockedUntil() != null && attempt.lockedUntil().isAfter(Instant.now())) {
            long seconds = Instant.now().until(attempt.lockedUntil(), ChronoUnit.SECONDS);
            throw new BusinessException(429, "密码错误次数过多，请 " + Math.max(1, seconds / 60 + 1) + " 分钟后重试");
        }
        if (attempt.lockedUntil() != null && attempt.lockedUntil().isBefore(Instant.now())) {
            attempts.remove(key);
        }
    }

    public void failed(String key) {
        Attempt previous = attempts.getOrDefault(key, new Attempt(0, null));
        int count = previous.count() + 1;
        Instant lockedUntil = count >= MAX_ATTEMPTS
                ? Instant.now().plus(LOCK_MINUTES, ChronoUnit.MINUTES)
                : null;
        attempts.put(key, new Attempt(count, lockedUntil));
    }

    public void succeeded(String key) {
        attempts.remove(key);
    }

    private record Attempt(int count, Instant lockedUntil) {
    }
}
