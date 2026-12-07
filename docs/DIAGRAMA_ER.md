# Diagrama entidad-relación — SafeLink AI

Modelo relacional MySQL en **tercera forma normal (3FN)**, definido en `backend/database/schema.sql` (17 tablas). Las relaciones de este diagrama se derivan de las claves foráneas del esquema. Detalle de columnas en [DICCIONARIO_DATOS.md](DICCIONARIO_DATOS.md).

```mermaid
erDiagram
  roles ||--o{ users : "role_id"
  users ||--o{ user_consents : "user_id"
  users ||--o{ blacklisted_tokens : "user_id"
  users |o--o{ analysis_requests : "user_id"
  analysis_requests ||--o{ analysis_results : "request_id"
  analysis_requests ||--o{ agent_executions : "analysis_request_id"
  system_agents ||--o{ agent_executions : "agent_id"
  users |o--o{ community_alerts : "created_by"
  users |o--o{ governance_policies : "created_by"
  users |o--o{ security_reports : "user_id"
  users |o--o{ security_reports : "assigned_admin_id"
  academy_modules ||--o{ academy_lessons : "module_id"
  users ||--o{ user_progress : "user_id"
  academy_lessons ||--o{ user_progress : "lesson_id"
  users |o--o{ audit_logs : "user_id"
```

## Notas de lectura

- **Cardinalidad:** `||--o{` = uno a muchos obligatorio; `|o--o{` = uno a muchos opcional (la columna FK admite `NULL`).
- **Tablas sin clave foránea** (aparecen aisladas en el diagrama): `rag_documents` (base de conocimiento RAG) e `ioc_indicators` (indicadores de compromiso).
- **Doble relación con `users`:** `security_reports` referencia a `users` dos veces, como reportante (`user_id`) y como administrador asignado (`assigned_admin_id`).
- **Acciones ON DELETE:** el consentimiento, los tokens revocados y el progreso de la academia se eliminan en cascada con el usuario (`CASCADE`). Los análisis, reportes y bitácoras conservan el registro con la referencia en `NULL` (`SET NULL`), para no perder evidencia al eliminar una cuenta.
- **Trazabilidad de agentes:** cada análisis (`analysis_requests`) puede tener varias ejecuciones de agentes (`agent_executions`); el catálogo de agentes vive en `system_agents`.

## Normalización (3FN)

- Los roles se separan en `roles`; el usuario solo guarda `role_id`.
- Los consentimientos (Ley 8968) se guardan una fila por consentimiento en `user_consents`, no como columnas en `users`.
- El resultado consolidado de un análisis (`analysis_results`) es 1:1 con su solicitud (`request_id UNIQUE`).
- **Excepción declarada:** algunas columnas JSON guardan listas de valores (`analysis_results.recommendations` e `indicators_found`, `agent_executions.output_findings`, `academy_lessons.interactive_quiz`, `governance_policies.ethical_guidelines`, `rag_documents.metadata`, `audit_logs.details`). Son datos de contenido que se leen completos y no se consultan por elemento, por lo que se dejan como JSON. Estrictamente, esto es una desviación de la primera forma normal (valores atómicos). Si se requiere 1FN estricta, cada lista debe pasar a una tabla hija; esto no está implementado.
