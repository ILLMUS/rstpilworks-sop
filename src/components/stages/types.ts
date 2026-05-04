import type { Database } from "@/integrations/supabase/types";

export type JobStageEnum = Database["public"]["Enums"]["job_stage"];

export interface StageFormProps {
  formData: Record<string, any>;
  onChange: (data: Record<string, any>) => void;
  readOnly: boolean;
  jobId: string;
  stageId: string;
}
