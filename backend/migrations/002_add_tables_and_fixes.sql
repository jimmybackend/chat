-- Migración incremental sobre la base existente
-- Agrega: ModelConfigs, GithubConnections, MessageAttachments, preferencias de usuario
-- Corrige: charset a utf8mb4, índices FULLTEXT

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";

-- ============================================
-- 1. CORRECCIÓN DE CHARSET A utf8mb4
-- ============================================

-- AccessControl
ALTER TABLE `AccessControl` 
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `action` enum('Inicio de Sesión','Cierre de Sesión','Cambio de Contraseña','Otro') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `ip_address` varchar(45) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `action_details` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ChatMessages
ALTER TABLE `ChatMessages` 
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `content` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `role` enum('system','user','assistant','tool') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `content_type` enum('text','image','video','audio','file') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'text',
  MODIFY `s3_key` varchar(1024) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `mime_type` varchar(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `thumb_s3_key` varchar(1024) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `model_id` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `stop_reason` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `meta` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ChatSessions  
ALTER TABLE `ChatSessions`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `title` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `model_id` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `provider` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `status` enum('open','archived','closed') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'open',
  MODIFY `meta` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `context_summary` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- SessionContextBlocks
ALTER TABLE `SessionContextBlocks`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `content_preview` mediumtext CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `s3_path` varchar(1024) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `block_type` enum('primordial','level_0','level_1','level_2','level_3') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'level_0';

-- SourceChunks
ALTER TABLE `SourceChunks`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `chunk_type` enum('file','namespace','class','trait','interface','function','method','block','comment','docstring','import','other') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `parent_name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `signature` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `content` mediumtext CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL;

-- TokenUsage
ALTER TABLE `TokenUsage`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `model_id` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `phase` enum('compile','respond','lint_fix','embedding') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL;

-- ToolCalls
ALTER TABLE `ToolCalls`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `tool` enum('grep','view','search','str_replace','list_dir','read_chunk','run_shell') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL;

-- Projects
ALTER TABLE `Projects`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `language` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `framework` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `status` enum('active','archived','deleted') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active';

-- ProjectSources
ALTER TABLE `ProjectSources`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `filename` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `mime_type` varchar(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `status` enum('pending','indexed','stale','error') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending';

-- FileVersions
ALTER TABLE `FileVersions`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `original_filename` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `version` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `diff_summary` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- LintAttempts
ALTER TABLE `LintAttempts`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `model_used` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `error_message` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- PromptCompilations
ALTER TABLE `PromptCompilations`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `compiled_prompt` mediumtext CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `notes_for_user` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `edited_diff` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `status` enum('pending','approved','rejected') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending';

-- ProjectContext
ALTER TABLE `ProjectContext`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `type` enum('rule','decision','fact','style','todo','note') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `title` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `content` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL;

-- EmbeddingJobs
ALTER TABLE `EmbeddingJobs`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `target_type` enum('session_block','source_chunk','project_context') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `model_id` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'amazon.titan-embed-text-v2:0',
  MODIFY `status` enum('pending','processing','completed','failed') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  MODIFY `error_message` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ChunkEmbeddings
ALTER TABLE `ChunkEmbeddings`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `model_id` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL;

-- calls
ALTER TABLE `calls`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `status` enum('ringing','accepted','rejected','ended') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ringing';

-- FileS3
ALTER TABLE `FileS3`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `Nombre` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `Encriptado` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `Metadatos` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `Ruta` varchar(256) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `AccessType` enum('normal','secure','unlocked') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'normal',
  MODIFY `PasswordHash` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `SecureHint` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL;

-- S3Folders
ALTER TABLE `S3Folders`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `Prefix` varchar(1024) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `Nombre` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `ParentPrefix` varchar(1024) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `AccessType` enum('normal','secure') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'normal',
  MODIFY `PasswordHash` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `SecureHint` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL;

-- FileS3_RepairControl
ALTER TABLE `FileS3_RepairControl`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `Prefix` varchar(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `Estado` enum('pendiente','procesando','revisado','error') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendiente',
  MODIFY `UltimoMensaje` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- FileS3_RepairLog
ALTER TABLE `FileS3_RepairLog`
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `Prefix` varchar(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `Accion` enum('keep','update_encriptado','delete_duplicate','missing_in_s3','warning') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `Nombre` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `EncriptadoAntes` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `EncriptadoDespues` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `S3Key` varchar(1024) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `Detalle` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ============================================
-- 2. TABLA ModelConfigs
-- ============================================

CREATE TABLE IF NOT EXISTS `ModelConfigs` (
  `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `model_id` varchar(120) NOT NULL COMMENT 'ID único del modelo ej. anthropic.claude-3-sonnet-20240229-v1:0',
  `provider` enum('bedrock','openai','codex','qwen','gemini','mistral','groq','ollama') NOT NULL COMMENT 'Proveedor del modelo',
  `display_name` varchar(255) DEFAULT NULL COMMENT 'Nombre amigable para UI',
  `max_input_tokens` int UNSIGNED DEFAULT NULL COMMENT 'Límite de tokens de entrada',
  `max_output_tokens` int UNSIGNED DEFAULT NULL COMMENT 'Límite de tokens de salida',
  `input_cost_per_1k` decimal(10,6) DEFAULT '0.000000' COMMENT 'Costo USD por 1K tokens de input',
  `output_cost_per_1k` decimal(10,6) DEFAULT '0.000000' COMMENT 'Costo USD por 1K tokens de output',
  `supports_streaming` tinyint(1) NOT NULL DEFAULT '1',
  `supports_vision` tinyint(1) NOT NULL DEFAULT '0',
  `supports_tools` tinyint(1) NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `config_json` json DEFAULT NULL COMMENT 'Configuración específica del proveedor (temperature default, etc.)',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_`),
  UNIQUE KEY `uq_model_provider` (`model_id`, `provider`),
  KEY `idx_mc_provider` (`provider`),
  KEY `idx_mc_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Catálogo de modelos disponibles por proveedor';

-- ============================================
-- 3. TABLA GithubConnections
-- ============================================

CREATE TABLE IF NOT EXISTS `GithubConnections` (
  `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id_` int NOT NULL,
  `github_username` varchar(255) NOT NULL COMMENT 'Username de GitHub',
  `github_user_id` varchar(50) DEFAULT NULL COMMENT 'ID numérico de GitHub (opcional)',
  `encrypted_token` varbinary(512) NOT NULL COMMENT 'Token cifrado con AES-256-GCM',
  `encryption_iv` varbinary(16) NOT NULL COMMENT 'IV usado para el cifrado',
  `encryption_tag` varbinary(16) DEFAULT NULL COMMENT 'Authentication tag (GCM)',
  `scopes` json DEFAULT NULL COMMENT 'Scopes autorizados ej. ["repo", "workflow"]',
  `token_expires_at` timestamp NULL DEFAULT NULL COMMENT 'Si el token tiene expiración',
  `last_synced_at` timestamp NULL DEFAULT NULL COMMENT 'Última sincronización exitosa',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_`),
  UNIQUE KEY `uq_github_user` (`user_id_`, `github_username`),
  KEY `idx_gc_active` (`is_active`),
  CONSTRAINT `fk_gc_user` FOREIGN KEY (`user_id_`) REFERENCES `Users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Conexiones a GitHub con tokens cifrados';

-- ============================================
-- 4. TABLA MessageAttachments (uno-a-muchos con ChatMessages)
-- ============================================

CREATE TABLE IF NOT EXISTS `MessageAttachments` (
  `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `message_id_` int NOT NULL COMMENT 'FK a ChatMessages.id_',
  `s3_key` varchar(1024) NOT NULL COMMENT 'Ruta en S3 del archivo adjunto',
  `original_filename` varchar(255) NOT NULL COMMENT 'Nombre original del archivo',
  `mime_type` varchar(128) NOT NULL,
  `size_bytes` bigint UNSIGNED NOT NULL DEFAULT '0',
  `attachment_type` enum('image','video','audio','document','code','archive') NOT NULL DEFAULT 'document',
  `width` int UNSIGNED DEFAULT NULL COMMENT 'Para imágenes/videos',
  `height` int UNSIGNED DEFAULT NULL COMMENT 'Para imágenes/videos',
  `duration_ms` int UNSIGNED DEFAULT NULL COMMENT 'Para audio/video',
  `thumb_s3_key` varchar(1024) DEFAULT NULL COMMENT 'Miniatura generada',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_`),
  KEY `idx_ma_message` (`message_id_`),
  KEY `idx_ma_type` (`attachment_type`),
  CONSTRAINT `fk_ma_message` FOREIGN KEY (`message_id_`) REFERENCES `ChatMessages` (`id_`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Adjuntos múltiples por mensaje';

-- ============================================
-- 5. PREFERENCIAS DE USUARIO (JSON en Users)
-- ============================================

-- Agregamos columna JSON a Users para preferencias de chat
ALTER TABLE `Users`
  ADD COLUMN `chat_preferences` json DEFAULT NULL COMMENT 'Preferencias: {\"theme\":\"dark\",\"language\":\"es\",\"default_model\":\"anthropic.claude-3-sonnet\",\"custom_instructions\":\"...\"}' AFTER `userstatus`,
  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  MODIFY `firstname` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `lastname` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `curp` varchar(18) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `gender` enum('Masculino','Femenino','Otro') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `email` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `password` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `address` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `neighborhood` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `postalcode` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `state` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `country` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `homephone` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `mobilephone` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `profilepicture` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  MODIFY `role` enum('Alumno','Docente','Administración','Finanzas','Recursos Humanos','Ventas','Marketing','Soporte','Servicio Social','Otros') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  MODIFY `userstatus` enum('Activo','Inactivo') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL;

-- ============================================
-- 6. ÍNDICES FULLTEXT PARA BÚSQUEDA
-- ============================================

-- FULLTEXT en ChatMessages.content para búsqueda en mensajes
ALTER TABLE `ChatMessages`
  ADD FULLTEXT INDEX `ft_content` (`content`);

-- FULLTEXT en ChatSessions.title para búsqueda en sidebar
ALTER TABLE `ChatSessions`
  ADD FULLTEXT INDEX `ft_title` (`title`);

-- ============================================
-- 7. DATOS INICIALES PARA ModelConfigs
-- ============================================

INSERT INTO `ModelConfigs` (`model_id`, `provider`, `display_name`, `max_input_tokens`, `max_output_tokens`, `input_cost_per_1k`, `output_cost_per_1k`, `supports_streaming`, `supports_vision`, `supports_tools`, `is_active`) VALUES
-- Amazon Bedrock - Claude
('anthropic.claude-3-5-sonnet-20241022-v2:0', 'bedrock', 'Claude 3.5 Sonnet v2', 200000, 8192, 0.003000, 0.015000, 1, 1, 1, 1),
('anthropic.claude-3-opus-20240229-v1:0', 'bedrock', 'Claude 3 Opus', 200000, 4096, 0.015000, 0.075000, 1, 1, 1, 1),
('anthropic.claude-3-sonnet-20240229-v1:0', 'bedrock', 'Claude 3 Sonnet', 200000, 4096, 0.003000, 0.015000, 1, 1, 1, 1),
('anthropic.claude-3-haiku-20240307-v1:0', 'bedrock', 'Claude 3 Haiku', 200000, 4096, 0.000250, 0.001250, 1, 1, 1, 1),
-- Amazon Bedrock - Titan
('amazon.titan-text-premier-v1:0', 'bedrock', 'Titan Text Premier', 32000, 8192, 0.000500, 0.001500, 1, 0, 0, 1),
-- Amazon Bedrock - Embeddings
('amazon.titan-embed-text-v2:0', 'bedrock', 'Titan Embed Text v2', 8192, NULL, 0.000020, 0.000000, 0, 0, 0, 1),
-- OpenAI (referencia, usar proxy propio)
('gpt-4o', 'openai', 'GPT-4o', 128000, 16384, 0.005000, 0.015000, 1, 1, 1, 0),
('gpt-4o-mini', 'openai', 'GPT-4o Mini', 128000, 16384, 0.000150, 0.000600, 1, 1, 1, 0),
-- Qwen (vía Ollama o API directa)
('qwen2.5-coder:32b', 'ollama', 'Qwen2.5 Coder 32B', 32000, 8192, 0.000000, 0.000000, 1, 0, 1, 0),
('qwen2.5:72b', 'ollama', 'Qwen2.5 72B', 32000, 8192, 0.000000, 0.000000, 1, 0, 0, 0);

COMMIT;
