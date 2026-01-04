import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation schema
const sendFeedbackSchema = z.object({
  candidateEmail: z.string().email().max(255),
  candidateName: z.string().min(1).max(100),
  jobTitle: z.string().min(1).max(200),
  feedback: z.string().min(1).max(5000),
  senderName: z.string().max(100).optional(),
});

// HTML escape function to prevent XSS
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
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

    if (!RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is not configured");
    }

    // Parse and validate input
    const body = await req.json();
    const parsed = sendFeedbackSchema.safeParse(body);
    
    if (!parsed.success) {
      console.error("Validation error:", parsed.error.errors);
      return new Response(
        JSON.stringify({ error: "Invalid input", details: parsed.error.errors }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { candidateEmail, candidateName, jobTitle, feedback, senderName } = parsed.data;

    console.log("Sending feedback email to:", candidateEmail, "by user:", user.id);

    // Escape HTML in all user-provided content
    const escapedName = escapeHtml(candidateName);
    const escapedJobTitle = escapeHtml(jobTitle);
    const escapedSenderName = escapeHtml(senderName || "L'équipe RH");
    const escapedFeedback = feedback.split('\n').map(line => `<p style="margin: 8px 0; color: #374151;">${escapeHtml(line)}</p>`).join('');

    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">Talently</h1>
        </div>
        
        <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
          <h2 style="color: #1f2937; margin-top: 0;">Bonjour ${escapedName},</h2>
          
          <p style="color: #6b7280; margin-bottom: 20px;">
            Suite à votre candidature pour le poste de <strong>${escapedJobTitle}</strong>, nous avons le plaisir de vous faire part de notre retour.
          </p>
          
          <div style="background: #f9fafb; padding: 20px; border-radius: 8px; border-left: 4px solid #6366f1; margin: 20px 0;">
            ${escapedFeedback}
          </div>
          
          <p style="color: #6b7280; margin-top: 20px;">
            Nous vous remercions pour l'intérêt que vous portez à notre entreprise et vous souhaitons le meilleur pour la suite de votre parcours professionnel.
          </p>
          
          <p style="color: #6b7280; margin-top: 30px;">
            Cordialement,<br>
            <strong>${escapedSenderName}</strong>
          </p>
        </div>
        
        <div style="text-align: center; padding: 20px; color: #9ca3af; font-size: 12px;">
          <p>Cet email a été envoyé via Talently</p>
        </div>
      </body>
      </html>
    `;

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Talently <onboarding@resend.dev>",
        to: [candidateEmail],
        subject: `Retour sur votre candidature - ${escapeHtml(jobTitle)}`,
        html: emailHtml,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Resend API error:", data);
      throw new Error(data.message || "Failed to send email");
    }

    console.log("Email sent successfully:", data);

    return new Response(JSON.stringify({ success: true, data }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in send-feedback-email function:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
