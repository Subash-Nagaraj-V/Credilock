import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-device-fingerprint",
};

function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-()]/g, "");
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { code, phone } = await req.json();
    if (!code || !phone) {
      return new Response(JSON.stringify({ valid: false, reason: "code_not_found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const normalizedPhone = normalizePhone(phone);
    console.log(`Checking invite code: ${code} for phone: ${phone} (normalized: ${normalizedPhone})`);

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
      return new Response(JSON.stringify({ valid: false, reason: invite.status }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check phone match
    if (normalizePhone(invite.locked_phone) !== normalizedPhone) {
      const newAttemptCount = (invite.attempt_count || 0) + 1;

      await supabase
        .from("invite_codes")
        .update({ attempt_count: newAttemptCount })
        .eq("id", invite.id);

      await supabase.from("fraud_logs").insert({
        event_type: "wrong_identity",
        code_attempted: code,
        metadata: { provided_phone_last4: normalizedPhone.slice(-4) },
      });

      if (newAttemptCount >= 5) {
        await supabase
          .from("invite_codes")
          .update({ status: "invalidated" })
          .eq("id", invite.id);

        return new Response(
          JSON.stringify({ valid: false, reason: "code_invalidated", locked_out: true }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({
          valid: false,
          reason: "wrong_phone",
          attempts_remaining: 5 - newAttemptCount,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if phone already registered
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id")
      .eq("phone", normalizedPhone)
      .maybeSingle();

    if (existingProfile) {
      return new Response(
        JSON.stringify({ valid: false, reason: "already_registered" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ valid: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ valid: false, reason: "code_not_found" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
