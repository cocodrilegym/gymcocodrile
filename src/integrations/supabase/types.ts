export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15";
  };
  public: {
    Tables: {
      achievements: {
        Row: {
          code: string;
          description: string | null;
          id: string;
          title: string;
          unlocked_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          description?: string | null;
          id?: string;
          title: string;
          unlocked_at?: string;
          user_id: string;
        };
        Update: {
          code?: string;
          description?: string | null;
          id?: string;
          title?: string;
          unlocked_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      ai_generations: {
        Row: {
          created_at: string;
          id: string;
          kind: string;
          prompt_summary: string | null;
          result: Json | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          kind: string;
          prompt_summary?: string | null;
          result?: Json | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: string;
          prompt_summary?: string | null;
          result?: Json | null;
          user_id?: string;
        };
        Relationships: [];
      };
      ai_recommendations: {
        Row: {
          applied: boolean;
          created_at: string;
          dismissed: boolean;
          exercise_name: string | null;
          id: string;
          message: string;
          scope: string;
          suggested_weight: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          applied?: boolean;
          created_at?: string;
          dismissed?: boolean;
          exercise_name?: string | null;
          id?: string;
          message: string;
          scope: string;
          suggested_weight?: number | null;
          user_id: string;
        };
        Update: {
          applied?: boolean;
          created_at?: string;
          dismissed?: boolean;
          exercise_name?: string | null;
          id?: string;
          message?: string;
          scope?: string;
          suggested_weight?: number | null;
          user_id?: string;
        };
        Relationships: [];
      };
      body_measurements: {
        Row: {
          created_at: string;
          id: string;
          measured_on: string;
          part: string;
          user_id: string;
          value_cm: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          measured_on?: string;
          part: string;
          user_id: string;
          value_cm: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          measured_on?: string;
          part?: string;
          user_id?: string;
          value_cm?: number;
        };
        Relationships: [];
      };
      body_weight: {
        Row: {
          created_at: string;
          id: string;
          measured_on: string;
          user_id: string;
          weight_kg: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          measured_on?: string;
          user_id: string;
          weight_kg: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          measured_on?: string;
          user_id?: string;
          weight_kg?: number;
        };
        Relationships: [];
      };
      challenges: {
        Row: {
          created_at: string;
          creator_id: string;
          ends_on: string;
          exercise_name: string | null;
          id: string;
          opponent_id: string | null;
          starts_on: string;
          status: string;
          target_value: number | null;
          title: string;
          type: string;
          updated_at: string;
          winner_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          creator_id: string;
          ends_on?: string;
          exercise_name?: string | null;
          id?: string;
          opponent_id?: string | null;
          starts_on?: string;
          status?: string;
          target_value?: number | null;
          title: string;
          type?: string;
          updated_at?: string;
          winner_id?: string | null;
        };
        Update: {
          created_at?: string;
          creator_id?: string;
          ends_on?: string;
          exercise_name?: string | null;
          id?: string;
          opponent_id?: string | null;
          starts_on?: string;
          status?: string;
          target_value?: number | null;
          title?: string;
          type?: string;
          updated_at?: string;
          winner_id?: string | null;
        };
        Relationships: [];
      };
      exercises: {
        Row: {
          created_at: string;
          description: string | null;
          equipment: string;
          id: string;
          muscle: string;
          name: string;
          owner_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          equipment?: string;
          id?: string;
          muscle: string;
          name: string;
          owner_id?: string | null;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          equipment?: string;
          id?: string;
          muscle?: string;
          name?: string;
          owner_id?: string | null;
        };
        Relationships: [];
      };
      friendships: {
        Row: {
          addressee_id: string;
          created_at: string;
          id: string;
          requester_id: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          addressee_id: string;
          created_at?: string;
          id?: string;
          requester_id: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          addressee_id?: string;
          created_at?: string;
          id?: string;
          requester_id?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          body: string | null;
          created_at: string;
          id: string;
          kind: string;
          read: boolean;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          created_at?: string;
          id?: string;
          kind: string;
          read?: boolean;
          title: string;
          user_id: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          id?: string;
          kind?: string;
          read?: boolean;
          title?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      personal_records: {
        Row: {
          achieved_at: string;
          estimated_1rm: number;
          exercise_name: string;
          id: string;
          previous_reps: number | null;
          previous_weight: number | null;
          reps: number;
          user_id: string;
          weight: number;
        };
        ComputedFields: never;
        Insert: {
          achieved_at?: string;
          estimated_1rm?: number;
          exercise_name: string;
          id?: string;
          previous_reps?: number | null;
          previous_weight?: number | null;
          reps: number;
          user_id: string;
          weight: number;
        };
        Update: {
          achieved_at?: string;
          estimated_1rm?: number;
          exercise_name?: string;
          id?: string;
          previous_reps?: number | null;
          previous_weight?: number | null;
          reps?: number;
          user_id?: string;
          weight?: number;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          avoid_exercises: string[];
          birth_date: string | null;
          created_at: string;
          days_per_week: number | null;
          display_name: string;
          equipment: string[];
          experience: string | null;
          goal: string | null;
          height_cm: number | null;
          id: string;
          last_workout_date: string | null;
          priority_muscles: string[];
          session_minutes: number | null;
          sex: string | null;
          streak_days: number;
          updated_at: string;
          weight_kg: number | null;
          xp: number;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          avoid_exercises?: string[];
          birth_date?: string | null;
          created_at?: string;
          days_per_week?: number | null;
          display_name?: string;
          equipment?: string[];
          experience?: string | null;
          goal?: string | null;
          height_cm?: number | null;
          id: string;
          last_workout_date?: string | null;
          priority_muscles?: string[];
          session_minutes?: number | null;
          sex?: string | null;
          streak_days?: number;
          updated_at?: string;
          weight_kg?: number | null;
          xp?: number;
        };
        Update: {
          avatar_url?: string | null;
          avoid_exercises?: string[];
          birth_date?: string | null;
          created_at?: string;
          days_per_week?: number | null;
          display_name?: string;
          equipment?: string[];
          experience?: string | null;
          goal?: string | null;
          height_cm?: number | null;
          id?: string;
          last_workout_date?: string | null;
          priority_muscles?: string[];
          session_minutes?: number | null;
          sex?: string | null;
          streak_days?: number;
          updated_at?: string;
          weight_kg?: number | null;
          xp?: number;
        };
        Relationships: [];
      };
      progress_photos: {
        Row: {
          caption: string | null;
          created_at: string;
          id: string;
          storage_path: string;
          taken_on: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          caption?: string | null;
          created_at?: string;
          id?: string;
          storage_path: string;
          taken_on?: string;
          user_id: string;
        };
        Update: {
          caption?: string | null;
          created_at?: string;
          id?: string;
          storage_path?: string;
          taken_on?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      routine_exercises: {
        Row: {
          exercise_id: string | null;
          exercise_name: string;
          id: string;
          position: number;
          reason: string | null;
          rest_seconds: number;
          routine_id: string;
          target_reps: string;
          target_sets: number;
          target_weight: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          exercise_id?: string | null;
          exercise_name: string;
          id?: string;
          position?: number;
          reason?: string | null;
          rest_seconds?: number;
          routine_id: string;
          target_reps?: string;
          target_sets?: number;
          target_weight?: number | null;
          user_id: string;
        };
        Update: {
          exercise_id?: string | null;
          exercise_name?: string;
          id?: string;
          position?: number;
          reason?: string | null;
          rest_seconds?: number;
          routine_id?: string;
          target_reps?: string;
          target_sets?: number;
          target_weight?: number | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "routine_exercises_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "routine_exercises_routine_id_fkey";
            columns: ["routine_id"];
            isOneToOne: false;
            referencedRelation: "routines";
            referencedColumns: ["id"];
          },
        ];
      };
      routines: {
        Row: {
          created_at: string;
          day_index: number | null;
          id: string;
          name: string;
          notes: string | null;
          source: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          day_index?: number | null;
          id?: string;
          name: string;
          notes?: string | null;
          source?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          day_index?: number | null;
          id?: string;
          name?: string;
          notes?: string | null;
          source?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      workout_sets: {
        Row: {
          completed: boolean;
          exercise_id: string | null;
          exercise_name: string;
          id: string;
          muscle: string | null;
          notes: string | null;
          performed_at: string;
          reps: number;
          rest_seconds: number | null;
          rir: number | null;
          rpe: number | null;
          set_index: number;
          to_failure: boolean;
          user_id: string;
          weight: number;
          workout_id: string;
        };
        ComputedFields: never;
        Insert: {
          completed?: boolean;
          exercise_id?: string | null;
          exercise_name: string;
          id?: string;
          muscle?: string | null;
          notes?: string | null;
          performed_at?: string;
          reps?: number;
          rest_seconds?: number | null;
          rir?: number | null;
          rpe?: number | null;
          set_index?: number;
          to_failure?: boolean;
          user_id: string;
          weight?: number;
          workout_id: string;
        };
        Update: {
          completed?: boolean;
          exercise_id?: string | null;
          exercise_name?: string;
          id?: string;
          muscle?: string | null;
          notes?: string | null;
          performed_at?: string;
          reps?: number;
          rest_seconds?: number | null;
          rir?: number | null;
          rpe?: number | null;
          set_index?: number;
          to_failure?: boolean;
          user_id?: string;
          weight?: number;
          workout_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workout_sets_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workout_sets_workout_id_fkey";
            columns: ["workout_id"];
            isOneToOne: false;
            referencedRelation: "workouts";
            referencedColumns: ["id"];
          },
        ];
      };
      workouts: {
        Row: {
          created_at: string;
          duration_seconds: number | null;
          finished_at: string | null;
          id: string;
          name: string;
          notes: string | null;
          routine_id: string | null;
          started_at: string;
          total_volume: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          duration_seconds?: number | null;
          finished_at?: string | null;
          id?: string;
          name?: string;
          notes?: string | null;
          routine_id?: string | null;
          started_at?: string;
          total_volume?: number;
          user_id: string;
        };
        Update: {
          created_at?: string;
          duration_seconds?: number | null;
          finished_at?: string | null;
          id?: string;
          name?: string;
          notes?: string | null;
          routine_id?: string | null;
          started_at?: string;
          total_volume?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workouts_routine_id_fkey";
            columns: ["routine_id"];
            isOneToOne: false;
            referencedRelation: "routines";
            referencedColumns: ["id"];
          },
        ];
      };
      xp_events: {
        Row: {
          amount: number;
          created_at: string;
          id: string;
          reason: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          id?: string;
          reason: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          id?: string;
          reason?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      are_friends: { Args: { _a: string; _b: string }; Returns: boolean };
      invite_by_email: {
        Args: { p_email: string };
        Returns: {
          friend_id: string;
          friend_name: string;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
