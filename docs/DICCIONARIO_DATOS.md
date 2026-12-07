# Diccionario de datos — SafeLink AI

Generado a partir de `backend/database/schema.sql` (17 tablas, MySQL 8 / InnoDB, utf8mb4). Si cambia el esquema, regenere este archivo.

**Convenciones:** PK = clave primaria; FK = clave foránea (con su acción ON DELETE). Las columnas `created_at` y `updated_at` son marcas de tiempo.

## roles

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | INT AUTO_INCREMENT PRIMARY KEY |  |
| name | VARCHAR(50) NOT NULL UNIQUE |  |
| description | VARCHAR(255) NOT NULL |  |
| created_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP |  |

## users

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | INT AUTO_INCREMENT PRIMARY KEY |  |
| role_id | INT NOT NULL | **FK → roles.id (ON DELETE RESTRICT)** |
| full_name | VARCHAR(150) NOT NULL |  |
| email | VARCHAR(180) NOT NULL UNIQUE |  |
| password_hash | VARCHAR(255) NOT NULL |  |
| phone_number | VARCHAR(20) NULL |  |
| is_active | BOOLEAN DEFAULT TRUE |  |
| created_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP |  |
| updated_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP |  |

## user_consents

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | INT AUTO_INCREMENT PRIMARY KEY |  |
| user_id | INT NOT NULL | **FK → users.id (ON DELETE CASCADE)** |
| policy_version | VARCHAR(20) NOT NULL |  |
| consent_type | VARCHAR(50) NOT NULL, | 'data_processing', 'marketing', 'threat_intel_sharing' |
| granted | BOOLEAN NOT NULL DEFAULT TRUE |  |
| ip_address | VARCHAR(45) NULL |  |
| granted_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP |  |

## blacklisted_tokens

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | INT AUTO_INCREMENT PRIMARY KEY |  |
| token_jti | VARCHAR(255) NOT NULL UNIQUE |  |
| user_id | INT NOT NULL | **FK → users.id (ON DELETE CASCADE)** |
| expires_at | TIMESTAMP NOT NULL |  |
| created_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP |  |

## system_agents

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | INT AUTO_INCREMENT PRIMARY KEY |  |
| code_name | VARCHAR(50) NOT NULL UNIQUE, | 'mailGuard', 'linkGuard', 'scamGuard', 'visionGuard', 'offerGuard', 'safeAssistant', 'safeCoach', 'threatIntel' |
| display_name | VARCHAR(100) NOT NULL |  |
| description | TEXT NOT NULL |  |
| status | ENUM('ACTIVO', 'DEGRADADO', 'MANTENIMIENTO') DEFAULT 'ACTIVO' |  |
| model_version | VARCHAR(50) NOT NULL DEFAULT 'gemini-1.5-pro' |  |
| created_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP |  |

## analysis_requests

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | INT AUTO_INCREMENT PRIMARY KEY |  |
| user_id | INT NULL, | NULL si es consulta anónima pública **FK → users.id (ON DELETE SET NULL)** |
| channel | ENUM('WEB', 'EXTENSION', 'API', 'MOBILE') DEFAULT 'WEB' |  |
| target_type | ENUM('URL', 'EMAIL', 'TEXT_MESSAGE', 'IMAGE_RECEIPT', 'JOB_OFFER', 'CALL_REPORT') NOT NULL |  |
| redacted_input | TEXT NOT NULL |  |
| client_ip_hash | VARCHAR(64) NULL |  |
| status | ENUM('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED') DEFAULT 'PENDING' |  |
| created_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP |  |

## analysis_results

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | INT AUTO_INCREMENT PRIMARY KEY |  |
| request_id | INT NOT NULL UNIQUE | **FK → analysis_requests.id (ON DELETE CASCADE)** |
| risk_score | INT NOT NULL, | 0 a 100 (0=Seguro, 100=Riesgo Severo) |
| verdict | ENUM('SEGURO', 'POSIBLE_RIESGO', 'ALTO_RIESGO') NOT NULL |  |
| summary | TEXT NOT NULL |  |
| recommendations | JSON NOT NULL |  |
| indicators_found | JSON NOT NULL |  |
| cr_context_applied | BOOLEAN DEFAULT TRUE |  |
| created_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP |  |

## agent_executions

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | INT AUTO_INCREMENT PRIMARY KEY |  |
| analysis_request_id | INT NOT NULL | **FK → analysis_requests.id (ON DELETE CASCADE)** |
| agent_id | INT NOT NULL | **FK → system_agents.id (ON DELETE RESTRICT)** |
| execution_order | INT NOT NULL DEFAULT 1 |  |
| status | ENUM('SUCCESS', 'FAILED', 'SKIPPED') DEFAULT 'SUCCESS' |  |
| latency_ms | INT NOT NULL DEFAULT 0 |  |
| confidence_score | DECIMAL(5,2) NOT NULL DEFAULT 0.00 |  |
| output_findings | JSON NOT NULL |  |
| created_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP |  |

## ioc_indicators

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | INT AUTO_INCREMENT PRIMARY KEY |  |
| ioc_type | ENUM('DOMAIN', 'URL', 'IP', 'PHONE', 'EMAIL', 'HASH', 'SINPE_PHONE') NOT NULL |  |
| value | VARCHAR(255) NOT NULL |  |
| threat_category | VARCHAR(100) NOT NULL, | e.g., 'Phishing BAC Credomatic', 'Falso Empleo', 'Falso Funcionario Hacienda' |
| confidence_level | INT DEFAULT 80, | 0 a 100 |
| source | VARCHAR(100) DEFAULT 'VirusTotal & SafeLink Community' |  |
| times_reported | INT DEFAULT 1 |  |
| is_active | BOOLEAN DEFAULT TRUE |  |
| first_seen | TIMESTAMP DEFAULT CURRENT_TIMESTAMP |  |
| last_seen | TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP |  |

