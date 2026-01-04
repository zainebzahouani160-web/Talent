import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'evaluated_candidates';

export function useEvaluatedCandidates() {
  const [evaluatedIds, setEvaluatedIds] = useState<Set<string>>(new Set());

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const ids = JSON.parse(stored) as string[];
        setEvaluatedIds(new Set(ids));
      }
    } catch (e) {
      console.error('Error loading evaluated candidates:', e);
    }
  }, []);

  const markAsEvaluated = useCallback((candidateId: string) => {
    setEvaluatedIds(prev => {
      const newSet = new Set(prev);
      newSet.add(candidateId);
      // Persist to localStorage
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...newSet]));
      return newSet;
    });
  }, []);

  const isEvaluated = useCallback((candidateId: string) => {
    return evaluatedIds.has(candidateId);
  }, [evaluatedIds]);

  const clearEvaluated = useCallback(() => {
    setEvaluatedIds(new Set());
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return {
    evaluatedIds,
    markAsEvaluated,
    isEvaluated,
    clearEvaluated,
  };
}

// Singleton helper functions for direct access
export function getEvaluatedCandidates(): Set<string> {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return new Set(JSON.parse(stored) as string[]);
    }
  } catch (e) {
    console.error('Error loading evaluated candidates:', e);
  }
  return new Set();
}

export function markCandidateAsEvaluated(candidateId: string): void {
  const current = getEvaluatedCandidates();
  current.add(candidateId);
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...current]));
}

export function isCandidateEvaluated(candidateId: string): boolean {
  return getEvaluatedCandidates().has(candidateId);
}
