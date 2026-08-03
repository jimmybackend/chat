# AI Chat Platform - Arquitectura y Diseño

## 📋 Resumen Ejecutivo

Plataforma web de chat con IA de calidad producto (nivel ChatGPT/Claude.ai), construida con arquitectura escalable y UX/UI profesional.

## 🏗️ Arquitectura Elegida

### Backend: Node.js + TypeScript + Fastify
**Justificación:**
- **Fastify** sobre Express: 2-3x más rápido, mejor manejo de streaming nativo, schema validation integrado
- **Node.js** para I/O intensivo: conexiones SSE/WebSocket, múltiples requests a proveedores de IA concurrentes
- **TypeScript**: type-safety en todo el stack, especialmente crítico para el contrato JSON de mensajes

### Frontend: React + TypeScript + Vite + TailwindCSS
**Justificación:**
- **Vite**: HMR instantáneo, build optimizado, mejor DX que CRA
- **TailwindCSS + shadcn/ui**: componentes accesibles, tema claro/oscuro nativo, sin overhead de librerías pesadas
- **Zustand**: estado global minimalista vs Redux (menos boilerplate, mismo poder)
- **React Query**: cache, reintentos, background refetch para datos remotos

### Base de Datos: PostgreSQL + Redis
- **PostgreSQL**: relaciones complejas (proyectos → sesiones → mensajes), JSONB para metadata flexible
- **Redis**: cache de sesiones activas, rate limiting, colas de procesamiento de archivos

### Storage: S3-compatible
- URLs firmadas temporales para seguridad
- Soporte para MinIO local y AWS S3/GCS en producción

## 📁 Estructura de Carpetas

```
/workspace
├── backend/
│   ├── src/
│   │   ├── config/          # Configuración DB, S3, providers
│   │   ├── controllers/     # Lógica de endpoints
│   │   ├── middleware/      # Auth, validation, error handling
│   │   ├── models/          # Modelos de datos y ORM
│   │   ├── routes/          # Definición de rutas API
│   │   ├── services/        # Business logic (IA, GitHub, files)
│   │   ├── types/           # TypeScript types/interfaces
│   │   └── utils/           # Helpers, encryption, logger
│   ├── migrations/          # SQL migrations
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── chat/        # MessageList, ChatInput, ModelSelector
│   │   │   ├── layout/      # Sidebar, Header, ThreeColumnLayout
│   │   │   ├── settings/    # User/Project/Session preferences
│   │   │   ├── github/      # RepoBrowser, FileViewer, DiffView
│   │   │   ├── attachments/ # FileUploader, AttachmentChip, Preview
│   │   │   └── shared/      # Button, Modal, Toast, Loading
│   │   ├── hooks/           # Custom React hooks
│   │   ├── store/           # Zustand stores
│   │   ├── services/        # API clients, SSE handler
│   │   ├── types/           # TypeScript types
│   │   ├── utils/           # Formatters, validators
│   │   └── assets/          # Icons, fonts
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
│
├── docker/
│   ├── docker-compose.yml   # Postgres, Redis, MinIO
│   └── Dockerfile.backend
│
├── README.md
└── .env.example
```

## 🗄️ Esquema de Base de Datos

### Entidades Principales

```sql
-- Users: configuración global y preferencias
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

-- Projects: contenedores de contexto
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

-- ChatSessions: conversaciones individuales
CREATE TABLE chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    title VARCHAR(255) NOT NULL DEFAULT 'Nueva conversación',
    model VARCHAR(100) NOT NULL,
    
    -- Overrides de preferencias a nivel sesión
    custom_system_prompt TEXT,
    
    is_pinned BOOLEAN DEFAULT FALSE,
    is_archived BOOLEAN DEFAULT FALSE,
    
    last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Messages: contrato JSON estricto
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    
    -- Campos del contrato JSON
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system', 'tool')),
    content TEXT NOT NULL,
    content_type VARCHAR(50) DEFAULT 'markdown',
    status VARCHAR(20) NOT NULL DEFAULT 'complete' CHECK (status IN ('pending', 'streaming', 'complete', 'error')),
    
    -- Metadata del contrato JSON
    model VARCHAR(100),
    usage JSONB DEFAULT '{"input_tokens": 0, "output_tokens": 0}'::jsonb,
    tool_calls JSONB DEFAULT '[]'::jsonb,
    attachments UUID[] DEFAULT ARRAY[]::UUID[],
    
    -- Tracking adicional
    error_message TEXT,
    response_time_ms INTEGER,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Attachments: archivos en S3 con URLs firmadas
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
    processing_status VARCHAR(20) DEFAULT 'pending' CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
    extracted_text TEXT,
    processing_error TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- GitHubConnections: tokens cifrados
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

-- ModelConfigs: catálogo de modelos disponibles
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

-- Índices para performance
CREATE INDEX idx_chat_sessions_user_id ON chat_sessions(user_id);
CREATE INDEX idx_chat_sessions_project_id ON chat_sessions(project_id);
CREATE INDEX idx_chat_sessions_last_activity ON chat_sessions(last_activity_at DESC);
CREATE INDEX idx_messages_session_id ON messages(session_id);
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX idx_attachments_owner_id ON attachments(owner_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_projects_owner_id ON projects(owner_id);

-- Trigger para actualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_github_connections_updated_at BEFORE UPDATE ON github_connections
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

## 🔐 Seguridad y Cifrado

### GitHub Access Tokens
- **Algoritmo**: AES-256-GCM
- **Key derivation**: PBKDF2 con salt único por deployment
- **Storage**: `encrypted_access_token` (BYTEA) + `encryption_nonce` (BYTEA)
- **Nunca** se guarda el token en claro, ni siquiera temporalmente

### S3 URLs Firmadas
- Expiración configurable (default: 1 hora para lectura, 15 min para escritura)
- Scoped por bucket/key específico
- Rotación automática de credenciales

## 🚀 Quick Start

### Prerrequisitos
- Node.js 20+
- Docker + Docker Compose
- pnpm (recomendado) o npm

### Levantar entorno local

```bash
# 1. Clonar variables de entorno
cp .env.example .env

# 2. Levantar servicios (Postgres, Redis, MinIO)
docker-compose up -d

# 3. Instalar dependencias
cd backend && pnpm install
cd ../frontend && pnpm install

# 4. Ejecutar migraciones
cd backend && pnpm db:migrate

# 5. Iniciar servidores de desarrollo
# Terminal 1: Backend
cd backend && pnpm dev

# Terminal 2: Frontend
cd frontend && pnpm dev
```

La aplicación estará disponible en `http://localhost:5173`

---

**Próxima fase**: UI estática con datos de ejemplo (Fase B)
