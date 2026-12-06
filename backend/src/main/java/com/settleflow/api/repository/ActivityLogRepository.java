package com.settleflow.api.repository;

import com.settleflow.api.model.ActivityLogEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ActivityLogRepository extends JpaRepository<ActivityLogEntity, String> {
    List<ActivityLogEntity> findTop15ByOrderByCreatedAtDesc();
}
