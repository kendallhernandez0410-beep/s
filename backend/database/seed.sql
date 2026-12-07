-- ====================================================================
-- SafeLink AI - Seed Data Inicial
-- Roles, Usuarios Demo (bcrypt factor 12), Agentes, Políticas, RAG y Academia
-- ====================================================================

USE safe_link;

-- 1. Roles
INSERT INTO roles (id, name, description) VALUES
(1, 'ROLE_ADMIN', 'Administrador del sistema y gobernanza de IA'),
(2, 'ROLE_SECURITY_ANALYST', 'Analista de ciberseguridad y revisión de amenazas'),
(3, 'ROLE_USER', 'Usuario final autenticado'),
(4, 'ROLE_COMMUNITY', 'Usuario invitado o comunitario'),
(5, 'ROLE_AUDITOR', 'Auditor de cumplimiento Ley 8968 y bitácoras');

-- 2. Usuarios Demo (Contraseña común para demo: 'SafeLink2026!')
-- Hash bcrypt factor 12 verificado para 'SafeLink2026!'
INSERT INTO users (id, role_id, full_name, email, password_hash, phone_number, is_active) VALUES
(1, 1, 'Carlos Solano (Admin)', 'admin@safelink.cr', '$2b$12$9LoneNoeTW0NOAtTtcB7iu9hiFhoNMOgLbK1xe/G4x1gXU9F5RpZC', '+506 8888-0001', 1),
(2, 2, 'Elena Mora (Analista)', 'analyst@safelink.cr', '$2b$12$9LoneNoeTW0NOAtTtcB7iu9hiFhoNMOgLbK1xe/G4x1gXU9F5RpZC', '+506 8888-0002', 1),
(3, 3, 'Mariana Rojas (Ciudadana)', 'mariana@safelink.cr', '$2b$12$9LoneNoeTW0NOAtTtcB7iu9hiFhoNMOgLbK1xe/G4x1gXU9F5RpZC', '+506 8888-0003', 1),
(4, 5, 'Sofía Vargas (Auditora)', 'auditor@safelink.cr', '$2b$12$9LoneNoeTW0NOAtTtcB7iu9hiFhoNMOgLbK1xe/G4x1gXU9F5RpZC', '+506 8888-0004', 1);

-- 3. Catálogo de 8 Agentes Especializados
INSERT INTO system_agents (id, code_name, display_name, description, status, model_version) VALUES
(1, 'mailGuard', 'MailGuard AI', 'Inspección de cabeceras, remitentes falsificados (SPF/DKIM) y lenguaje de urgencia en correos corporativos y bancarios.', 'ACTIVO', 'gemini-1.5-pro'),
(2, 'linkGuard', 'LinkGuard AI', 'Análisis heurístico de URLs, homógrafos tipográficos (typosquatting), redirecciones múltiples y correlación VirusTotal.', 'ACTIVO', 'gemini-1.5-pro'),
(3, 'scamGuard', 'ScamGuard AI', 'Detección de patrones de estafas en WhatsApp, SMS y redes sociales (falsos premios, extorsión, falsos funcionarios).', 'ACTIVO', 'gemini-1.5-pro'),
(4, 'visionGuard', 'VisionGuard OCR', 'Extracción y validación forense de comprobantes de pago (SINPE Móvil falso, depósitos alterados digitalmente).', 'ACTIVO', 'gemini-1.5-pro'),
(5, 'offerGuard', 'OfferGuard AI', 'Evaluación de ofertas de empleo falsas (sueldos atípicos, esquemas piramidales, solicitud de compra de equipo previo).', 'ACTIVO', 'gemini-1.5-pro'),
(6, 'safeAssistant', 'SafeAssistant Chat', 'Asistente de orientación preventiva ciudadana 24/7 en lenguaje claro y cercano para Costa Rica.', 'ACTIVO', 'gemini-1.5-flash'),
(7, 'safeCoach', 'SafeCoach Educativo', 'Simulador y tutor interactivo de ingeniería social que explica las tácticas del atacante sin culpar a la víctima.', 'ACTIVO', 'gemini-1.5-flash'),
(8, 'threatIntel', 'ThreatIntel CR', 'Agregador de inteligencia que extrae dominios y patrones de reportes para alimentar alertas de la comunidad.', 'ACTIVO', 'gemini-1.5-pro'),
(9, 'callGuard', 'CallGuard AI', 'Detección de llamadas fraudulentas (llamada carcelaria, falso OIJ/Hacienda, llamada tripartita, secuestro virtual) desde transcripción o audio.', 'ACTIVO', 'gemini-2.5-flash');

