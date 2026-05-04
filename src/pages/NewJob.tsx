import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { STAGE_ORDER } from "@/lib/constants";

export default function NewJob() {
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  const isSuperAdmin = hasRole("super_admin");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    client_name: "",
    client_phone: "",
    client_email: "",
    client_location: "",
    service_type: "",
  });

  // Only super_admin can create jobs
  if (!isSuperAdmin) {
    navigate("/dashboard");
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);

    try {
      // Create the job
      const { data: job, error: jobError } = await supabase
        .from("jobs")
        .insert({
          ...form,
          created_by: user.id,
          job_number: "TEMP", // Will be overwritten by trigger
        })
        .select()
        .single();

      if (jobError) throw jobError;

      // Create all 12 stage records
      const stageInserts = STAGE_ORDER.map((stage, idx) => ({
        job_id: job.id,
        stage,
        status: idx === 0 ? "active" as const : "locked" as const,
      }));

      const { error: stagesError } = await supabase
        .from("job_stages")
        .insert(stageInserts);

      if (stagesError) throw stagesError;

      // Audit log
      await supabase.from("audit_log").insert({
        user_id: user.id,
        job_id: job.id,
        action: "job_created",
        stage: "lead_entry",
        details: { client_name: form.client_name },
      });

      toast.success("Job created successfully");
      navigate(`/jobs/${job.id}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to create job");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="font-heading text-2xl font-bold">New Job</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Client Information</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="client_name">Client Name *</Label>
              <Input
                id="client_name"
                value={form.client_name}
                onChange={(e) => setForm((f) => ({ ...f, client_name: e.target.value }))}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="client_phone">Phone</Label>
                <Input
                  id="client_phone"
                  value={form.client_phone}
                  onChange={(e) => setForm((f) => ({ ...f, client_phone: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="client_email">Email</Label>
                <Input
                  id="client_email"
                  type="email"
                  value={form.client_email}
                  onChange={(e) => setForm((f) => ({ ...f, client_email: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="client_location">Location</Label>
              <Input
                id="client_location"
                value={form.client_location}
                onChange={(e) => setForm((f) => ({ ...f, client_location: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="service_type">Type of Service</Label>
              <Input
                id="service_type"
                value={form.service_type}
                onChange={(e) => setForm((f) => ({ ...f, service_type: e.target.value }))}
                placeholder="e.g., Steel Gates, Balustrades, Carports..."
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(-1)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-accent text-accent-foreground hover:bg-accent/90"
                disabled={submitting || !form.client_name}
              >
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Job
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
