package com.sankar.core.config;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parses channel ids from STOMP destinations used by the chat broker.
 */
public final class StompDestinations {

    private static final Pattern CHANNEL_TOPIC = Pattern.compile(
            "^/topic/channel\\.(\\d+)(?:\\.(?:typing|read))?$");
    private static final Pattern APP_CHANNEL = Pattern.compile(
            "^/app/chat\\.(?:typing|read)\\.(\\d+)$");

    private StompDestinations() {}

    public static Long channelIdFromDestination(String destination) {
        if (destination == null || destination.isBlank()) {
            return null;
        }
        Matcher topic = CHANNEL_TOPIC.matcher(destination);
        if (topic.matches()) {
            return Long.parseLong(topic.group(1));
        }
        Matcher app = APP_CHANNEL.matcher(destination);
        if (app.matches()) {
            return Long.parseLong(app.group(1));
        }
        return null;
    }

    public static boolean isUserQueue(String destination) {
        return destination != null && (destination.startsWith("/user/") || destination.startsWith("/queue/"));
    }

    public static boolean isPresence(String destination) {
        return "/app/presence.heartbeat".equals(destination);
    }

    public static boolean isChatSend(String destination) {
        return "/app/chat.send".equals(destination);
    }
}
