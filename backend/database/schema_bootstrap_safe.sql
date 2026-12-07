-- SafeLink AI: bootstrap aditivo e idempotente. No elimina ni reemplaza tablas existentes.
-- CREATE TABLE IF NOT EXISTS omite tablas que ya existan; validar luego con verify_schema.sql.

-- ====================================================================
-- SafeLink AI - Plataforma de Prevención de Fraudes Digitales (Costa Rica)
-- Schema SQL en Tercera Forma Normal (3FN) - 17 Tablas
-- ====================================================================

CREATE DATABASE IF NOT EXISTS safe_link CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE safe_link;




-- 1. Tabla de Roles del Sistema
CREATE TABLE IF NOT EXISTS roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Roles base necesarios por el registro y el control de acceso. Agrega solo los que falten.
INSERT IGNORE INTO roles (id, name, description) VALUES
    (1, 'ROLE_ADMIN', 'Administrador del sistema y gobernanza de IA'),
    (2, 'ROLE_SECURITY_ANALYST', 'Analista de ciberseguridad y revisión de amenazas'),
    (3, 'ROLE_USER', 'Usuario final autenticado'),
    (4, 'ROLE_COMMUNITY', 'Usuario invitado o comunitario'),
    (5, 'ROLE_AUDITOR', 'Auditor de cumplimiento Ley 8968 y bitácoras');

-- 2. Tabla de Usuarios
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    role_id INT NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20) NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT,
    INDEX idx_user_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Consentimientos de Privacidad y Términos (Ley 8968 Costa Rica)
CREATE TABLE IF NOT EXISTS user_consents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    policy_version VARCHAR(20) NOT NULL,
    consent_type VARCHAR(50) NOT NULL, -- 'data_processing', 'marketing', 'threat_intel_sharing'
    granted BOOLEAN NOT NULL DEFAULT TRUE,
    ip_address VARCHAR(45) NULL,
    granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_consents_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_consents_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Lista de Tokens Revocados (Logout y rotación JWT)
CREATE TABLE IF NOT EXISTS blacklisted_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    token_jti VARCHAR(255) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_blacklist_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_blacklist_jti (token_jti)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Catálogo de Agentes de IA del Sistema
CREATE TABLE IF NOT EXISTS system_agents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code_name VARCHAR(50) NOT NULL UNIQUE, -- 'mailGuard', 'linkGuard', 'scamGuard', 'visionGuard', 'offerGuard', 'safeAssistant', 'safeCoach', 'threatIntel'
    display_name VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    status ENUM('ACTIVO', 'DEGRADADO', 'MANTENIMIENTO') DEFAULT 'ACTIVO',
    model_version VARCHAR(50) NOT NULL DEFAULT 'gemini-1.5-pro',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Solicitudes de Análisis (Input crudo sanitizado/redactado)
CREATE TABLE IF NOT EXISTS analysis_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL, -- NULL si es consulta anónima pública
    channel ENUM('WEB', 'EXTENSION', 'API', 'MOBILE') DEFAULT 'WEB',
    target_type ENUM('URL', 'EMAIL', 'TEXT_MESSAGE', 'IMAGE_RECEIPT', 'JOB_OFFER', 'CALL_REPORT') NOT NULL,
    redacted_input TEXT NOT NULL,
    client_ip_hash VARCHAR(64) NULL,
    status ENUM('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED') DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_analysis_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_analysis_user (user_id),
    INDEX idx_analysis_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Resultados Consolidados de Análisis
