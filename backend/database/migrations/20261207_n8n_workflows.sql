-- Migración aditiva para automatizaciones n8n, notificaciones y solicitudes de baja Ley 8968
USE safe_link;

CREATE TABLE IF NOT EXISTS workflow_executions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    workflow_name VARCHAR(100) NOT NULL,
    event_id VARCHAR(120) NOT NULL UNIQUE,
    status ENUM('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'RETRYING') DEFAULT 'PENDING',
    attempts INT NOT NULL DEFAULT 1,
    entity_type VARCHAR(50) NULL,
    entity_id VARCHAR(100) NULL,
    error_code VARCHAR(80) NULL,
    error_message VARCHAR(255) NULL,
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    finished_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_wf_name (workflow_name),
    INDEX idx_wf_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL DEFAULT 'INFO',
    severity VARCHAR(30) NOT NULL DEFAULT 'INFORMATIVA',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    event_id VARCHAR(120) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notif_user (user_id),
    INDEX idx_notif_read (is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS data_deletion_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    event_id VARCHAR(120) NOT NULL UNIQUE,
    status ENUM(
        'PENDIENTE', 'IDENTIDAD_POR_VERIFICAR', 'IDENTIDAD_VERIFICADA',
        'EN_REVISION', 'APROBADA', 'PROCESANDO', 'COMPLETADA',
        'RECHAZADA', 'CANCELADA', 'ERROR'
    ) DEFAULT 'COMPLETADA',
    reason VARCHAR(255) NULL,
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP NULL,
    CONSTRAINT fk_delreq_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_delreq_user (user_id),
    INDEX idx_delreq_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
