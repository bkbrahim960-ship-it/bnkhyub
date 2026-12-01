// Supabase Edge Function: send-push
// Sends Web Push notifications (VAPID) to subscribers even when the website is closed.
// Deploy: supabase functions deploy send-push
// Required Secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const vapidPublic = Deno.env.get("VAPID_PUBLIC_KEY");
    const vapidPrivate = Deno.env.get("VAPID_PRIVATE_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    if (!vapidPublic || !vapidPrivate) {
      return new Response(
        JSON.stringify({ error: "Missing VAPID_PUBLIC_KEY or VAPID_PRIVATE_KEY secrets" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    webpush.setVapidDetails("mailto:bkbrahim960@gmail.com", vapidPublic, vapidPrivate);

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const body = await req.json().catch(() => ({}));
    const isManualBroadcast = Boolean(body?.title && body?.body);

    let query = supabase.from("push_subscriptions").select("*");

    // If invoked via cron (no manual title/body), target users inactive for >= 16 hours
    if (!isManualBroadcast) {
      const cutoff = new Date(Date.now() - 1000 * 60 * 60 * 16).toISOString();
      query = query.lt("last_visit_at", cutoff);
    }

    const { data: subs, error } = await query;
    if (error) throw error;

    let sent = 0;
    let removed = 0;

    for (const sub of subs || []) {
      const lang = sub.lang || "ar";
      const payload = JSON.stringify({
        title: isManualBroadcast
          ? body.title
          : lang === "ar"
          ? "اشتقنا لك في BNKhub! 🎬"
          : "Vous nous manquez sur BNKhub ! 🎬",
        body: isManualBroadcast
          ? body.body
          : lang === "ar"
          ? "لم تدخل اليوم — أفلام ومسلسلات جديدة بانتظارك مجاناً!"
          : "De nouveaux films et séries vous attendent en 4K !",
        url: body?.url || "/",
      });

      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload
        );
        sent++;
      } catch (err: any) {
        if (err?.statusCode === 410 || err?.statusCode === 404) {
          await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
          removed++;
        }
      }
    }

    return new Response(
      JSON.stringify({ ok: true, total: subs?.length || 0, sent, removed }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err?.message || "Internal error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
