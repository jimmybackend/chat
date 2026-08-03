/**
 * Controladores de la API REST
 * 
 * Manejan requests HTTP, validación básica y delegan a servicios.
 */

import { Request, Response, NextFunction } from 'express';
import { getPool } from '../config/database';
import * as models from '../models';
import { ApiResponse, PaginatedResponse } from '../types';

// ============================================
// Sessions Controller
// ============================================

export const getSessions = async (req: Request, res: Response): Promise<void> => {
  try {
    const pool = getPool();
    const userId = req.user?.id; // Desde middleware auth
    
    if (!userId) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Usuario no autenticado' } });
      return;
    }
    
    const includeArchived = req.query.archived === 'true';
    const limit = parseInt(req.query.limit as string) || 50;
    
    const sessions = await models.findChatSessionsByUserId(pool, userId, { includeArchived, limit });
    
    const response: ApiResponse<typeof sessions> = { data: sessions };
    res.json(response);
  } catch (error) {
    console.error('Error fetching sessions:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } });
  }
};

export const getSessionById = async (req: Request, res: Response): Promise<void> => {
  try {
    const pool = getPool();
    const { id } = req.params;
    
    const session = await models.findChatSessionById(pool, id);
    
    if (!session) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Sesión no encontrada' } });
      return;
    }
    
    // Verificar propiedad
    if (session.user_id !== req.user?.id) {
      res.status(403).json({ error: { code: 'FORBIDDEN', message: 'No tienes acceso a esta sesión' } });
      return;
    }
    
    res.json({ data: session });
  } catch (error) {
    console.error('Error fetching session:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } });
  }
};

export const createSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const pool = getPool();
    const userId = req.user?.id;
    
    if (!userId) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Usuario no autenticado' } });
      return;
    }
    
    const { project_id, title, model = 'gpt-4' } = req.body;
    
    const session = await models.createChatSession(pool, {
      user_id: userId,
      project_id,
      title,
      model
    });
    
    res.status(201).json({ data: session });
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } });
  }
};

export const updateSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const pool = getPool();
    const { id } = req.params;
    const { title, model, is_pinned, is_archived } = req.body;
    
    // Verificar propiedad primero
    const session = await models.findChatSessionById(pool, id);
    if (!session) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Sesión no encontrada' } });
      return;
    }
    
    if (session.user_id !== req.user?.id) {
      res.status(403).json({ error: { code: 'FORBIDDEN', message: 'No tienes acceso a esta sesión' } });
      return;
    }
    
    const updated = await models.updateChatSession(pool, id, { title, model, is_pinned, is_archived });
    
    res.json({ data: updated });
  } catch (error) {
    console.error('Error updating session:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } });
  }
};

export const deleteSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const pool = getPool();
    const { id } = req.params;
    
    // Verificar propiedad primero
    const session = await models.findChatSessionById(pool, id);
    if (!session) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Sesión no encontrada' } });
      return;
    }
    
    if (session.user_id !== req.user?.id) {
      res.status(403).json({ error: { code: 'FORBIDDEN', message: 'No tienes acceso a esta sesión' } });
      return;
    }
    
    await models.deleteChatSession(pool, id);
    
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting session:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } });
  }
};

// ============================================
// Messages Controller
// ============================================

export const getMessages = async (req: Request, res: Response): Promise<void> => {
  try {
    const pool = getPool();
    const { session_id } = req.params;
    const limit = parseInt(req.query.limit as string) || 50;
    const before = req.query.before as string | undefined;
    
    // Verificar propiedad de la sesión
    const session = await models.findChatSessionById(pool, session_id);
    if (!session || session.user_id !== req.user?.id) {
      res.status(403).json({ error: { code: 'FORBIDDEN', message: 'No tienes acceso a esta sesión' } });
      return;
    }
    
    const messages = await models.findMessagesBySessionId(pool, session_id, { limit, before });
    
    // Obtener attachments para cada mensaje si es necesario
    // (Se pueden incluir en una sola query con JOIN o hacer fetch separado)
    
    res.json({ data: messages });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } });
  }
};

export const getMessageAttachments = async (req: Request, res: Response): Promise<void> => {
  try {
    const pool = getPool();
    const { message_id } = req.params;
    
    const attachments = await models.findAttachmentsByMessageId(pool, message_id);
    
    res.json({ data: attachments });
  } catch (error) {
    console.error('Error fetching message attachments:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } });
  }
};

// ============================================
// Attachments Controller
// ============================================

export const getAttachment = async (req: Request, res: Response): Promise<void> => {
  try {
    const pool = getPool();
    const { id } = req.params;
    
    const attachment = await models.findAttachmentById(pool, id);
    
    if (!attachment) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Adjunto no encontrado' } });
      return;
    }
    
    // Verificar propiedad
    if (attachment.owner_id !== req.user?.id) {
      res.status(403).json({ error: { code: 'FORBIDDEN', message: 'No tienes acceso a este adjunto' } });
      return;
    }
    
    res.json({ data: attachment });
  } catch (error) {
    console.error('Error fetching attachment:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } });
  }
};

// ============================================
// Search Controller
// ============================================

export const searchConversations = async (req: Request, res: Response): Promise<void> => {
  try {
    const pool = getPool();
    const userId = req.user?.id;
    const { q } = req.query;
    
    if (!userId) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Usuario no autenticado' } });
      return;
    }
    
    if (!q || typeof q !== 'string') {
      res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Parámetro de búsqueda requerido' } });
      return;
    }
    
    const [sessions, messages] = await Promise.all([
      models.searchSessions(pool, q, userId, 10),
      models.searchMessages(pool, q, undefined, 20)
    ]);
    
    const results = [...sessions, ...messages].sort((a, b) => b.rank - a.rank);
    
    res.json({ data: results });
  } catch (error) {
    console.error('Error searching conversations:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } });
  }
};

// ============================================
// Models Controller
// ============================================

export const getModels = async (req: Request, res: Response): Promise<void> => {
  try {
    const pool = getPool();
    const models_list = await models.findAllActiveModels(pool);
    
    res.json({ data: models_list });
  } catch (error) {
    console.error('Error fetching models:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } });
  }
};
