package com.sankar.core.config;

import javax.sql.DataSource;
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.Proxy;
import java.sql.Connection;
import java.sql.SQLException;

/**
 * Ensures {@code app.current_user_id} is set on the same pooled connection
 * Hibernate checks out, and cleared when the connection is returned.
 */
public class RlsAwareDataSource extends org.springframework.jdbc.datasource.DelegatingDataSource {

    public RlsAwareDataSource(DataSource target) {
        super(target);
    }

    @Override
    public Connection getConnection() throws SQLException {
        return wrap(super.getConnection());
    }

    @Override
    public Connection getConnection(String username, String password) throws SQLException {
        return wrap(super.getConnection(username, password));
    }

    private Connection wrap(Connection connection) throws SQLException {
        RlsSession.apply(connection);
        InvocationHandler handler = (proxy, method, args) -> {
            if ("close".equals(method.getName()) && (args == null || args.length == 0)) {
                try {
                    RlsSession.clear(connection);
                } catch (SQLException ignored) {
                    // still return the connection to the pool
                }
                return method.invoke(connection, args);
            }
            try {
                return method.invoke(connection, args);
            } catch (java.lang.reflect.InvocationTargetException e) {
                throw e.getCause();
            }
        };
        return (Connection) Proxy.newProxyInstance(
                Connection.class.getClassLoader(),
                new Class<?>[] {Connection.class},
                handler);
    }
}
