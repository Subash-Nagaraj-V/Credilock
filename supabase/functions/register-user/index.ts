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
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { email, password, fullName, phone, inviteCode, fingerprint } = await req.json();

    if (!email || !password || !fullName || !phone || !inviteCode) {
      return new Response(JSON.stringify({ success: false, reason: "missing_fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1. Create/Get Auth User
    const { data: userData, error: userError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      phone,
      phone_confirm: true,
      user_metadata: { full_name: fullName },
    });

    if (userError && !userError.message.includes("already registered")) {
      return new Response(JSON.stringify({ success: false, reason: userError.message }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // If user already exists, we might need to find their ID
    let userId;
    if (userError && userError.message.includes("already registered")) {
        const { data: existingUser } = await supabaseAdmin.from("profiles").select("id").eq("email", email).maybeSingle();
        if (existingUser) {
            userId = existingUser.id;
        } else {
             // Try fetching from auth directly if profile doesn't exist yet
             // This is a safety net
             return new Response(JSON.stringify({ success: false, reason: "user_already_exists_no_profile" }), {
                status: 400,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
              });
        }
    } else {
        userId = userData.user.id;
    }

    // 2. Create Profile (Bypasses RLS)
    const { error: profileError } = await supabaseAdmin.from("profiles").upsert({
      id: userId,
      full_name: fullName.trim(),
      phone: phone,
      email: email,
      phone_verified: true,
      profile_complete: true,
      device_fingerprint: fingerprint,
    });

    if (profileError) {
      return new Response(JSON.stringify({ success: false, reason: profileError.message }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 3. Consume Invite
    const { data: invite } = await supabaseAdmin
      .from("invite_codes")
      .select("*")
      .eq("code", inviteCode.toUpperCase())
      .maybeSingle();

    if (invite && invite.status === "active") {
        await supabaseAdmin
          .from("invite_codes")
          .update({
            status: "consumed",
            referee_id: userId,
            consumed_at: new Date().toISOString(),
          })
          .eq("id", invite.id);
    }

    return new Response(JSON.stringify({ success: true, userId }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, reason: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
