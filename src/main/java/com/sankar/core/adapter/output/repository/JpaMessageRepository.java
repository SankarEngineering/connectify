package com.sankar.core.adapter.output.repository;

import com.sankar.core.adapter.output.entity.MessagesEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface JpaMessageRepository extends JpaRepository<MessagesEntity, Long> {


}
