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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      alert_phones: {
        Row: {
          chelsea: boolean
          created_at: string
          kinds: string[] | null
          muted: string[]
          platform: string
          rangers: boolean
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chelsea?: boolean
          created_at?: string
          kinds?: string[] | null
          muted?: string[]
          platform: string
          rangers?: boolean
          token: string
          updated_at?: string
        }
        Update: {
          chelsea?: boolean
          created_at?: string
          kinds?: string[] | null
          muted?: string[]
          platform?: string
          rangers?: boolean
          token?: string
          updated_at?: string
        }
        Relationships: []
      }
      device_sync: {
        Row: {
          code_hash: string
          settings: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          settings: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          code_hash?: string
          settings?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      match_summaries: {
        Row: {
          attempted_at: string | null
          club: string
          failed_reason: string | null
          kick_off: string
          league: string
          match_id: string
          queued_at: string
          summary: string | null
          written_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string | null
          club: string
          failed_reason?: string | null
          kick_off: string
          league: string
          match_id: string
          queued_at?: string
          summary?: string | null
          written_at?: string | null
        }
        Update: {
          attempted_at?: string | null
          club?: string
          failed_reason?: string | null
          kick_off?: string
          league?: string
          match_id?: string
          queued_at?: string
          summary?: string | null
          written_at?: string | null
        }
        Relationships: []
      }
      match_watch: {
        Row: {
          at_home: boolean
          away_name: string
          away_score: number
          club: string
          competition: string
          half_time: boolean
          home_name: string
          home_score: number
          kick_off: string | null
          league: string | null
          line_ups: boolean
          looked_up_at: string
          match_id: string | null
          red_away: number
          red_home: number
          state: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          at_home?: boolean
          away_name?: string
          away_score?: number
          club: string
          competition?: string
          half_time?: boolean
          home_name?: string
          home_score?: number
          kick_off?: string | null
          league?: string | null
          line_ups?: boolean
          looked_up_at?: string
          match_id?: string | null
          red_away?: number
          red_home?: number
          state?: string
          updated_at?: string
        }
        Update: {
          at_home?: boolean
          away_name?: string
          away_score?: number
          club?: string
          competition?: string
          half_time?: boolean
          home_name?: string
          home_score?: number
          kick_off?: string | null
          league?: string | null
          line_ups?: boolean
          looked_up_at?: string
          match_id?: string | null
          red_away?: number
          red_home?: number
          state?: string
          updated_at?: string
        }
        Relationships: []
      }
      summary_job: {
        Row: {
          id: string
          lease_until: string | null
          listed_at: string | null
          paused_reason: string | null
          resume_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id: string
          lease_until?: string | null
          listed_at?: string | null
          paused_reason?: string | null
          resume_at?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          lease_until?: string | null
          listed_at?: string | null
          paused_reason?: string | null
          resume_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      sync_attempts: {
        Row: {
          attempts: number
          caller: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          caller: string
          window_start: string
        }
        Update: {
          attempts?: number
          caller?: string
          window_start?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      count_sync_attempt: { Args: { p_caller: string }; Returns: number }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
