-- ============================================
-- AI Chat Platform - Database Schema
-- ============================================
-- PostgreSQL 16+
-- Ejecutar en orden: 001_*.sql, 002_*.sql, etc.

-- ============================================
-- 001: Extensiones y tipos base
-- ============================================

-- UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enum types para validación a nivel de BD
CREATE TYPE message_role AS ENUM ('user', 'assistant', 'system', 'tool');
CREATE TYPE message_status AS ENUM ('pending', 'streaming', 'complete', 'error');
CREATE TYPE attachment_processing_status AS ENUM ('pending', 'processing', 'completed', 'failed');

-- ============================================
-- 002: Tabla de Usuarios
-- ============================================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255), -- nullable para OAuth-only
    
    name VARCHAR(100) NOT NULL,
    avatar_url TEXT,
    
    -- Preferencias globales (JSONB para flexibilidad)
    preferences JSONB NOT NULL DEFAULT '{
        "theme": "dark",
        "language": "es",
        "default_model": "gpt-4",
        "font_size": "medium",
        "custom_instructions": ""
    }'::jsonb,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 003: Tabla de Proyectos
-- ============================================

CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    name VARCHAR(255) NOT NULL,
    description TEXT,
    
    color VARCHAR(7) DEFAULT '#6366f1', -- índigo por defecto
    icon VARCHAR(50) DEFAULT 'folder',
    
    -- Contexto específico del proyecto
    system_prompt TEXT,
    default_model VARCHAR(100),
    
    -- Archivos de referencia permanentes (array de attachment IDs)
    reference_file_ids UUID[] DEFAULT ARRAY[]::UUID[],
    
    is_pinned BOOLEAN DEFAULT FALSE,
    is_archived BOOLEAN DEFAULT FALSE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 004: Tabla de Sesiones de Chat
-- ============================================

CREATE TABLE chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    title VARCHAR(255) NOT NULL DEFAULT 'Nueva conversación',
    model VARCHAR(100) NOT NULL REFERENCES model_configs(name),
    
    -- Overrides de preferencias a nivel sesión
    custom_system_prompt TEXT,
    
    is_pinned BOOLEAN DEFAULT FALSE,
    is_archived BOOLEAN DEFAULT FALSE,
    
    last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 005: Tabla de Mensajes (Contrato JSON estricto)
-- ============================================

CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    
    -- Campos del contrato JSON
    role message_role NOT NULL,
    content TEXT NOT NULL,
    content_type VARCHAR(50) DEFAULT 'markdown',
    status message_status NOT NULL DEFAULT 'complete',
    
    -- Metadata del contrato JSON
    model VARCHAR(100) REFERENCES model_configs(name),
    usage JSONB DEFAULT '{"input_tokens": 0, "output_tokens": 0}'::jsonb,
    tool_calls JSONB DEFAULT '[]'::jsonb,
    
    -- Tracking adicional
    error_message TEXT,
    response_time_ms INTEGER,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 006: Tabla de Adjuntos (S3 con URLs firmadas)
-- ============================================

CREATE TABLE attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message_id UUID REFERENCES messages(id) ON DELETE SET NULL,
    session_id UUID REFERENCES chat_sessions(id) ON DELETE SET NULL,
    
    filename VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    size_bytes BIGINT NOT NULL,
    
    -- S3 storage
    s3_bucket VARCHAR(255) NOT NULL,
    s3_key VARCHAR(500) NOT NULL,
    s3_region VARCHAR(50) DEFAULT 'us-east-1',
    
    -- Estado de procesamiento (OCR, extracción de texto)
    processing_status attachment_processing_status DEFAULT 'pending',
    extracted_text TEXT,
    processing_error TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 007: Conexiones GitHub (Tokens cifrados)
-- ============================================

CREATE TABLE github_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Token cifrado (AES-256-GCM)
    encrypted_access_token BYTEA NOT NULL,
    encryption_nonce BYTEA NOT NULL,
    
    -- Metadata
    github_user_id INTEGER,
    github_username VARCHAR(100),
    authorized_repos TEXT[], -- lista de repos autorizados
    
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(user_id)
);

-- ============================================
-- 008: Configuración de Modelos
-- ============================================

CREATE TABLE model_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL, -- "gpt-4", "codex", "qwen-max"
    display_name VARCHAR(100) NOT NULL, -- "GPT-4 Turbo"
    provider VARCHAR(50) NOT NULL, -- "openai", "anthropic", "alibaba"
    
    endpoint_url TEXT NOT NULL,
    api_key_env_var VARCHAR(100) NOT NULL,
    
    -- Capacidades
    context_window INTEGER NOT NULL,
    supports_images BOOLEAN DEFAULT FALSE,
    supports_files BOOLEAN DEFAULT FALSE,
    supports_tool_calling BOOLEAN DEFAULT FALSE,
    supports_streaming BOOLEAN DEFAULT TRUE,
    
    -- Límites
    max_input_tokens INTEGER,
    max_output_tokens INTEGER,
    
    is_active BOOLEAN DEFAULT TRUE,
    is_default BOOLEAN DEFAULT FALSE,
    
    config_json JSONB DEFAULT '{}'::jsonb, -- config específica del provider
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 009: Índices para Performance
-- ============================================

