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
    const { token } = await req.json();
    if (!token) {
      return new Response(JSON.stringify({ status: "invalid" }), {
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
      .eq("code", token.toUpperCase())
      .maybeSingle();

    if (error || !invite) {
      return new Response(JSON.stringify({ status: "invalid" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check expiry
    let status = invite.status;
    if (status === "active" && new Date(invite.expires_at) < new Date()) {
      status = "expired";
    }

    // Fetch referrer profile
    const { data: referrer } = await supabase
      .from("profiles")
      .select("full_name, tier, trust_score, successful_refs")
      .eq("id", invite.referrer_id)
      .maybeSingle();

    const lastFour = invite.locked_phone ? invite.locked_phone.slice(-4) : "";

    return new Response(
      JSON.stringify({
        status,
        referrer_name: referrer?.full_name || "A Hushh member",
        referrer_tier: referrer?.tier || "seed",
        referrer_trust_score: referrer?.trust_score || 0,
        referrer_successful_refs: referrer?.successful_refs || 0,
        expires_at: invite.expires_at,
        locked_to_last4: lastFour,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ status: "invalid", error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
