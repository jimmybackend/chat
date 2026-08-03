/**
 * Rutas de la API REST
 */

import { Router } from 'express';
import * as controllers from '../controllers';
import { authenticate } from '../middleware/auth';

const router = Router();

// ============================================
// Rutas públicas
// ============================================

// Modelos disponibles
router.get('/models', controllers.getModels);

// ============================================
// Rutas protegidas (requieren autenticación)
// ============================================

// Sessions
router.get('/sessions', authenticate, controllers.getSessions);
router.get('/sessions/:id', authenticate, controllers.getSessionById);
router.post('/sessions', authenticate, controllers.createSession);
router.patch('/sessions/:id', authenticate, controllers.updateSession);
router.delete('/sessions/:id', authenticate, controllers.deleteSession);

// Messages
router.get('/sessions/:session_id/messages', authenticate, controllers.getMessages);
router.get('/messages/:message_id/attachments', authenticate, controllers.getMessageAttachments);

// Attachments
router.get('/attachments/:id', authenticate, controllers.getAttachment);

// Search
router.get('/search', authenticate, controllers.searchConversations);

export default router;