CREATE TABLE IF NOT EXISTS analysis_results (
    id INT AUTO_INCREMENT PRIMARY KEY,
    request_id INT NOT NULL UNIQUE,
    risk_score INT NOT NULL, -- 0 a 100 (0=Seguro, 100=Riesgo Severo)
    verdict ENUM('SEGURO', 'POSIBLE_RIESGO', 'ALTO_RIESGO') NOT NULL,
    summary TEXT NOT NULL,
    recommendations JSON NOT NULL,
    indicators_found JSON NOT NULL,
    cr_context_applied BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_results_request FOREIGN KEY (request_id) REFERENCES analysis_requests(id) ON DELETE CASCADE,
    INDEX idx_results_verdict (verdict)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. Ejecuciones Individuales de Agentes (Trazabilidad y Orquestación Multi-Agente)
CREATE TABLE IF NOT EXISTS agent_executions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    analysis_request_id INT NOT NULL,
    agent_id INT NOT NULL,
    execution_order INT NOT NULL DEFAULT 1,
    status ENUM('SUCCESS', 'FAILED', 'SKIPPED') DEFAULT 'SUCCESS',
    latency_ms INT NOT NULL DEFAULT 0,
    confidence_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    output_findings JSON NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_exec_request FOREIGN KEY (analysis_request_id) REFERENCES analysis_requests(id) ON DELETE CASCADE,
    CONSTRAINT fk_exec_agent FOREIGN KEY (agent_id) REFERENCES system_agents(id) ON DELETE RESTRICT,
    INDEX idx_exec_request (analysis_request_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 9. Indicadores de Compromiso (IoCs de Inteligencia Local e Internacional)
CREATE TABLE IF NOT EXISTS ioc_indicators (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ioc_type ENUM('DOMAIN', 'URL', 'IP', 'PHONE', 'EMAIL', 'HASH', 'SINPE_PHONE') NOT NULL,
    value VARCHAR(255) NOT NULL,
    threat_category VARCHAR(100) NOT NULL, -- e.g., 'Phishing BAC Credomatic', 'Falso Empleo', 'Falso Funcionario Hacienda'
    confidence_level INT DEFAULT 80, -- 0 a 100
    source VARCHAR(100) DEFAULT 'VirusTotal & SafeLink Community',
    times_reported INT DEFAULT 1,
    is_active BOOLEAN DEFAULT TRUE,
    first_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_ioc_value (value),
    INDEX idx_ioc_type (ioc_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 10. Alertas Comunitarias para Costa Rica
CREATE TABLE IF NOT EXISTS community_alerts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    category ENUM('SINPE_MOVIL', 'PHISHING_BANCARIO', 'FALSA_OFERTA', 'ESTAFA_HACIENDA', 'LLAMADA_CARCELARIA') NOT NULL,
    severity ENUM('INFORMATIVA', 'MODERADA', 'CRITICA') DEFAULT 'MODERADA',
    description TEXT NOT NULL,
    recommended_action TEXT NOT NULL,
    target_institutions VARCHAR(255) NULL, -- e.g. 'BAC, Banco Nacional, BCR, Hacienda'
    is_active BOOLEAN DEFAULT TRUE,
    created_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_alerts_author FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_alerts_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 11. Gobernanza y Políticas Éticas de IA
CREATE TABLE IF NOT EXISTS governance_policies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    version VARCHAR(20) NOT NULL UNIQUE,
    title VARCHAR(150) NOT NULL,
    content TEXT NOT NULL,
    ethical_guidelines JSON NOT NULL,
    is_published BOOLEAN DEFAULT FALSE,
    published_at TIMESTAMP NULL,
    created_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_gov_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 12. Base de Conocimiento RAG para Detección Contextual Costarricense
CREATE TABLE IF NOT EXISTS rag_documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    category VARCHAR(80) NOT NULL, -- 'NORMATIVA_CR', 'MODUS_OPERANDI', 'TELEFONOS_OFICIALES', 'BANCA_SEGURA'
    content TEXT NOT NULL,
    metadata JSON NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 13. Reportes de Incidentes Ciudadanos
CREATE TABLE IF NOT EXISTS security_reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    reporter_contact_redacted VARCHAR(150) NULL,
    incident_type VARCHAR(100) NOT NULL,
    scam_evidence TEXT NOT NULL,
    suspect_entity VARCHAR(150) NULL, -- Entidad suplantada o número remitente
    loss_amount_crc DECIMAL(12,2) DEFAULT 0.00,
    status ENUM('RECIBIDO', 'EN_REVISION', 'CONFIRMADO', 'DESCARTADO') DEFAULT 'RECIBIDO',
    assigned_admin_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_reports_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_reports_admin FOREIGN KEY (assigned_admin_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_reports_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 14. Módulos de la Academia SafeLink
CREATE TABLE IF NOT EXISTS academy_modules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    icon VARCHAR(50) DEFAULT 'shield',
    order_index INT NOT NULL DEFAULT 1,
    is_published BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 15. Lecciones y Quizzes de la Academia
CREATE TABLE IF NOT EXISTS academy_lessons (
    id INT AUTO_INCREMENT PRIMARY KEY,
    module_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    content_html TEXT NOT NULL,
    interactive_quiz JSON NOT NULL, -- Preguntas, opciones y explicación
    cr_case_study TEXT NULL, -- Caso real contextualizado a CR
    duration_minutes INT DEFAULT 10,
    order_index INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_lessons_module FOREIGN KEY (module_id) REFERENCES academy_modules(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 16. Progreso del Usuario en la Academia
CREATE TABLE IF NOT EXISTS user_progress (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    lesson_id INT NOT NULL,
    completed BOOLEAN DEFAULT FALSE,
    score INT DEFAULT 0,
    completed_at TIMESTAMP NULL,
    CONSTRAINT fk_progress_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_progress_lesson FOREIGN KEY (lesson_id) REFERENCES academy_lessons(id) ON DELETE CASCADE,
    UNIQUE KEY uq_user_lesson (user_id, lesson_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 17. Registro de Auditoría Inmutable (Seguridad y Trazabilidad)
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id VARCHAR(100) NULL,
    ip_address VARCHAR(45) NULL,
    user_agent VARCHAR(255) NULL,
    details JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_audit_action (action),
    INDEX idx_audit_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
