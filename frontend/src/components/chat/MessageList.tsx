import { cn } from '@utils/cn';
import { MessageContract } from '@backend/types';

interface MessageListProps {
  messages: MessageContract[];
}

export const MessageList = ({ messages }: MessageListProps) => {
  return (
    <div className="chat-messages">
      {messages.length === 0 ? (
        // Estado vacío
        <div className="empty-state">
          <div className="text-center space-y-4">
            <h3 className="text-lg font-medium text-foreground">
              ¡Comienza una nueva conversación!
            </h3>
            <p className="text-muted-foreground max-w-md">
              Escribe un mensaje abajo para comenzar a chatear con la IA.
              Puedes cambiar de modelo, adjuntar archivos y más.
            </p>
          </div>
        </div>
      ) : (
        // Lista de mensajes
        messages.map((message) => (
          <MessageItem key={message.id} message={message} />
        ))
      )}
    </div>
  );
};

const MessageItem = ({ message }: { message: MessageContract }) => {
  const isUser = message.role === 'user';
  
  return (
    <div className={cn(
      'message',
      !isUser && 'message-assistant'
    )}>
      {/* Avatar del asistente */}
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
          <span className="text-xs font-bold text-primary-foreground">AI</span>
        </div>
      )}
      
      {/* Contenido del mensaje */}
      <div className="message-content">
        {/* Header del mensaje (solo assistant) */}
        {!isUser && (
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm font-medium text-foreground">
              {message.model || 'Assistant'}
            </span>
            {message.usage && (
              <span className="text-xs text-muted-foreground">
                {message.usage.input_tokens + message.usage.output_tokens} tokens
              </span>
            )}
          </div>
        )}
        
        {/* Cuerpo del mensaje con Markdown */}
        <div className={cn(
          'prose prose-invert max-w-none',
          isUser && 'bg-chat-user rounded-lg px-4 py-3'
        )}>
          <MarkdownContent content={message.content} />
        </div>
      </div>
    </div>
  );
};

// Componente simple para renderizar Markdown (Fase B - estático)
// En fases posteriores se integrará react-markdown completo
const MarkdownContent = ({ content }: { content: string }) => {
  // Detectar bloques de código
  const parts = content.split(/(```[\s\S]*?```)/g);
  
  return (
    <div className="text-sm leading-relaxed">
      {parts.map((part, index) => {
        if (part.startsWith('```')) {
          // Extraer lenguaje y código
          const match = part.match(/```(\w+)?\n([\s\S]*?)```/);
          if (match) {
            const [, language, code] = match;
            return (
              <CodeBlock 
                key={index} 
                language={language || 'text'} 
                code={code.trim()} 
              />
            );
          }
        }
        
        // Texto normal con saltos de línea
        return (
          <p key={index} className="whitespace-pre-wrap my-2">
            {part}
          </p>
        );
      })}
    </div>
  );
};

const CodeBlock = ({ language, code }: { language: string; code: string }) => {
  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    // TODO: mostrar toast de confirmación
  };
  
  return (
    <div className="code-block my-4">
      <div className="code-header">
        <span className="text-xs font-mono text-muted-foreground">
          {language}
        </span>
        <button
          onClick={handleCopy}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          Copiar
        </button>
      </div>
      <pre className="code-pre">
        <code className={`language-${language}`}>{code}</code>
      </pre>
    </div>
  );
};
