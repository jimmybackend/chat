/**
 * Hook personalizado para manejar sesiones de chat
 */

import { useState, useEffect, useCallback } from 'react';
import * as api from '../services/api';

export function useSessions() {
  const [sessions, setSessions] = useState<api.ChatSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSessions = useCallback(async (includeArchived = false) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await api.getSessions(includeArchived);
      
      if (response.error) {
        setError(response.error.message);
      } else if (response.data) {
        setSessions(response.data);
      }
    } catch (err) {
      setError('Error al cargar las conversaciones');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const createSession = useCallback(async (data: {
    project_id?: string;
    title?: string;
    model?: string;
  }) => {
    const response = await api.createSession(data);
    
    if (response.error) {
      throw new Error(response.error.message);
    }
    
    if (response.data) {
      setSessions(prev => [response.data!, ...prev]);
      return response.data;
    }
  }, []);

  const updateSession = useCallback(async (id: string, data: {
    title?: string;
    model?: string;
    is_pinned?: boolean;
    is_archived?: boolean;
  }) => {
    const response = await api.updateSession(id, data);
    
    if (response.error) {
      throw new Error(response.error.message);
    }
    
    if (response.data) {
      setSessions(prev => prev.map(s => s.id === id ? response.data! : s));
      return response.data;
    }
  }, []);

  const deleteSession = useCallback(async (id: string) => {
    await api.deleteSession(id);
    setSessions(prev => prev.filter(s => s.id !== id));
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  return {
    sessions,
    loading,
    error,
    reload: loadSessions,
    createSession,
    updateSession,
    deleteSession,
  };
}