-- 4. Indicadores de Compromiso (IoCs) Iniciales para Costa Rica
INSERT INTO ioc_indicators (ioc_type, value, threat_category, confidence_level, source, times_reported) VALUES
('DOMAIN', 'bac-seguridad-actualizar-cr.com', 'Phishing Bancario BAC Credomatic', 98, 'ThreatIntel CR & VirusTotal', 14),
('DOMAIN', 'hacienda-facturaelectronica-cr.info', 'Suplantación Ministerio de Hacienda', 95, 'SafeLink Comunitario', 9),
('SINPE_PHONE', '6123-9988', 'Estafa llamada telefónica carcelaria SINPE', 90, 'Reporte Ciudadano Verificado', 22),
('PHONE', '2295-3000', 'Número real OIJ (Aviso: Suele ser spoofeado en llamadas salientes)', 99, 'OIJ Costa Rica Oficial', 45),
('URL', 'http://recarga-kolbi-duplica-saldo.net/promo', 'Falso sorteo de recargas Kölbi', 92, 'ThreatIntel CR', 8);

-- 5. Alertas Comunitarias Activas
INSERT INTO community_alerts (title, category, severity, description, recommended_action, target_institutions, is_active) VALUES
('Oleada de SMS fraudulentos suplantando al Ministerio de Hacienda', 'ESTAFA_HACIENDA', 'CRITICA', 'Se detectaron mensajes de texto indicando supuestos embargos de cuentas o cobros de impuestos atrasados con enlaces a sitios clonados para robar credenciales bancarias.', 'El Ministerio de Hacienda nunca solicita claves bancarias ni firmas digitales mediante enlaces SMS. Ingrese únicamente por hacienda.go.cr.', 'Ministerio de Hacienda, Bancos Nacionales', 1),
('Falso Comprobante SINPE Móvil con tipografía alterada', 'SINPE_MOVIL', 'MODERADA', 'Compradores fraudulentos envían capturas de pantalla de SINPE Móvil con montos adulterados antes de que la víctima verifique el depósito en su propia cuenta.', 'Siempre verifique la acreditación efectiva en los movimientos de su app bancaria antes de entregar productos o servicios.', 'Comercios, Emprendedores, Pymes', 1),
('Llamadas de supuestos funcionarios de soporte bancario solicitando Token', 'PHISHING_BANCARIO', 'CRITICA', 'Delincuentes llaman alertando sobre supuestas transferencias sospechosas y piden dictar el código token o OTP para cancelarla.', 'Ningún banco le solicitará su token, PIN o contraseña completa por teléfono. Si recibe una llamada así, cuelgue inmediatamente.', 'BAC, Banco Nacional, Banco de Costa Rica, Banco Popular', 1);

-- 6. Documentos RAG de Conocimiento de Fraudes en Costa Rica
INSERT INTO rag_documents (title, category, content, metadata) VALUES
('Guía de Canales Oficiales y Procedimientos Bancarios en CR', 'BANCA_SEGURA', 'El BAC Credomatic, Banco Nacional (BNCR), Banco de Costa Rica (BCR) y Banco Popular jamás solicitan códigos de token, contraseñas temporales ni pines a través de llamadas salientes o correos electrónicos. Toda gestión legítima se realiza desde las plataformas con certificado de seguridad emitido a las razones sociales oficiales.', '{"region": "CR", "bancos": ["BAC", "BNCR", "BCR", "Popular"]}'),
('Patrón de Estafa Carcelaria (La llamada tripartita o del contador)', 'MODUS_OPERANDI', 'Los perpetradores fingen ser contadores públicos, funcionarios municipales o compradores de Marketplace. Argumentan problemas con la firma digital o una retención de fondos del SINPE Móvil, solicitando que la víctima acceda a una web de sincronización que realmente es una pasarela de phishing.', '{"modus": "Llamada Carcelaria", "severidad": "Alta"}'),
('Validación Forense de Capturas de Pantalla SINPE Móvil', 'NORMATIVA_CR', 'Un comprobante SINPE legítimo emitido por el Banco Central de Costa Rica (BCCR) a través de entidades financieras contiene número de comprobante único, fecha/hora exacta con segundos, número de teléfono remitente y destinatario, y nombre legal verificado. Capturas con fuentes tipográficas dispares, desalineación o fechas inconsistentes denotan alteración gráfica.', '{"norma": "BCCR SINPE", "tipo": "Forense"}');

