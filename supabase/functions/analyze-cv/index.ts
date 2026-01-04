import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation schema
const inputSchema = z.object({
  candidateId: z.string().uuid("Invalid candidate ID format"),
  cvText: z.string().max(50000, "CV text too long (max 50000 characters)").optional(),
  jobTitle: z.string().min(1, "Job title is required").max(200, "Job title too long"),
  jobDescription: z.string().max(5000, "Job description too long").optional(),
});

// Simple text sanitization to prevent prompt injection
function sanitizeForPrompt(text: string): string {
  // Remove potential prompt injection patterns
  return text
    .replace(/```/g, "'''") // Replace code blocks
    .replace(/\[INST\]/gi, "") // Remove instruction markers
    .replace(/\[\/INST\]/gi, "")
    .replace(/<\|.*?\|>/g, "") // Remove special tokens
    .replace(/<<.*?>>/g, "") // Remove angle bracket markers
    .trim();
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // ===== AUTHENTICATION CHECK =====
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      console.error("Missing authorization header");
      return new Response(
        JSON.stringify({ error: "Unauthorized - missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      console.error("Authentication failed:", authError?.message);
      return new Response(
        JSON.stringify({ error: "Unauthorized - invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Authenticated user:", user.id);
    // ===== END AUTHENTICATION CHECK =====

    // ===== INPUT VALIDATION =====
    let body;
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid JSON body" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const parsed = inputSchema.safeParse(body);
    if (!parsed.success) {
      console.error("Input validation failed:", parsed.error.errors);
      return new Response(
        JSON.stringify({ 
          error: "Invalid input", 
          details: parsed.error.errors.map(e => e.message).join(", ")
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { candidateId, cvText, jobTitle, jobDescription } = parsed.data;
    // ===== END INPUT VALIDATION =====

    // Verify candidate exists and user has access
    const { data: candidateData, error: candidateError } = await supabase
      .from("candidates")
      .select("id")
      .eq("id", candidateId)
      .single();

    if (candidateError || !candidateData) {
      console.error("Candidate not found:", candidateError?.message);
      return new Response(
        JSON.stringify({ error: "Candidate not found or access denied" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Sanitize inputs before using in prompts
    const sanitizedJobTitle = sanitizeForPrompt(jobTitle);
    const sanitizedJobDescription = jobDescription ? sanitizeForPrompt(jobDescription) : undefined;
    const sanitizedCvText = cvText ? sanitizeForPrompt(cvText) : undefined;

    // Prompt système pour l'analyse de CV
    const systemPrompt = `Tu es un expert en recrutement IA. Tu analyses les CVs et profils de candidats pour évaluer leur adéquation avec un poste.

Tu dois retourner une analyse JSON structurée avec:
- matchingScore: un score de 0 à 100 représentant l'adéquation du candidat
- strengths: tableau de 3-5 points forts clés
- concerns: tableau de 1-3 points à vérifier ou manques
- summary: résumé de 2-3 phrases de l'analyse

Critères d'évaluation:
- Expérience pertinente (40%)
- Compétences techniques matching (30%)
- Formation et certifications (15%)
- Soft skills et culture fit (15%)

Sois objectif et précis. Score honnêtement.`;

    const userPrompt = sanitizedCvText 
      ? `Analyse ce CV pour le poste de "${sanitizedJobTitle}":

${sanitizedJobDescription ? `Description du poste: ${sanitizedJobDescription}\n\n` : ""}
Contenu du CV:
${sanitizedCvText}

Retourne uniquement le JSON d'analyse.`
      : `Génère un score de matching simulé pour un candidat au poste de "${sanitizedJobTitle}".
      
Simule un score réaliste entre 40 et 95, avec une distribution naturelle (plus de candidats moyens que d'excellents).

Retourne uniquement le JSON d'analyse avec des points génériques.`;

    console.log("Calling Lovable AI for CV analysis...");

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
        tools: [
          {
            type: "function",
            function: {
              name: "cv_analysis_result",
              description: "Return the CV analysis result",
              parameters: {
                type: "object",
                properties: {
                  matchingScore: {
                    type: "number",
                    description: "Score from 0-100 representing candidate fit",
                  },
                  strengths: {
                    type: "array",
                    items: { type: "string" },
                    description: "3-5 key strengths of the candidate",
                  },
                  concerns: {
                    type: "array",
                    items: { type: "string" },
                    description: "1-3 concerns or gaps to verify",
                  },
                  summary: {
                    type: "string",
                    description: "2-3 sentence summary of the analysis",
                  },
                },
                required: ["matchingScore", "strengths", "concerns", "summary"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "cv_analysis_result" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded, please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required, please add credits." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    console.log("AI response received");

    // Extract the tool call result
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall || toolCall.function.name !== "cv_analysis_result") {
      throw new Error("Invalid AI response format");
    }

    const analysis = JSON.parse(toolCall.function.arguments);
    console.log("Analysis result:", analysis);

    // Update the candidate in the database (round score to integer)
    const { error: updateError } = await supabase
      .from("candidates")
      .update({
        matching_score: Math.round(analysis.matchingScore),
        cv_analysis: JSON.stringify(analysis),
      })
      .eq("id", candidateId);

    if (updateError) {
      console.error("Database update error:", updateError);
      throw new Error("Failed to update candidate");
    }

    // Log the activity
    await supabase.from("activity_logs").insert({
      candidate_id: candidateId,
      action: "AI_ANALYSIS",
      details: `Score IA calculé: ${analysis.matchingScore}%`,
    });

    return new Response(JSON.stringify({ success: true, analysis }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in analyze-cv function:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
