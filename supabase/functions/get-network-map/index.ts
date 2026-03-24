import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NetworkNode {
  id: string;
  name: string;
  tier: string;
  trust_score: number;
  children: NetworkNode[];
  invite_status?: string;
  phone_last4?: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    const token = authHeader?.replace("Bearer ", "");

    if (!token) {
      return new Response(
        JSON.stringify({ error: "unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const supabaseAuth = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: `Bearer ${token}` } } }
    );

    const { data: { user }, error: userError } = await supabaseAuth.auth.getUser(token);
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if admin
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id);

    const isAdmin = roles?.some((r: any) => r.role === "admin");

    // Get all invite codes for this user (or all if admin)
    let inviteQuery = supabase
      .from("invite_codes")
      .select("*")
      .order("created_at", { ascending: false });

    if (!isAdmin) {
      inviteQuery = inviteQuery.eq("referrer_id", user.id);
    }

    const { data: invites } = await inviteQuery;

    // Get all profiles
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, tier, trust_score, phone, successful_refs");

    const profileMap = new Map<string, any>();
    profiles?.forEach((p: any) => profileMap.set(p.id, p));

    // Build network tree starting from the current user (or root admin)
    const buildTree = (userId: string, depth: number = 0): NetworkNode => {
      const profile = profileMap.get(userId);
      const userInvites = invites?.filter((i: any) => i.referrer_id === userId) || [];

      const children: NetworkNode[] = userInvites.map((invite: any) => {
        if (invite.referee_id && profileMap.has(invite.referee_id)) {
          // This invite was consumed - show the registered user
          return buildTree(invite.referee_id, depth + 1);
        } else {
          // Pending invite
          const phone = invite.locked_phone || "";
          return {
            id: invite.id,
            name: `Pending (•••${phone.slice(-4)})`,
            tier: "pending",
            trust_score: 0,
            children: [],
            invite_status: invite.status,
            phone_last4: phone.slice(-4),
          };
        }
      });

      return {
        id: userId,
        name: profile?.full_name || "Unknown",
        tier: profile?.tier || "seed",
        trust_score: profile?.trust_score || 0,
        children,
      };
    };

    const tree = buildTree(user.id);

    // Also return flat list of invites for table view
    const inviteList = invites?.map((inv: any) => {
      const referrer = profileMap.get(inv.referrer_id);
      const referee = inv.referee_id ? profileMap.get(inv.referee_id) : null;
      return {
        id: inv.id,
        code: inv.code,
        status: inv.status,
        created_at: inv.created_at,
        expires_at: inv.expires_at,
        consumed_at: inv.consumed_at,
        locked_phone_last4: inv.locked_phone?.slice(-4) || "",
        referrer_name: referrer?.full_name || "Unknown",
        referee_name: referee?.full_name || null,
      };
    }) || [];

    return new Response(
      JSON.stringify({ tree, invites: inviteList }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
