# Migraciones de Base de Datos - AI SaaS Professional

Estas migraciones definen el esquema MySQL 8 para la aplicación SaaS de chat/IA con arquitectura profesional basada en Domain-Driven Design.

## Orden de ejecución

1. `001_initial_schema.sql` - Esquema inicial legacy (solo para referencia histórica)
2. `002_add_tables_and_fixes.sql` - Migración de compatibilidad (no-op para instalaciones nuevas)
3. `003_phase3_architecture_redesign.sql` - **Arquitectura oficial Fase 3** - Usar para instalaciones nuevas

## Crear la base de datos

```sql
CREATE DATABASE adbbmis1_Cloud CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE adbbmis1_Cloud;
```

## Ejecutar migraciones (Instalación Nueva)

Para una instalación nueva desde cero, aplicar únicamente la migración de Fase 3:

```bash
mysql -u tu_usuario -p adbbmis1_Cloud < backend/migrations/003_phase3_architecture_redesign.sql
```

## Convenciones de Nomenclatura

### Tablas
- **Formato**: `snake_case` exclusivamente (minúsculas con guiones bajos)
- **Plural**: Todos los nombres de tablas en plural (`users`, `projects`, `chat_sessions`)
- **Descriptivos**: Nombres que expresan claramente el contenido y propósito
- **Ejemplos**: `organizations`, `users`, `chat_sessions`, `project_sources`, `source_chunks`, `token_usage`

### Columnas
- **Formato**: `snake_case` exclusivamente
- **IDs**: Siempre `id` para la PK, `{entidad}_id` para FKs (ej: `organization_id`, `user_id`, `project_id`)
- **Timestamps**: `created_at`, `updated_at`, `deleted_at` (soft delete cuando aplica)
- **Audit**: `created_by`, `updated_by`, `deleted_by` cuando se requiere trazabilidad de autoría
- **Booleanos**: Prefijos `is_`, `has_`, `can_` (ej: `is_active`, `is_enabled`, `is_locked`)
- **Prohibido**: `id_`, PascalCase, camelCase, abreviaciones ambiguas

### Índices
- **PK**: Implícita en PRIMARY KEY
- **Unique**: `uq_{tabla}_{columnas}` (ej: `uq_users_email`, `uq_organizations_slug`)
- **Índices simples**: `idx_{tabla}_{columna}` (ej: `idx_users_status`, `idx_chat_messages_session`)
- **Índices compuestos**: `idx_{tabla}_{columnas}` en orden de uso (ej: `idx_chat_sessions_organization_status_updated`)
- **Fulltext**: `ft_{tabla}_{columnas}` (ej: `ft_chat_messages_content`)

### Foreign Keys
- **Formato**: `fk_{tabla}_{referencia}` (ej: `fk_chat_messages_session`, `fk_project_members_project`)
- **Acciones**: ON DELETE CASCADE para dependencias fuertes, ON DELETE SET NULL para opcionales
- **Siempre**: ON UPDATE CASCADE implícito en InnoDB

## Organización por Dominios (Fase 3)

El esquema está organizado siguiendo Domain-Driven Design con 11 dominios bien definidos:

| Dominio | Tablas | Descripción |
|---------|--------|-------------|
| **CORE** | `organizations`, `organization_members`, `organization_invitations`, `users`, `user_profiles`, `user_preferences`, `user_security`, `user_api_keys`, `user_sessions` | Gestión multi-tenant, identidad y acceso |
| **AUDIT** | `audit_events`, `security_events`, `login_history`, `activity_log` | Trazabilidad completa y detección de amenazas |
| **CHAT** | `chat_sessions`, `conversation_branches`, `chat_messages`, `message_versions`, `message_attachments`, `message_feedback`, `message_reactions`, `chat_summaries`, `chat_templates`, `chat_exports` | Conversaciones con IA, branching y versionado |
| **AI** | `ai_providers`, `ai_models`, `model_configs`, `model_parameters`, `provider_credentials`, `provider_usage`, `provider_limits`, `provider_failures` | Abstracción de proveedores y modelos de IA |
| **PROJECTS** | `projects`, `project_members`, `project_settings`, `project_tags`, `project_tasks`, `project_notes`, `project_history`, `project_files` | Organización de código y colaboración |
| **SOURCE INDEXING** | `source_languages`, `project_sources`, `source_files`, `source_chunks`, `source_metadata`, `indexing_jobs` | Parseo y análisis de código fuente |
| **EMBEDDINGS** | `embedding_models`, `vector_indexes`, `embedding_jobs`, `embedding_vectors`, `embedding_chunks`, `vector_metadata`, `document_embeddings` | Búsqueda semántica y vectores |
| **STORAGE** | `storage_folders`, `storage_files`, `storage_versions`, `storage_permissions`, `storage_uploads`, `storage_shares`, `storage_trash`, `storage_repair_jobs`, `storage_repair_logs` | Gestión enterprise de archivos en S3 |
| **GITHUB** | `github_connections`, `github_repositories`, `github_branches`, `github_commits`, `github_pull_requests`, `github_reviews`, `github_webhooks`, `github_sync_jobs` | Integración completa con GitHub |
| **ANALYTICS** | `token_usage`, `model_usage`, `api_usage`, `conversation_metrics`, `project_metrics`, `storage_metrics`, `cost_tracking` | Métricas, costos y business intelligence |
| **SETTINGS** | `system_settings`, `feature_flags`, `notification_settings`, `organization_settings` | Configuraciones globales y por tenant |

## Tipos de Datos

