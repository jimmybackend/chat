import { useState, useRef, useEffect } from 'react';
import { Button } from '@components/shared/Button';
import { Send, Paperclip, Github, StopCircle } from 'lucide-react';
import { cn } from '@utils/cn';

interface ChatInputProps {
  onSend?: (content: string) => void;
  onStop?: () => void;
  isGenerating?: boolean;
}

export const ChatInput = ({ 
  onSend, 
  onStop, 
  isGenerating = false 
}: ChatInputProps) => {
  const [content, setContent] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  // Auto-resize del textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [content]);
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (content.trim() && onSend) {
      onSend(content.trim());
      setContent('');
    }
  };
  
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };
  
  return (
    <div className="chat-input-container">
      <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
        {/* Chips de archivos adjuntos (placeholder) */}
        <div className="flex gap-2 mb-3">
          {/* Aquí se mostrarían los AttachmentChip */}
        </div>
        
        {/* Área de input */}
        <div className="relative flex items-end gap-2">
          {/* Botón adjuntar archivo */}
          <Button type="button" variant="ghost" size="icon" className="flex-shrink-0">
            <Paperclip className="h-5 w-5" />
          </Button>
          
          {/* Botón conectar GitHub */}
          <Button type="button" variant="ghost" size="icon" className="flex-shrink-0">
            <Github className="h-5 w-5" />
          </Button>
          
          {/* Textarea autoexpansible */}
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Escribe un mensaje... (Shift+Enter para salto de línea)"
            className={cn(
              'chat-input flex-1 min-h-[56px] max-h-[200px]',
              'py-3 px-4 text-sm'
            )}
            rows={1}
            disabled={isGenerating}
          />
          
          {/* Botón enviar/detener */}
          {isGenerating ? (
            <Button 
              type="button" 
              variant="destructive" 
              size="icon"
              onClick={onStop}
              className="flex-shrink-0"
            >
              <StopCircle className="h-5 w-5" />
            </Button>
          ) : (
            <Button 
              type="submit" 
              size="icon"
              disabled={!content.trim()}
              className="flex-shrink-0"
            >
              <Send className="h-5 w-5" />
            </Button>
          )}
        </div>
        
        {/* Footer con info */}
        <div className="flex items-center justify-between mt-2 px-1">
          <span className="text-xs text-muted-foreground">
            Presiona Shift+Enter para salto de línea
          </span>
          
          {/* Contador de tokens aproximado */}
          <span className="text-xs text-muted-foreground">
            ~{Math.ceil(content.length / 4)} tokens
          </span>
        </div>
      </form>
    </div>
  );
};
