// ============================================
// Tipos base para el contrato JSON de Mensajes
// ============================================

export type MessageRole = 'user' | 'assistant' | 'system' | 'tool';
export type MessageStatus = 'pending' | 'streaming' | 'complete' | 'error';
export type ContentType = 'markdown' | 'text' | 'json';

// Contrato JSON exacto para mensajes (como se definió en los requisitos)
export interface MessageContract {
  id: string;
  session_id: string;
  role: MessageRole;
  content: string;
  content_type: ContentType;
  status: MessageStatus;
  model?: string;
  usage?: {
    input_tokens: number;
    output_tokens: number;
  };
  tool_calls?: ToolCall[];
  attachments?: string[]; // Array de attachment IDs
  error_message?: string;
}

// Tool call para function calling
export interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string; // JSON string
  };
}

// ============================================
// Entidades de Base de Datos
// ============================================

export interface User {
  id: string;
  email: string;
  password_hash?: string;
  name: string;
  avatar_url?: string;
  preferences: UserPreferences;
  created_at: Date;
  updated_at: Date;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: string;
  default_model: string;
  font_size: 'small' | 'medium' | 'large';
  custom_instructions: string;
}

export interface Project {
  id: string;
  owner_id: string;
  name: string;
  description?: string;
  color: string;
  icon: string;
  system_prompt?: string;
  default_model?: string;
  reference_file_ids: string[];
  is_pinned: boolean;
  is_archived: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface ChatSession {
  id: string;
  project_id?: string;
  user_id: string;
  title: string;
  model: string;
  custom_system_prompt?: string;
  is_pinned: boolean;
  is_archived: boolean;
  last_activity_at: Date;
  created_at: Date;
}

export interface Message {
  id: string;
  session_id: string;
  role: MessageRole;
  content: string;
  content_type: ContentType;
  status: MessageStatus;
  model?: string;
  usage: {
    input_tokens: number;
    output_tokens: number;
  };
  tool_calls: ToolCall[];
  attachments: string[];
  error_message?: string;
  response_time_ms?: number;
  created_at: Date;
}

export interface Attachment {
  id: string;
  owner_id: string;
  message_id?: string;
  session_id?: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  s3_bucket: string;
  s3_key: string;
  s3_region: string;
  processing_status: 'pending' | 'processing' | 'completed' | 'failed';
  extracted_text?: string;
  processing_error?: string;
  created_at: Date;
}

export interface GitHubConnection {
  id: string;
  user_id: string;
  encrypted_access_token: Buffer;
  encryption_nonce: Buffer;
  github_user_id?: number;
  github_username?: string;
  authorized_repos?: string[];
  expires_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface ModelConfig {
  id: string;
  name: string;
  display_name: string;
  provider: 'openai' | 'anthropic' | 'alibaba' | string;
  endpoint_url: string;
  api_key_env_var: string;
  context_window: number;
  supports_images: boolean;
  supports_files: boolean;
  supports_tool_calling: boolean;
  supports_streaming: boolean;
  max_input_tokens?: number;
  max_output_tokens?: number;
  is_active: boolean;
  is_default: boolean;
  config_json: Record<string, any>;
  created_at: Date;
}

// ============================================
// Tipos para Streaming de Respuestas
// ============================================

export interface StreamChunk {
  type: 'content' | 'done' | 'error' | 'usage';
  data: string | UsageData | ErrorData;
  model?: string;
}

export interface UsageData {
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
}

export interface ErrorData {
  message: string;
  code?: string;
}

// ============================================
// Tipos para Integración con GitHub
// ============================================

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  html_url: string;
  description?: string;
  default_branch: string;
}

export interface GitHubFile {
  name: string;
  path: string;
  sha: string;
  size: number;
  type: 'file' | 'dir';
  download_url?: string;
  content?: string; // Contenido decodificado (base64 -> utf8)
}

export interface GitHubTreeItem {
  path: string;
  mode: string;
  type: 'blob' | 'tree';
  sha: string;
  size?: number;
}

export interface PullRequestChange {
  sha: string;
  filename: string;
  status: 'added' | 'removed' | 'modified' | 'renamed';
  additions: number;
  deletions: number;
  changes: number;
  patch?: string; // Diff
}

// ============================================
// Tipos para Upload de Archivos
// ============================================

export interface UploadPresignedUrl {
  uploadUrl: string;
  downloadUrl: string;
  key: string;
  expiresAt: Date;
}

export interface FileUploadRequest {
  filename: string;
  mimeType: string;
  sizeBytes: number;
  sessionId?: string;
  messageId?: string;
}

// ============================================
// Tipos para Preferencias (3 niveles)
// ============================================

export interface PreferenceHierarchy {
  user: UserPreferences;
  project?: Partial<UserPreferences> & {
    system_prompt?: string;
    default_model?: string;
  };
  session?: Partial<UserPreferences> & {
    custom_system_prompt?: string;
    model?: string;
  };
}

// Resolver preferencias con jerarquía: sesión > proyecto > usuario
export const resolvePreferences = (hierarchy: PreferenceHierarchy): ResolvedPreferences => {
  return {
    theme: hierarchy.session?.theme || hierarchy.project?.theme || hierarchy.user.theme,
    language: hierarchy.session?.language || hierarchy.project?.language || hierarchy.user.language,
    default_model: hierarchy.session?.model || hierarchy.project?.default_model || hierarchy.user.default_model,
    font_size: hierarchy.session?.font_size || hierarchy.project?.font_size || hierarchy.user.font_size,
    custom_instructions: hierarchy.session?.custom_system_prompt || hierarchy.project?.system_prompt || hierarchy.user.custom_instructions,
  };
};

export interface ResolvedPreferences {
  theme: 'light' | 'dark' | 'system';
  language: string;
  default_model: string;
  font_size: 'small' | 'medium' | 'large';
  custom_instructions: string;
}

// ============================================
// Tipos para API Responses
// ============================================

export interface ApiResponse<T> {
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: {
    page?: number;
    perPage?: number;
    total?: number;
  };
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    perPage: number;
    total: number;
    totalPages: number;
  };
}
