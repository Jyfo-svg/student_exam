package com.exam.util;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Map;

public final class JsonUtil {
    private static final ObjectMapper MAPPER = new ObjectMapper();

    private JsonUtil() {
    }

    public static String write(Object value) {
        try {
            return MAPPER.writeValueAsString(value);
        } catch (Exception exception) {
            throw new IllegalStateException("JSON 序列化失败", exception);
        }
    }

    public static List<String> readStringList(String value) {
        if (value == null || value.isBlank()) {
            return List.of();
        }
        try {
            return MAPPER.readValue(value, new TypeReference<>() {
            });
        } catch (Exception exception) {
            throw new IllegalStateException("JSON 数据格式错误", exception);
        }
    }

    public static List<Long> readLongList(String value) {
        if (value == null || value.isBlank()) {
            return List.of();
        }
        try {
            return MAPPER.readValue(value, new TypeReference<>() {
            });
        } catch (Exception exception) {
            throw new IllegalStateException("JSON 数据格式错误", exception);
        }
    }

    public static <T> List<T> readList(String value, Class<T> type) {
        if (value == null || value.isBlank()) {
            return List.of();
        }
        try {
            return MAPPER.readValue(value, MAPPER.getTypeFactory().constructCollectionType(List.class, type));
        } catch (Exception exception) {
            throw new IllegalStateException("JSON 数据格式错误", exception);
        }
    }

    public static Map<String, List<String>> readStringListMap(String value) {
        if (value == null || value.isBlank()) {
            return Map.of();
        }
        try {
            return MAPPER.readValue(value, new TypeReference<>() {
            });
        } catch (Exception exception) {
            throw new IllegalStateException("JSON 数据格式错误", exception);
        }
    }
}
