-- Conectese a MySQL, seleccione `safe_link` y ejecute este archivo.
-- Resultado esperado: 17 tablas y 15 relaciones FK, todas con estado OK.
SELECT expected.table_name,
       CASE WHEN actual.table_name IS NULL THEN 'MISSING' ELSE 'OK' END AS status
FROM (
  SELECT 'roles' AS table_name UNION ALL SELECT 'users' UNION ALL
  SELECT 'user_consents' UNION ALL SELECT 'blacklisted_tokens' UNION ALL
  SELECT 'system_agents' UNION ALL SELECT 'analysis_requests' UNION ALL
  SELECT 'analysis_results' UNION ALL SELECT 'agent_executions' UNION ALL
  SELECT 'ioc_indicators' UNION ALL SELECT 'community_alerts' UNION ALL
  SELECT 'governance_policies' UNION ALL SELECT 'rag_documents' UNION ALL
  SELECT 'security_reports' UNION ALL SELECT 'academy_modules' UNION ALL
  SELECT 'academy_lessons' UNION ALL SELECT 'user_progress' UNION ALL
  SELECT 'audit_logs'
) AS expected
LEFT JOIN information_schema.tables AS actual
  ON actual.table_schema = DATABASE()
 AND actual.table_name = expected.table_name
 AND actual.table_type = 'BASE TABLE'
ORDER BY expected.table_name;

SELECT COUNT(*) AS table_count
FROM information_schema.tables
WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE';

SELECT expected.constraint_name,
       CASE WHEN actual.constraint_name IS NULL THEN 'MISSING' ELSE 'OK' END AS status,
       actual.table_name, actual.column_name,
       actual.referenced_table_name, actual.referenced_column_name
FROM (
  SELECT 'fk_users_role' AS constraint_name UNION ALL SELECT 'fk_consents_user' UNION ALL
  SELECT 'fk_blacklist_user' UNION ALL SELECT 'fk_analysis_user' UNION ALL
  SELECT 'fk_results_request' UNION ALL SELECT 'fk_exec_request' UNION ALL
  SELECT 'fk_exec_agent' UNION ALL SELECT 'fk_alerts_author' UNION ALL
  SELECT 'fk_gov_user' UNION ALL SELECT 'fk_reports_user' UNION ALL
  SELECT 'fk_reports_admin' UNION ALL SELECT 'fk_lessons_module' UNION ALL
  SELECT 'fk_progress_user' UNION ALL SELECT 'fk_progress_lesson' UNION ALL
  SELECT 'fk_audit_user'
) AS expected
LEFT JOIN information_schema.key_column_usage AS actual
  ON actual.constraint_schema = DATABASE()
 AND actual.constraint_name = expected.constraint_name
 AND actual.referenced_table_name IS NOT NULL
ORDER BY expected.constraint_name;

SELECT r.name AS role_name, COUNT(u.id) AS stored_users
FROM roles r
LEFT JOIN users u ON u.role_id = r.id
GROUP BY r.id, r.name
ORDER BY r.id;