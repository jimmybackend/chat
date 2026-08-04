# Migraciones de Base de Datos - AI SaaS Professional

Estas migraciones definen el esquema MySQL 8 para la aplicación SaaS de chat/IA con arquitectura profesional.

## Orden de ejecución

1. `001_initial_schema.sql` - esquema completo y normalizado para instalaciones nuevas.
2. `002_add_tables_and_fixes.sql` - migración de compatibilidad reservada (no-op para instalaciones nuevas).

## Crear la base de datos

```sql
CREATE DATABASE adbbmis1_Cloud CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE adbbmis1_Cloud;
```

## Ejecutar migraciones

```bash
mysql -u tu_usuario -p adbbmis1_Cloud < backend/migrations/001_initial_schema.sql
mysql -u tu_usuario -p adbbmis1_Cloud < backend/migrations/002_add_tables_and_fixes.sql
```

## Convenciones de Nomenclatura

### Tablas
- **Formato**: `snake_case` exclusivamente (minúsculas con guiones bajos)
- **Plural**: Todos los nombres de tablas en plural (`users`, `projects`, `chat_sessions`)
- **Descriptivos**: Nombres que expresan claramente el contenido y propósito
- **Ejemplos**: `users`, `chat_sessions`, `chat_messages`, `project_sources`, `source_chunks`, `token_usage`, `tool_calls`

### Columnas
- **Formato**: `snake_case` exclusivamente
- **IDs**: Siempre `id` para la PK, `{tabla}_id` para FKs (ej: `user_id`, `project_id`, `session_id`)
- **Timestamps**: `created_at`, `updated_at`, `deleted_at` (soft delete cuando aplica)
- **Audit**: `created_by`, `updated_by` cuando se requiere trazabilidad de autoría
- **Booleanos**: Prefijos `is_`, `has_`, `can_` (ej: `is_active`, `is_stable`, `is_locked`)
- **Prohibido**: `id_`, `user_id_`, PascalCase, camelCase, abreviaciones ambiguas

### Índices
- **PK**: Implícita en PRIMARY KEY
- **Unique**: `uq_{tabla}_{columnas}` (ej: `uq_users_email`, `uq_projects_user_slug`)
- **Índices simples**: `idx_{tabla}_{columna}` (ej: `idx_users_status`, `idx_chat_messages_session`)
- **Índices compuestos**: `idx_{tabla}_{columnas}` en orden de uso (ej: `idx_chat_sessions_user_status_updated`)
- **Fulltext**: `ft_{tabla}_{columnas}` (ej: `ft_chat_messages_content`)

### Foreign Keys
- **Formato**: `fk_{tabla}_{referencia}` (ej: `fk_chat_messages_session`, `fk_project_sources_project`)
- **Acciones**: ON DELETE CASCADE para dependencias fuertes, ON DELETE SET NULL para opcionales
- **Siempre**: ON UPDATE CASCADE para mantener integridad

## Organización por Dominios

El esquema está organizado mentalmente por dominios funcionales:

| Dominio | Tablas | Descripción |
|---------|--------|-------------|
| **Core / Users** | `users`, `access_logs` | Gestión de usuarios y auditoría de accesos |
| **Communication** | `calls` | Registro de llamadas entre usuarios |
| **Projects** | `projects` | Proyectos de código |
| **Chat / Conversations** | `chat_sessions`, `chat_messages`, `message_attachments` | Sesiones y mensajes de chat |
| **Chat Context** | `session_context_blocks`, `prompt_compilations` | Gestión de contexto y compilación de prompts |
| **AI / Tools** | `tool_calls`, `token_usage`, `model_configs` | Ejecución de herramientas, uso de tokens, catálogo de modelos |
| **Embeddings** | `embedding_jobs`, `chunk_embeddings` | Cola de embeddings y vectores |
| **Source Indexing** | `project_sources`, `source_chunks`, `project_context` | Indexación de código fuente |
| **File Versions** | `file_versions`, `lint_attempts` | Versionado y linting automático |
| **Storage S3** | `file_s3`, `s3_folders`, `file_s3_repair_control`, `file_s3_repair_log` | Almacenamiento en S3 |
| **Integrations** | `github_connections` | Conexiones con GitHub |

