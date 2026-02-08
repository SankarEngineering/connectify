package com.sankar.core.util;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;

/**
 * Generic JSON utility class for serialization and deserialization.
 * Thread-safe and reusable across the application.
 */
public final class JsonUtils {

    private static final ObjectMapper objectMapper = new ObjectMapper()
            .registerModule(new JavaTimeModule());

    private JsonUtils() {
        // Utility class - prevent instantiation
    }

    /**
     * Deserializes a JSON string to an object of the specified type.
     *
     * @param json  JSON string to parse
     * @param clazz Target class type
     * @param <T>   Type parameter
     * @return Deserialized object, or null if json is null
     * @throws JsonParseException if JSON parsing fails
     */
    public static <T> T fromJson(String json, Class<T> clazz) {
        if (json == null) {
            return null;
        }
        try {
            return objectMapper.readValue(json, clazz);
        } catch (JsonProcessingException e) {
            throw new JsonParseException("Failed to parse JSON to " + clazz.getSimpleName() + ": " + json, e);
        }
    }

    /**
     * Serializes an object to a JSON string.
     *
     * @param object Object to serialize
     * @param <T>    Type parameter
     * @return JSON string representation, or null if object is null
     * @throws JsonParseException if JSON serialization fails
     */
    public static <T> String toJson(T object) {
        if (object == null) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(object);
        } catch (JsonProcessingException e) {
            throw new JsonParseException("Failed to serialize object to JSON: " + object.getClass().getSimpleName(), e);
        }
    }

    /**
     * Returns the shared ObjectMapper instance for advanced use cases.
     *
     * @return ObjectMapper instance
     */
    public static ObjectMapper getObjectMapper() {
        return objectMapper;
    }

    /**
     * Custom runtime exception for JSON parsing errors.
     */
    public static class JsonParseException extends RuntimeException {
        public JsonParseException(String message, Throwable cause) {
            super(message, cause);
        }
    }
}

