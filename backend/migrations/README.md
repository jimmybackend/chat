# Migraciones de Base de Datos

## Orden de Ejecución

Las migraciones deben ejecutarse en el siguiente orden:

1. **001_initial_schema.sql** - Esquema inicial completo con todas las tablas
2. **002_add_tables_and_fixes.sql** - Correcciones de charset y tablas adicionales

## Instrucciones de Ejecución

### Paso 1: Crear la base de datos

```sql
DROP DATABASE IF EXISTS adbbmis1_Cloud;
CREATE DATABASE adbbmis1_Cloud CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE adbbmis1_Cloud;
```

### Paso 2: Ejecutar migración 001

```bash
mysql -u tu_usuario -p adbbmis1_Cloud < backend/migrations/001_initial_schema.sql
```

### Paso 3: Ejecutar migración 002

```bash
mysql -u tu_usuario -p adbbmis1_Cloud < backend/migrations/002_add_tables_and_fixes.sql
```

## Notas Importantes

### Migración 001
- Contiene el esquema COMPLETO de la base de datos
- Incluye todas las tablas, índices, AUTO_INCREMENT y foreign keys
- Los charsets originales se mantienen (utf8mb3 donde corresponda, utf8mb4_0900_ai_ci donde corresponda)
- No incluye datos de ejemplo, solo estructura

### Migración 002
- Convierte todas las tablas a utf8mb4 con collation utf8mb4_unicode_ci
- Agrega las tablas nuevas: `ModelConfigs`, `GithubConnections`, `MessageAttachments`
- Agrega columna `chat_preferences` a la tabla `Users`
- Agrega índices FULLTEXT para búsqueda en `ChatMessages.content` y `ChatSessions.title`
- Inserta datos iniciales en `ModelConfigs`
- Es idempotente donde sea posible (usa `IF NOT EXISTS` en CREATE TABLE)

## Tablas Incluidas en 001_initial_schema.sql

1. AccessControl
2. calls
3. ChatMessages
4. ChatSessions
5. ChunkEmbeddings
6. EmbeddingJobs
7. FileS3
8. FileS3_RepairControl
9. FileS3_RepairLog
10. FileVersions
11. LintAttempts
12. ProjectContext
13. Projects
14. ProjectSources
15. PromptCompilations
16. S3Folders
17. SessionContextBlocks
18. SourceChunks
19. TokenUsage
20. ToolCalls
21. Users

## Tablas Agregadas en 002_add_tables_and_fixes.sql

1. ModelConfigs
2. GithubConnections
3. MessageAttachments