## Tipos de Datos

- **IDs**: `INT` para entidades principales, `BIGINT UNSIGNED` para tablas de alto volumen (logs, chunks, jobs)
- **Textos cortos**: `VARCHAR(n)` con tamaño apropiado
- **Textos largos**: `TEXT`, `MEDIUMTEXT`, `LONGTEXT` según necesidad
- **JSON**: `JSON` nativo de MySQL 8 para datos semi-estructurados
- **Binarios**: `BLOB` para vectores de embedding, `VARBINARY` para datos cifrados
- **Moneda**: `DECIMAL(10,6)` para costos y valores monetarios
- **Timestamps**: `TIMESTAMP` con DEFAULT CURRENT_TIMESTAMP

## Soft Delete

Las siguientes tablas incluyen `deleted_at` para soft delete:
- `users`
- `projects`
- `chat_sessions`
- `chat_messages`
- `project_sources`
- `file_versions`
- `file_s3`
- `project_context`

Esto permite recuperación accidental y auditoría histórica.

## Buenas Prácticas

1. **Nunca usar SELECT ***: Especificar columnas explícitamente en queries de producción
2. **Índices compuestos**: Ordenar columnas por selectividad decreciente
3. **Foreign keys**: Mantener integridad referencial siempre activada
4. **Charset**: Usar `utf8mb4_unicode_ci` para soporte completo de Unicode
5. **JSON**: Validar estructura en aplicación antes de insertar
6. **Embeddings**: Almacenar como BLOB (binario) + JSON fallback para debugging
7. **Tokens cifrados**: Nunca almacenar secretos en texto plano
8. **Migraciones**: Cada cambio de esquema debe tener su migración numerada

## Notas de Compatibilidad

`001_initial_schema.sql` contiene todo lo necesario para una instalación nueva:
- Todas las tablas con naming consistente snake_case
- Índices optimizados para los patrones de consulta más comunes
- Claves foráneas con acciones de cascada bien definidas
- AUTO_INCREMENT configurado correctamente
- Índices FULLTEXT para búsqueda de texto
- Datos semilla de `model_configs`

`002_add_tables_and_fixes.sql` es una migración no-op que se mantiene por convención histórica.

## Para Producción Existente

Si ya tienes una base de datos en producción con el esquema legacy:

1. **NO apliques estas migraciones directamente**
2. Genera una migración dedicada comparando el estado actual vs. el nuevo esquema
3. Usa herramientas como `mysqldump --diff` o comparadores de esquema
4. Planifica ventanas de mantenimiento para cambios destructivos
5. Considera crear vistas de compatibilidad temporalmente

## Decisiones de Arquitectura

### Por qué snake_case?
- Estándar de la industria para bases de datos relacionales
- Compatible con todos los ORMs y frameworks
- Legibilidad consistente en queries SQL
- Evita problemas de case-sensitivity entre sistemas operativos

### Por qué deleted_at en lugar de is_deleted?
- Permite saber CUÁNDO fue eliminado el registro
- Facilita políticas de retención y purga programada
- Estándar en sistemas SaaS modernos (Laravel, Rails, etc.)

### Por qué índices compuestos específicos?
- Diseñados para los patrones de consulta reales de la aplicación
- Optimizan queries de listados paginados (WHERE + ORDER BY + LIMIT)
- Reducen necesidad de filesort y temporary tables

### Por qué BIGINT para algunas tablas?
- `chat_messages`, `source_chunks`, `tool_calls`: Alto volumen esperado
- Previene agotamiento de IDs en sistemas de larga vida
- Costo marginal en almacenamiento vs. beneficio en escalabilidad
