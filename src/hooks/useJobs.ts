import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  status: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateJobData {
  title: string;
  department: string;
  location: string;
  description?: string;
  status: string;
}

export function useJobs() {
  return useQuery({
    queryKey: ["jobs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("jobs")
        .select("*")
        .neq("status", "archived")
        .is("deleted_at", null)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Job[];
    },
  });
}

export function useArchivedJobs() {
  return useQuery({
    queryKey: ["jobs", "archived"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("jobs")
        .select("*")
        .eq("status", "archived")
        .is("deleted_at", null)
        .order("updated_at", { ascending: false });

      if (error) throw error;
      return data as Job[];
    },
  });
}

export function useJob(jobId: string | undefined) {
  return useQuery({
    queryKey: ["jobs", jobId],
    queryFn: async () => {
      if (!jobId) return null;
      const { data, error } = await supabase
        .from("jobs")
        .select("*")
        .eq("id", jobId)
        .is("deleted_at", null)
        .maybeSingle();

      if (error) throw error;
      return data as Job | null;
    },
    enabled: !!jobId,
  });
}

export function useCreateJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (jobData: CreateJobData) => {
      const { data, error } = await supabase
        .from("jobs")
        .insert({
          title: jobData.title,
          department: jobData.department,
          location: jobData.location,
          description: jobData.description || null,
          status: jobData.status,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      toast.success("Offre créée avec succès");
    },
    onError: (error) => {
      console.error("Create job error:", error);
      toast.error("Erreur lors de la création de l'offre");
    },
  });
}

export function useUpdateJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ jobId, updates }: { jobId: string; updates: Partial<CreateJobData> }) => {
      const { data, error } = await supabase
        .from("jobs")
        .update(updates)
        .eq("id", jobId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      toast.success("Offre mise à jour");
    },
    onError: (error) => {
      console.error("Update job error:", error);
      toast.error("Erreur lors de la mise à jour");
    },
  });
}

export function useArchiveJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (jobId: string) => {
      const { error } = await supabase
        .from("jobs")
        .update({ status: "archived" })
        .eq("id", jobId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["job-candidates-count"] });
      toast.success("Offre archivée");
    },
    onError: (error) => {
      console.error("Archive job error:", error);
      toast.error("Erreur lors de l'archivage");
    },
  });
}

export function useRestoreJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (jobId: string) => {
      const { error } = await supabase
        .from("jobs")
        .update({ status: "paused" })
        .eq("id", jobId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["job-candidates-count"] });
      toast.success("Offre restaurée");
    },
    onError: (error) => {
      console.error("Restore job error:", error);
      toast.error("Erreur lors de la restauration");
    },
  });
}

export function useJobCandidatesCount() {
  return useQuery({
    queryKey: ["job-candidates-count"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("candidates")
        .select("job_id")
        .is("deleted_at", null);

      if (error) throw error;

      const counts: Record<string, number> = {};
      data?.forEach((c) => {
        counts[c.job_id] = (counts[c.job_id] || 0) + 1;
      });
      return counts;
    },
  });
}
