package com.sankar.core.config;

import org.springframework.beans.BeansException;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;

import javax.sql.DataSource;

/**
 * Wraps the application DataSource so RLS GUCs are applied on checkout.
 * Registered as a static {@code @Bean} so it is in place before Boot creates Hikari.
 * Flyway uses {@code spring.flyway.user} and does not go through this pool.
 */
@Configuration
public class RlsDataSourceConfiguration {

    @Bean
    public static BeanPostProcessor rlsDataSourceBeanPostProcessor() {
        return new RlsDataSourceBeanPostProcessor();
    }

    static final class RlsDataSourceBeanPostProcessor implements BeanPostProcessor, Ordered {

        @Override
        public Object postProcessAfterInitialization(Object bean, String beanName) throws BeansException {
            if (bean instanceof DataSource dataSource && !(bean instanceof RlsAwareDataSource)) {
                if (beanName != null && beanName.toLowerCase().contains("flyway")) {
                    return bean;
                }
                return new RlsAwareDataSource(dataSource);
            }
            return bean;
        }

        @Override
        public int getOrder() {
            return Ordered.HIGHEST_PRECEDENCE;
        }
    }
}
