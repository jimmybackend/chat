/**
 * Hook personalizado para manejar modelos disponibles
 */

import { useState, useEffect } from 'react';
import * as api from '../services/api';

export function useModels() {
  const [models, setModels] = useState<api.ModelConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadModels = async () => {
      try {
        const response = await api.getModels();
        
        if (response.error) {
          setError(response.error.message);
        } else if (response.data) {
          setModels(response.data);
        }
      } catch (err) {
        setError('Error al cargar los modelos');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadModels();
  }, []);

  const defaultModel = models.find(m => m.name === 'gpt-4') || models[0];

  return {
    models,
    loading,
    error,
    defaultModel,
  };
}
