package com.sankar.core.config;

/**
 * Thread-local context for PostgreSQL Row Level Security.
 * HTTP requests set the user id; scheduled workers set {@link #runAsSystem()}.
 */
public final class RlsContext {

    private static final ThreadLocal<Long> CURRENT_USER_ID = new ThreadLocal<>();
    private static final ThreadLocal<Boolean> SYSTEM = new ThreadLocal<>();

    private RlsContext() {}

    public static void setCurrentUserId(Long userId) {
        CURRENT_USER_ID.set(userId);
    }

    public static Long getCurrentUserId() {
        return CURRENT_USER_ID.get();
    }

    /**
     * Queue processors and other trusted jobs. Policies allow {@code app.system=true}.
     */
    public static void runAsSystem() {
        SYSTEM.set(Boolean.TRUE);
    }

    public static boolean isSystem() {
        return Boolean.TRUE.equals(SYSTEM.get());
    }

    public static void clear() {
        CURRENT_USER_ID.remove();
        SYSTEM.remove();
    }
}
