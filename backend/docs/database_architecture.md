# Arquitectura de Base de Datos - AI SaaS Professional (Fase 3)

## Visión General

Esta arquitectura ha sido completamente rediseñada siguiendo principios de **Domain-Driven Design (DDD)** para soportar una plataforma SaaS de Inteligencia Artificial de nivel empresarial, comparable con ChatGPT, Claude, Gemini, y otras plataformas líderes.

### Principios de Diseño

1. **Responsabilidad Única**: Cada tabla tiene una única responsabilidad clara
2. **Multi-Tenant Nativo**: Todas las entidades pertenecen a una organización
3. **Escalabilidad Horizontal**: Diseñado para 10M+ mensajes, 100M+ embeddings
4. **Auditoría Completa**: Todo cambio importante es rastreable
5. **Soft Delete**: Recuperación de datos eliminados accidentalmente
6. **Normalización**: Estructura normalizada con JSON solo cuando aporta valor

---

## Dominios de la Arquitectura

### 1. CORE (Núcleo del Sistema)

**Propósito**: Gestión de identidad, organizaciones y acceso

| Tabla | Responsabilidad |
|-------|----------------|
| `organizations` | Tenants principales del sistema SaaS |
| `organization_members` | Miembros y roles dentro de organizaciones |
| `organization_invitations` | Invitaciones pendientes a organizaciones |
| `users` | Identidad y autenticación básica |
| `user_profiles` | Datos demográficos y de perfil |
| `user_preferences` | Configuración de UI y comportamiento |
| `user_security` | MFA, recuperación, bloqueos |
| `user_api_keys` | Claves API para acceso programático |
| `user_sessions` | Sesiones activas de usuarios |

**Decisiones de Diseño**:
- `users` separado de `user_profiles` para separar autenticación de datos personales
- `user_security` aislado para cumplir con estándares de seguridad PCI-DSS
- `organization_id` como clave foránea en lugar de campo directo para integridad referencial

---

### 2. AUDIT (Auditoría y Seguridad)

**Propósito**: Trazabilidad completa de eventos y detección de amenazas

| Tabla | Responsabilidad |
|-------|----------------|
| `audit_events` | Eventos de negocio auditables |
| `security_events` | Eventos de seguridad y amenazas |
| `login_history` | Historial detallado de autenticaciones |

**Estrategia de Auditoría**:
- Todos los eventos incluyen `organization_id`, `user_id`, `ip_address`
- `metadata_json` permite almacenar contexto específico sin alterar esquema
- Retención configurable por tipo de evento
- Indexación optimizada para consultas forenses

---

### 3. CHAT (Conversaciones y Mensajería)

**Propósito**: Gestión de conversaciones con IA, branching y colaboració

| Tabla | Responsabilidad |
|-------|----------------|
| `chat_sessions` | Conversaciones/threads principales |
| `conversation_branches` | Branches alternativos dentro de conversaciones |
| `chat_messages` | Mensajes individuales |
| `message_versions` | Historial de ediciones de mensajes |
| `message_attachments` | Archivos adjuntos a mensajes |
| `message_reactions` | Reacciones (thumbs up/down, etc.) |
| `message_feedback` | Feedback estructurado sobre respuestas |
| `chat_summaries` | Resúmenes automáticos/manuales |
| `chat_templates` | Plantillas reutilizables |
| `chat_exports` | Exportaciones de conversaciones |

**Características Clave**:
- Soporte para branching tipo Git dentro de conversaciones
- Versionado completo de ediciones de mensajes
- Feedback estructurado para mejora de modelos
- Resúmenes jerárquicos para manejo de contexto largo

---

### 4. AI (Proveedores y Modelos)

**Propósito**: Abstracción de múltiples proveedores de IA

| Tabla | Responsabilidad |
|-------|----------------|
| `ai_providers` | Proveedores (OpenAI, Anthropic, AWS, etc.) |
| `provider_credentials` | Credenciales cifradas por proveedor |
| `ai_models` | Catálogo de modelos disponibles |
| `model_parameters` | Parámetros configurables por modelo |
| `model_limits` | Límites de uso por organización/tier |
| `provider_usage` | Agregados diarios de consumo |
| `provider_failures` | Registro de fallos y retries |

**Arquitectura Multi-Provider**:
- Failover automático entre proveedores
- Credentials cifradas con rotación de claves
- Límites granulares por modelo y organización
- Tracking de costos en tiempo real

