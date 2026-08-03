/**
 * Cliente de API para el frontend
 * Maneja autenticación y llamadas a la API REST del backend
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Tipos básicos
export interface ApiResponse<T> {
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

// Tipos de entidades
export interface ChatSession {
  id: string;
  project_id?: string;
  user_id: string;
  title: string;
  model: string;
  is_pinned: boolean;
  is_archived: boolean;
  last_activity_at: string;
  created_at: string;
}

export interface Message {
  id: string;
  session_id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  content_type: string;
  status: string;
  model?: string;
  usage?: {
    input_tokens: number;
    output_tokens: number;
  };
  tool_calls?: any[];
  created_at: string;
}

export interface Attachment {
  id: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  s3_bucket: string;
  s3_key: string;
  processing_status: string;
  extracted_text?: string;
}

export interface ModelConfig {
  name: string;
  display_name: string;
  provider: string;
  context_window: number;
  supports_images: boolean;
  supports_files: boolean;
  supports_tool_calling: boolean;
  supports_streaming: boolean;
}

// Funciones de utilidad para requests
async function handleResponse<T>(response: Response): Promise<ApiResponse<T>> {
  const data = await response.json();
  
  if (!response.ok) {
    return { error: data.error || { code: 'UNKNOWN_ERROR', message: 'Error desconocido' } };
  }
  
  return { data: data.data as T };
}

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('auth_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// ============================================
// API de Sesiones
// ============================================

export async function getSessions(includeArchived = false): Promise<ApiResponse<ChatSession[]>> {
  const params = new URLSearchParams({ archived: String(includeArchived) });
  const response = await fetch(`${API_BASE_URL}/sessions?${params}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<ChatSession[]>(response);
}

export async function getSessionById(id: string): Promise<ApiResponse<ChatSession>> {
  const response = await fetch(`${API_BASE_URL}/sessions/${id}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<ChatSession>(response);
}

export async function createSession(data: {
  project_id?: string;
  title?: string;
  model?: string;
}): Promise<ApiResponse<ChatSession>> {
  const response = await fetch(`${API_BASE_URL}/sessions`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  return handleResponse<ChatSession>(response);
}

export async function updateSession(
  id: string,
  data: { title?: string; model?: string; is_pinned?: boolean; is_archived?: boolean }
): Promise<ApiResponse<ChatSession>> {
  const response = await fetch(`${API_BASE_URL}/sessions/${id}`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  return handleResponse<ChatSession>(response);
}

export async function deleteSession(id: string): Promise<void> {
  await fetch(`${API_BASE_URL}/sessions/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
}

// ============================================
// API de Mensajes
// ============================================

export async function getMessages(
  sessionId: string,
  options?: { limit?: number; before?: string }
): Promise<ApiResponse<Message[]>> {
  const params = new URLSearchParams();
  if (options?.limit) params.append('limit', String(options.limit));
  if (options?.before) params.append('before', options.before);
  
  const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}/messages?${params}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<Message[]>(response);
}

export async function getMessageAttachments(messageId: string): Promise<ApiResponse<Attachment[]>> {
  const response = await fetch(`${API_BASE_URL}/messages/${messageId}/attachments`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<Attachment[]>(response);
}

// ============================================
// API de Adjuntos
// ============================================

export async function getAttachment(id: string): Promise<ApiResponse<Attachment>> {
  const response = await fetch(`${API_BASE_URL}/attachments/${id}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<Attachment>(response);
}

// ============================================
// API de Búsqueda
// ============================================

export async function searchConversations(query: string): Promise<ApiResponse<any[]>> {
  const params = new URLSearchParams({ q: query });
  const response = await fetch(`${API_BASE_URL}/search?${params}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<any[]>(response);
}

// ============================================
// API de Modelos
// ============================================

export async function getModels(): Promise<ApiResponse<ModelConfig[]>> {
  const response = await fetch(`${API_BASE_URL}/models`);
  return handleResponse<ModelConfig[]>(response);
}
