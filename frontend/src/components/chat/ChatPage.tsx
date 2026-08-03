import { MessageList } from './MessageList';
import { ChatInput } from './ChatInput';

// Datos mock para desarrollo (Fase B - UI estática)
const mockMessages = [
  {
    id: '1',
    role: 'user' as const,
    content: 'Hola, ¿puedes ayudarme a crear una función en TypeScript que valide emails?',
    created_at: new Date(),
  },
  {
    id: '2',
    role: 'assistant' as const,
    content: `¡Claro! Aquí tienes una función para validar emails en TypeScript:

\`\`\`typescript
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
  return emailRegex.test(email);
}

// Uso:
console.log(isValidEmail('usuario@example.com')); // true
console.log(isValidEmail('invalido')); // false
\`\`\`

Esta expresión regular verifica:
- Que haya un carácter antes del @
- Que haya un dominio después del @
- Que haya al menos un punto en el dominio

¿Necesitas alguna modificación o validación adicional?`,
    model: 'gpt-4',
    usage: { input_tokens: 45, output_tokens: 120 },
    created_at: new Date(),
  },
];

export const ChatPage = () => {
  return (
    <div className="chat-container">
      {/* Lista de mensajes */}
      <MessageList messages={mockMessages} />
      
      {/* Input para nuevos mensajes */}
      <ChatInput />
    </div>
  );
};
