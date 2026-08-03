/**
 * Modelos de acceso a datos (Database Models)
 * 
 * Funciones puras para interactuar con la base de datos.
 * Cada función recibe un cliente Pool/PoolClient y retorna resultados tipados.
 */

import { Pool, PoolClient } from 'pg';
import { User, Project, ChatSession, Message, Attachment, ModelConfig } from '../types';

// ============================================
// Users
// ============================================

export const findUserById = async (pool: Pool | PoolClient, id: string): Promise<User | null> => {
  const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  return result.rows[0] || null;
};

export const findUserByEmail = async (pool: Pool | PoolClient, email: string): Promise<User | null> => {
  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  return result.rows[0] || null;
};

export const createUser = async (
  pool: Pool | PoolClient,
  data: { email: string; password_hash: string; name: string }
): Promise<User> => {
  const result = await pool.query(
    `INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING *`,
    [data.email, data.password_hash, data.name]
  );
  return result.rows[0];
};

// ============================================
// ChatSessions
// ============================================

export const findChatSessionById = async (pool: Pool | PoolClient, id: string): Promise<ChatSession | null> => {
  const result = await pool.query('SELECT * FROM chat_sessions WHERE id = $1', [id]);
  return result.rows[0] || null;
};

export const findChatSessionsByUserId = async (
  pool: Pool | PoolClient,
  userId: string,
  options?: { includeArchived?: boolean; limit?: number }
): Promise<ChatSession[]> => {
  const { includeArchived = false, limit = 50 } = options || {};
  
  const query = `
    SELECT * FROM chat_sessions 
    WHERE user_id = $1 AND ($2 OR is_archived = FALSE)
    ORDER BY is_pinned DESC, last_activity_at DESC
    LIMIT $3
  `;
  const result = await pool.query(query, [userId, includeArchived, limit]);
  return result.rows;
};

export const createChatSession = async (
  pool: Pool | PoolClient,
  data: { user_id: string; project_id?: string; title?: string; model: string }
): Promise<ChatSession> => {
  const result = await pool.query(
    `INSERT INTO chat_sessions (user_id, project_id, title, model) 
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [data.user_id, data.project_id || null, data.title || 'Nueva conversación', data.model]
  );
  return result.rows[0];
};

export const updateChatSession = async (
  pool: Pool | PoolClient,
  id: string,
  data: Partial<Pick<ChatSession, 'title' | 'model' | 'is_pinned' | 'is_archived'>>
): Promise<ChatSession | null> => {
  const fields: string[] = [];
  const values: any[] = [];
  let idx = 1;

  if (data.title !== undefined) {
    fields.push(`title = $${idx++}`);
    values.push(data.title);
  }
  if (data.model !== undefined) {
    fields.push(`model = $${idx++}`);
    values.push(data.model);
  }
  if (data.is_pinned !== undefined) {
    fields.push(`is_pinned = $${idx++}`);
    values.push(data.is_pinned);
  }
  if (data.is_archived !== undefined) {
    fields.push(`is_archived = $${idx++}`);
    values.push(data.is_archived);
  }

  if (fields.length === 0) return await findChatSessionById(pool, id);

  fields.push(`updated_at = NOW()`);
  values.push(id);

  const query = `UPDATE chat_sessions SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`;
  const result = await pool.query(query, values);
  return result.rows[0] || null;
};

export const deleteChatSession = async (pool: Pool | PoolClient, id: string): Promise<boolean> => {
  const result = await pool.query('DELETE FROM chat_sessions WHERE id = $1', [id]);
  return result.rowCount !== null && result.rowCount > 0;
};

// ============================================
// Messages
// ============================================

export const findMessagesBySessionId = async (
  pool: Pool | PoolClient,
  sessionId: string,
  options?: { limit?: number; before?: string }
): Promise<Message[]> => {
  const { limit = 50, before } = options || {};
  
  let query = `
    SELECT * FROM messages 
    WHERE session_id = $1 
    ORDER BY created_at DESC
    LIMIT $2
  `;
  
  const params: any[] = [sessionId, limit];
  
  if (before) {
    query = `
      SELECT * FROM messages 
      WHERE session_id = $1 AND created_at < (SELECT created_at FROM messages WHERE id = $3)
      ORDER BY created_at DESC
      LIMIT $2
    `;
    params.push(before);
  }
  
  const result = await pool.query(query, params);
  return result.rows.reverse(); // Orden ascendente para respuesta
};

export const findMessageById = async (pool: Pool | PoolClient, id: string): Promise<Message | null> => {
  const result = await pool.query('SELECT * FROM messages WHERE id = $1', [id]);
  return result.rows[0] || null;
};

export const createMessage = async (
  pool: Pool | PoolClient,
  data: {
    session_id: string;
    role: string;
    content: string;
    content_type?: string;
    status?: string;
    model?: string;
    usage?: any;
    tool_calls?: any;
  }
): Promise<Message> => {
  const result = await pool.query(
    `INSERT INTO messages (session_id, role, content, content_type, status, model, usage, tool_calls)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [
      data.session_id,
      data.role,
      data.content,
      data.content_type || 'markdown',
      data.status || 'pending',
      data.model || null,
      data.usage ? JSON.stringify(data.usage) : null,
      data.tool_calls ? JSON.stringify(data.tool_calls) : '[]'
    ]
  );
  return result.rows[0];
};

