# AI Chat Platform - PHP Native Edition

![PHP 8.x](https://img.shields.io/badge/PHP-8.x-777BB4?logo=php&logoColor=white)
![MySQL 8](https://img.shields.io/badge/MySQL-8-00758F?logo=mysql&logoColor=white)
![Vanilla JS](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?logo=javascript&logoColor=black)
![AWS Bedrock](https://img.shields.io/badge/AWS-Bedrock-FF9900?logo=amazonaws&logoColor=white)
![SSE Streaming](https://img.shields.io/badge/SSE-Streaming-4285F4)

Plataforma de chat con IA multi-modelo construida sin frameworks pesados. Calidad producto (nivel ChatGPT/Claude.ai) usando stack nativo: **PHP puro + JavaScript Vanilla + MySQL 8**.

---

## 📋 Resumen Ejecutivo

Esta es una plataforma web de chat con IA de calidad producto, construida con arquitectura nativa y escalable, pensada para:

- ✅ **Servidores Linux propios** sin necesidad de Node runtime
- ✅ **Deploy simple** en Apache/Nginx con PHP-FPM
- ✅ **Costos reducidos** usando AWS Bedrock (más económico que APIs directas)
- ✅ **Multi-modelo** (Bedrock, OpenAI, Qwen, Ollama) mediante capa de abstracción
- ✅ **Streaming SSE real** con desactivación explícita de buffers PHP
- ✅ **UX/UI premium** con JavaScript Vanilla (sin bundlers, sin React)

El stack está diseñado para equipos que prefieren **simplicidad y control total** sobre la infraestructura, evitando la complejidad de ecosistemas como Node.js + TypeScript + bundlers.

---

## 🏗️ Arquitectura Elegida

### Backend: PHP 8.x puro

| Característica | Implementación |
|----------------|----------------|
| **Framework** | Sin frameworks pesados (no Laravel, no Symfony completo) |
| **Arquitectura** | POO nativa con autoload PSR-4 |
| **Base de datos** | PDO con prepared statements (prevención SQL injection) |
| **IA Provider** | AWS SDK for PHP v3 para Bedrock (`InvokeModelWithResponseStream`) |
| **Streaming** | SSE real con `ob_end_clean()`, `ob_implicit_flush()`, `X-Accel-Buffering: no` |
| **Autenticación** | JWT con `firebase/php-jwt` |
| **Cifrado** | AES-256-GCM para tokens sensibles (GitHub OAuth) |

**Ventajas clave:**
- Cero overhead de frameworks
- Control total sobre buffering y streaming
- Compatibilidad universal con hosting compartido o VPS
- Costos de servidor mínimos (PHP-FPM consume ~10% de RAM vs Node)

### Frontend: JavaScript Vanilla + HTML + CSS

| Característica | Implementación |
|----------------|----------------|
| **Módulos** | ES Modules nativos (sin bundlers: no Webpack, no Vite, no Rollup) |
| **Estilos** | CSS puro con variables CSS (no Tailwind, no Bootstrap) |
| **Markdown** | `marked.js` (CDN) para renderizado |
| **Syntax Highlighting** | `highlight.js` (CDN) para código |
| **HTTP Client** | Fetch API + `ReadableStream` para consumir SSE vía POST |
| **Tipografía** | Inter (UI) + JetBrains Mono (código) vía Google Fonts |

**Ventajas clave:**
- Cero build step: editar y recargar
- Bundle size mínimo (<50KB gzipped)
- Sin dependencias de npm en producción
- DX excelente para equipos pequeños

### Base de Datos: MySQL 8

| Característica | Implementación |
|----------------|----------------|
| **Motor** | InnoDB con charset `utf8mb4_unicode_ci` (emojis completos) |
| **Esquema** | Basado en dump existente `adbbmis1_Cloud` (no desde cero) |
| **JSON** | JSON nativo de MySQL para metadata flexible |
| **Migraciones** | Incrementales (`ALTER TABLE` + `CREATE IF NOT EXISTS`) |
| **Búsqueda** | Índices FULLTEXT en `ChatMessages.content` y `ChatSessions.title` |
| **IDs** | `INT AUTO_INCREMENT` (no UUIDs, más eficiente en MySQL) |

### Almacenamiento: S3-compatible

| Característica | Implementación |
|----------------|----------------|
| **Producción** | AWS S3 con IAM roles |
| **Local** | MinIO como alternativa local |
| **Seguridad** | URLs firmadas (presigned URLs) con expiración corta |
| **Lectura** | 1 hora de expiración |
| **Escritura** | 15 minutos de expiración |

### IA Multi-Modelo

Capa de abstracción `ILLMProvider` con implementaciones por proveedor:

```
┌─────────────────────────────────────────────┐
│         ILLMProvider (interfaz)             │
├─────────────────────────────────────────────┤
│ • BedrockService (AWS SDK for PHP)          │
│ • OpenAIService                             │
│ • QwenService                               │
│ • OllamaService                             │
└─────────────────────────────────────────────┘
```

- **Soporte nativo**: AWS Bedrock (Claude, Titan, Llama)
- **Tracking de costos**: Tabla `TokenUsage` con costo por modelo
- **Extensible**: Nueva implementación = nuevo provider sin tocar el core

---

## 📁 Estructura de Carpetas

```
/workspace
├── backend/
│   ├── api/                    # Endpoints AJAX y SSE
│   │   ├── chat/
│   │   │   └── stream.php      # SSE endpoint para streaming
│   │   ├── sessions.php        # CRUD sesiones
│   │   ├── projects.php        # CRUD proyectos
│   │   └── upload.php          # Presigned URLs para S3
│   ├── config/
│   │   ├── database.php        # Credenciales MySQL
│   │   ├── aws.php             # Credenciales AWS
│   │   └── crypto.php          # Clave maestra AES-256-GCM
│   ├── lib/
│   │   └── Database.php        # Singleton PDO
│   ├── services/
│   │   ├── BedrockService.php  # AWS SDK con streaming real
│   │   ├── GitHubService.php   # OAuth + API de GitHub
│   │   └── CryptoService.php   # Cifrado AES-256-GCM
│   └── migrations/
│       ├── 001_initial_schema.sql
│       └── 002_add_tables_and_fixes.sql
│
├── public/                     # Document root del servidor web
│   ├── index.html              # Entry point
│   ├── assets/
│   │   ├── css/
│   │   │   └── styles.css      # CSS completo con variables
│   │   └── js/
│   │       ├── app.js          # Inicializador
│   │       ├── chat.js         # Lógica del chat
│   │       ├── sidebar.js      # Gestión de sidebar
│   │       ├── streaming.js    # Cliente SSE con Fetch API
│   │       └── markdown-render.js  # marked.js + highlight.js
│   └── favicon.ico
│
├── docker/                     # (opcional) para entorno local
│   └── docker-compose.yml      # MySQL 8 + phpMyAdmin
│
├── .env.example                # Variables de entorno
├── .htaccess                   # Configuración Apache (opcional)
├── README.md
└── LICENSE
```

---

## 🗄️ Esquema de Base de Datos

### Tablas base (del dump original `adbbmis1_Cloud`)

| Tabla | Descripción |
|-------|-------------|
| `Users` | Usuarios del sistema con preferencias JSON |
| `Projects` | Contenedores de contexto por proyecto |
| `ChatSessions` | Conversaciones individuales |
| `ChatMessages` | Mensajes con tracking de tokens, latencia, modelo usado |
| `ProjectSources` / `SourceChunks` / `ChunkEmbeddings` | Pipeline de RAG sobre código |
| `SessionContextBlocks` | Compresión jerárquica de contexto (level_0 a level_3) |
| `TokenUsage` | Tracking de costos por modelo |
| `ToolCalls` | Registro de llamadas a herramientas |
| `FileS3` / `S3Folders` | Gestión de archivos en S3 |
| `FileVersions` | Versionado de archivos generados por la IA |
| `LintAttempts` / `PromptCompilations` | Pipeline de validación y compilación de prompts |

### Tablas nuevas (migración 002)

| Tabla | Descripción |
|-------|-------------|
| `ModelConfigs` | Catálogo multi-proveedor (Bedrock, OpenAI, Ollama, etc.) |
| `GithubConnections` | Tokens OAuth cifrados con AES-256-GCM |
| `MessageAttachments` | Adjuntos múltiples por mensaje (uno a muchos) |

### Índices clave

```sql
-- FULLTEXT para búsqueda en conversaciones
ALTER TABLE `ChatMessages` ADD FULLTEXT INDEX `ft_content` (`content`);
ALTER TABLE `ChatSessions` ADD FULLTEXT INDEX `ft_title` (`title`);

-- UNIQUE para integridad
ALTER TABLE `Projects` ADD UNIQUE INDEX `uq_user_slug` (`user_id_`, `slug`);
ALTER TABLE `ModelConfigs` ADD UNIQUE INDEX `uq_model_provider` (`model_id`, `provider`);
```

### Columna nueva en Users

```sql
ALTER TABLE `Users`
  ADD COLUMN `chat_preferences` json DEFAULT NULL 
  COMMENT '{"theme":"dark","language":"es","default_model":"anthropic.claude-3-sonnet","custom_instructions":"..."}';
```

### Ejemplos de SQL

**1. Crear un proyecto:**
```sql
INSERT INTO `Projects` (`user_id_`, `name`, `slug`, `description`, `root_prefix`)
VALUES (1, 'Mi Proyecto', 'mi-proyecto', 'Descripción del proyecto', '/src');
```

**2. Crear una sesión:**
```sql
INSERT INTO `ChatSessions` (`user_id_`, `project_id_`, `title`, `model_id`, `provider`)
VALUES (1, 1, 'Nueva conversación', 'anthropic.claude-3-sonnet-20240229-v1:0', 'bedrock');
```

**3. Insertar un mensaje:**
```sql
INSERT INTO `ChatMessages` (
    `session_id_`, `user_id_`, `role`, `content`, `content_type`, 
    `model_id`, `prompt_tokens`, `completion_tokens`, `latency_ms`
)
VALUES (1, 1, 'user', '¿Cómo funciona PHP?', 'text', 
        'anthropic.claude-3-sonnet-20240229-v1:0', 15, 42, 234);
```

**4. Registrar uso de tokens:**
```sql
INSERT INTO `TokenUsage` (
    `session_id_`, `message_id_`, `phase`, `model_id`,
    `input_tokens`, `output_tokens`, `duration_ms`, `cost_usd`
)
VALUES (1, 1, 'respond', 'anthropic.claude-3-sonnet-20240229-v1:0',
        15, 42, 234, 0.00012);
```

---

## 🔐 Seguridad y Cifrado

### Tokens de GitHub
- **Algoritmo**: AES-256-GCM
- **Componentes almacenados**: 
  - `encrypted_token` (varbinary)
  - `encryption_iv` (16 bytes)
  - `encryption_tag` (16 bytes, authentication tag)
- **Nunca** se guarda el token en claro, ni siquiera temporalmente

### API Keys de AWS
- Variables de entorno (`.env`, nunca en código)
- IAM roles con principio de mínimo privilegio
- Rotación periódica recomendada

### Presigned URLs de S3
| Operación | Expiración | Uso |
|-----------|------------|-----|
| Lectura | 1 hora | Descargar archivos adjuntos |
| Escritura | 15 minutos | Subir nuevos archivos |

### Headers de seguridad

```php
// En endpoints SSE
header('X-Accel-Buffering: no');  // Desactiva buffering en nginx
header('Content-Security-Policy: default-src \'self\'');  // CSP estricto
header('Strict-Transport-Security: max-age=31536000');  // HSTS
```

### Prevención de SQL Injection
- **Prepared statements** en todas las queries con PDO
- **Nunca** concatenación de strings en queries
- Validación de tipos explícita (`(int)$request['session_id']`)

---

## ⚡ Streaming Real (SSE sobre POST)

Logramos streaming real sin WebSockets usando **Server-Sent Events (SSE)** sobre una conexión HTTP POST persistente:

```
┌─────────────┐                              ┌─────────────┐                           ┌─────────────┐
│   Cliente   │                              │   Servidor  │                           │   Bedrock   │
│  (JS Fetch) │                              │   (PHP)     │                           │    (AWS)    │
└──────┬──────┘                              └──────┬──────┘                           └──────┬──────┘
       │                                            │                                          │
       │  POST /backend/api/chat/stream.php         │                                          │
       │  { session_id, messages, model_id }        │                                          │
       │───────────────────────────────────────────>│                                          │
       │                                            │                                          │
       │                                            │  InvokeModelWithResponseStream           │
       │                                            │  { modelId, body, contentType }          │
       │                                            │─────────────────────────────────────────>│
       │                                            │                                          │
       │                                            │<────── chunks en stream ──────────────────│
       │                                            │                                          │
       │  data: {"status":"started"}                │                                          │
       │<───────────────────────────────────────────│                                          │
       │  data: {"content":"Hola","accumulated":""} │                                          │
       │<───────────────────────────────────────────│                                          │
       │  data: {"content":" soy","accumulated":""} │                                          │
       │<───────────────────────────────────────────│                                          │
       │  ...                                       │                                          │
       │                                            │                                          │
       │  data: {"status":"completed", "usage":{}}  │                                          │
       │<───────────────────────────────────────────│                                          │
       │                                            │                                          │
```

### Claves de implementación en PHP

```php
// 1. Desactivar buffering de PHP
if (ob_get_level()) {
    ob_end_clean();
}
ob_implicit_flush(true);

// 2. Headers críticos para streaming
header('Content-Type: text/event-stream');
header('Cache-Control: no-cache');
header('Connection: keep-alive');
header('X-Accel-Buffering: no');  // ¡Crítico para nginx!

// 3. Timeout infinito para streams largos
set_time_limit(0);

// 4. Función de envío de eventos
function sendEvent(string $data, string $event = 'message'): void {
    echo "event: {$event}\n";
    echo "data: {$data}\n\n";
    flush();  // Forzar envío inmediato
}
```

### Cliente JS con Fetch API + ReadableStream

```javascript
// EventSource no soporta POST, usamos Fetch con streaming
fetch('/backend/api/chat/stream.php', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream'
    },
    body: JSON.stringify({ session_id, messages, model_id })
})
.then(response => response.body.getReader())
.then(reader => {
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    
    const processStream = () => {
        reader.read().then(({ done, value }) => {
            if (done) return;
            
            buffer += decoder.decode(value, { stream: true });
            const events = buffer.split('\\n\\n');
            buffer = events.pop() || '';
            
            events.forEach(eventText => parseEvent(eventText));
            processStream();
        });
    };
    
    processStream();
});
```

---

## 🚀 Quick Start

### Prerrequisitos

- **PHP 8.0+** con extensiones: `pdo_mysql`, `json`, `openssl`, `curl`, `mbstring`
- **MySQL 8.0+**
- **Apache** con `mod_rewrite` o **Nginx** con PHP-FPM
- **Composer** (solo para dependencias ligeras: `firebase/php-jwt`, `aws/aws-sdk-php`)
- **Cuenta AWS** con acceso a Bedrock habilitado

### Instalación

```bash
# 1. Clonar repositorio
git clone https://github.com/tu-user/tu-repo.git
cd tu-repo

# 2. Instalar dependencias PHP
composer install

# 3. Configurar variables de entorno
cp .env.example .env
# Editar .env con credenciales de MySQL y AWS

# 4. Crear base de datos e importar esquema base
mysql -u root -p -e "CREATE DATABASE adbbmis1_Cloud CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p adbbmis1_Cloud < backend/migrations/001_initial_schema.sql

# 5. Aplicar migraciones incrementales
mysql -u root -p adbbmis1_Cloud < backend/migrations/002_add_tables_and_fixes.sql

# 6. Configurar servidor web
# Apache: el DocumentRoot debe apuntar a /public
# Nginx: configurar PHP-FPM con fastcgi_pass

# 7. Acceder
open http://localhost
```

### Con Docker (opcional)

Docker se usa **solo para MySQL local**, no es requerido en producción:

```bash
cd docker
docker-compose up -d  # Levanta MySQL 8 + phpMyAdmin

# Configurar .env apuntando a localhost:3306
# DB_HOST=localhost
# DB_PORT=3306

# Servidor PHP embebido para desarrollo
php -S localhost:8000 -t public
```

---

## 📦 Roadmap

- [x] Esquema de base de datos con migraciones
- [x] Streaming SSE real con AWS Bedrock
- [ ] UI premium (Fase B - en progreso)
- [ ] Adjuntos múltiples con S3 presigned URLs
- [ ] Integración GitHub OAuth completa
- [ ] Sistema de proyectos con contexto propio
- [ ] Panel de preferencias (usuario/proyecto/sesión)
- [ ] Búsqueda full-text en conversaciones
- [ ] Compresión automática de contexto largo
- [ ] Soporte multi-modelo completo (OpenAI, Qwen, Ollama)

---

## 📄 Licencia

Apache-2.0 — Ver archivo [LICENSE](LICENSE) para detalles.

---

## 🔧 About (GitHub)

**Descripción:** Plataforma de chat con IA multi-modelo construida en PHP nativo + JS Vanilla. Streaming SSE real vía AWS Bedrock.

**Topics sugeridos:**
```
php mysql vanilla-javascript aws-bedrock claude chatgpt sse-streaming rag ai-chat
```

**Languages (estimado):**
- PHP: ~55-65%
- JavaScript: ~20-25%
- CSS: ~10-15%
- HTML: ~5-10%
- SQL: ~5%

---

*Última actualización: Agosto 2026*
