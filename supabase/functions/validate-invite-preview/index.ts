import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-device-fingerprint",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { code } = await req.json();
    if (!code) {
      return new Response(JSON.stringify({ valid: false, reason: "code_not_found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: invite, error } = await supabase
      .from("invite_codes")
      .select("*")
      .eq("code", code.toUpperCase())
      .maybeSingle();

    if (error || !invite) {
      return new Response(JSON.stringify({ valid: false, reason: "code_not_found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (invite.status !== "active") {
      const reasonMap: Record<string, string> = {
        expired: "code_expired",
        consumed: "code_already_used",
        invalidated: "code_invalidated",
      };
      return new Response(
        JSON.stringify({ valid: false, reason: reasonMap[invite.status] || invite.status }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (new Date(invite.expires_at) < new Date()) {
      return new Response(JSON.stringify({ valid: false, reason: "code_expired" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get referrer name
    const { data: referrer } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", invite.referrer_id)
      .maybeSingle();

    return new Response(
      JSON.stringify({
        valid: true,
        referrer_name: referrer?.full_name || "A Hushh member",
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ valid: false, reason: "code_not_found" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
