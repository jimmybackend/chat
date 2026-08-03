// Re-export de tipos del backend
export type {
  MessageContract,
  MessageRole,
  MessageStatus,
  ContentType,
  User,
  UserPreferences,
  Project,
  ChatSession,
  Message,
  Attachment,
  ModelConfig,
  StreamChunk,
} from '../../backend/src/types';

// Tipos específicos del frontend
export interface ChatState {
  currentSessionId: string | null;
  messages: Record<string, Message[]>;
  isGenerating: boolean;
  sidebarCollapsed: boolean;
}

export interface AttachmentChip {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  previewUrl?: string;
  status: 'uploading' | 'uploaded' | 'error';
  progress?: number;
}
