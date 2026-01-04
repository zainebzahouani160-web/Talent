import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Candidate } from "./useCandidates";

export function useCandidate(candidateId: string | undefined) {
  return useQuery({
    queryKey: ["candidate", candidateId],
    queryFn: async () => {
      if (!candidateId) return null;
      const { data, error } = await supabase
        .from("candidates")
        .select("*")
        .eq("id", candidateId)
        .single();

      if (error) throw error;
      return data as Candidate;
    },
    enabled: !!candidateId,
  });
}

export function useCandidateWithJob(candidateId: string | undefined) {
  return useQuery({
    queryKey: ["candidate-with-job", candidateId],
    queryFn: async () => {
      if (!candidateId) return null;
      
      const { data: candidate, error: candidateError } = await supabase
        .from("candidates")
        .select("*")
        .eq("id", candidateId)
        .single();

      if (candidateError) throw candidateError;

      const { data: job, error: jobError } = await supabase
        .from("jobs")
        .select("*")
        .eq("id", candidate.job_id)
        .single();

      if (jobError) throw jobError;

      return { candidate: candidate as Candidate, job };
    },
    enabled: !!candidateId,
  });
}
