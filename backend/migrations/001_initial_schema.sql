-- ============================================================================
-- INITIAL SCHEMA - AI SaaS Professional Database
-- ============================================================================
-- MySQL 8 Compatible
-- Charset: utf8mb4 | Collation: utf8mb4_unicode_ci
-- Naming Convention: snake_case (lowercase only)
-- Architecture: Modular domain-driven design
-- ============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";
START TRANSACTION;

-- ============================================================================
-- DOMAIN: CORE / USERS
-- ============================================================================

CREATE TABLE users (
  id INT NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL COMMENT 'Argon2id or bcrypt hash',
  firstname VARCHAR(255) NOT NULL,
  lastname VARCHAR(255) NOT NULL,
  curp VARCHAR(18) NOT NULL,
  gender ENUM('masculino', 'femenino', 'otro') NOT NULL,
  birthdate DATE DEFAULT NULL,
  address VARCHAR(255) DEFAULT NULL,
  neighborhood VARCHAR(255) DEFAULT NULL,
  postal_code VARCHAR(10) DEFAULT NULL,
  state VARCHAR(255) DEFAULT NULL,
  country VARCHAR(255) DEFAULT NULL,
  home_phone VARCHAR(15) DEFAULT NULL,
  mobile_phone VARCHAR(15) DEFAULT NULL,
  role ENUM('alumno', 'docente', 'administracion', 'finanzas', 'recursos_humanos', 'ventas', 'marketing', 'soporte', 'servicio_social', 'otros') NOT NULL,
  status ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
  chat_enabled TINYINT(1) NOT NULL DEFAULT 1,
  profile_picture VARCHAR(255) DEFAULT NULL,
  chat_preferences JSON DEFAULT NULL COMMENT 'Preferencias de chat del usuario',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_status (status),
  KEY idx_users_role (role),
  KEY idx_users_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Usuarios del sistema';

-- ============================================================================
-- DOMAIN: AUDIT / ACCESS CONTROL
-- ============================================================================

CREATE TABLE access_logs (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT DEFAULT NULL,
  action ENUM('inicio_sesion', 'cierre_sesion', 'cambio_contrasena', 'otro') NOT NULL,
  ip_address VARCHAR(45) DEFAULT NULL,
  action_details TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_access_logs_user (user_id),
  KEY idx_access_logs_action (action),
  KEY idx_access_logs_created (created_at),
  CONSTRAINT fk_access_logs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Registro de auditoría de accesos';

-- ============================================================================
-- DOMAIN: COMMUNICATION / CALLS
-- ============================================================================

CREATE TABLE calls (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  caller_user_id INT DEFAULT NULL,
  receiver_user_id INT NOT NULL,
  from_number VARCHAR(191) DEFAULT NULL,
  to_number VARCHAR(191) DEFAULT NULL,
  status ENUM('ringing', 'accepted', 'rejected', 'ended') NOT NULL DEFAULT 'ringing',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  accepted_at TIMESTAMP NULL DEFAULT NULL,
  rejected_at TIMESTAMP NULL DEFAULT NULL,
  ended_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_calls_receiver_status_created (receiver_user_id, status, created_at),
  KEY idx_calls_status_created (status, created_at),
  KEY idx_calls_caller (caller_user_id),
  CONSTRAINT fk_calls_user_caller FOREIGN KEY (caller_user_id) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_calls_user_receiver FOREIGN KEY (receiver_user_id) REFERENCES users (id) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Registro de llamadas entre usuarios';

-- ============================================================================
-- DOMAIN: PROJECTS
-- ============================================================================

CREATE TABLE projects (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(120) NOT NULL,
  description TEXT,
  language VARCHAR(50) DEFAULT NULL,
  framework VARCHAR(100) DEFAULT NULL,
  root_prefix VARCHAR(1024) NOT NULL,
  status ENUM('active', 'archived', 'deleted') NOT NULL DEFAULT 'active',
  meta JSON DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_projects_user_slug (user_id, slug),
  KEY idx_projects_user (user_id),
  KEY idx_projects_status (status),
  KEY idx_projects_user_status (user_id, status),
  CONSTRAINT fk_projects_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Proyectos de código';

-- ============================================================================
-- DOMAIN: CHAT / CONVERSATIONS
-- ============================================================================

CREATE TABLE chat_sessions (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  project_id INT DEFAULT NULL,
  title VARCHAR(255) NOT NULL,
  model_id VARCHAR(255) NOT NULL,
  provider VARCHAR(50) DEFAULT NULL,
  status ENUM('open', 'archived', 'closed') NOT NULL DEFAULT 'open',
  meta TEXT,
  context_summary TEXT,
  context_level TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '0: crudo, 1: resumen x5, 2: macro x20, 3: épico x80',
  last_compressed_at TIMESTAMP NULL DEFAULT NULL COMMENT 'Última vez que se ejecutó la compresión de contexto',
  pending_summary TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Bandera anti-ciclo: 1 = hay bloques level_0 nuevos esperando resumen',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_chat_sessions_user (user_id),
  KEY idx_chat_sessions_project (project_id),
  KEY idx_chat_sessions_status (status),
  KEY idx_chat_sessions_user_status_updated (user_id, status, updated_at),
  KEY idx_chat_sessions_project_updated (project_id, updated_at),
  FULLTEXT KEY ft_chat_sessions_title (title),
  CONSTRAINT fk_chat_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_chat_sessions_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Sesiones de chat por proyecto';

CREATE TABLE chat_messages (
  id INT NOT NULL AUTO_INCREMENT,
  session_id INT NOT NULL,
  user_id INT NOT NULL,
  parent_message_id INT DEFAULT NULL COMMENT 'Para rastrear ediciones o reintentos',
  role ENUM('system', 'user', 'assistant', 'tool') NOT NULL,
  content_type ENUM('text', 'image', 'video', 'audio', 'file') NOT NULL DEFAULT 'text',
  content LONGTEXT NOT NULL,
  s3_key VARCHAR(1024) DEFAULT NULL,
  mime_type VARCHAR(128) DEFAULT NULL,
  size_bytes BIGINT DEFAULT NULL,
  thumb_s3_key VARCHAR(1024) DEFAULT NULL,
  duration_ms INT DEFAULT NULL,
  model_id VARCHAR(255) DEFAULT NULL,
  stop_reason VARCHAR(32) DEFAULT NULL,
  prompt_tokens INT DEFAULT NULL,
  completion_tokens INT DEFAULT NULL,
  latency_ms INT DEFAULT NULL,
  meta TEXT,
  is_primordial TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1 = El usuario marcó esta respuesta como verdad absoluta',
  phase ENUM('compile', 'respond', 'lint_fix', 'embedding') NOT NULL DEFAULT 'respond' COMMENT 'Fase del pipeline',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_chat_messages_session (session_id),
  KEY idx_chat_messages_user (user_id),
  KEY idx_chat_messages_session_created (session_id, created_at, id),
  KEY idx_chat_messages_user_created (user_id, created_at),
  KEY idx_chat_messages_parent (parent_message_id),
  FULLTEXT KEY ft_chat_messages_content (content),
  CONSTRAINT fk_chat_messages_session FOREIGN KEY (session_id) REFERENCES chat_sessions (id) ON DELETE CASCADE,
  CONSTRAINT fk_chat_messages_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_chat_messages_parent FOREIGN KEY (parent_message_id) REFERENCES chat_messages (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Mensajes dentro de sesiones de chat';

CREATE TABLE message_attachments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  message_id INT NOT NULL,
  s3_key VARCHAR(1024) NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  mime_type VARCHAR(128) NOT NULL,
  size_bytes BIGINT UNSIGNED NOT NULL DEFAULT 0,
  attachment_type ENUM('image', 'video', 'audio', 'document', 'code', 'archive') NOT NULL DEFAULT 'document',
  width INT UNSIGNED DEFAULT NULL,
  height INT UNSIGNED DEFAULT NULL,
  duration_ms INT UNSIGNED DEFAULT NULL,
  thumb_s3_key VARCHAR(1024) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_message_attachments_message (message_id),
  KEY idx_message_attachments_type (attachment_type),
  KEY idx_message_attachments_created (created_at),
  CONSTRAINT fk_message_attachments_message FOREIGN KEY (message_id) REFERENCES chat_messages (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Adjuntos múltiples por mensaje';

-- ============================================================================
-- DOMAIN: CHAT CONTEXT MANAGEMENT
-- ============================================================================

CREATE TABLE session_context_blocks (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id INT NOT NULL,
  block_type ENUM('primordial', 'level_0', 'level_1', 'level_2', 'level_3') NOT NULL DEFAULT 'level_0' COMMENT 'Jerarquía de compresión',
  question_message_id INT DEFAULT NULL COMMENT 'ID del mensaje de pregunta',
  answer_message_id INT DEFAULT NULL COMMENT 'ID del mensaje de respuesta',
  content_preview MEDIUMTEXT COMMENT 'Contexto completo del bloque',
  s3_path VARCHAR(1024) DEFAULT NULL COMMENT 'Ruta al contenido completo en S3',
  is_locked TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1 = No comprimir automáticamente',
  source_ids JSON DEFAULT NULL COMMENT 'IDs de bloques originales que formaron este resumen',
  token_count INT DEFAULT 0,
  embedding BLOB COMMENT 'Vector binario float32 little-endian',
  embedding_json JSON DEFAULT NULL COMMENT 'Fallback legible del vector',
  embedding_model VARCHAR(120) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_session_context_blocks_session (session_id),
  KEY idx_session_context_blocks_type_locked (block_type, is_locked),
  KEY idx_session_context_blocks_has_embedding (embedding_model),
  CONSTRAINT fk_session_context_blocks_session FOREIGN KEY (session_id) REFERENCES chat_sessions (id) ON DELETE CASCADE,
  CONSTRAINT fk_session_context_blocks_question FOREIGN KEY (question_message_id) REFERENCES chat_messages (id) ON DELETE SET NULL,
  CONSTRAINT fk_session_context_blocks_answer FOREIGN KEY (answer_message_id) REFERENCES chat_messages (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Bloques de contexto comprimido por sesión';

CREATE TABLE prompt_compilations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id INT NOT NULL,
  user_message_id INT NOT NULL COMMENT 'Mensaje original del usuario que desencadenó esto',
  compiled_prompt MEDIUMTEXT NOT NULL COMMENT 'Prompt fusionado generado por IA',
  used_context_ids JSON DEFAULT NULL COMMENT 'IDs de contexto usados para trazabilidad',
  used_code_refs JSON DEFAULT NULL COMMENT 'Referencias de código usadas',
  notes_for_user TEXT COMMENT 'Advertencias de la IA compiladora',
  was_edited_by_user TINYINT(1) NOT NULL DEFAULT 0,
  edited_diff TEXT COMMENT 'Diferencia entre prompt compilado y aprobación del usuario',
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_prompt_compilations_session (session_id),
  KEY idx_prompt_compilations_status (status),
  CONSTRAINT fk_prompt_compilations_session FOREIGN KEY (session_id) REFERENCES chat_sessions (id) ON DELETE CASCADE,
  CONSTRAINT fk_prompt_compilations_user_message FOREIGN KEY (user_message_id) REFERENCES chat_messages (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Compilaciones de prompt con contexto';

-- ============================================================================
-- DOMAIN: AI / TOOL EXECUTION
-- ============================================================================

CREATE TABLE tool_calls (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id INT NOT NULL,
  message_id INT DEFAULT NULL,
  tool ENUM('grep', 'view', 'search', 'str_replace', 'list_dir', 'read_chunk', 'run_shell') NOT NULL,
  params JSON NOT NULL,
  result MEDIUMTEXT,
  status ENUM('ok', 'error', 'timeout') NOT NULL DEFAULT 'ok',
  duration_ms INT DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tool_calls_session (session_id),
  KEY idx_tool_calls_tool (tool),
  KEY idx_tool_calls_message (message_id),
  KEY idx_tool_calls_session_created (session_id, created_at),
  CONSTRAINT fk_tool_calls_session FOREIGN KEY (session_id) REFERENCES chat_sessions (id) ON DELETE CASCADE,
  CONSTRAINT fk_tool_calls_message FOREIGN KEY (message_id) REFERENCES chat_messages (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Ejecuciones de herramientas de IA';

CREATE TABLE token_usage (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id INT NOT NULL,
  message_id INT DEFAULT NULL,
  phase ENUM('compile', 'respond', 'lint_fix', 'embedding') NOT NULL,
  model_id VARCHAR(120) NOT NULL,
  input_tokens INT NOT NULL DEFAULT 0,
  output_tokens INT NOT NULL DEFAULT 0,
  estimated_cost_usd DECIMAL(10,6) NOT NULL DEFAULT '0.000000',
  duration_ms INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_token_usage_session (session_id),
  KEY idx_token_usage_phase (phase),
  KEY idx_token_usage_message (message_id),
  KEY idx_token_usage_session_created (session_id, created_at),
  KEY idx_token_usage_model_created (model_id, created_at),
  KEY idx_token_usage_phase_created (phase, created_at),
  CONSTRAINT fk_token_usage_session FOREIGN KEY (session_id) REFERENCES chat_sessions (id) ON DELETE CASCADE,
  CONSTRAINT fk_token_usage_message FOREIGN KEY (message_id) REFERENCES chat_messages (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Uso de tokens y costos por operación';

CREATE TABLE model_configs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  model_id VARCHAR(120) NOT NULL COMMENT 'ID único del modelo',
  provider ENUM('bedrock', 'openai', 'codex', 'qwen', 'gemini', 'mistral', 'groq', 'ollama') NOT NULL,
  display_name VARCHAR(255) DEFAULT NULL COMMENT 'Nombre amigable para UI',
  max_input_tokens INT UNSIGNED DEFAULT NULL,
  max_output_tokens INT UNSIGNED DEFAULT NULL,
  input_cost_per_1k DECIMAL(10,6) DEFAULT '0.000000',
  output_cost_per_1k DECIMAL(10,6) DEFAULT '0.000000',
  supports_streaming TINYINT(1) NOT NULL DEFAULT 1,
  supports_vision TINYINT(1) NOT NULL DEFAULT 0,
  supports_tools TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  config_json JSON DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_model_provider (model_id, provider),
  KEY idx_model_configs_provider (provider),
  KEY idx_model_configs_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Catálogo de modelos disponibles por proveedor';

-- ============================================================================
-- DOMAIN: EMBEDDINGS / VECTOR SEARCH
-- ============================================================================

CREATE TABLE embedding_jobs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  target_type ENUM('session_block', 'source_chunk', 'project_context') NOT NULL,
  target_id BIGINT UNSIGNED NOT NULL COMMENT 'ID de la tabla objetivo',
  model_id VARCHAR(120) NOT NULL DEFAULT 'amazon.titan-embed-text-v2:0',
  status ENUM('pending', 'processing', 'completed', 'failed') NOT NULL DEFAULT 'pending',
  error_message TEXT,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_embedding_target (target_type, target_id, model_id),
  KEY idx_embedding_jobs_status (status),
  KEY idx_embedding_jobs_status_created (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Cola de trabajos de embedding';

-- ============================================================================
-- DOMAIN: SOURCE CODE INDEXING
-- ============================================================================

CREATE TABLE project_sources (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id INT NOT NULL,
  file_s3_id INT DEFAULT NULL,
  s3_key VARCHAR(1024) NOT NULL,
  s3_key_hash CHAR(64) GENERATED ALWAYS AS (SHA2(s3_key, 256)) STORED,
  filename VARCHAR(255) NOT NULL,
  mime_type VARCHAR(128) DEFAULT NULL,
  size_bytes BIGINT DEFAULT 0,
  language VARCHAR(50) DEFAULT NULL,
  sha256 CHAR(64) DEFAULT NULL,
  status ENUM('pending', 'indexed', 'stale', 'error') NOT NULL DEFAULT 'pending',
  indexed_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_source_project_key (project_id, s3_key_hash),
  KEY idx_project_sources_s3key (s3_key(255)),
  KEY idx_project_sources_project (project_id),
  KEY idx_project_sources_status (status),
  CONSTRAINT fk_project_sources_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_project_sources_file_s3 FOREIGN KEY (file_s3_id) REFERENCES file_s3 (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Archivos fuente indexados por proyecto';

CREATE TABLE source_chunks (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  source_id BIGINT UNSIGNED NOT NULL,
  project_id INT NOT NULL,
  chunk_type ENUM('file', 'namespace', 'class', 'trait', 'interface', 'function', 'method', 'block', 'comment', 'docstring', 'import', 'other') NOT NULL,
  name VARCHAR(255) DEFAULT NULL,
  parent_name VARCHAR(255) DEFAULT NULL,
  signature TEXT,
  content MEDIUMTEXT NOT NULL,
  start_line INT NOT NULL DEFAULT 0,
  end_line INT NOT NULL DEFAULT 0,
  token_count INT DEFAULT 0,
  checksum CHAR(64) DEFAULT NULL,
  meta JSON DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_source_chunks_source (source_id),
  KEY idx_source_chunks_project_type (project_id, chunk_type),
  KEY idx_source_chunks_name (name(191)),
  CONSTRAINT fk_source_chunks_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_source_chunks_source FOREIGN KEY (source_id) REFERENCES project_sources (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Fragmentos de código parseados';

CREATE TABLE chunk_embeddings (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  chunk_id BIGINT UNSIGNED NOT NULL,
  model_id VARCHAR(120) NOT NULL COMMENT 'ej. amazon.titan-embed-text-v2:0',
  dimensions SMALLINT UNSIGNED NOT NULL DEFAULT 1024 COMMENT 'dimensión del vector',
  embedding BLOB NOT NULL COMMENT 'vector binario (float32 little-endian)',
  embedding_json JSON DEFAULT NULL COMMENT 'fallback legible: [0.012, -0.034, ...]',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_chunk_embeddings_chunk (chunk_id),
  KEY idx_chunk_embeddings_model (model_id),
  CONSTRAINT fk_chunk_embeddings_chunk FOREIGN KEY (chunk_id) REFERENCES source_chunks (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Embeddings vectoriales de fragmentos de código';

CREATE TABLE project_context (
  id INT NOT NULL AUTO_INCREMENT,
  project_id INT NOT NULL,
  type ENUM('rule', 'decision', 'fact', 'style', 'todo', 'note') NOT NULL,
  title VARCHAR(255) DEFAULT NULL,
  content TEXT NOT NULL,
  source_chunk_id BIGINT UNSIGNED DEFAULT NULL,
  embedding LONGTEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_project_context_project (project_id),
  KEY idx_project_context_source_chunk (source_chunk_id),
  KEY idx_project_context_type_updated (project_id, type, updated_at),
  CONSTRAINT fk_project_context_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_project_context_source_chunk FOREIGN KEY (source_chunk_id) REFERENCES source_chunks (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Contexto manual del proyecto (reglas, decisiones, etc.)';

-- ============================================================================
-- DOMAIN: FILE VERSIONS / LINTING
-- ============================================================================

CREATE TABLE file_versions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id INT NOT NULL,
  session_id INT DEFAULT NULL,
  message_id INT DEFAULT NULL COMMENT 'Mensaje que generó esta versión',
  original_filename VARCHAR(255) NOT NULL COMMENT 'Nombre con el que se descarga',
  version VARCHAR(50) NOT NULL COMMENT 'ej. 1, 1.1, 1.2.1',
  s3_path VARCHAR(1024) NOT NULL COMMENT 'Ruta al archivo completo en S3',
  diff_summary TEXT COMMENT 'Resumen de cambios',
  is_stable TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1 = Versión estable/consolidada',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_file_version (project_id, original_filename, version),
  KEY idx_file_versions_project (project_id),
  KEY idx_file_versions_session (session_id),
  KEY idx_file_versions_message (message_id),
  CONSTRAINT fk_file_versions_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_file_versions_session FOREIGN KEY (session_id) REFERENCES chat_sessions (id) ON DELETE SET NULL,
  CONSTRAINT fk_file_versions_message FOREIGN KEY (message_id) REFERENCES chat_messages (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Versiones de archivos generadas por IA';

CREATE TABLE lint_attempts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  file_version_id BIGINT UNSIGNED NOT NULL,
  attempt_number TINYINT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Número de intento en la escalera',
  model_used VARCHAR(120) NOT NULL COMMENT 'ej. anthropic.claude-3-haiku-20240307-v1:0',
  error_message TEXT COMMENT 'Salida de php -l, eslint, etc.',
  is_success TINYINT(1) NOT NULL DEFAULT 0,
  duration_ms INT DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_lint_attempts_file_version (file_version_id),
  KEY idx_lint_attempts_success (is_success),
  CONSTRAINT fk_lint_attempts_file_version FOREIGN KEY (file_version_id) REFERENCES file_versions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Intentos de linting automático';

-- ============================================================================
-- DOMAIN: STORAGE / S3
-- ============================================================================

CREATE TABLE file_s3 (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  encrypted_name VARCHAR(255) NOT NULL,
  size_bytes BIGINT NOT NULL,
  metadata TEXT,
  path VARCHAR(256) NOT NULL,
  found TINYINT(1) NOT NULL DEFAULT 0,
  access_type ENUM('normal', 'secure', 'unlocked') NOT NULL DEFAULT 'normal',
  password_hash VARCHAR(255) DEFAULT NULL,
  secure_hint VARCHAR(255) DEFAULT NULL,
  secure_updated_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_file_s3_user_encrypted (user_id, encrypted_name),
  KEY idx_file_s3_path (path(191)),
  KEY idx_file_s3_user_found (user_id, found),
  KEY idx_file_s3_user_access_found (user_id, access_type, found),
  CONSTRAINT fk_file_s3_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Archivos almacenados en S3';

CREATE TABLE s3_folders (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL DEFAULT 0,
  prefix VARCHAR(1024) NOT NULL,
  name VARCHAR(255) NOT NULL,
  parent_prefix VARCHAR(1024) DEFAULT NULL,
  found TINYINT(1) NOT NULL DEFAULT 0,
  access_type ENUM('normal', 'secure') NOT NULL DEFAULT 'normal',
  password_hash VARCHAR(255) DEFAULT NULL,
  secure_hint VARCHAR(255) DEFAULT NULL,
  secure_updated_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  prefix_hash BINARY(32) GENERATED ALWAYS AS (UNHEX(SHA2(prefix, 256))) STORED,
  PRIMARY KEY (id),
  UNIQUE KEY uq_s3_folders_user_prefix (user_id, prefix(191)),
  UNIQUE KEY uq_s3_folders_user_prefix_hash (user_id, prefix_hash),
  KEY idx_s3_folders_user_parent (user_id, parent_prefix(191)),
  KEY idx_s3_folders_user_found (user_id, found),
  KEY idx_s3_folders_user_access (user_id, access_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Carpetas en S3';

CREATE TABLE file_s3_repair_control (
  id INT NOT NULL AUTO_INCREMENT,
  prefix VARCHAR(512) NOT NULL,
  status ENUM('pendiente', 'procesando', 'revisado', 'error') NOT NULL DEFAULT 'pendiente',
  last_message TEXT,
  total_s3 INT NOT NULL DEFAULT 0,
  total_bd INT NOT NULL DEFAULT 0,
  total_acciones INT NOT NULL DEFAULT 0,
  last_processed_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_file_s3_repair_control_prefix (prefix)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Control de reparación de S3';

CREATE TABLE file_s3_repair_log (
  id BIGINT NOT NULL AUTO_INCREMENT,
  prefix VARCHAR(512) NOT NULL,
  file_s3_id INT DEFAULT NULL,
  action ENUM('keep', 'update_encriptado', 'delete_duplicate', 'missing_in_s3', 'warning') NOT NULL,
  name VARCHAR(255) DEFAULT NULL,
  encrypted_name_before VARCHAR(255) DEFAULT NULL,
  encrypted_name_after VARCHAR(255) DEFAULT NULL,
  s3_key VARCHAR(1024) DEFAULT NULL,
  details TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_file_s3_repair_log_prefix (prefix(191)),
  KEY idx_file_s3_repair_log_file (file_s3_id),
  CONSTRAINT fk_file_s3_repair_log_file FOREIGN KEY (file_s3_id) REFERENCES file_s3 (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Log de reparaciones de S3';

-- ============================================================================
-- DOMAIN: INTEGRATIONS / GITHUB
-- ============================================================================

CREATE TABLE github_connections (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  github_username VARCHAR(255) NOT NULL,
  github_user_id VARCHAR(50) DEFAULT NULL,
  encrypted_token VARBINARY(1024) NOT NULL COMMENT 'Token cifrado por la aplicación',
  encryption_iv VARBINARY(16) NOT NULL,
  encryption_tag VARBINARY(16) DEFAULT NULL,
  key_version VARCHAR(32) DEFAULT NULL COMMENT 'Versión de la llave de cifrado',
  token_fingerprint CHAR(64) DEFAULT NULL COMMENT 'Hash no reversible para auditoría',
  scopes JSON DEFAULT NULL,
  token_expires_at TIMESTAMP NULL DEFAULT NULL,
  last_synced_at TIMESTAMP NULL DEFAULT NULL,
  revoked_at TIMESTAMP NULL DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_github_user (user_id, github_username),
  KEY idx_github_connections_active (is_active),
  KEY idx_github_connections_user_active (user_id, is_active),
  CONSTRAINT fk_github_connections_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Conexiones a GitHub con tokens cifrados';

-- ============================================================================
-- SEED DATA: MODEL CONFIGS
-- ============================================================================

INSERT INTO model_configs (model_id, provider, display_name, max_input_tokens, max_output_tokens, input_cost_per_1k, output_cost_per_1k, supports_streaming, supports_vision, supports_tools, is_active) VALUES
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
