import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import PipelineBar from "@/components/pipeline/PipelineBar";
import { STAGE_LABELS, STAGE_ORDER, getNextStage, getStageIndex } from "@/lib/constants";
import { ArrowLeft, Check, X, Loader2, Save, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { getStageForm } from "@/components/stages";
import SlaTimer from "@/components/sla/SlaTimer";
import SlaDeadlineEditor from "@/components/sla/SlaDeadlineEditor";
import type { Tables, Database } from "@/integrations/supabase/types";
import { getMissingStageFields } from "@/lib/stageValidation";

type Job = Tables<"jobs">;
type JobStage = Tables<"job_stages">;
type JobStageEnum = Database["public"]["Enums"]["job_stage"];

export default function JobDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [job, setJob] = useState<Job | null>(null);
  const [stages, setStages] = useState<JobStage[]>([]);
  const [selectedStage, setSelectedStage] = useState<JobStageEnum | null>(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [notes, setNotes] = useState("");
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [formDirty, setFormDirty] = useState(false);

  const fetchJob = useCallback(async () => {
    if (!id) return;
    const [jobRes, stagesRes] = await Promise.all([
      supabase.from("jobs").select("*").eq("id", id).single(),
      supabase.from("job_stages").select("*").eq("job_id", id).order("created_at"),
    ]);
    if (jobRes.data) {
      setJob(jobRes.data);
      if (!selectedStage) setSelectedStage(jobRes.data.current_stage);
    }
    if (stagesRes.data) setStages(stagesRes.data);
    setLoading(false);
  }, [id, selectedStage]);

  useEffect(() => { fetchJob(); }, [fetchJob]);

  // Real-time subscription for job_stages updates (e.g. quote builder API sync)
  useEffect(() => {
    if (!id) return;
    const channel = supabase
      .channel(`job-stages-${id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "job_stages",
          filter: `job_id=eq.${id}`,
        },
        (payload) => {
          const updated = payload.new as JobStage;
          setStages((prev) =>
            prev.map((s) => (s.id === updated.id ? updated : s))
          );
          // If the updated stage is the one currently selected, refresh form data
          if (updated.stage === selectedStage) {
            const data = (updated.form_data as Record<string, any>) || {};
            setFormData(data);
            setFormDirty(false);
            setNotes(updated.notes || "");
            toast.info("Quote data synced from external app", { duration: 3000 });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, selectedStage]);

  // Load form data when stage changes
  const currentStageData = stages.find((s) => s.stage === selectedStage);

  useEffect(() => {
    if (currentStageData) {
      const data = (currentStageData.form_data as Record<string, any>) || {};
      setFormData(data);
      setFormDirty(false);
      setNotes(currentStageData.notes || "");
    }
  }, [currentStageData?.id]);

  const isCurrentStageOwner =
    currentStageData && user &&
    (currentStageData.primary_owner_id === user.id ||
      currentStageData.secondary_owner_id === user.id || isAdmin);

  const canEdit =
    isCurrentStageOwner &&
    (currentStageData?.status === "active" || currentStageData?.status === "rejected") &&
    selectedStage === job?.current_stage;

  const canApprove =
    isCurrentStageOwner &&
    currentStageData?.status === "active" &&
    selectedStage === job?.current_stage;

  const handleFormChange = (data: Record<string, any>) => {
    setFormData(data);
    setFormDirty(true);
  };

  const handleSaveForm = async () => {
    if (!currentStageData) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("job_stages")
        .update({ form_data: formData as any, notes })
        .eq("id", currentStageData.id);
      if (error) throw error;
      setFormDirty(false);
      toast.success("Progress saved");
    } catch (err: any) {
      toast.error(err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async () => {
    if (!job || !currentStageData || !user || !selectedStage) return;
    const missing = getMissingStageFields(selectedStage, formData);
    if (missing.length > 0) {
      toast.error(
        `Cannot approve — please complete: ${missing.join(", ")}`,
        { duration: 6000 }
      );
      return;
    }
    setApproving(true);
    try {
      await supabase
        .from("job_stages")
        .update({
          status: "approved",
          approved_by: user.id,
          approved_at: new Date().toISOString(),
          notes,
          form_data: formData as any,
        })
        .eq("id", currentStageData.id);

      const nextStage = getNextStage(selectedStage);
      if (nextStage) {
        await supabase.from("job_stages").update({ status: "active" }).eq("job_id", job.id).eq("stage", nextStage);
        await supabase.from("jobs").update({ current_stage: nextStage }).eq("id", job.id);
      } else {
        await supabase.from("jobs").update({ status: "completed" }).eq("id", job.id);
      }

      await supabase.from("audit_log").insert({
        user_id: user.id, job_id: job.id, action: "stage_approved", stage: selectedStage, details: { notes },
      });

      toast.success(`Stage "${STAGE_LABELS[selectedStage]}" approved`);
      await fetchJob();
      if (nextStage) setSelectedStage(nextStage);
    } catch (err: any) {
      toast.error(err.message || "Failed to approve");
    } finally {
      setApproving(false);
    }
  };

  const handleReject = async () => {
    if (!job || !currentStageData || !user || !selectedStage) return;
    if (!rejectionReason.trim()) { toast.error("Please provide a rejection reason"); return; }
    setRejecting(true);
    try {
      await supabase
        .from("job_stages")
        .update({ status: "rejected", rejection_reason: rejectionReason, notes })
        .eq("id", currentStageData.id);

      await supabase.from("audit_log").insert({
        user_id: user.id, job_id: job.id, action: "stage_rejected", stage: selectedStage,
        details: { rejection_reason: rejectionReason },
      });

      toast.success(`Stage "${STAGE_LABELS[selectedStage]}" rejected`);
      await fetchJob();
    } catch (err: any) {
      toast.error(err.message || "Failed to reject");
    } finally {
      setRejecting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!job) {
    return <div className="py-20 text-center text-muted-foreground">Job not found.</div>;
  }

  const StageFormComponent = selectedStage ? getStageForm(selectedStage) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/jobs")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-heading text-2xl font-bold">
            {job.job_number} — {job.client_name}
          </h1>
          <p className="text-sm text-muted-foreground">
            {job.service_type || "No service type"} • {job.client_location || "No location"}
          </p>
        </div>
      </div>

      {/* Pipeline */}
      <Card>
        <CardContent className="p-4">
          <PipelineBar
            stages={stages.map((s) => ({ stage: s.stage, status: s.status }))}
            currentStage={job.current_stage}
            onStageClick={(stage) => setSelectedStage(stage)}
          />
        </CardContent>
      </Card>

      {/* Selected Stage Detail */}
      {selectedStage && currentStageData && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Stage form */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="font-heading text-lg">
                  Step {getStageIndex(selectedStage) + 1}: {STAGE_LABELS[selectedStage]}
                </CardTitle>
                <Badge
                  variant="outline"
                  className={
                    currentStageData.status === "approved"
                      ? "border-success text-success"
                      : currentStageData.status === "active"
                      ? "border-accent text-accent"
                      : currentStageData.status === "rejected"
                      ? "border-destructive text-destructive"
                      : "border-locked text-locked-foreground"
                  }
                >
                  {currentStageData.status.toUpperCase()}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* SLA Timer + Editor */}
              <div className="space-y-2">
                <SlaTimer
                  slaDeadlineHours={currentStageData.sla_deadline_hours}
                  slaStartedAt={currentStageData.sla_started_at}
                  status={currentStageData.status}
                />
                {isAdmin && (
                  <SlaDeadlineEditor
                    stageId={currentStageData.id}
                    currentHours={currentStageData.sla_deadline_hours}
                    onUpdated={(h) => {
                      setStages((prev) =>
                        prev.map((s) =>
                          s.id === currentStageData.id ? { ...s, sla_deadline_hours: h } : s
                        )
                      );
                    }}
                  />
                )}
              </div>

              {/* Stage-specific form */}
              {StageFormComponent && (
                <StageFormComponent
                  formData={formData}
                  onChange={handleFormChange}
                  readOnly={!canEdit}
                  jobId={job.id}
                  stageId={currentStageData.id}
                />
              )}

              {/* Stage notes */}
              {canEdit && (
                <div className="space-y-2 border-t border-border pt-4">
                  <Label>Stage Notes</Label>
                  <Textarea
                    value={notes}
                    onChange={(e) => { setNotes(e.target.value); setFormDirty(true); }}
                    placeholder="Add any notes, observations, or comments..."
                    rows={3}
                  />
                </div>
              )}

              {currentStageData.notes && !canEdit && (
                <div className="space-y-1 border-t border-border pt-4">
                  <Label className="text-muted-foreground">Notes</Label>
                  <p className="text-sm">{currentStageData.notes}</p>
                </div>
              )}

              {currentStageData.rejection_reason && (
                <div className="rounded border border-destructive/30 bg-destructive/5 p-3">
                  <p className="text-sm font-medium text-destructive">Rejection Reason:</p>
                  <p className="text-sm">{currentStageData.rejection_reason}</p>
                </div>
              )}

              {/* Action buttons */}
              {canEdit && (
                <div className="flex flex-wrap gap-3 border-t border-border pt-4">
                  <Button
                    onClick={handleSaveForm}
                    disabled={saving || !formDirty}
                    variant="outline"
                  >
                    {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Save Progress
                  </Button>
                  {canApprove && (
                    <Button
                      onClick={handleApprove}
                      disabled={approving}
                      className="bg-success text-success-foreground hover:bg-success/90"
                    >
                      {approving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                      Approve & Advance
                    </Button>
                  )}
                  {canApprove && (
                    <Button
                      variant="outline"
                      onClick={() => setShowRejectForm(!showRejectForm)}
                      className="border-destructive text-destructive hover:bg-destructive/10"
                    >
                      <X className="mr-2 h-4 w-4" />
                      Reject
                    </Button>
                  )}
                </div>
              )}

              {showRejectForm && (
                <div className="space-y-3 rounded border border-destructive/30 p-4">
                  <Label>Reason for rejection *</Label>
                  <Textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Explain why this stage is being rejected..."
                    rows={3}
                  />
                  <Button
                    onClick={handleReject}
                    disabled={rejecting || !rejectionReason.trim()}
                    variant="destructive"
                  >
                    {rejecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Confirm Rejection
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Client info sidebar */}
          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-lg">Client Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div><p className="text-muted-foreground">Name</p><p className="font-medium">{job.client_name}</p></div>
              <div><p className="text-muted-foreground">Phone</p><p className="font-medium">{job.client_phone || "—"}</p></div>
              <div><p className="text-muted-foreground">Email</p><p className="font-medium">{job.client_email || "—"}</p></div>
              <div><p className="text-muted-foreground">Location</p><p className="font-medium">{job.client_location || "—"}</p></div>
              <div><p className="text-muted-foreground">Service Type</p><p className="font-medium">{job.service_type || "—"}</p></div>

              {/* Client tracking link */}
              {(job as any).tracking_token && (
                <div className="border-t border-border pt-3">
                  <p className="text-muted-foreground">Client Tracking Link</p>
                  <div className="mt-1 flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs"
                      onClick={() => {
                        const url = `${window.location.origin}/track?token=${(job as any).tracking_token}`;
                        navigator.clipboard.writeText(url);
                        toast.success("Tracking link copied!");
                      }}
                    >
                      <Copy className="mr-1 h-3 w-3" /> Copy Link
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs"
                      onClick={() => {
                        window.open(`${window.location.origin}/track?token=${(job as any).tracking_token}`, "_blank");
                      }}
                    >
                      <ExternalLink className="mr-1 h-3 w-3" /> Preview
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
