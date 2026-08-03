import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z, ZodError } from 'zod';

// Error handler global para validaciones Zod
export const handleValidationError = (error: ZodError) => {
  return {
    statusCode: 400,
    error: 'Bad Request',
    message: error.errors.map((err) => ({
      field: err.path.join('.'),
      message: err.message,
    })),
  };
};

// Schema base para mensajes (contrato JSON)
export const messageSchema = z.object({
  id: z.string().optional(),
  session_id: z.string().uuid(),
  role: z.enum(['user', 'assistant', 'system', 'tool']),
  content: z.string(),
  content_type: z.string().default('markdown'),
  status: z.enum(['pending', 'streaming', 'complete', 'error']).default('complete'),
  model: z.string().optional(),
  usage: z.object({
    input_tokens: z.number().int().positive(),
    output_tokens: z.number().int().positive(),
  }).optional(),
  tool_calls: z.array(z.any()).optional(),
  attachments: z.array(z.string().uuid()).optional(),
});

// Schema para crear sesión de chat
export const createSessionSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  project_id: z.string().uuid().optional(),
  model: z.string().min(1),
  custom_system_prompt: z.string().optional(),
});

// Schema para actualizar sesión
export const updateSessionSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  model: z.string().min(1).optional(),
  custom_system_prompt: z.string().optional(),
  is_pinned: z.boolean().optional(),
  is_archived: z.boolean().optional(),
});

// Schema para crear proyecto
export const createProjectSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  icon: z.string().optional(),
  system_prompt: z.string().optional(),
  default_model: z.string().optional(),
});

// Schema para enviar mensaje
export const sendMessageSchema = z.object({
  content: z.string().min(1),
  model: z.string().optional(),
  attachments: z.array(z.string().uuid()).optional(),
});

// Schema para upload de archivos
export const uploadSchema = z.object({
  filename: z.string().min(1).max(255),
  mime_type: z.string().min(1),
  size_bytes: z.number().int().positive(),
  session_id: z.string().uuid().optional(),
  message_id: z.string().uuid().optional(),
});

// Tipos inferidos
export type MessageInput = z.infer<typeof messageSchema>;
export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type UpdateSessionInput = z.infer<typeof updateSessionSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type UploadInput = z.infer<typeof uploadSchema>;

// Helper para validar con Zod en handlers
export const validateZod = <T extends z.ZodType>(schema: T, data: unknown): T['_output'] => {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof ZodError) {
      throw handleValidationError(error);
    }
    throw error;
  }
};
