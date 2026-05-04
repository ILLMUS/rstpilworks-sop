import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-api-key",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  // --- Authentication: x-api-key OR Bearer token ---
  const apiKeyHeader = req.headers.get("x-api-key");
  const authHeader = req.headers.get("authorization");
  let userId: string | null = null;

  if (apiKeyHeader) {
    // Hash the provided key and look it up
    const encoder = new TextEncoder();
    const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(apiKeyHeader));
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const keyHash = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

    const { data: keyRow, error: keyErr } = await supabase
      .from("api_keys")
      .select("id, created_by, is_active")
      .eq("key_hash", keyHash)
      .single();

    if (keyErr || !keyRow || !keyRow.is_active) {
      return new Response(JSON.stringify({ error: "Invalid or revoked API key" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    userId = keyRow.created_by;

    // Update last_used_at (fire and forget)
    supabase.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", keyRow.id).then(() => {});
  } else if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) {
      return new Response(JSON.stringify({ error: "Invalid auth token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    userId = user.id;
  } else {
    return new Response(JSON.stringify({ error: "Missing authorization. Use x-api-key or Bearer token." }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const url = new URL(req.url);
  const pathParts = url.pathname.split("/").filter(Boolean);
  const jobId = pathParts[1] || url.searchParams.get("job_id");

  if (!jobId) {
    return new Response(JSON.stringify({ error: "job_id is required" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    if (req.method === "GET") {
      return await handleGet(supabase, jobId);
    } else if (req.method === "POST") {
      return await handlePost(supabase, jobId, req, userId!);
    } else {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  } catch (err) {
    console.error("Quote builder API error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function handleGet(supabase: any, jobId: string) {
  const [jobRes, stagesRes] = await Promise.all([
    supabase.from("jobs").select("*").eq("id", jobId).single(),
    supabase.from("job_stages").select("*").eq("job_id", jobId).order("created_at"),
  ]);

  if (jobRes.error || !jobRes.data) {
    return new Response(JSON.stringify({ error: "Job not found" }), {
      status: 404,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const job = jobRes.data;
  const stages = stagesRes.data || [];
  const getStageData = (stage: string) => {
    const s = stages.find((st: any) => st.stage === stage);
    return s ? { form_data: s.form_data, status: s.status } : null;
  };

  const payload = {
    job: {
      id: job.id, job_number: job.job_number,
      client_name: job.client_name, client_phone: job.client_phone,
      client_email: job.client_email, client_location: job.client_location,
      service_type: job.service_type, status: job.status, current_stage: job.current_stage,
    },
    stages: {
      lead_entry: getStageData("lead_entry"),
      lead_qualification: getStageData("lead_qualification"),
      site_assessment: getStageData("site_assessment"),
      job_scoping: getStageData("job_scoping"),
      costing: getStageData("costing"),
      quotation_preparation: getStageData("quotation_preparation"),
    },
  };

  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function handlePost(supabase: any, jobId: string, req: Request, userId: string) {
  const body = await req.json();
  const { quote_ref, quote_amount, vat_amount, validity, terms, line_items, quote_document_url, ...extra } = body;

  if (!quote_ref || !quote_amount) {
    return new Response(JSON.stringify({ error: "quote_ref and quote_amount are required" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const [stageRes, jobRes] = await Promise.all([
    supabase.from("job_stages").select("id, form_data, primary_owner_id, secondary_owner_id")
      .eq("job_id", jobId).eq("stage", "quotation_preparation").single(),
    supabase.from("jobs").select("job_number, client_name").eq("id", jobId).single(),
  ]);

  const stage = stageRes.data;
  const jobInfo = jobRes.data;

  if (stageRes.error || !stage) {
    return new Response(JSON.stringify({ error: "Quotation stage not found for this job" }), {
      status: 404,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const existingData = (stage.form_data as Record<string, any>) || {};
  const updatedFormData = {
    ...existingData, quote_ref,
    quote_amount: String(quote_amount),
    vat_amount: vat_amount ? String(vat_amount) : existingData.vat_amount,
    validity: validity || existingData.validity,
    terms: terms || existingData.terms,
    line_items: line_items || existingData.line_items,
    quote_document_url: quote_document_url || existingData.quote_document_url,
    api_synced_at: new Date().toISOString(),
    api_synced_by: "quote_builder",
    ...extra,
  };

  const { error: updateErr } = await supabase
    .from("job_stages").update({ form_data: updatedFormData }).eq("id", stage.id);

  if (updateErr) {
    return new Response(JSON.stringify({ error: "Failed to update quotation stage" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  await supabase.from("audit_log").insert({
    user_id: userId, job_id: jobId, action: "quote_builder_sync",
    stage: "quotation_preparation",
    details: { quote_ref, quote_amount, synced_at: new Date().toISOString() },
  });

  const jobLabel = jobInfo ? `${jobInfo.job_number} (${jobInfo.client_name})` : jobId;
  const notifyUserIds = new Set<string>();
  if (stage.primary_owner_id) notifyUserIds.add(stage.primary_owner_id);
  if (stage.secondary_owner_id) notifyUserIds.add(stage.secondary_owner_id);
  notifyUserIds.delete(userId);

  if (notifyUserIds.size > 0) {
    const notifications = [...notifyUserIds].map((uid) => ({
      user_id: uid, job_id: jobId, title: "Quote Builder Sync",
      message: `Quote "${quote_ref}" (R ${parseFloat(quote_amount).toFixed(2)}) was synced from the quote builder for job ${jobLabel}.`,
      type: "quote_sync",
    }));
    await supabase.from("notifications").insert(notifications);
  }

  return new Response(JSON.stringify({ success: true, stage_id: stage.id }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