---

### 5. ANALYTICS (Analíticas y Uso)

**Propósito**: Métricas, costos y business intelligence

| Tabla | Responsabilidad |
|-------|----------------|
| `token_usage` | Uso detallado de tokens por operación |
| `conversation_metrics` | Métricas agregadas de conversaciones |
| `api_usage` | Consumo de API REST |
| `cost_tracking` | Seguimiento de costos y facturación |

**Estrategia de Métricas**:
- Datos crudos en `token_usage` para drill-down
- Agregados diarios en tablas de métricas para reporting rápido
- Costos calculados en tiempo real con tasas actualizables

---

### 6. PROJECTS (Proyectos y Workspaces)

**Propósito**: Organización de código y colaboración

| Tabla | Responsabilidad |
|-------|----------------|
| `workspaces` | Espacios de trabajo dentro de organizaciones |
| `workspace_members` | Miembros de workspaces |
| `projects` | Proyectos de código |
| `project_members` | Permisos granulares por proyecto |
| `project_tags` | Tags para organización |
| `project_files` | Archivos indexados del proyecto |
| `project_settings` | Configuraciones específicas |
| `project_tasks` | Tareas y seguimiento |
| `project_notes` | Notas y documentación |
| `project_history` | Historial de eventos |

**Jerarquía**:
```
Organization (1) → (N) Workspace (1) → (N) Project
                              ↓
                        (N) Project Files
                        (N) Project Members
```

---

### 7. SOURCE INDEXING (Indexación de Código)

**Propósito**: Parseo y análisis de código fuente

| Tabla | Responsabilidad |
|-------|----------------|
| `source_chunks` | Fragmentos de código parseados |
| `project_context` | Contexto manual (reglas, decisiones) |

**Estrategia de Chunking**:
- Chunks por unidad semántica (clase, función, método)
- Metadata rica: signature, dependencies, symbols
- Content hash para deduplicación
- FULLTEXT indexes para búsqueda rápida

---

### 8. EMBEDDINGS (Búsqueda Vectorial)

**Propósito**: Embeddings y búsqueda semántica

| Tabla | Responsabilidad |
|-------|----------------|
| `embedding_models` | Modelos de embedding disponibles |
| `embedding_jobs` | Cola de trabajos de embedding |
| `embedding_vectors` | Vectores almacenados |
| `vector_indexes` | Índices vectoriales (HNSW, IVF) |
| `vector_search_logs` | Logs de búsquedas vectoriales |

**Arquitectura Vectorial**:
- Separación de jobs (cola) y vectors (almacén)
- Soporte para múltiples modelos simultáneos
- Logs de búsqueda para optimización de queries
- Preparado para integración con Pinecone/Weaviate

---

### 9. STORAGE (Almacenamiento de Archivos)

**Propósito**: Gestión completa de archivos en S3

| Tabla | Responsabilidad |
|-------|----------------|
| `storage_folders` | Estructura de carpetas |
| `storage_files` | Metadatos de archivos |
| `storage_versions` | Versionado de archivos |
| `storage_permissions` | Permisos granulares |
| `storage_shares` | Compartición mediante links |
| `storage_trash` | Papelera de reciclaje |
| `storage_uploads` | Uploads multipart en progreso |
| `storage_repair_jobs` | Trabajos de mantenimiento |
| `storage_repair_logs` | Logs de reparaciones |

**Características Enterprise**:
- Versionado automático con retención configurable
- Virus scanning integrado
- Encryption at-rest opcional por archivo
- Shares con password y expiración
- Trash con purga programada

---

### 10. GITHUB (Integración con GitHub)

**Propósito**: Sincronización con repositorios GitHub

| Tabla | Responsabilidad |
|-------|----------------|
| `github_connections` | Conexiones OAuth |
| `github_repositories` | Repositorios sincronizados |
| `github_branches` | Branches monitorizados |
| `github_commits` | Commits históricos |
| `github_pull_requests` | Pull requests |
| `github_reviews` | Code reviews |
| `github_webhooks` | Webhooks configurados |
| `github_sync_jobs` | Jobs de sincronización |
| `github_tokens` | Tokens de refresh |

**Seguridad**:
- Tokens cifrados con AES-256-GCM
- Rotación automática de credenciales
- Scopes mínimos necesarios

---

## Estrategia de Índices

### Tipos de Índices

