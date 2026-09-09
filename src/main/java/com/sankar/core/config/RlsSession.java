package com.sankar.core.config;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;

/**
 * Applies RLS session GUCs on a live JDBC connection (the one Hibernate uses).
 */
public final class RlsSession {

    private RlsSession() {}

    public static void apply(Connection connection) throws SQLException {
        setConfig(connection, "app.current_user_id",
                RlsContext.getCurrentUserId() == null ? "" : RlsContext.getCurrentUserId().toString());
        setConfig(connection, "app.system", RlsContext.isSystem() ? "true" : "");
    }

    public static void clear(Connection connection) throws SQLException {
        setConfig(connection, "app.current_user_id", "");
        setConfig(connection, "app.system", "");
    }

    private static void setConfig(Connection connection, String name, String value) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement("SELECT set_config(?, ?, false)")) {
            statement.setString(1, name);
            statement.setString(2, value == null ? "" : value);
            statement.execute();
        }
    }
}
