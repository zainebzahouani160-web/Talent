import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface Candidate {
  id: string;
  job_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  linkedin_url: string | null;
  source: string;
  stage: string;
  matching_score: number;
  cv_url: string | null;
  cv_analysis: string | null;
  created_at: string;
  updated_at: string;
}

export interface CandidateAnalysis {
  matchingScore: number;
  strengths: string[];
  concerns: string[];
  summary: string;
}

export function useCandidates(jobId: string | undefined) {
  return useQuery({
    queryKey: ["candidates", jobId],
    queryFn: async () => {
      if (!jobId) return [];
      const { data, error } = await supabase
        .from("candidates")
        .select("*")
        .eq("job_id", jobId)
        .is("deleted_at", null)
        .order("matching_score", { ascending: false });

      if (error) throw error;
      return data as Candidate[];
    },
    enabled: !!jobId,
  });
}

export function useUpdateCandidate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      candidateId,
      updates,
    }: {
      candidateId: string;
      updates: Partial<Candidate>;
    }) => {
      const { data, error } = await supabase
        .from("candidates")
        .update(updates)
        .eq("id", candidateId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["candidates", data.job_id] });
    },
    onError: (error) => {
      console.error("Update error:", error);
      toast.error("Erreur lors de la mise à jour");
    },
  });
}

export function useAnalyzeCandidate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      candidateId,
      cvText,
      jobTitle,
      jobDescription,
    }: {
      candidateId: string;
      cvText?: string;
      jobTitle: string;
      jobDescription?: string;
    }) => {
      const { data, error } = await supabase.functions.invoke("analyze-cv", {
        body: { candidateId, cvText, jobTitle, jobDescription },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["candidates"] });
      toast.success("Analyse IA terminée");
    },
    onError: (error: any) => {
      console.error("Analysis error:", error);
      if (error.message?.includes("429")) {
        toast.error("Trop de requêtes, réessayez plus tard");
      } else if (error.message?.includes("402")) {
        toast.error("Crédits IA insuffisants");
      } else {
        toast.error("Erreur lors de l'analyse IA");
      }
    },
  });
}

export interface CreateCandidateData {
  job_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  linkedin_url?: string;
  source: string;
  cv_url?: string;
}

export function useCreateCandidate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (candidateData: CreateCandidateData) => {
      const { data, error } = await supabase
        .from("candidates")
        .insert({
          job_id: candidateData.job_id,
          first_name: candidateData.first_name,
          last_name: candidateData.last_name,
          email: candidateData.email,
          phone: candidateData.phone || null,
          linkedin_url: candidateData.linkedin_url || null,
          source: candidateData.source,
          cv_url: candidateData.cv_url || null,
          stage: 'À trier',
          matching_score: 0,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["candidates", data.job_id] });
      queryClient.invalidateQueries({ queryKey: ["job-candidates-count"] });
      queryClient.invalidateQueries({ queryKey: ["all-candidates-count"] });
      toast.success("Candidat ajouté avec succès");
    },
    onError: (error) => {
      console.error("Create candidate error:", error);
      toast.error("Erreur lors de l'ajout du candidat");
    },
  });
}

export function useAllCandidatesCount() {
  return useQuery({
    queryKey: ["all-candidates-count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("candidates")
        .select("*", { count: "exact", head: true })
        .is("deleted_at", null);

      if (error) throw error;
      return count || 0;
    },
  });
}

export function parseCandidateAnalysis(cvAnalysis: string | null): CandidateAnalysis | null {
  if (!cvAnalysis) return null;
  try {
    return JSON.parse(cvAnalysis) as CandidateAnalysis;
  } catch {
    return null;
  }
}