1. **PRIMARY KEY**: Auto-incremental para todas las tablas
2. **UNIQUE**: Para campos que deben ser únicos (email, slug, tokens)
3. **Índices Simples**: Para filtros comunes (status, type, category)
4. **Índices Compuestos**: Para patrones de consulta específicos
5. **FULLTEXT**: Para búsqueda de texto en contenido

### Patrones de Índices Compuestos

```sql
-- Listados paginados: WHERE + ORDER BY + LIMIT
INDEX idx_{tabla}_{filtro}_updated (organization_id, status, updated_at DESC)

-- Búsquedas por rango de fechas
INDEX idx_{tabla}_{entidad}_fecha (organization_id, created_at)

-- Joins frecuentes
INDEX idx_{tabla}_{fk} (foreign_key_id, created_at)
```

### Índices FULLTEXT

- `chat_sessions`: title, description
- `chat_messages`: content (primeros 500 caracteres)
- `source_chunks`: content, signature
- `project_context`: title, content
- `projects`: name, description
- `project_notes`: title, content

---

## Estrategia Multi-Tenant

### Nivel de Aislamiento

**Organization-Based Isolation**: Cada organización tiene sus datos completamente aislados.

```
┌─────────────────────────────────────────────────────┐
│                    Organization A                    │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐          │
│  │ Users    │  │ Projects │  │ Sessions │          │
│  └──────────┘  └──────────┘  └──────────┘          │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│                    Organization B                    │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐          │
│  │ Users    │  │ Projects │  │ Sessions │          │
│  └──────────┘  └──────────┘  └──────────┘          │
└─────────────────────────────────────────────────────┘
```

### Campos Multi-Tenant

Todas las tablas de negocio incluyen:
- `organization_id INT NOT NULL` → FK a organizations
- `created_by_user_id INT NOT NULL` → Autoría
- `updated_by_user_id INT` → Última modificación
- `deleted_by_user_id INT` → Soft delete

### Workspaces (Sub-tenancy)

Opcionalmente, las organizaciones pueden crear workspaces para aislar equipos/proyectos:

```
Organization
    ├── Workspace: Engineering
    │   ├── Project: Backend API
    │   └── Project: Frontend App
    └── Workspace: Marketing
        └── Project: Campaign Analytics
```

---

## Estrategia de Soft Delete

### Tablas con Soft Delete

Todas las entidades de negocio importantes incluyen `deleted_at`:

- `organizations`
- `users`
- `chat_sessions`
- `chat_messages`
- `projects`
- `storage_files`
- `storage_folders`

### Política de Purga

```sql
-- Ejemplo: Purga después de 30 días
DELETE FROM chat_sessions 
WHERE deleted_at < NOW() - INTERVAL 30 DAY;
```

### Restauración

El soft delete permite:
1. Recuperación inmediata desde UI
2. Auditoría de qué fue eliminado
3. Análisis de patrones de eliminación

---

## Convenciones de Nomenclatura

### Tablas
- **Formato**: `snake_case`, plural
- **Ejemplos**: `users`, `chat_sessions`, `storage_files`

### Columnas
- **IDs**: `id` (PK), `{entidad}_id` (FK)
- **Timestamps**: `created_at`, `updated_at`, `deleted_at`
- **Audit**: `created_by`, `updated_by`, `deleted_by`
- **Booleanos**: `is_active`, `is_deleted`, `has_verified_email`

### Índices
- **Unique**: `uq_{tabla}_{columnas}`
- **Simple**: `idx_{tabla}_{columna}`
- **Compuesto**: `idx_{tabla}_{columnas_orden}`
- **Fulltext**: `ft_{tabla}_{columnas}`

### Foreign Keys
- **Formato**: `fk_{tabla}_{referencia}`
- **Acciones**: CASCADE para dependencias fuertes, SET NULL para opcionales

---

## Tipos de Datos

### IDs
- **Entidades principales**: `INT` (usuarios, organizaciones, proyectos)
- **Alto volumen**: `BIGINT UNSIGNED` (mensajes, chunks, logs)

### Textos
- **Cortos**: `VARCHAR(n)` con tamaño apropiado
- **Medios**: `TEXT` (hasta 64KB)
- **Largos**: `MEDIUMTEXT` (hasta 16MB)
- **Muy largos**: `LONGTEXT` (hasta 4GB)

### JSON
Usado para:
- Configuraciones dinámicas
- Metadata extensible
- Arrays simples
- Datos semi-estructurados

