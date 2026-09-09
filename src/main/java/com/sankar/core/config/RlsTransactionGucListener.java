package com.sankar.core.config;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.hibernate.Session;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.event.ContextRefreshedEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.ConfigurableTransactionManager;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionExecution;
import org.springframework.transaction.TransactionExecutionListener;

/**
 * Re-applies RLS GUCs on Hibernate's JDBC connection after a transaction begins.
 */
@Component
public class RlsTransactionGucListener implements TransactionExecutionListener {

    private final ObjectProvider<PlatformTransactionManager> transactionManagers;

    @PersistenceContext
    private EntityManager entityManager;

    public RlsTransactionGucListener(ObjectProvider<PlatformTransactionManager> transactionManagers) {
        this.transactionManagers = transactionManagers;
    }

    @EventListener(ContextRefreshedEvent.class)
    void register() {
        for (PlatformTransactionManager transactionManager : transactionManagers) {
            if (transactionManager instanceof ConfigurableTransactionManager configurable) {
                configurable.addListener(this);
            }
        }
    }

    @Override
    public void afterBegin(TransactionExecution transaction, Throwable beginFailure) {
        if (beginFailure != null) {
            return;
        }
        entityManager.unwrap(Session.class).doWork(RlsSession::apply);
    }
}
