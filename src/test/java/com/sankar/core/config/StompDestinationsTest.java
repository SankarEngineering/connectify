package com.sankar.core.config;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class StompDestinationsTest {

    @Test
    void parsesChannelTopicsAndAppDestinations() {
        assertThat(StompDestinations.channelIdFromDestination("/topic/channel.42")).isEqualTo(42L);
        assertThat(StompDestinations.channelIdFromDestination("/topic/channel.42.typing")).isEqualTo(42L);
        assertThat(StompDestinations.channelIdFromDestination("/topic/channel.42.read")).isEqualTo(42L);
        assertThat(StompDestinations.channelIdFromDestination("/app/chat.typing.7")).isEqualTo(7L);
        assertThat(StompDestinations.channelIdFromDestination("/app/chat.read.7")).isEqualTo(7L);
        assertThat(StompDestinations.channelIdFromDestination("/topic/other")).isNull();
        assertThat(StompDestinations.isChatSend("/app/chat.send")).isTrue();
        assertThat(StompDestinations.isUserQueue("/user/queue/errors")).isTrue();
    }
}