-- 7. Gobernanza de Inteligencia Artificial (Política v1.0)
INSERT INTO governance_policies (version, title, content, ethical_guidelines, is_published, published_at, created_by) VALUES
('v1.0', 'Política Ética y Gobernanza SafeLink AI', 'SafeLink AI está diseñado bajo principios de ética preventiva, transparencia algorítmica y estricta protección de la privacidad según la Ley 8968 de Costa Rica. El sistema proporciona orientación preventiva probabilística y no veredictos judiciales absolutos.', '{"privacidad": "Sanitización obligatoria de PII antes de consultar modelos de lenguaje", "transparencia": "Explicabilidad de factores de riesgo para cada recomendación", "no_discriminacion": "Evaluación basada en características técnicas y de lenguaje, no en perfiles demográficos", "humano_en_bucle": "Revisiones por analistas humanos en casos de alta severidad"}', 1, CURRENT_TIMESTAMP, 1);

-- 8. Módulos y Lecciones de la Academia
INSERT INTO academy_modules (id, title, slug, description, icon, order_index) VALUES
(1, 'Fundamentos de Ciberdefensa Personal en Costa Rica', 'fundamentos-ciberdefensa', 'Aprenda a reconocer las señales sutiles de engaño en los medios de pago y comunicación cotidianos.', 'shield', 1),
(2, 'Blindaje contra Estafas en SINPE Móvil y Banca en Línea', 'blindaje-sinpe-banca', 'Tácticas específicas para proteger sus finanzas en transacciones electrónicas y compras en línea.', 'lock', 2);

INSERT INTO academy_lessons (id, module_id, title, content_html, interactive_quiz, cr_case_study, duration_minutes, order_index) VALUES
(1, 1, 'Reconociendo el Phishing de Bancos Costarricenses', '<p>El phishing busca crear un sentido falso de urgencia (por ejemplo: "Su cuenta será bloqueada en 2 horas").</p><p>Analice siempre la URL: bancos reales usan dominios registrados formalmente (ejemplo: <code>baccredomatic.com</code>, <code>bncr.fi.cr</code>), nunca variantes como <code>bac-seguridad-cr.com</code>.</p>', '{"question": "¿Qué debe hacer si recibe un correo urgente indicando que su cuenta bancaria será suspendida a menos que ingrese a un enlace?", "options": ["Hacer clic rápido para evitar la suspensión", "Ingresar únicamente si el logotipo se ve auténtico", "Ignorar el enlace, abrir el navegador y entrar directamente a la página oficial del banco", "Responder al correo pidiendo más información"], "correct_index": 2, "explanation": "Los ciberdelincuentes copian logos con exactitud. La forma segura siempre es navegar de manera independiente al sitio oficial o llamar al banco."}', 'Caso real: En 2024 se registraron cientos de reportes donde falsas notificaciones sobre la firma digital llevaron a víctimas a sitios clonados donde les solicitaron el código OTP.', 8, 1),
(2, 2, 'Seguridad Práctica en Ventas con SINPE Móvil', '<p>Cuando venda artículos por internet en Costa Rica, nunca confíe exclusivamente en la captura de pantalla o comprobante enviado por el comprador.</p><p>Espere siempre la notificación de su propia entidad bancaria o revise el saldo directamente en su app.</p>', '{"question": "Un comprador le envía un comprobante SINPE con tipografía borrosa diciendo que ya depositó y tiene prisa por el producto. ¿Cuál es el procedimiento seguro?", "options": ["Entregar el producto de inmediato", "Verificar primero en su propia app bancaria que los fondos estén efectivamente acreditados", "Pedirle que le tome una foto a su cédula y entregar", "Confiar si el comprobante tiene sello de agua digital"], "correct_index": 1, "explanation": "Las capturas de pantalla son fáciles de falsificar con herramientas de edición. Solo la acreditación real en su cuenta confirma el pago."}', 'Caso real: Emprendedores de San José y Heredia entregaron mercancía al recibir comprobantes adulterados de supuestas transferencias de ¢150,000 colones que nunca se acreditaron.', 10, 1);
