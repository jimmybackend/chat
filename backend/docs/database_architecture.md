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

## Resumen de la Arquitectura Fase 3

### Tablas Creadas por Dominio (Total: 80 tablas)

**CORE (9 tablas)**:
- `organizations`, `organization_members`, `organization_invitations`
- `users`, `user_profiles`, `user_preferences`, `user_security`, `user_api_keys`, `user_sessions`

**AUDIT (4 tablas)**:
- `audit_events`, `security_events`, `login_history`, `activity_log`

**CHAT (10 tablas)**:
- `chat_sessions`, `conversation_branches`, `chat_messages`, `message_versions`
- `message_attachments`, `message_feedback`, `message_reactions`
- `chat_summaries`, `chat_templates`, `chat_exports`

**AI (8 tablas)**:
- `ai_providers`, `ai_models`, `model_configs`, `model_parameters`
- `provider_credentials`, `provider_usage`, `provider_limits`, `provider_failures`

**PROJECTS (8 tablas)**:
- `projects`, `project_members`, `project_settings`, `project_tags`
- `project_tasks`, `project_notes`, `project_history`, `project_files`

**SOURCE INDEXING (6 tablas)**:
- `source_languages`, `project_sources`, `source_files`, `source_chunks`
- `source_metadata`, `indexing_jobs`

**EMBEDDINGS (7 tablas)**:
- `embedding_models`, `vector_indexes`, `embedding_jobs`, `embedding_vectors`
- `embedding_chunks`, `vector_metadata`, `document_embeddings`

**STORAGE (9 tablas)**:
- `storage_folders`, `storage_files`, `storage_versions`, `storage_permissions`
- `storage_uploads`, `storage_shares`, `storage_trash`
- `storage_repair_jobs`, `storage_repair_logs`

**GITHUB (8 tablas)**:
- `github_connections`, `github_repositories`, `github_branches`, `github_commits`
- `github_pull_requests`, `github_reviews`, `github_webhooks`, `github_sync_jobs`

**ANALYTICS (7 tablas)**:
- `token_usage`, `model_usage`, `api_usage`, `conversation_metrics`
- `project_metrics`, `storage_metrics`, `cost_tracking`

**SETTINGS (4 tablas)**:
- `system_settings`, `feature_flags`, `notification_settings`, `organization_settings`

### Decisiones Arquitectónicas Más Importantes

1. **Separación de Responsabilidades**: `users` dividido en `users`, `user_profiles`, `user_preferences`, `user_security` para cumplir con principios de seguridad y escalabilidad.

2. **Multi-Tenant Nativo**: Todas las entidades de negocio incluyen `organization_id` como foreign key, garantizando aislamiento completo entre clientes.

3. **Soft Delete Universal**: Tablas críticas incluyen `deleted_at`, `deleted_by` para permitir recuperación y auditoría de eliminaciones.

4. **Auditoría Completa**: Cuatro tablas especializadas (`audit_events`, `security_events`, `login_history`, `activity_log`) cubren todos los aspectos de trazabilidad.

5. **Branching en Conversaciones**: `conversation_branches` permite explorar alternativas dentro de una misma conversación, similar a ramas en Git.

6. **Versionado de Mensajes**: `message_versions` mantiene historial completo de ediciones, crucial para compliance y debugging.

7. **Abstracción de Proveedores IA**: `ai_providers` + `ai_models` permiten cambiar entre OpenAI, Anthropic, Google, etc., sin modificar código de aplicación.

8. **Embeddings como Servicio**: Dominio completo de embeddings con jobs, vectores, índices y metadata para búsqueda semántica escalable.

9. **Storage Enterprise**: Versionado, virus scanning, shares con password, trash con purga programada, y jobs de reparación automática.

10. **GitHub Integration Completa**: Desde conexiones OAuth hasta sync de commits, PRs, reviews y webhooks.

11. **Analytics en Tiempo Real**: Métricas diarias agregadas para reporting rápido, con tablas de detalle para drill-down.

12. **Feature Flags**: Sistema nativo de feature flags para despliegue progresivo y A/B testing.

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
