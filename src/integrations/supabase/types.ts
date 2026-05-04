export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      api_keys: {
        Row: {
          created_at: string
          created_by: string
          id: string
          is_active: boolean
          key_hash: string
          key_preview: string
          label: string
          last_used_at: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          is_active?: boolean
          key_hash: string
          key_preview: string
          label?: string
          last_used_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          is_active?: boolean
          key_hash?: string
          key_preview?: string
          label?: string
          last_used_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          id: string
          job_id: string | null
          stage: Database["public"]["Enums"]["job_stage"] | null
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          id?: string
          job_id?: string | null
          stage?: Database["public"]["Enums"]["job_stage"] | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          id?: string
          job_id?: string | null
          stage?: Database["public"]["Enums"]["job_stage"] | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      job_stages: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          form_data: Json | null
          id: string
          job_id: string
          notes: string | null
          primary_owner_id: string | null
          rejection_reason: string | null
          secondary_owner_id: string | null
          sla_deadline_hours: number | null
          sla_started_at: string | null
          stage: Database["public"]["Enums"]["job_stage"]
          status: Database["public"]["Enums"]["stage_status"]
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          form_data?: Json | null
          id?: string
          job_id: string
          notes?: string | null
          primary_owner_id?: string | null
          rejection_reason?: string | null
          secondary_owner_id?: string | null
          sla_deadline_hours?: number | null
          sla_started_at?: string | null
          stage: Database["public"]["Enums"]["job_stage"]
          status?: Database["public"]["Enums"]["stage_status"]
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          form_data?: Json | null
          id?: string
          job_id?: string
          notes?: string | null
          primary_owner_id?: string | null
          rejection_reason?: string | null
          secondary_owner_id?: string | null
          sla_deadline_hours?: number | null
          sla_started_at?: string | null
          stage?: Database["public"]["Enums"]["job_stage"]
          status?: Database["public"]["Enums"]["stage_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_stages_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          client_email: string | null
          client_location: string | null
          client_name: string
          client_phone: string | null
          created_at: string
          created_by: string
          current_stage: Database["public"]["Enums"]["job_stage"]
          id: string
          job_number: string
          service_type: string | null
          status: Database["public"]["Enums"]["job_status"]
          tracking_token: string | null
          updated_at: string
        }
        Insert: {
          client_email?: string | null
          client_location?: string | null
          client_name: string
          client_phone?: string | null
          created_at?: string
          created_by: string
          current_stage?: Database["public"]["Enums"]["job_stage"]
          id?: string
          job_number: string
          service_type?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          tracking_token?: string | null
          updated_at?: string
        }
        Update: {
          client_email?: string | null
          client_location?: string | null
          client_name?: string
          client_phone?: string | null
          created_at?: string
          created_by?: string
          current_stage?: Database["public"]["Enums"]["job_stage"]
          id?: string
          job_number?: string
          service_type?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          tracking_token?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          job_id: string | null
          message: string
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          job_id?: string | null
          message: string
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          job_id?: string | null
          message?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name: string
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      sla_defaults: {
        Row: {
          deadline_hours: number
          id: string
          stage: Database["public"]["Enums"]["job_stage"]
          updated_at: string
        }
        Insert: {
          deadline_hours?: number
          id?: string
          stage: Database["public"]["Enums"]["job_stage"]
          updated_at?: string
        }
        Update: {
          deadline_hours?: number
          id?: string
          stage?: Database["public"]["Enums"]["job_stage"]
          updated_at?: string
        }
        Relationships: []
      }
      stage_assignments: {
        Row: {
          created_at: string
          id: string
          primary_role: Database["public"]["Enums"]["app_role"]
          secondary_role: Database["public"]["Enums"]["app_role"] | null
          stage: Database["public"]["Enums"]["job_stage"]
        }
        Insert: {
          created_at?: string
          id?: string
          primary_role: Database["public"]["Enums"]["app_role"]
          secondary_role?: Database["public"]["Enums"]["app_role"] | null
          stage: Database["public"]["Enums"]["job_stage"]
        }
        Update: {
          created_at?: string
          id?: string
          primary_role?: Database["public"]["Enums"]["app_role"]
          secondary_role?: Database["public"]["Enums"]["app_role"] | null
          stage?: Database["public"]["Enums"]["job_stage"]
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_job_by_tracking_token: { Args: { _token: string }; Returns: Json }
      get_user_roles: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"][]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin_or_owner: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role:
        | "super_admin"
        | "lead_handler"
        | "site_assessor"
        | "estimator"
        | "quotation_officer"
        | "workshop_manager"
        | "fabrication_team"
        | "installation_team"
        | "accounts_admin"
        | "owner_director"
      job_stage:
        | "lead_entry"
        | "lead_qualification"
        | "site_visit_authorization"
        | "site_assessment"
        | "job_scoping"
        | "costing"
        | "quotation_preparation"
        | "quote_submission"
        | "client_approval"
        | "fabrication_order"
        | "fabrication_installation"
        | "project_closure"
      job_status: "active" | "completed" | "on_hold" | "cancelled"
      stage_status:
        | "locked"
        | "active"
        | "pending_approval"
        | "approved"
        | "rejected"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "super_admin",
        "lead_handler",
        "site_assessor",
        "estimator",
        "quotation_officer",
        "workshop_manager",
        "fabrication_team",
        "installation_team",
        "accounts_admin",
        "owner_director",
      ],
      job_stage: [
        "lead_entry",
        "lead_qualification",
        "site_visit_authorization",
        "site_assessment",
        "job_scoping",
        "costing",
        "quotation_preparation",
        "quote_submission",
        "client_approval",
        "fabrication_order",
        "fabrication_installation",
        "project_closure",
      ],
      job_status: ["active", "completed", "on_hold", "cancelled"],
      stage_status: [
        "locked",
        "active",
        "pending_approval",
        "approved",
        "rejected",
      ],
    },
  },
} as const
