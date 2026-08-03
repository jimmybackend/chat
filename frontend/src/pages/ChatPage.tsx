/**
 * Página principal de Chat
 * Reemplaza el componente ChatPage existente con una versión más completa
 */

import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSessions, useModels } from '../hooks';
import MessageList from '../components/chat/MessageList';
import ChatInput from '../components/chat/ChatInput';

export function ChatPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { sessions } = useSessions();
  const { models, defaultModel } = useModels();
  
  const [selectedModel, setSelectedModel] = useState<string>(defaultModel?.name || 'gpt-4');

  const currentSession = sessions.find(s => s.id === sessionId);

  return (
    <div className="flex flex-col h-full">
      {/* Header de la sesión */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
            {currentSession?.title || 'Nueva conversación'}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Modelo: {selectedModel}
          </p>
        </div>
        
        {/* Selector de modelo */}
        <select
          value={selectedModel}
          onChange={(e) => setSelectedModel(e.target.value)}
          className="px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {models.map((model) => (
            <option key={model.name} value={model.name}>
              {model.display_name}
            </option>
          ))}
        </select>
      </header>

      {/* Lista de mensajes */}
      <div className="flex-1 overflow-y-auto">
        <MessageList sessionId={sessionId || ''} />
      </div>

      {/* Input de chat */}
      <div className="border-t border-gray-200 dark:border-gray-700 p-4">
        <ChatInput 
          sessionId={sessionId || ''} 
          model={selectedModel}
        />
      </div>
    </div>
  );
}

export default ChatPage;