## community_alerts

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | INT AUTO_INCREMENT PRIMARY KEY |  |
| title | VARCHAR(200) NOT NULL |  |
| category | ENUM('SINPE_MOVIL', 'PHISHING_BANCARIO', 'FALSA_OFERTA', 'ESTAFA_HACIENDA', 'LLAMADA_CARCELARIA') NOT NULL |  |
| severity | ENUM('INFORMATIVA', 'MODERADA', 'CRITICA') DEFAULT 'MODERADA' |  |
| description | TEXT NOT NULL |  |
| recommended_action | TEXT NOT NULL |  |
| target_institutions | VARCHAR(255) NULL, | e.g. 'BAC, Banco Nacional, BCR, Hacienda' |
| is_active | BOOLEAN DEFAULT TRUE |  |
| created_by | INT NULL | **FK → users.id (ON DELETE SET NULL)** |
| created_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP |  |

## governance_policies

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | INT AUTO_INCREMENT PRIMARY KEY |  |
| version | VARCHAR(20) NOT NULL UNIQUE |  |
| title | VARCHAR(150) NOT NULL |  |
| content | TEXT NOT NULL |  |
| ethical_guidelines | JSON NOT NULL |  |
| is_published | BOOLEAN DEFAULT FALSE |  |
| published_at | TIMESTAMP NULL |  |
| created_by | INT NULL | **FK → users.id (ON DELETE SET NULL)** |
| created_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP |  |

## rag_documents

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | INT AUTO_INCREMENT PRIMARY KEY |  |
| title | VARCHAR(200) NOT NULL |  |
| category | VARCHAR(80) NOT NULL, | 'NORMATIVA_CR', 'MODUS_OPERANDI', 'TELEFONOS_OFICIALES', 'BANCA_SEGURA' |
| content | TEXT NOT NULL |  |
| metadata | JSON NULL |  |
| is_active | BOOLEAN DEFAULT TRUE |  |
| created_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP |  |

## security_reports

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | INT AUTO_INCREMENT PRIMARY KEY |  |
| user_id | INT NULL | **FK → users.id (ON DELETE SET NULL)** |
| reporter_contact_redacted | VARCHAR(150) NULL |  |
| incident_type | VARCHAR(100) NOT NULL |  |
| scam_evidence | TEXT NOT NULL |  |
| suspect_entity | VARCHAR(150) NULL, | Entidad suplantada o número remitente |
| loss_amount_crc | DECIMAL(12,2) DEFAULT 0.00 |  |
| status | ENUM('RECIBIDO', 'EN_REVISION', 'CONFIRMADO', 'DESCARTADO') DEFAULT 'RECIBIDO' |  |
| assigned_admin_id | INT NULL | **FK → users.id (ON DELETE SET NULL)** |
| created_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP |  |
| updated_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP |  |

## academy_modules

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | INT AUTO_INCREMENT PRIMARY KEY |  |
| title | VARCHAR(150) NOT NULL |  |
| slug | VARCHAR(100) NOT NULL UNIQUE |  |
| description | TEXT NOT NULL |  |
| icon | VARCHAR(50) DEFAULT 'shield' |  |
| order_index | INT NOT NULL DEFAULT 1 |  |
| is_published | BOOLEAN DEFAULT TRUE |  |
| created_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP |  |

## academy_lessons

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | INT AUTO_INCREMENT PRIMARY KEY |  |
| module_id | INT NOT NULL | **FK → academy_modules.id (ON DELETE CASCADE)** |
| title | VARCHAR(150) NOT NULL |  |
| content_html | TEXT NOT NULL |  |
| interactive_quiz | JSON NOT NULL, | Preguntas, opciones y explicación |
| cr_case_study | TEXT NULL, | Caso real contextualizado a CR |
| duration_minutes | INT DEFAULT 10 |  |
| order_index | INT NOT NULL DEFAULT 1 |  |
| created_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP |  |

## user_progress

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | INT AUTO_INCREMENT PRIMARY KEY |  |
| user_id | INT NOT NULL | **FK → users.id (ON DELETE CASCADE)** |
| lesson_id | INT NOT NULL | **FK → academy_lessons.id (ON DELETE CASCADE)** |
| completed | BOOLEAN DEFAULT FALSE |  |
| score | INT DEFAULT 0 |  |
| completed_at | TIMESTAMP NULL |  |

## audit_logs

| Columna | Definición | Descripción / valores |
|---|---|---|
| id | BIGINT AUTO_INCREMENT PRIMARY KEY |  |
| user_id | INT NULL | **FK → users.id (ON DELETE SET NULL)** |
| action | VARCHAR(100) NOT NULL |  |
| resource_type | VARCHAR(50) NOT NULL |  |
| resource_id | VARCHAR(100) NULL |  |
| ip_address | VARCHAR(45) NULL |  |
| user_agent | VARCHAR(255) NULL |  |
| details | JSON NULL |  |
| created_at | TIMESTAMP DEFAULT CURRENT_TIMESTAMP |  |
