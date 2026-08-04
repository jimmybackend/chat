# Migraciones de Base de Datos

Estas migraciones definen el esquema MySQL 8 para la aplicación SaaS de chat/IA.

## Orden de ejecución

1. `001_initial_schema.sql` - esquema completo para instalaciones nuevas.
2. `002_add_tables_and_fixes.sql` - migración de compatibilidad reservada; no aplica cambios en instalaciones nuevas.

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

## Convenciones del esquema

- Motor: InnoDB.
- MySQL: 8.x.
- Charset: `utf8mb4`.
- Collation: `utf8mb4_unicode_ci`.
- Las tablas y columnas legacy conservan sus nombres actuales para no romper el backend existente.
- Las tablas nuevas mantienen compatibilidad con el estilo actual del backend.
- Los secretos externos se almacenan cifrados por la aplicación, nunca como texto plano.

## Módulos lógicos

- Core/usuarios: `Users`, `AccessControl`, `calls`.
- Chat: `ChatSessions`, `ChatMessages`, `MessageAttachments`, `SessionContextBlocks`, `PromptCompilations`, `ToolCalls`.
- Proyectos/código: `Projects`, `ProjectSources`, `SourceChunks`, `ProjectContext`, `FileVersions`, `LintAttempts`.
- IA/embeddings/analítica: `ModelConfigs`, `EmbeddingJobs`, `ChunkEmbeddings`, `TokenUsage`.
- Storage S3: `FileS3`, `S3Folders`, `FileS3_RepairControl`, `FileS3_RepairLog`.
- Integraciones: `GithubConnections`.

## Notas de compatibilidad

`001_initial_schema.sql` contiene todo lo necesario para una instalación nueva: tablas, índices, claves foráneas, `AUTO_INCREMENT`, índices `FULLTEXT` y datos esenciales de `ModelConfigs`.

`002_add_tables_and_fixes.sql` queda como migración segura/no-op para mantener el orden histórico. No debe usarse como parche de charset en instalaciones nuevas porque el esquema inicial ya nace con `utf8mb4_unicode_ci`.

Para bases existentes creadas con migraciones antiguas, genera una migración dedicada contra el estado real de producción antes de aplicar cambios destructivos o renombrados.
