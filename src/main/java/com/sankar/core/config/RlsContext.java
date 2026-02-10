package com.sankar.core.config;

/**
 * Thread-local context holder for Row Level Security (RLS).
 * Stores the current user ID that should be used for RLS policies.
 */
public class RlsContext {
    
    private static final ThreadLocal<Long> currentUserId = new ThreadLocal<>();
    
    /**
     * Set the current user ID for RLS policies.
     * @param userId The user ID to set
     */
    public static void setCurrentUserId(Long userId) {
        currentUserId.set(userId);
    }
    
    /**
     * Get the current user ID for RLS policies.
     * @return The current user ID, or null if not set
     */
    public static Long getCurrentUserId() {
        return currentUserId.get();
    }
    
    /**
     * Clear the current user ID.
     * Should be called after request processing is complete.
     */
    public static void clear() {
        currentUserId.remove();
    }
}