export const updateMessageStatus = async (
  pool: Pool | PoolClient,
  id: string,
  status: string,
  updates?: { usage?: any; error_message?: string; response_time_ms?: number }
): Promise<Message | null> => {
  const fields = ['status = $2'];
  const values: any[] = [id, status];
  let idx = 3;

  if (updates?.usage) {
    fields.push(`usage = $${idx++}`);
    values.push(JSON.stringify(updates.usage));
  }
  if (updates?.error_message) {
    fields.push(`error_message = $${idx++}`);
    values.push(updates.error_message);
  }
  if (updates?.response_time_ms !== undefined) {
    fields.push(`response_time_ms = $${idx++}`);
    values.push(updates.response_time_ms);
  }

  const query = `UPDATE messages SET ${fields.join(', ')} WHERE id = $1 RETURNING *`;
  const result = await pool.query(query, values);
  return result.rows[0] || null;
};

// ============================================
// Attachments
// ============================================

export const findAttachmentsByMessageId = async (
  pool: Pool | PoolClient,
  messageId: string
): Promise<Attachment[]> => {
  const result = await pool.query(
    'SELECT * FROM attachments WHERE message_id = $1 ORDER BY created_at ASC',
    [messageId]
  );
  return result.rows;
};

export const findAttachmentsBySessionId = async (
  pool: Pool | PoolClient,
  sessionId: string
): Promise<Attachment[]> => {
  const result = await pool.query(
    'SELECT * FROM attachments WHERE session_id = $1 ORDER BY created_at ASC',
    [sessionId]
  );
  return result.rows;
};

export const findAttachmentById = async (pool: Pool | PoolClient, id: string): Promise<Attachment | null> => {
  const result = await pool.query('SELECT * FROM attachments WHERE id = $1', [id]);
  return result.rows[0] || null;
};

export const createAttachment = async (
  pool: Pool | PoolClient,
  data: {
    owner_id: string;
    filename: string;
    mime_type: string;
    size_bytes: number;
    s3_bucket: string;
    s3_key: string;
    s3_region?: string;
    message_id?: string;
    session_id?: string;
  }
): Promise<Attachment> => {
  const result = await pool.query(
    `INSERT INTO attachments (owner_id, filename, mime_type, size_bytes, s3_bucket, s3_key, s3_region, message_id, session_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
    [
      data.owner_id,
      data.filename,
      data.mime_type,
      data.size_bytes,
      data.s3_bucket,
      data.s3_key,
      data.s3_region || 'us-east-1',
      data.message_id || null,
      data.session_id || null
    ]
  );
  return result.rows[0];
};

export const updateAttachmentProcessingStatus = async (
  pool: Pool | PoolClient,
  id: string,
  status: string,
  extractedText?: string,
  processingError?: string
): Promise<Attachment | null> => {
  const result = await pool.query(
    `UPDATE attachments 
     SET processing_status = $2, extracted_text = $3, processing_error = $4 
     WHERE id = $1 RETURNING *`,
    [id, status, extractedText || null, processingError || null]
  );
  return result.rows[0] || null;
};

// ============================================
// ModelConfigs
// ============================================

export const findAllActiveModels = async (pool: Pool | PoolClient): Promise<ModelConfig[]> => {
  const result = await pool.query(
    'SELECT * FROM model_configs WHERE is_active = TRUE ORDER BY is_default DESC, display_name'
  );
  return result.rows;
};

export const findModelByName = async (pool: Pool | PoolClient, name: string): Promise<ModelConfig | null> => {
  const result = await pool.query('SELECT * FROM model_configs WHERE name = $1', [name]);
  return result.rows[0] || null;
};

// ============================================
// Full-Text Search
// ============================================

export interface SearchResult {
  type: 'message' | 'session';
  id: string;
  session_id?: string;
  title?: string;
  content?: string;
  created_at: Date;
  rank: number;
}

export const searchMessages = async (
  pool: Pool | PoolClient,
  query: string,
  sessionId?: string,
  limit = 20
): Promise<SearchResult[]> => {
  const conditions = ['to_tsvector(\'spanish\', m.content) @@ to_tsquery(\'spanish\', $1)'];
  const params: any[] = [query.replace(/\s+/g, ' & ')]; // Convertir espacios a AND
  
  if (sessionId) {
    conditions.push('m.session_id = $2');
    params.push(sessionId);
  }
  
  const sql = `
    SELECT 
      'message' as type,
      m.id,
      m.session_id,
      NULL as title,
      ts_headline('spanish', m.content, to_tsquery('spanish', $1)) as content,
      m.created_at,
      ts_rank(to_tsvector('spanish', m.content), to_tsquery('spanish', $1)) as rank
    FROM messages m
    WHERE ${conditions.join(' AND ')}
    ORDER BY rank DESC, m.created_at DESC
    LIMIT $${params.length + 1}
  `;
  
  params.push(limit);
  const result = await pool.query(sql, params);
  return result.rows;
};

export const searchSessions = async (
  pool: Pool | PoolClient,
  query: string,
  userId: string,
  limit = 20
): Promise<SearchResult[]> => {
  const sql = `
    SELECT 
      'session' as type,
      cs.id,
      NULL as session_id,
      ts_headline('spanish', cs.title, to_tsquery('spanish', $1)) as title,
      NULL as content,
      cs.created_at,
      ts_rank(to_tsvector('spanish', cs.title), to_tsquery('spanish', $1)) as rank
    FROM chat_sessions cs
    WHERE to_tsvector('spanish', cs.title) @@ to_tsquery('spanish', $1)
      AND cs.user_id = $2
      AND cs.is_archived = FALSE
    ORDER BY rank DESC, cs.last_activity_at DESC
    LIMIT $3
  `;
  
  const result = await pool.query(sql, [query.replace(/\s+/g, ' & '), userId, limit]);
  return result.rows;
};
