import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ScorecardHistoryEntry {
  id: string;
  scorecard_id: string;
  candidate_id: string;
  action: 'created' | 'updated';
  old_technical_score: number | null;
  new_technical_score: number | null;
  old_culture_fit_score: number | null;
  new_culture_fit_score: number | null;
  old_motivation_score: number | null;
  new_motivation_score: number | null;
  old_average_score: number | null;
  new_average_score: number | null;
  old_comment: string | null;
  new_comment: string | null;
  changed_by: string | null;
  created_at: string;
}

export function useScorecardHistory(candidateId: string | undefined) {
  return useQuery({
    queryKey: ["scorecard-history", candidateId],
    queryFn: async () => {
      if (!candidateId) return [];
      
      const { data, error } = await supabase
        .from("scorecard_history")
        .select("*")
        .eq("candidate_id", candidateId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as ScorecardHistoryEntry[];
    },
    enabled: !!candidateId,
  });
}
