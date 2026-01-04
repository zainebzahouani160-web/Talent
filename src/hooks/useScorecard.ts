import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface Scorecard {
  id: string;
  candidate_id: string;
  technical_score: number | null;
  culture_fit_score: number | null;
  motivation_score: number | null;
  average_score: number | null;
  comment: string | null;
  created_at: string;
  updated_at: string;
}

export function useScorecard(candidateId: string | undefined) {
  return useQuery({
    queryKey: ["scorecard", candidateId],
    queryFn: async () => {
      if (!candidateId) return null;
      const { data, error } = await supabase
        .from("scorecards")
        .select("*")
        .eq("candidate_id", candidateId)
        .maybeSingle();

      if (error) throw error;
      return data as Scorecard | null;
    },
    enabled: !!candidateId,
  });
}

export function useSaveScorecard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      candidateId,
      technicalScore,
      cultureFitScore,
      motivationScore,
      comment,
    }: {
      candidateId: string;
      technicalScore: number | null;
      cultureFitScore: number | null;
      motivationScore: number | null;
      comment: string | null;
    }) => {
      // Calculate average
      const scores = [technicalScore, cultureFitScore, motivationScore].filter(s => s !== null) as number[];
      const averageScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : null;

      // Check if scorecard exists
      const { data: existing } = await supabase
        .from("scorecards")
        .select("id")
        .eq("candidate_id", candidateId)
        .maybeSingle();

      if (existing) {
        // Update
        const { data, error } = await supabase
          .from("scorecards")
          .update({
            technical_score: technicalScore,
            culture_fit_score: cultureFitScore,
            motivation_score: motivationScore,
            average_score: averageScore,
            comment,
          })
          .eq("candidate_id", candidateId)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        // Insert
        const { data, error } = await supabase
          .from("scorecards")
          .insert({
            candidate_id: candidateId,
            technical_score: technicalScore,
            culture_fit_score: cultureFitScore,
            motivation_score: motivationScore,
            average_score: averageScore,
            comment,
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["scorecard", variables.candidateId] });
      toast.success("Évaluation enregistrée");
    },
    onError: (error) => {
      console.error("Save scorecard error:", error);
      toast.error("Erreur lors de l'enregistrement");
    },
  });
}
