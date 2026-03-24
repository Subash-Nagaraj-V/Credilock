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
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ success: false, reason: "unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const supabaseAuth = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabaseAuth.auth.getUser(token);
    if (claimsError || !claimsData?.user) {
      return new Response(JSON.stringify({ success: false, reason: "unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = claimsData.user.id;
    const { code } = await req.json();

    if (!code) {
      return new Response(JSON.stringify({ success: false, reason: "missing_code" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch user profile
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("phone")
      .eq("id", userId)
      .maybeSingle();

    if (!profile?.phone) {
      return new Response(JSON.stringify({ success: false, reason: "no_profile" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch invite code
    const { data: invite } = await supabaseAdmin
      .from("invite_codes")
      .select("*")
      .eq("code", code.toUpperCase())
      .maybeSingle();

    if (!invite) {
      return new Response(JSON.stringify({ success: false, reason: "code_not_found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (invite.status !== "active") {
      return new Response(
        JSON.stringify({ success: false, reason: "code_already_consumed" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Phone match
    const normalizePhone = (p: string) => p.replace(/[\s\-()]/g, "");
    if (normalizePhone(invite.locked_phone) !== normalizePhone(profile.phone)) {
      await supabaseAdmin.from("fraud_logs").insert({
        event_type: "phone_mismatch_consume",
        user_id: userId,
        code_attempted: code,
      });
      return new Response(JSON.stringify({ success: false, reason: "phone_mismatch" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Self-referral check
    if (invite.referrer_id === userId) {
      await supabaseAdmin.from("fraud_logs").insert({
        event_type: "self_referral",
        user_id: userId,
        code_attempted: code,
      });
      return new Response(JSON.stringify({ success: false, reason: "self_referral" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Consume the invite atomically
    const { error: updateError } = await supabaseAdmin
      .from("invite_codes")
      .update({
        status: "consumed",
        referee_id: userId,
        consumed_at: new Date().toISOString(),
      })
      .eq("id", invite.id)
      .eq("status", "active"); // Optimistic lock

    if (updateError) {
      return new Response(
        JSON.stringify({ success: false, reason: "code_already_consumed" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, reason: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
