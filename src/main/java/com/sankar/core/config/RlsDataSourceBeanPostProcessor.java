package com.sankar.core.config;

import org.springframework.beans.BeansException;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;

/**
 * Wraps the application DataSource so RLS GUCs are applied on checkout.
 * Flyway uses {@code spring.flyway.user} and does not go through this pool.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RlsDataSourceBeanPostProcessor implements BeanPostProcessor, Ordered {

    @Override
    public Object postProcessAfterInitialization(Object bean, String beanName) throws BeansException {
        if (bean instanceof DataSource dataSource && !(bean instanceof RlsAwareDataSource)) {
            return new RlsAwareDataSource(dataSource);
        }
        return bean;
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }
}
