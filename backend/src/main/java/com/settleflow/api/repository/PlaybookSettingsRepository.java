package com.settleflow.api.repository;

import com.settleflow.api.model.PlaybookSettingsEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlaybookSettingsRepository extends JpaRepository<PlaybookSettingsEntity, Long> {
}
