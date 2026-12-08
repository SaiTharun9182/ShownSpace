package com.payment.gateway.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.payment.gateway.entity.AuditLog;
import com.payment.gateway.repository.AuditLogRepository;

@Service
public class AuditService {

    private static final Logger logger = LoggerFactory.getLogger(AuditService.class);
    private final AuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper;

    public AuditService(AuditLogRepository auditLogRepository, ObjectMapper objectMapper) {
        this.auditLogRepository = auditLogRepository;
        this.objectMapper = objectMapper;
    }

    public void record(String entityType, String entityId, String action, String actorIdentifier, String actorRole, Object details) {
        try {
            AuditLog log = new AuditLog();
            log.setEntityType(entityType);
            log.setEntityId(entityId);
            log.setAction(action);
            log.setActorIdentifier(actorIdentifier != null ? actorIdentifier : "SYSTEM");
            log.setActorRole(actorRole != null ? actorRole : "SYSTEM");
            if (details != null) {
                log.setDetailsJson(details instanceof String ? (String) details : objectMapper.writeValueAsString(details));
            }
            auditLogRepository.save(log);
        } catch (Exception ex) {
            logger.warn("Failed to record audit log for {} {}: {}", entityType, entityId, ex.getMessage());
        }
    }
}

