# Ciberseguridad y Cumplimiento Legal — Ley 8968 (Costa Rica)

SafeLink AI fue diseñado bajo el principio de **Privacidad desde el Diseño (*Privacy by Design*)** y en estricto apego a la **Ley N.º 8968 (Protección de la Persona frente al Tratamiento de sus Datos Personales)** de Costa Rica y las directrices de la PRODHAB.

## Controles de Seguridad Implementados

1. **Cifrado de Contraseñas:**
   - Algoritmo **bcrypt** con factor de coste **12** (`BCRYPT_SALT_ROUNDS = 12`). Ninguna contraseña se almacena ni registra en texto plano.

2. **Gestión de Sesiones JWT:**
   - Secreto almacenado exclusivamente en `backend/.env` (excluido del repositorio por `.gitignore`).
   - Expiración estricta de **30 minutos** (`JWT_EXPIRES_IN=30m`).
   - Revocación real en el cierre de sesión (`POST /api/auth/logout`) registrando el `jti` en la tabla `blacklisted_tokens`.

3. **Control de Acceso Basado en Roles (RBAC):**
   - Validación obligatoria en backend (`roleGuard.js`) y segmentación de interfaz en frontend:
     - `ROLE_USER`: análisis, agentes IA, historial, academia, reportes, perfil y derecho al olvido.
     - `ROLE_SECURITY_ANALYST`: gestión de estados de reportes y base de conocimiento RAG.
     - `ROLE_AUDITOR`: acceso a bitácora inmutable `audit_logs` y gestión de bajas Ley 8968.
     - `ROLE_ADMIN`: administración de usuarios, políticas éticas, gobernanza y supervisión total.

4. **Sanitización Automática de PII (`piiRedactor.js`):**
   - Antes de almacenar evidencias o consultar modelos externos en **OpenRouter**, se enmascaran automáticamente cédulas de Costa Rica (`1-****-****`), teléfonos (`+506 8888-****`), números de tarjeta (`****-****-****-****`) y códigos OTP/Token (`TOKEN:[REDACTADO]`).

5. **Derecho al Olvido (Eliminación de Datos):**
   - Consentimiento informado obligatorio al registrarse (`user_consents`).
   - Flujo completo de solicitud de baja en interfaz y endpoint `POST /api/auth/request-data-deletion` con registro inmutable en `audit_logs`.
