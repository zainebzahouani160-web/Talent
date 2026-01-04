import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';

export interface Notification {
  id: string;
  type: 'new_candidate';
  title: string;
  message: string;
  candidateId: string;
  jobId: string;
  createdAt: Date;
  isRead: boolean;
}

const STORAGE_KEY = 'talently_read_notifications';

const getReadNotifications = (): string[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

const markAsReadInStorage = (id: string) => {
  const read = getReadNotifications();
  if (!read.includes(id)) {
    read.push(id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(read));
  }
};

export const useNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load recent candidates as initial notifications
  useEffect(() => {
    const loadRecentCandidates = async () => {
      const { data: candidates, error } = await supabase
        .from('candidates')
        .select('id, first_name, last_name, job_id, created_at, jobs(title)')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) {
        console.error('Error loading candidates for notifications:', error);
        setIsLoading(false);
        return;
      }

      const readIds = getReadNotifications();
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      const recentNotifications: Notification[] = (candidates || [])
        .filter(c => new Date(c.created_at) > oneDayAgo)
        .map(candidate => ({
          id: `candidate-${candidate.id}`,
          type: 'new_candidate' as const,
          title: 'Nouvelle candidature',
          message: `${candidate.first_name} ${candidate.last_name} a postulé pour ${(candidate.jobs as any)?.title || 'un poste'}`,
          candidateId: candidate.id,
          jobId: candidate.job_id,
          createdAt: new Date(candidate.created_at),
          isRead: readIds.includes(`candidate-${candidate.id}`),
        }));

      setNotifications(recentNotifications);
      setIsLoading(false);
    };

    loadRecentCandidates();
  }, []);

  // Subscribe to realtime changes
  useEffect(() => {
    const channel = supabase
      .channel('candidates-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'candidates',
        },
        async (payload) => {
          const newCandidate = payload.new as Tables<'candidates'>;
          
          // Fetch job title
          const { data: job } = await supabase
            .from('jobs')
            .select('title')
            .eq('id', newCandidate.job_id)
            .single();

          const notification: Notification = {
            id: `candidate-${newCandidate.id}`,
            type: 'new_candidate',
            title: 'Nouvelle candidature',
            message: `${newCandidate.first_name} ${newCandidate.last_name} a postulé pour ${job?.title || 'un poste'}`,
            candidateId: newCandidate.id,
            jobId: newCandidate.job_id,
            createdAt: new Date(newCandidate.created_at),
            isRead: false,
          };

          setNotifications(prev => [notification, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const markAsRead = useCallback((id: string) => {
    markAsReadInStorage(id);
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, isRead: true } : n))
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    notifications.forEach(n => markAsReadInStorage(n.id));
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  }, [notifications]);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
  };
};
