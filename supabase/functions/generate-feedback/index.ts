import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation schema
const feedbackSchema = z.object({
  candidateName: z.string().min(1).max(100),
  jobTitle: z.string().min(1).max(200),
  scores: z.object({
    technical: z.number().min(0).max(5),
    cultureFit: z.number().min(0).max(5),
    softSkills: z.number().min(0).max(5),
  }),
  existingNotes: z.string().max(2000).optional().nullable(),
});

// Sanitize text to prevent prompt injection
function sanitizeForPrompt(text: string): string {
  return text
    .replace(/```/g, "'''")
    .replace(/\[INST\]/gi, "")
    .replace(/\[\/INST\]/gi, "")
    .replace(/<\|.*?\|>/g, "")
    .replace(/<<.*?>>/g, "")
    .trim();
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authentication check
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      console.error("Auth error:", authError);
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse and validate input
    const body = await req.json();
    const parsed = feedbackSchema.safeParse(body);
    
    if (!parsed.success) {
      console.error("Validation error:", parsed.error.errors);
      return new Response(
        JSON.stringify({ error: "Invalid input", details: parsed.error.errors }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { candidateName, jobTitle, scores, existingNotes } = parsed.data;
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Sanitize inputs for AI prompt
    const sanitizedName = sanitizeForPrompt(candidateName);
    const sanitizedJobTitle = sanitizeForPrompt(jobTitle);
    const sanitizedNotes = existingNotes ? sanitizeForPrompt(existingNotes) : "Aucune note spécifique";

    const systemPrompt = `Tu es un expert RH spécialisé dans la rédaction de feedbacks constructifs pour les candidats.
Tu dois rédiger un message de retour professionnel, bienveillant et personnalisé pour un candidat.

Règles importantes:
- Le ton doit être chaleureux mais professionnel
- Mets en avant les points positifs observés
- Si des axes d'amélioration sont mentionnés, formule-les de manière constructive
- Le message doit encourager le candidat même si la décision finale n'est pas favorable
- Utilise le prénom du candidat pour personnaliser
- Structure le feedback en 3-4 paragraphes courts
- Termine toujours sur une note positive et encourageante`;

    const userPrompt = `Génère un feedback constructif pour ce candidat:

Candidat: ${sanitizedName}
Poste: ${sanitizedJobTitle}
Scores d'évaluation:
- Compétences techniques: ${scores.technical}/5
- Fit culturel: ${scores.cultureFit}/5
- Soft skills/Motivation: ${scores.softSkills}/5

Notes du recruteur: ${sanitizedNotes}

Rédige un message de feedback personnalisé et bienveillant.`;

    console.log("Generating feedback for user:", user.id);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Trop de requêtes, veuillez réessayer plus tard." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Crédits IA insuffisants." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const feedback = data.choices?.[0]?.message?.content;

    if (!feedback) {
      throw new Error("No feedback generated");
    }

    return new Response(
      JSON.stringify({ feedback }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in generate-feedback function:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
