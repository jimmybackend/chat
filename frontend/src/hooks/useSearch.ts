/**
 * Hook personalizado para búsqueda de conversaciones
 */

import { useState, useCallback, useRef } from 'react';
import * as api from '../services/api';

export interface SearchResult {
  type: 'message' | 'session';
  id: string;
  session_id?: string;
  title?: string;
  content?: string;
  created_at: string;
  rank: number;
}

export function useSearch() {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const debounceRef = useRef<NodeJS.Timeout>();

  const search = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    setLoading(true);
    
    try {
      const response = await api.searchConversations(searchQuery);
      
      if (response.data) {
        setResults(response.data);
      }
    } catch (err) {
      console.error('Error searching:', err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const debouncedSearch = useCallback((searchQuery: string) => {
    setQuery(searchQuery);
    
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    
    debounceRef.current = setTimeout(() => {
      search(searchQuery);
    }, 300); // 300ms debounce
  }, [search]);

  const clearSearch = useCallback(() => {
    setQuery('');
    setResults([]);
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
  }, []);

  return {
    results,
    loading,
    query,
    search: debouncedSearch,
    clearSearch,
  };
}
