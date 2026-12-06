package com.settleflow.api.repository;

import com.settleflow.api.model.InvoiceEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InvoiceRepository extends JpaRepository<InvoiceEntity, String> {
    List<InvoiceEntity> findAllByOrderByCreatedOrderDesc();
}
