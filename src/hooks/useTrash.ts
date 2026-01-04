import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface TrashedCandidate {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  deleted_at: string;
  job_id: string;
}

export interface TrashedJob {
  id: string;
  title: string;
  department: string;
  location: string;
  deleted_at: string;
}

export function useTrash() {
  const queryClient = useQueryClient();

  // Fetch trashed candidates
  const { data: trashedCandidates = [], isLoading: isLoadingCandidates } = useQuery({
    queryKey: ['trashed-candidates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('candidates')
        .select('id, first_name, last_name, email, deleted_at, job_id')
        .not('deleted_at', 'is', null)
        .order('deleted_at', { ascending: false });

      if (error) throw error;
      return data as TrashedCandidate[];
    },
  });

  // Fetch trashed jobs
  const { data: trashedJobs = [], isLoading: isLoadingJobs } = useQuery({
    queryKey: ['trashed-jobs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('jobs')
        .select('id, title, department, location, deleted_at')
        .not('deleted_at', 'is', null)
        .order('deleted_at', { ascending: false });

      if (error) throw error;
      return data as TrashedJob[];
    },
  });

  // Move candidate to trash
  const moveToTrashCandidate = useMutation({
    mutationFn: async (candidateId: string) => {
      const { error } = await supabase
        .from('candidates')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', candidateId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
      queryClient.invalidateQueries({ queryKey: ['trashed-candidates'] });
      toast.success('Candidat déplacé vers la corbeille');
    },
    onError: () => {
      toast.error('Erreur lors de la suppression');
    },
  });

  // Move job to trash
  const moveToTrashJob = useMutation({
    mutationFn: async (jobId: string) => {
      const { error } = await supabase
        .from('jobs')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', jobId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['trashed-jobs'] });
      toast.success('Offre déplacée vers la corbeille');
    },
    onError: () => {
      toast.error('Erreur lors de la suppression');
    },
  });

  // Restore candidate from trash
  const restoreCandidate = useMutation({
    mutationFn: async (candidateId: string) => {
      const { error } = await supabase
        .from('candidates')
        .update({ deleted_at: null })
        .eq('id', candidateId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
      queryClient.invalidateQueries({ queryKey: ['trashed-candidates'] });
      toast.success('Candidat restauré');
    },
    onError: () => {
      toast.error('Erreur lors de la restauration');
    },
  });

  // Restore job from trash
  const restoreJob = useMutation({
    mutationFn: async (jobId: string) => {
      const { error } = await supabase
        .from('jobs')
        .update({ deleted_at: null })
        .eq('id', jobId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['trashed-jobs'] });
      toast.success('Offre restaurée');
    },
    onError: () => {
      toast.error('Erreur lors de la restauration');
    },
  });

  // Permanently delete candidate
  const deleteCandidate = useMutation({
    mutationFn: async (candidateId: string) => {
      const { error } = await supabase
        .from('candidates')
        .delete()
        .eq('id', candidateId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trashed-candidates'] });
      toast.success('Candidat supprimé définitivement');
    },
    onError: () => {
      toast.error('Erreur lors de la suppression définitive');
    },
  });

  // Permanently delete job
  const deleteJob = useMutation({
    mutationFn: async (jobId: string) => {
      const { error } = await supabase
        .from('jobs')
        .delete()
        .eq('id', jobId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trashed-jobs'] });
      toast.success('Offre supprimée définitivement');
    },
    onError: () => {
      toast.error('Erreur lors de la suppression définitive');
    },
  });

  // Empty entire trash
  const emptyTrash = useMutation({
    mutationFn: async () => {
      // Delete all trashed candidates
      const { error: candidatesError } = await supabase
        .from('candidates')
        .delete()
        .not('deleted_at', 'is', null);

      if (candidatesError) throw candidatesError;

      // Delete all trashed jobs
      const { error: jobsError } = await supabase
        .from('jobs')
        .delete()
        .not('deleted_at', 'is', null);

      if (jobsError) throw jobsError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trashed-candidates'] });
      queryClient.invalidateQueries({ queryKey: ['trashed-jobs'] });
      toast.success('Corbeille vidée');
    },
    onError: () => {
      toast.error('Erreur lors du vidage de la corbeille');
    },
  });

  return {
    trashedCandidates,
    trashedJobs,
    isLoading: isLoadingCandidates || isLoadingJobs,
    totalTrashedItems: trashedCandidates.length + trashedJobs.length,
    moveToTrashCandidate,
    moveToTrashJob,
    restoreCandidate,
    restoreJob,
    deleteCandidate,
    deleteJob,
    emptyTrash,
  };
}