- **IDs**: `INT` para entidades principales (usuarios, organizaciones, proyectos), `BIGINT UNSIGNED` para tablas de alto volumen (mensajes, chunks, logs, embeddings)
- **Textos cortos**: `VARCHAR(n)` con tamaño apropiado
- **Textos largos**: `TEXT`, `MEDIUMTEXT`, `LONGTEXT` según necesidad
- **JSON**: `JSON` nativo de MySQL 8 para datos semi-estructurados
- **Binarios**: `BLOB` para vectores de embedding, `VARBINARY` para datos cifrados
- **Moneda**: `DECIMAL(12,6)` para costos en USD, `DECIMAL(10,8)` para costos por token
- **Timestamps**: `TIMESTAMP` con DEFAULT CURRENT_TIMESTAMP

## Soft Delete

Las siguientes tablas incluyen `deleted_at` y `deleted_by` para soft delete:
- `organizations`
- `users`
- `chat_sessions`
- `chat_messages`
- `projects`
- `project_files`
- `storage_files`
- `storage_folders`
- `feature_flags`

Esto permite recuperación accidental y auditoría histórica. Las políticas de purga programada eliminan registros después de N días según configuración.

## Estrategia Multi-Tenant

Todas las entidades de negocio incluyen `organization_id` como foreign key hacia `organizations`:

```sql
organization_id INT NOT NULL,
CONSTRAINT fk_{tabla}_organization FOREIGN KEY (organization_id) 
  REFERENCES organizations (id) ON DELETE CASCADE
```

**Aislamiento**: Cada organización tiene sus datos completamente aislados. No hay datos compartidos entre tenants excepto configuraciones del sistema global.

## Buenas Prácticas

1. **Nunca usar SELECT ***: Especificar columnas explícitamente en queries de producción
2. **Índices compuestos**: Diseñados para patrones WHERE + ORDER BY + LIMIT
3. **Foreign keys**: Mantener integridad referencial siempre activada
4. **Charset**: Usar `utf8mb4_unicode_ci` para soporte completo de Unicode
5. **JSON**: Validar estructura en aplicación antes de insertar
6. **Embeddings**: Almacenar como BLOB (binario float32 little-endian) + JSON fallback
7. **Credenciales**: Nunca almacenar secretos en texto plano - usar `provider_credentials` con cifrado
8. **Migraciones**: Cada cambio de esquema debe tener su migración numerada

## Decisiones de Arquitectura Fase 3

### Separación de Responsabilidades
La tabla `users` fue dividida en:
- `users`: Identidad y autenticación básica
- `user_profiles`: Datos demográficos y personales
- `user_preferences`: Configuración de UI y comportamiento
- `user_security`: MFA, recuperación, bloqueos de seguridad

Esta separación cumple con principios de seguridad PCI-DSS y permite escalabilidad independiente.

### Eliminación de Workspaces
Se eliminó el concepto de `workspaces` intermedios. Los proyectos pertenecen directamente a organizaciones, reduciendo complejidad innecesaria y mejorando rendimiento de consultas.

### Branching en Conversaciones
La tabla `conversation_branches` permite explorar alternativas dentro de una misma conversación, similar a ramas en Git. Cada branch puede tener su propio conjunto de mensajes.

### Versionado de Mensajes
`message_versions` mantiene historial completo de ediciones de mensajes, crucial para compliance, debugging y auditoría forense.

### Abstracción Multi-Provider
`ai_providers` + `ai_models` + `provider_credentials` permiten cambiar entre OpenAI, Anthropic, Google, AWS Bedrock, etc., sin modificar código de aplicación. Incluye failover automático y tracking de costos.

### Embeddings como Servicio
Dominio completo de embeddings con jobs asíncronos (`embedding_jobs`), vectores almacenados (`embedding_vectors`), índices configurables (`vector_indexes`) y metadata enriquecida para búsqueda semántica escalable.

### Storage Enterprise
Versionado automático, virus scanning integrado, shares con password y expiración, trash con purga programada, y jobs de reparación automática de consistencia S3.

### Analytics en Tiempo Real
Tablas de métricas agregadas diarias (`conversation_metrics`, `project_metrics`, `storage_metrics`) para reporting rápido, con tablas de detalle (`token_usage`, `cost_tracking`) para drill-down forense.

### Feature Flags Nativos
Sistema de feature flags (`feature_flags`) para despliegue progresivo, A/B testing, y rollout por organización o usuario específico.

## Para Producción Existente

Si ya tienes una base de datos en producción con el esquema legacy (001 o 002):

1. **NO apliques 003 directamente sobre datos existentes**
2. Genera un script de migración dedicado comparando estado actual vs. nuevo esquema
3. Planifica ventana de mantenimiento adecuada (recomendado 4-8 horas)
4. Realiza backup completo antes de cualquier operación
5. Considera estrategia de migración gradual por dominios
6. Prepara rollback plan verificable

## Notas de Compatibilidad

`003_phase3_architecture_redesign.sql` es auto-contenido y puede ejecutarse sobre una base de datos vacía:
- Todas las 80 tablas con naming consistente snake_case
- Índices optimizados para patrones de consulta reales
- Claves foráneas con acciones de cascada bien definidas
- Datos semilla mínimos requeridos
- Comentarios explicativos por dominio

## Escalabilidad

Esta arquitectura está diseñada para soportar:
- Miles de organizaciones (tenants)
- Millones de usuarios
- Millones de conversaciones
- Cientos de millones de mensajes
- Miles de millones de embeddings
- Cientos de modelos IA simultáneos
- Múltiples proveedores IA con failover
- Crecimiento sostenido por 5+ años
