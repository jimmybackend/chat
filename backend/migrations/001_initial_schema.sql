-- Initial database schema for the chat SaaS application.
-- MySQL 8 compatible.
-- All textual objects use utf8mb4 / utf8mb4_unicode_ci.

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";
START TRANSACTION;

CREATE TABLE `AccessControl` (
  `id` int NOT NULL,
  `user_id` int DEFAULT NULL,
  `date_time` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `action` enum('Inicio de Sesión','Cierre de Sesión','Cambio de Contraseña','Otro') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `ip_address` varchar(45) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `action_details` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `calls` (
  `id` bigint UNSIGNED NOT NULL,
  `user_id_` int NOT NULL,
  `from_user_id` int DEFAULT NULL,
  `from` varchar(191) DEFAULT NULL,
  `to` varchar(191) DEFAULT NULL,
  `status` enum('ringing','accepted','rejected','ended') NOT NULL DEFAULT 'ringing',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `accepted_at` datetime DEFAULT NULL,
  `rejected_at` datetime DEFAULT NULL,
  `ended_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `ChatMessages` (
  `id_` int NOT NULL,
  `session_id_` int NOT NULL,
  `user_id_` int NOT NULL,
  `role` enum('system','user','assistant','tool') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `content_type` enum('text','image','video','audio','file') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'text',
  `content` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `s3_key` varchar(1024) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `mime_type` varchar(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `size_bytes` bigint DEFAULT NULL,
  `thumb_s3_key` varchar(1024) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `duration_ms` int DEFAULT NULL,
  `model_id` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `stop_reason` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `prompt_tokens` int DEFAULT NULL,
  `completion_tokens` int DEFAULT NULL,
  `latency_ms` int DEFAULT NULL,
  `meta` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `is_primordial` tinyint(1) NOT NULL DEFAULT '0' COMMENT '1 = El usuario marcó esta respuesta como verdad absoluta/primordial',
  `phase` enum('compile','respond','lint_fix','embedding') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'respond' COMMENT 'Fase del pipeline en la que se generó este mensaje',
  `parent_msg_id` int DEFAULT NULL COMMENT 'Para rastrear ediciones o reintentos de un mensaje anterior',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `ChatSessions` (
  `id_` int NOT NULL,
  `user_id_` int NOT NULL,
  `project_id_` int DEFAULT NULL,
  `title` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `model_id` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `provider` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('open','archived','closed') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'open',
  `meta` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `context_summary` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `context_embedding` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `context_level` tinyint UNSIGNED NOT NULL DEFAULT '0' COMMENT '0: crudo, 1: resumen x5, 2: macro x20, 3: épico x80',
  `last_compressed_at` timestamp NULL DEFAULT NULL COMMENT 'Última vez que se ejecutó la compresión de contexto',
  `pending_summary` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Bandera anti-ciclo: 1 = hay bloques level_0 nuevos (> RECENT_WINDOW) esperando el resumen del cron; el cron la vuelve a 0 tras procesar'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `ChunkEmbeddings` (
  `id_` bigint UNSIGNED NOT NULL,
  `chunk_id_` bigint UNSIGNED NOT NULL,
  `model_id` varchar(120) NOT NULL COMMENT 'ej. amazon.titan-embed-text-v2:0',
  `dimensions` smallint UNSIGNED NOT NULL DEFAULT '1024' COMMENT 'dimensión del vector',
  `embedding` blob NOT NULL COMMENT 'vector binario (float32 little-endian)',
  `embedding_json` json DEFAULT NULL COMMENT 'fallback legible: [0.012, -0.034, ...]',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `EmbeddingJobs` (
  `id_` bigint UNSIGNED NOT NULL,
  `target_type` enum('session_block','source_chunk','project_context') NOT NULL,
  `target_id` bigint UNSIGNED NOT NULL COMMENT 'ID de la tabla objetivo (ej. id_ de SessionContextBlocks)',
  `model_id` varchar(120) NOT NULL DEFAULT 'amazon.titan-embed-text-v2:0',
  `status` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
  `error_message` text,
  `attempts` tinyint UNSIGNED NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `FileS3` (
  `id_` int NOT NULL,
  `Nombre` varchar(255) NOT NULL,
  `Encriptado` varchar(255) NOT NULL,
  `Tamano` bigint NOT NULL,
  `Metadatos` text,
  `Ruta` varchar(256) NOT NULL,
  `Found` tinyint(1) NOT NULL DEFAULT '0',
  `AccessType` enum('normal','secure','unlocked') NOT NULL DEFAULT 'normal',
  `PasswordHash` varchar(255) DEFAULT NULL,
  `SecureHint` varchar(255) DEFAULT NULL,
  `SecureUpdatedAt` timestamp NULL DEFAULT NULL,
  `Fecha` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `user_id_` int NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `FileS3_RepairControl` (
  `id_` int NOT NULL,
  `Prefix` varchar(512) NOT NULL,
  `Estado` enum('pendiente','procesando','revisado','error') NOT NULL DEFAULT 'pendiente',
  `UltimoMensaje` text,
  `TotalS3` int NOT NULL DEFAULT '0',
  `TotalBD` int NOT NULL DEFAULT '0',
  `TotalAcciones` int NOT NULL DEFAULT '0',
  `LastProcessedAt` timestamp NULL DEFAULT NULL,
  `CreatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `FileS3_RepairLog` (
  `id_` bigint NOT NULL,
  `Prefix` varchar(512) NOT NULL,
  `FileS3_id` int DEFAULT NULL,
  `Accion` enum('keep','update_encriptado','delete_duplicate','missing_in_s3','warning') NOT NULL,
  `Nombre` varchar(255) DEFAULT NULL,
  `EncriptadoAntes` varchar(255) DEFAULT NULL,
  `EncriptadoDespues` varchar(255) DEFAULT NULL,
  `S3Key` varchar(1024) DEFAULT NULL,
  `Detalle` text,
  `CreatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `FileVersions` (
  `id_` bigint UNSIGNED NOT NULL,
  `project_id_` int NOT NULL,
  `session_id_` int DEFAULT NULL,
  `message_id_` int DEFAULT NULL COMMENT 'El mensaje de ChatMessages que generó esta versión',
  `original_filename` varchar(255) NOT NULL COMMENT 'Nombre con el que se descarga (ej. AuthService.php)',
  `version` varchar(50) NOT NULL COMMENT 'ej. 1, 1.1, 1.2.1',
  `s3_path` varchar(1024) NOT NULL COMMENT 'Ruta al archivo completo en S3',
  `diff_summary` text COMMENT 'Resumen de cambios (ej. "Se agregó validación de token")',
  `is_stable` tinyint(1) NOT NULL DEFAULT '0' COMMENT '1 = El usuario la marcó como versión estable/consolidada',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `LintAttempts` (
  `id_` bigint UNSIGNED NOT NULL,
  `file_version_id_` bigint UNSIGNED NOT NULL,
  `attempt_number` tinyint UNSIGNED NOT NULL DEFAULT '1' COMMENT 'Número de intento en la escalera',
  `model_used` varchar(120) NOT NULL COMMENT 'ej. anthropic.claude-3-haiku-20240307-v1:0',
  `error_message` text COMMENT 'Salida de php -l, eslint, etc.',
  `is_success` tinyint(1) NOT NULL DEFAULT '0',
  `duration_ms` int DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `ProjectContext` (
  `id_` int NOT NULL,
  `project_id_` int NOT NULL,
  `type` enum('rule','decision','fact','style','todo','note') NOT NULL,
  `title` varchar(255) DEFAULT NULL,
  `content` text NOT NULL,
  `source_chunk_id` bigint UNSIGNED DEFAULT NULL,
  `embedding` longtext,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `Projects` (
  `id_` int NOT NULL,
  `user_id_` int NOT NULL,
  `name` varchar(255) NOT NULL,
  `slug` varchar(120) NOT NULL,
  `description` text,
  `language` varchar(50) DEFAULT NULL,
  `framework` varchar(100) DEFAULT NULL,
  `root_prefix` varchar(1024) NOT NULL,
  `status` enum('active','archived','deleted') NOT NULL DEFAULT 'active',
  `meta` json DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `ProjectSources` (
  `id_` bigint UNSIGNED NOT NULL,
  `project_id_` int NOT NULL,
  `files3_id_` int DEFAULT NULL,
  `s3_key` varchar(1024) NOT NULL,
  `s3_key_hash` char(64) GENERATED ALWAYS AS (sha2(`s3_key`,256)) STORED,
  `filename` varchar(255) NOT NULL,
  `mime_type` varchar(128) DEFAULT NULL,
  `size_bytes` bigint DEFAULT '0',
  `language` varchar(50) DEFAULT NULL,
  `sha256` char(64) DEFAULT NULL,
  `status` enum('pending','indexed','stale','error') NOT NULL DEFAULT 'pending',
  `indexed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `PromptCompilations` (
  `id_` bigint UNSIGNED NOT NULL,
  `session_id_` int NOT NULL,
  `user_msg_id` int NOT NULL COMMENT 'El mensaje original del usuario que desencadenó esto',
  `compiled_prompt` mediumtext NOT NULL COMMENT 'El prompt fusionado en inglés generado por Haiku',
  `used_context_ids` json DEFAULT NULL COMMENT '["q12_a12", "q17_a17"] para trazabilidad',
  `used_code_refs` json DEFAULT NULL COMMENT '["auth/service.py:login()"]',
  `notes_for_user` text COMMENT 'Advertencias de la IA compiladora (ej. conflictos)',
  `was_edited_by_user` tinyint(1) NOT NULL DEFAULT '0',
  `edited_diff` text COMMENT 'Diferencia entre el prompt compilado y lo que el usuario aprobó',
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `S3Folders` (
  `id_` bigint UNSIGNED NOT NULL,
  `user_id_` int NOT NULL DEFAULT '0',
  `Prefix` varchar(1024) NOT NULL,
  `Nombre` varchar(255) NOT NULL,
  `ParentPrefix` varchar(1024) DEFAULT NULL,
  `Found` tinyint(1) NOT NULL DEFAULT '0',
  `AccessType` enum('normal','secure') NOT NULL DEFAULT 'normal',
  `PasswordHash` varchar(255) DEFAULT NULL,
  `SecureHint` varchar(255) DEFAULT NULL,
  `SecureUpdatedAt` timestamp NULL DEFAULT NULL,
  `CreatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `PrefixHash` binary(32) GENERATED ALWAYS AS (unhex(sha2(`Prefix`,256))) STORED
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `SessionContextBlocks` (
  `id_` bigint UNSIGNED NOT NULL,
  `session_id_` int NOT NULL,
  `block_type` enum('primordial','level_0','level_1','level_2','level_3') NOT NULL DEFAULT 'level_0' COMMENT 'Jerarquía de compresión',
  `question_msg_id` int DEFAULT NULL COMMENT 'ID del mensaje de pregunta en ChatMessages',
  `answer_msg_id` int DEFAULT NULL COMMENT 'ID del mensaje de respuesta en ChatMessages',
  `content_preview` mediumtext COMMENT 'Contexto completo del bloque para que la memoria no se corte y sea lógica',
  `s3_path` varchar(1024) DEFAULT NULL COMMENT 'Ruta al contenido completo en S3 (JSON o TXT)',
  `is_locked` tinyint(1) NOT NULL DEFAULT '0' COMMENT '1 = No comprimir automáticamente (ej. primordial)',
  `source_ids` json DEFAULT NULL COMMENT 'IDs de bloques originales que formaron este resumen (trazabilidad)',
  `token_count` int DEFAULT '0',
  `embedding` blob COMMENT 'Vector binario float32 little-endian',
  `embedding_json` json DEFAULT NULL COMMENT 'Fallback legible: [0.012, -0.034, ...]',
  `embedding_model` varchar(120) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `SourceChunks` (
  `id_` bigint UNSIGNED NOT NULL,
  `source_id_` bigint UNSIGNED NOT NULL,
  `project_id_` int NOT NULL,
  `chunk_type` enum('file','namespace','class','trait','interface','function','method','block','comment','docstring','import','other') NOT NULL,
  `name` varchar(255) DEFAULT NULL,
  `parent_name` varchar(255) DEFAULT NULL,
  `signature` text,
  `content` mediumtext NOT NULL,
  `start_line` int NOT NULL DEFAULT '0',
  `end_line` int NOT NULL DEFAULT '0',
  `token_count` int DEFAULT '0',
  `checksum` char(64) DEFAULT NULL,
  `meta` json DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `TokenUsage` (
  `id_` bigint UNSIGNED NOT NULL,
  `session_id_` int NOT NULL,
  `message_id_` int DEFAULT NULL,
  `phase` enum('compile','respond','lint_fix','embedding') NOT NULL,
  `model_id` varchar(120) NOT NULL COMMENT 'ej. amazon.titan-embed-text-v2:0 o claude-3-opus',
  `input_tokens` int NOT NULL DEFAULT '0',
  `output_tokens` int NOT NULL DEFAULT '0',
  `estimated_cost_usd` decimal(10,6) NOT NULL DEFAULT '0.000000',
  `duration_ms` int NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `ToolCalls` (
  `id_` bigint UNSIGNED NOT NULL,
  `session_id_` int NOT NULL,
  `message_id_` int DEFAULT NULL,
  `tool` enum('grep','view','search','str_replace','list_dir','read_chunk','run_shell') NOT NULL,
  `params` json NOT NULL,
  `result` mediumtext,
  `status` enum('ok','error','timeout') NOT NULL DEFAULT 'ok',
  `duration_ms` int DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `Users` (
  `id` int NOT NULL,
  `firstname` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `lastname` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `curp` varchar(18) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `gender` enum('Masculino','Femenino','Otro') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `birthdate` date DEFAULT NULL,
  `email` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `address` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `neighborhood` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `postalcode` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `state` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `country` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `homephone` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `mobilephone` varchar(15) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `role` enum('Alumno','Docente','Administración','Finanzas','Recursos Humanos','Ventas','Marketing','Soporte','Servicio Social','Otros') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `registrationdate` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `profilepicture` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `chat` tinyint NOT NULL,
  `userstatus` enum('Activo','Inactivo') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `chat_preferences` json DEFAULT NULL COMMENT 'Preferencias de chat del usuario'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE TABLE `ModelConfigs` (
  `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `model_id` varchar(120) NOT NULL COMMENT 'ID único del modelo',
  `provider` enum('bedrock','openai','codex','qwen','gemini','mistral','groq','ollama') NOT NULL COMMENT 'Proveedor del modelo',
  `display_name` varchar(255) DEFAULT NULL COMMENT 'Nombre amigable para UI',
  `max_input_tokens` int UNSIGNED DEFAULT NULL,
  `max_output_tokens` int UNSIGNED DEFAULT NULL,
  `input_cost_per_1k` decimal(10,6) DEFAULT '0.000000',
  `output_cost_per_1k` decimal(10,6) DEFAULT '0.000000',
  `supports_streaming` tinyint(1) NOT NULL DEFAULT '1',
  `supports_vision` tinyint(1) NOT NULL DEFAULT '0',
  `supports_tools` tinyint(1) NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `config_json` json DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_`),
  UNIQUE KEY `uq_model_provider` (`model_id`,`provider`),
  KEY `idx_model_configs_provider` (`provider`),
  KEY `idx_model_configs_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Catálogo de modelos disponibles por proveedor';

CREATE TABLE `GithubConnections` (
  `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id_` int NOT NULL,
  `github_username` varchar(255) NOT NULL,
  `github_user_id` varchar(50) DEFAULT NULL,
  `encrypted_token` varbinary(1024) NOT NULL COMMENT 'Token cifrado por la aplicación',
  `encryption_iv` varbinary(16) NOT NULL,
  `encryption_tag` varbinary(16) DEFAULT NULL,
  `key_version` varchar(32) DEFAULT NULL COMMENT 'Versión de la llave de cifrado',
  `token_fingerprint` char(64) DEFAULT NULL COMMENT 'Hash no reversible para auditoría',
  `scopes` json DEFAULT NULL,
  `token_expires_at` timestamp NULL DEFAULT NULL,
  `last_synced_at` timestamp NULL DEFAULT NULL,
  `revoked_at` timestamp NULL DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_`),
  UNIQUE KEY `uq_github_user` (`user_id_`,`github_username`),
  KEY `idx_github_connections_active` (`is_active`),
  KEY `idx_github_connections_user_active` (`user_id_`,`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Conexiones a GitHub con tokens cifrados';

CREATE TABLE `MessageAttachments` (
  `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `message_id_` int NOT NULL COMMENT 'FK a ChatMessages.id_',
  `s3_key` varchar(1024) NOT NULL,
  `original_filename` varchar(255) NOT NULL,
  `mime_type` varchar(128) NOT NULL,
  `size_bytes` bigint UNSIGNED NOT NULL DEFAULT '0',
  `attachment_type` enum('image','video','audio','document','code','archive') NOT NULL DEFAULT 'document',
  `width` int UNSIGNED DEFAULT NULL,
  `height` int UNSIGNED DEFAULT NULL,
  `duration_ms` int UNSIGNED DEFAULT NULL,
  `thumb_s3_key` varchar(1024) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_`),
  KEY `idx_message_attachments_message` (`message_id_`),
  KEY `idx_message_attachments_type` (`attachment_type`),
  KEY `idx_message_attachments_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Adjuntos múltiples por mensaje';

ALTER TABLE `AccessControl`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

ALTER TABLE `calls`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_user_status_created` (`user_id_`,`status`,`created_at`),
  ADD KEY `idx_status_created` (`status`,`created_at`),
  ADD KEY `fk_calls_user_caller` (`from_user_id`);

ALTER TABLE `ChatMessages`
  ADD PRIMARY KEY (`id_`),
  ADD KEY `idx_msgs_session` (`session_id_`),
  ADD KEY `idx_msgs_user` (`user_id_`),
  ADD KEY `idx_messages_session_created` (`session_id_`,`created_at`,`id_`),
  ADD KEY `idx_messages_user_created` (`user_id_`,`created_at`),
  ADD KEY `idx_messages_parent` (`parent_msg_id`),
  ADD FULLTEXT KEY `ft_chat_messages_content` (`content`);

ALTER TABLE `ChatSessions`
  ADD PRIMARY KEY (`id_`),
  ADD KEY `idx_chats_user` (`user_id_`),
  ADD KEY `idx_chats_updated` (`updated_at`),
  ADD KEY `idx_sessions_project` (`project_id_`),
  ADD KEY `idx_pending_summary` (`pending_summary`,`last_compressed_at`),
  ADD KEY `idx_sessions_user_status_updated` (`user_id_`,`status`,`updated_at`),
  ADD KEY `idx_sessions_project_updated` (`project_id_`,`updated_at`),
  ADD FULLTEXT KEY `ft_chat_sessions_title` (`title`);

ALTER TABLE `ChunkEmbeddings`
  ADD PRIMARY KEY (`id_`),
  ADD KEY `idx_ce_chunk` (`chunk_id_`),
  ADD KEY `idx_ce_model` (`model_id`);

ALTER TABLE `EmbeddingJobs`
  ADD PRIMARY KEY (`id_`),
  ADD UNIQUE KEY `uq_embedding_target` (`target_type`,`target_id`,`model_id`),
  ADD KEY `idx_ej_status` (`status`),
  ADD KEY `idx_embedding_jobs_status_created` (`status`,`created_at`);

ALTER TABLE `FileS3`
  ADD PRIMARY KEY (`id_`),
  ADD UNIQUE KEY `uq_files3_user_key` (`user_id_`,`Encriptado`),
  ADD KEY `idx_files_route` (`Ruta`(191)),
  ADD KEY `idx_files_user_found` (`user_id_`,`Found`),
  ADD KEY `idx_files_user_route_found_access` (`user_id_`,`Ruta`(191),`Found`,`AccessType`),
  ADD KEY `idx_files_user_access_found` (`user_id_`,`AccessType`,`Found`);

ALTER TABLE `FileS3_RepairControl`
  ADD PRIMARY KEY (`id_`),
  ADD UNIQUE KEY `uq_prefix` (`Prefix`);

ALTER TABLE `FileS3_RepairLog`
  ADD PRIMARY KEY (`id_`),
  ADD KEY `idx_prefix` (`Prefix`(191)),
  ADD KEY `idx_file` (`FileS3_id`);

ALTER TABLE `FileVersions`
  ADD PRIMARY KEY (`id_`),
  ADD UNIQUE KEY `uq_file_version` (`project_id_`,`original_filename`,`version`),
  ADD KEY `idx_fv_project` (`project_id_`),
  ADD KEY `idx_fv_session` (`session_id_`),
  ADD KEY `fk_fv_message` (`message_id_`);

ALTER TABLE `LintAttempts`
  ADD PRIMARY KEY (`id_`),
  ADD KEY `idx_la_file` (`file_version_id_`),
  ADD KEY `idx_la_success` (`is_success`);

ALTER TABLE `ProjectContext`
  ADD PRIMARY KEY (`id_`),
  ADD KEY `idx_pc_project` (`project_id_`),
  ADD KEY `idx_project_context_source_chunk` (`source_chunk_id`),
  ADD KEY `idx_project_context_type_updated` (`project_id_`,`type`,`updated_at`);

ALTER TABLE `Projects`
  ADD PRIMARY KEY (`id_`),
  ADD UNIQUE KEY `uq_projects_user_slug` (`user_id_`,`slug`),
  ADD KEY `idx_projects_user` (`user_id_`);

ALTER TABLE `ProjectSources`
  ADD PRIMARY KEY (`id_`),
  ADD UNIQUE KEY `uq_source_project_key` (`project_id_`,`s3_key_hash`),
  ADD KEY `idx_ps_s3key_prefix` (`s3_key`(255)),
  ADD KEY `idx_ps_project` (`project_id_`),
  ADD KEY `idx_ps_status` (`status`),
  ADD KEY `fk_ps_files3` (`files3_id_`);

ALTER TABLE `PromptCompilations`
  ADD PRIMARY KEY (`id_`),
  ADD KEY `idx_pc_session` (`session_id_`),
  ADD KEY `idx_pc_status` (`status`),
  ADD KEY `fk_pc_user_msg` (`user_msg_id`);

ALTER TABLE `S3Folders`
  ADD PRIMARY KEY (`id_`),
  ADD UNIQUE KEY `uniq_user_prefix` (`user_id_`,`Prefix`(191)),
  ADD UNIQUE KEY `uq_s3folders_user_prefixhash` (`user_id_`,`PrefixHash`),
  ADD KEY `idx_user_parent` (`user_id_`,`ParentPrefix`(191)),
  ADD KEY `idx_user_found` (`user_id_`,`Found`),
  ADD KEY `idx_user_access` (`user_id_`,`AccessType`),
  ADD KEY `idx_user_parent_found_access` (`user_id_`,`ParentPrefix`(191),`Found`,`AccessType`),
  ADD KEY `idx_folders_user_found` (`user_id_`,`Found`);

ALTER TABLE `SessionContextBlocks`
  ADD PRIMARY KEY (`id_`),
  ADD KEY `idx_scb_session` (`session_id_`),
  ADD KEY `idx_scb_type_locked` (`block_type`,`is_locked`),
  ADD KEY `fk_scb_q_msg` (`question_msg_id`),
  ADD KEY `fk_scb_a_msg` (`answer_msg_id`),
  ADD KEY `idx_scb_has_embedding` (`embedding_model`);

ALTER TABLE `SourceChunks`
  ADD PRIMARY KEY (`id_`),
  ADD KEY `idx_chunks_source` (`source_id_`),
  ADD KEY `idx_chunks_project_type` (`project_id_`,`chunk_type`),
  ADD KEY `idx_chunks_name` (`name`(191));

ALTER TABLE `TokenUsage`
  ADD PRIMARY KEY (`id_`),
  ADD KEY `idx_tu_session` (`session_id_`),
  ADD KEY `idx_tu_phase` (`phase`),
  ADD KEY `fk_tu_message` (`message_id_`),
  ADD KEY `idx_token_usage_session_created` (`session_id_`,`created_at`),
  ADD KEY `idx_token_usage_model_created` (`model_id`,`created_at`),
  ADD KEY `idx_token_usage_phase_created` (`phase`,`created_at`);

ALTER TABLE `ToolCalls`
  ADD PRIMARY KEY (`id_`),
  ADD KEY `idx_tc_session` (`session_id_`),
  ADD KEY `idx_tc_tool` (`tool`),
  ADD KEY `idx_tool_calls_message` (`message_id_`),
  ADD KEY `idx_tool_calls_session_created` (`session_id_`,`created_at`);

ALTER TABLE `Users`
  ADD PRIMARY KEY (`id`);


ALTER TABLE `AccessControl`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

ALTER TABLE `calls`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

ALTER TABLE `ChatMessages`
  MODIFY `id_` int NOT NULL AUTO_INCREMENT;

ALTER TABLE `ChatSessions`
  MODIFY `id_` int NOT NULL AUTO_INCREMENT;

ALTER TABLE `ChunkEmbeddings`
  MODIFY `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

ALTER TABLE `EmbeddingJobs`
  MODIFY `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

ALTER TABLE `FileS3`
  MODIFY `id_` int NOT NULL AUTO_INCREMENT;

ALTER TABLE `FileS3_RepairControl`
  MODIFY `id_` int NOT NULL AUTO_INCREMENT;

ALTER TABLE `FileS3_RepairLog`
  MODIFY `id_` bigint NOT NULL AUTO_INCREMENT;

ALTER TABLE `FileVersions`
  MODIFY `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

ALTER TABLE `LintAttempts`
  MODIFY `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

ALTER TABLE `ProjectContext`
  MODIFY `id_` int NOT NULL AUTO_INCREMENT;

ALTER TABLE `Projects`
  MODIFY `id_` int NOT NULL AUTO_INCREMENT;

ALTER TABLE `ProjectSources`
  MODIFY `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

ALTER TABLE `PromptCompilations`
  MODIFY `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

ALTER TABLE `S3Folders`
  MODIFY `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

ALTER TABLE `SessionContextBlocks`
  MODIFY `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

ALTER TABLE `SourceChunks`
  MODIFY `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

ALTER TABLE `TokenUsage`
  MODIFY `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

ALTER TABLE `ToolCalls`
  MODIFY `id_` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

ALTER TABLE `Users`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;


ALTER TABLE `AccessControl`
  ADD CONSTRAINT `AccessControl_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `Users` (`id`);

ALTER TABLE `calls`
  ADD CONSTRAINT `fk_calls_user_caller` FOREIGN KEY (`from_user_id`) REFERENCES `Users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_calls_user_receiver` FOREIGN KEY (`user_id_`) REFERENCES `Users` (`id`) ON UPDATE CASCADE;

ALTER TABLE `ChatMessages`
  ADD CONSTRAINT `fk_msgs_session` FOREIGN KEY (`session_id_`) REFERENCES `ChatSessions` (`id_`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_msgs_user` FOREIGN KEY (`user_id_`) REFERENCES `Users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_messages_parent` FOREIGN KEY (`parent_msg_id`) REFERENCES `ChatMessages` (`id_`) ON DELETE SET NULL;

ALTER TABLE `ChatSessions`
  ADD CONSTRAINT `fk_chats_user` FOREIGN KEY (`user_id_`) REFERENCES `Users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_sessions_project` FOREIGN KEY (`project_id_`) REFERENCES `Projects` (`id_`) ON DELETE SET NULL;

ALTER TABLE `ChunkEmbeddings`
  ADD CONSTRAINT `fk_ce_chunk` FOREIGN KEY (`chunk_id_`) REFERENCES `SourceChunks` (`id_`) ON DELETE CASCADE;

ALTER TABLE `FileVersions`
  ADD CONSTRAINT `fk_fv_message` FOREIGN KEY (`message_id_`) REFERENCES `ChatMessages` (`id_`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_fv_project` FOREIGN KEY (`project_id_`) REFERENCES `Projects` (`id_`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_fv_session` FOREIGN KEY (`session_id_`) REFERENCES `ChatSessions` (`id_`) ON DELETE SET NULL;

ALTER TABLE `LintAttempts`
  ADD CONSTRAINT `fk_la_file_version` FOREIGN KEY (`file_version_id_`) REFERENCES `FileVersions` (`id_`) ON DELETE CASCADE;

ALTER TABLE `ProjectContext`
  ADD CONSTRAINT `fk_pc_project` FOREIGN KEY (`project_id_`) REFERENCES `Projects` (`id_`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_project_context_source_chunk` FOREIGN KEY (`source_chunk_id`) REFERENCES `SourceChunks` (`id_`) ON DELETE SET NULL;

ALTER TABLE `Projects`
  ADD CONSTRAINT `fk_projects_user` FOREIGN KEY (`user_id_`) REFERENCES `Users` (`id`) ON DELETE CASCADE;

ALTER TABLE `FileS3`
  ADD CONSTRAINT `fk_files3_user` FOREIGN KEY (`user_id_`) REFERENCES `Users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `GithubConnections`
  ADD CONSTRAINT `fk_github_connections_user` FOREIGN KEY (`user_id_`) REFERENCES `Users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `MessageAttachments`
  ADD CONSTRAINT `fk_message_attachments_message` FOREIGN KEY (`message_id_`) REFERENCES `ChatMessages` (`id_`) ON DELETE CASCADE;

ALTER TABLE `ProjectSources`
  ADD CONSTRAINT `fk_ps_files3` FOREIGN KEY (`files3_id_`) REFERENCES `FileS3` (`id_`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_ps_project` FOREIGN KEY (`project_id_`) REFERENCES `Projects` (`id_`) ON DELETE CASCADE;

ALTER TABLE `PromptCompilations`
  ADD CONSTRAINT `fk_pc_session` FOREIGN KEY (`session_id_`) REFERENCES `ChatSessions` (`id_`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_pc_user_msg` FOREIGN KEY (`user_msg_id`) REFERENCES `ChatMessages` (`id_`) ON DELETE CASCADE;

ALTER TABLE `SessionContextBlocks`
  ADD CONSTRAINT `fk_scb_a_msg` FOREIGN KEY (`answer_msg_id`) REFERENCES `ChatMessages` (`id_`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_scb_q_msg` FOREIGN KEY (`question_msg_id`) REFERENCES `ChatMessages` (`id_`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_scb_session` FOREIGN KEY (`session_id_`) REFERENCES `ChatSessions` (`id_`) ON DELETE CASCADE;

ALTER TABLE `SourceChunks`
  ADD CONSTRAINT `fk_chunks_project` FOREIGN KEY (`project_id_`) REFERENCES `Projects` (`id_`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_chunks_source` FOREIGN KEY (`source_id_`) REFERENCES `ProjectSources` (`id_`) ON DELETE CASCADE;

ALTER TABLE `TokenUsage`
  ADD CONSTRAINT `fk_tu_message` FOREIGN KEY (`message_id_`) REFERENCES `ChatMessages` (`id_`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_tu_session` FOREIGN KEY (`session_id_`) REFERENCES `ChatSessions` (`id_`) ON DELETE CASCADE;

ALTER TABLE `ToolCalls`
  ADD CONSTRAINT `fk_tc_session` FOREIGN KEY (`session_id_`) REFERENCES `ChatSessions` (`id_`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_tool_calls_message` FOREIGN KEY (`message_id_`) REFERENCES `ChatMessages` (`id_`) ON DELETE SET NULL;

INSERT INTO `ModelConfigs` (`model_id`, `provider`, `display_name`, `max_input_tokens`, `max_output_tokens`, `input_cost_per_1k`, `output_cost_per_1k`, `supports_streaming`, `supports_vision`, `supports_tools`, `is_active`) VALUES
('anthropic.claude-3-5-sonnet-20241022-v2:0', 'bedrock', 'Claude 3.5 Sonnet v2', 200000, 8192, 0.003000, 0.015000, 1, 1, 1, 1),
('anthropic.claude-3-opus-20240229-v1:0', 'bedrock', 'Claude 3 Opus', 200000, 4096, 0.015000, 0.075000, 1, 1, 1, 1),
('anthropic.claude-3-sonnet-20240229-v1:0', 'bedrock', 'Claude 3 Sonnet', 200000, 4096, 0.003000, 0.015000, 1, 1, 1, 1),
('anthropic.claude-3-haiku-20240307-v1:0', 'bedrock', 'Claude 3 Haiku', 200000, 4096, 0.000250, 0.001250, 1, 1, 1, 1),
('amazon.titan-text-premier-v1:0', 'bedrock', 'Titan Text Premier', 32000, 8192, 0.000500, 0.001500, 1, 0, 0, 1),
('amazon.titan-embed-text-v2:0', 'bedrock', 'Titan Embed Text v2', 8192, NULL, 0.000020, 0.000000, 0, 0, 0, 1),
('gpt-4o', 'openai', 'GPT-4o', 128000, 16384, 0.005000, 0.015000, 1, 1, 1, 0),
('gpt-4o-mini', 'openai', 'GPT-4o Mini', 128000, 16384, 0.000150, 0.000600, 1, 1, 1, 0),
('qwen2.5-coder:32b', 'ollama', 'Qwen2.5 Coder 32B', 32000, 8192, 0.000000, 0.000000, 1, 0, 1, 0),
('qwen2.5:72b', 'ollama', 'Qwen2.5 72B', 32000, 8192, 0.000000, 0.000000, 1, 0, 0, 0);

COMMIT;