-- Chat sessions
CREATE INDEX idx_chat_sessions_user_id ON chat_sessions(user_id);
CREATE INDEX idx_chat_sessions_project_id ON chat_sessions(project_id);
CREATE INDEX idx_chat_sessions_last_activity ON chat_sessions(last_activity_at DESC);
CREATE INDEX idx_chat_sessions_user_archived ON chat_sessions(user_id, is_archived);

-- Messages
CREATE INDEX idx_messages_session_id ON messages(session_id);
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX idx_messages_session_created ON messages(session_id, created_at DESC);

-- Attachments
CREATE INDEX idx_attachments_owner_id ON attachments(owner_id);
CREATE INDEX idx_attachments_message_id ON attachments(message_id);
CREATE INDEX idx_attachments_session_id ON attachments(session_id);

-- Users & Projects
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_projects_owner_id ON projects(owner_id);
CREATE INDEX idx_projects_owner_archived ON projects(owner_id, is_archived);

-- ============================================
-- 009b: Índices GIN para Full-Text Search (Español)
-- ============================================

-- Full-text search en mensajes (content)
CREATE INDEX idx_messages_content_fts ON messages USING GIN (to_tsvector('spanish', content));

-- Full-text search en sesiones (title)
CREATE INDEX idx_chat_sessions_title_fts ON chat_sessions USING GIN (to_tsvector('spanish', title));

-- ============================================
-- 010: Trigger para actualizar updated_at
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

CREATE TRIGGER update_users_updated_at 
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_projects_updated_at 
    BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_github_connections_updated_at 
    BEFORE UPDATE ON github_connections
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 011: Datos iniciales - Modelos por defecto
-- ============================================

INSERT INTO model_configs (name, display_name, provider, endpoint_url, api_key_env_var, context_window, supports_images, supports_files, supports_tool_calling, supports_streaming, max_input_tokens, max_output_tokens, is_default) VALUES
('gpt-4', 'GPT-4 Turbo', 'openai', 'https://api.openai.com/v1/chat/completions', 'OPENAI_API_KEY', 128000, true, true, true, true, 128000, 4096, true),
('gpt-4o', 'GPT-4o', 'openai', 'https://api.openai.com/v1/chat/completions', 'OPENAI_API_KEY', 128000, true, true, true, true, 128000, 4096, false),
('gpt-3.5-turbo', 'GPT-3.5 Turbo', 'openai', 'https://api.openai.com/v1/chat/completions', 'OPENAI_API_KEY', 16385, false, true, true, true, 16385, 4096, false),
('claude-3-opus', 'Claude 3 Opus', 'anthropic', 'https://api.anthropic.com/v1/messages', 'ANTHROPIC_API_KEY', 200000, true, true, true, true, 200000, 4096, false),
('claude-3-sonnet', 'Claude 3 Sonnet', 'anthropic', 'https://api.anthropic.com/v1/messages', 'ANTHROPIC_API_KEY', 200000, true, true, true, true, 200000, 4096, false),
('qwen-max', 'Qwen Max', 'alibaba', 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', 'ALIBABA_CLOUD_API_KEY', 32000, true, true, false, true, 32000, 8192, false),
('qwen-plus', 'Qwen Plus', 'alibaba', 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', 'ALIBABA_CLOUD_API_KEY', 32000, true, true, false, true, 32000, 8192, false);

-- ============================================
-- 012: Vistas útiles
-- ============================================

-- Vista: Conversaciones recientes con último mensaje
CREATE OR REPLACE VIEW recent_conversations AS
SELECT 
    cs.id,
    cs.title,
    cs.model,
    cs.project_id,
    cs.user_id,
    cs.is_pinned,
    cs.is_archived,
    cs.last_activity_at,
    cs.created_at,
    p.name AS project_name,
    p.color AS project_color,
    m.content AS last_message_preview,
    m.role AS last_message_role
FROM chat_sessions cs
LEFT JOIN projects p ON cs.project_id = p.id
LEFT JOIN LATERAL (
    SELECT content, role 
    FROM messages 
    WHERE session_id = cs.id 
    ORDER BY created_at DESC 
    LIMIT 1
) m ON true
WHERE cs.is_archived = FALSE
ORDER BY cs.is_pinned DESC, cs.last_activity_at DESC;

-- Vista: Estadísticas de uso por modelo
CREATE OR REPLACE VIEW model_usage_stats AS
SELECT 
    model,
    COUNT(*) AS total_messages,
    SUM((usage->>'input_tokens')::INTEGER) AS total_input_tokens,
    SUM((usage->>'output_tokens')::INTEGER) AS total_output_tokens,
    AVG(response_time_ms) AS avg_response_time_ms,
    COUNT(*) FILTER (WHERE status = 'error') AS error_count
FROM messages
WHERE role = 'assistant' AND model IS NOT NULL
GROUP BY model;

-- ============================================
-- Fin del schema
-- ============================================