**No usar JSON para**:
- Campos que requieren índices
- Datos que necesitan validación fuerte
- Relaciones entre entidades

### Monetarios
- `DECIMAL(12,6)` para costos en USD
- `DECIMAL(10,8)` para costos por token

### Vectores
- `BLOB` para embeddings binarios (float32 little-endian)
- `JSON` como fallback legible

---

## Roadmap Futuro

### Fase 4: Optimización de Rendimiento
- [ ] Particionamiento por fecha para tablas de logs
- [ ] Sharding horizontal por organization_id
- [ ] Replicación read-only para analytics

### Fase 5: Características Avanzadas
- [ ] Rate limiting distribuido con Redis
- [ ] Cache de queries frecuentes
- [ ] Búsqueda full-text externa (Elasticsearch)

### Fase 6: Compliance
- [ ] Encriptación column-level para datos sensibles
- [ ] Masking dinámico para roles no privilegiados
- [ ] Retention policies automáticas

---

## Resumen de Cambios (Fase 3)

### Tablas Creadas (Nuevas)
- `organizations`
- `organization_members`
- `organization_invitations`
- `user_profiles` (split from users)
- `user_preferences` (split from users)
- `user_security` (split from users)
- `user_api_keys` (moved from settings)
- `user_sessions` (renamed from sessions)
- `workspaces`
- `workspace_members`
- `project_members`
- `project_tags`
- `project_files` (renamed from project_sources)
- `project_settings`
- `project_tasks`
- `project_notes`
- `project_history`
- `ai_providers`
- `provider_credentials`
- `ai_models` (renamed from model_configs)
- `model_parameters`
- `model_limits`
- `provider_usage`
- `provider_failures`
- `embedding_models`
- `embedding_vectors` (renamed from chunk_embeddings)
- `vector_indexes`
- `vector_search_logs`
- `storage_folders` (renamed from s3_folders)
- `storage_files` (renamed from file_s3)
- `storage_versions` (renamed from file_versions)
- `storage_permissions`
- `storage_shares`
- `storage_trash`
- `storage_uploads`
- `storage_repair_jobs`
- `storage_repair_logs`
- `github_repositories`
- `github_branches`
- `github_commits`
- `github_pull_requests`
- `github_reviews`
- `github_webhooks`
- `github_sync_jobs`
- `github_tokens`
- `conversation_branches`
- `message_versions`
- `message_reactions`
- `message_feedback`
- `chat_summaries`
- `chat_templates`
- `chat_exports`
- `conversation_metrics`
- `api_usage`
- `cost_tracking`

### Tablas Eliminadas
- `access_logs` → reemplazada por `audit_events`, `security_events`, `login_history`
- `calls` → fuera de scope para plataforma IA
- `session_context_blocks` → funcionalidad movida a `chat_summaries`
- `prompt_compilations` → funcionalidad absorbida por `chat_messages.tool_calls_json`
- `tool_calls` → información movida a `chat_messages.tool_calls_json`
- `chunk_embeddings` → renombrada a `embedding_vectors`
- `file_s3_repair_control` → reemplazada por `storage_repair_jobs`
- `file_s3_repair_log` → reemplazada por `storage_repair_logs`
- `lint_attempts` → funcionalidad movida a metadata de proyectos

### Tablas Modificadas Significativamente
- `users` → Simplificada, solo identidad
- `chat_sessions` → Agregados multi-tenant, branching, stats
- `chat_messages` → Tool calls en JSON, branching, feedback
- `message_attachments` → Integración con storage_files
- `projects` → Multi-tenant, workspaces, estadísticas
- `source_chunks` → Mejora de metadata, hashes
- `project_context` → Tipificación más rica
- `embedding_jobs` → Cola priorizada
- `token_usage` → Multi-tenant, provider tracking
- `github_connections` → Multi-tenant, encryption mejorada

---

## Migración desde Fase 2

Para instalaciones existentes, se requiere:

1. **Backup completo** de la base de datos
2. **Script de migración** específico para transformar datos
3. **Ventana de mantenimiento** planificada
4. **Rollback plan** en caso de errores

Para instalaciones nuevas:
- Aplicar directamente `003_phase3_architecture_redesign.sql`

---

## Contacto y Soporte

Para preguntas sobre esta arquitectura:
- Documentación: `/backend/docs/database_architecture.md`
- Migraciones: `/backend/migrations/`
- Issues: Reportar en el tracker del proyecto
