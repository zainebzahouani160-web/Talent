import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation schema - jobId is optional UUID
const simulateSchema = z.object({
  jobId: z.string().uuid().optional(),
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
    const supabaseServiceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    // Use anon key for auth verification
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);
    // Use service role for database operations
    const supabase = createClient(supabaseUrl, supabaseServiceRole);

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(token);
    
    if (authError || !user) {
      console.error("Auth error:", authError);
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse and validate input
    const body = await req.json().catch(() => ({}));
    const parsed = simulateSchema.safeParse(body);
    
    if (!parsed.success) {
      console.error("Validation error:", parsed.error.errors);
      return new Response(
        JSON.stringify({ error: "Invalid input", details: parsed.error.errors }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let { jobId } = parsed.data;

    console.log("Simulating candidate for user:", user.id, "jobId:", jobId);

    // If no jobId provided, get a random active job
    if (!jobId) {
      const { data: jobs, error: jobsError } = await supabase
        .from("jobs")
        .select("id, title")
        .eq("status", "active")
        .is("deleted_at", null)
        .limit(5);

      if (jobsError) {
        console.error("Error fetching jobs:", jobsError);
        throw new Error("Failed to fetch jobs");
      }

      if (!jobs || jobs.length === 0) {
        return new Response(
          JSON.stringify({ error: "Aucun poste actif disponible" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const randomIndex = Math.floor(Math.random() * jobs.length);
      jobId = jobs[randomIndex].id;
    }

    // Get the job details
    const { data: job, error: jobError } = await supabase
      .from("jobs")
      .select("title, department, location, description")
      .eq("id", jobId)
      .single();

    if (jobError || !job) {
      console.error("Error fetching job:", jobError);
      return new Response(
        JSON.stringify({ error: "Job not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Sanitize job data for the prompt
    const sanitizedJobTitle = sanitizeForPrompt(job.title);
    const sanitizedDepartment = sanitizeForPrompt(job.department);

    console.log("Generating candidate for job:", sanitizedJobTitle);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `Tu es un générateur de profils candidats fictifs pour le recrutement. 
Génère des profils réalistes et variés (différents genres, origines, niveaux d'expérience).
Réponds UNIQUEMENT avec le JSON demandé, sans autre texte.`
          },
          {
            role: "user",
            content: `Génère un profil candidat fictif pour le poste "${sanitizedJobTitle}" dans le département "${sanitizedDepartment}".

Retourne un JSON avec exactement cette structure:
{
  "first_name": "Prénom",
  "last_name": "Nom",
  "email": "email@exemple.com",
  "phone": "06XXXXXXXX",
  "linkedin_url": "https://linkedin.com/in/username",
  "source": "LinkedIn ou Indeed ou Cooptation ou Direct",
  "cv_summary": "Résumé du CV en 3-4 phrases décrivant l'expérience et les compétences"
}`
          }
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "create_candidate_profile",
              description: "Crée un profil candidat fictif",
              parameters: {
                type: "object",
                properties: {
                  first_name: { type: "string", description: "Prénom du candidat" },
                  last_name: { type: "string", description: "Nom du candidat" },
                  email: { type: "string", description: "Email professionnel" },
                  phone: { type: "string", description: "Numéro de téléphone français" },
                  linkedin_url: { type: "string", description: "URL LinkedIn" },
                  source: { type: "string", enum: ["LinkedIn", "Indeed", "Cooptation", "Direct", "Site carrière"] },
                  cv_summary: { type: "string", description: "Résumé du CV en 3-4 phrases" }
                },
                required: ["first_name", "last_name", "email", "phone", "source", "cv_summary"],
                additionalProperties: false,
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "create_candidate_profile" } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Limite de requêtes atteinte, réessayez plus tard." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Crédits Lovable AI épuisés." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("Erreur AI Gateway");
    }

    const aiData = await response.json();
    console.log("AI Response received");

    // Extract candidate data from tool call
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) {
      throw new Error("Pas de données candidat générées");
    }

    const candidateData = JSON.parse(toolCall.function.arguments);
    console.log("Generated candidate:", candidateData.first_name, candidateData.last_name);

    // Generate a random matching score between 60 and 95
    const matchingScore = Math.floor(Math.random() * 36) + 60;

    // Insert candidate into database
    const { data: newCandidate, error: insertError } = await supabase
      .from("candidates")
      .insert({
        first_name: candidateData.first_name,
        last_name: candidateData.last_name,
        email: candidateData.email,
        phone: candidateData.phone || null,
        linkedin_url: candidateData.linkedin_url || null,
        source: candidateData.source || "Direct",
        job_id: jobId,
        stage: "À trier",
        matching_score: matchingScore,
        cv_analysis: candidateData.cv_summary,
      })
      .select()
      .single();

    if (insertError) {
      console.error("Insert error:", insertError);
      throw new Error("Erreur lors de l'insertion du candidat");
    }

    console.log("Candidate created:", newCandidate.id);

    return new Response(
      JSON.stringify({
        success: true,
        candidate: {
          id: newCandidate.id,
          name: `${candidateData.first_name} ${candidateData.last_name}`,
          job: job.title,
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in simulate-candidate:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erreur inconnue" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
