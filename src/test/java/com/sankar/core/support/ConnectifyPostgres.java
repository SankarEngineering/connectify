package com.sankar.core.support;

import org.springframework.test.context.DynamicPropertyRegistry;
import org.testcontainers.containers.PostgreSQLContainer;

/**
 * Singleton Testcontainers Postgres for HTTP integration tests.
 * Flyway runs as {@code postgres}; the app pool is {@code connectify_app} so FORCE RLS applies.
 */
public final class ConnectifyPostgres {

    public static final PostgreSQLContainer<?> CONTAINER;

    static {
        // Must be set before the first GenericContainer is constructed (Ryuk starts then).
        System.setProperty("ryuk.disabled", "true");
        CONTAINER = new PostgreSQLContainer<>("postgres:16-alpine")
                .withDatabaseName("connectify")
                .withUsername("postgres")
                .withPassword("postgres");
        CONTAINER.start();
    }

    private ConnectifyPostgres() {}

    public static void register(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", CONTAINER::getJdbcUrl);
        registry.add("spring.datasource.username", () -> "connectify_app");
        registry.add("spring.datasource.password", () -> "connectify_app");
        registry.add("spring.datasource.driver-class-name", () -> "org.postgresql.Driver");
        registry.add("spring.flyway.url", CONTAINER::getJdbcUrl);
        registry.add("spring.flyway.user", CONTAINER::getUsername);
        registry.add("spring.flyway.password", CONTAINER::getPassword);
    }
}
