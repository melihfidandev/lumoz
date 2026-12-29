export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      app_config: {
        Row: {
          ai_consent_version: number;
          id: boolean;
          latest_app_version_android: string | null;
          latest_app_version_ios: string | null;
          maintenance_message: Json | null;
          maintenance_mode: boolean;
          maintenance_until: string | null;
          min_app_version_android: string;
          min_app_version_ios: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ai_consent_version?: number;
          id?: boolean;
          latest_app_version_android?: string | null;
          latest_app_version_ios?: string | null;
          maintenance_message?: Json | null;
          maintenance_mode?: boolean;
          maintenance_until?: string | null;
          min_app_version_android?: string;
          min_app_version_ios?: string;
          updated_at?: string;
        };
        Update: {
          ai_consent_version?: number;
          id?: boolean;
          latest_app_version_android?: string | null;
          latest_app_version_ios?: string | null;
          maintenance_message?: Json | null;
          maintenance_mode?: boolean;
          maintenance_until?: string | null;
          min_app_version_android?: string;
          min_app_version_ios?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      code_attempts: {
        Row: {
          created_at: string;
          id: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: never;
          user_id?: string;
        };
        Relationships: [];
      };
      code_redemptions: {
        Row: {
          code_id: string;
          created_at: string;
          id: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          code_id: string;
          created_at?: string;
          id?: never;
          user_id: string;
        };
        Update: {
          code_id?: string;
          created_at?: string;
          id?: never;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'code_redemptions_code_id_fkey';
            columns: ['code_id'];
            isOneToOne: false;
            referencedRelation: 'codes';
            referencedColumns: ['id'];
          },
        ];
      };
      codes: {
        Row: {
          code: string;
          created_at: string;
          credits: number;
          expires_at: string | null;
          id: string;
          is_active: boolean;
          max_per_user: number;
          max_redemptions: number | null;
          note: string | null;
          redemption_count: number;
          source_tag: string | null;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          credits?: number;
          expires_at?: string | null;
          id?: string;
          is_active?: boolean;
          max_per_user?: number;
          max_redemptions?: number | null;
          note?: string | null;
          redemption_count?: number;
          source_tag?: string | null;
        };
        Update: {
          code?: string;
          created_at?: string;
          credits?: number;
          expires_at?: string | null;
          id?: string;
          is_active?: boolean;
          max_per_user?: number;
          max_redemptions?: number | null;
          note?: string | null;
          redemption_count?: number;
          source_tag?: string | null;
        };
        Relationships: [];
      };
      credit_balances: {
        Row: {
          pack_credits: number;
          sub_credits: number;
          total: number | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          pack_credits?: number;
          sub_credits?: number;
          total?: never;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          pack_credits?: number;
          sub_credits?: number;
          total?: never;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      credit_ledger: {
        Row: {
          amount: number | null;
          code_id: string | null;
          created_at: string;
          effect_id: string | null;
          generation_id: string | null;
          id: number;
          idempotency_key: string | null;
          metadata: NonNullable<Json>;
          pack_after: number;
          pack_delta: number;
          reason: Database['public']['Enums']['credit_reason'];
          sub_after: number;
          sub_delta: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount?: never;
          code_id?: string | null;
          created_at?: string;
          effect_id?: string | null;
          generation_id?: string | null;
          id?: never;
          idempotency_key?: string | null;
          metadata?: NonNullable<Json>;
          pack_after: number;
          pack_delta?: number;
          reason: Database['public']['Enums']['credit_reason'];
          sub_after: number;
          sub_delta?: number;
          user_id: string;
        };
        Update: {
          amount?: never;
          code_id?: string | null;
          created_at?: string;
          effect_id?: string | null;
          generation_id?: string | null;
          id?: never;
          idempotency_key?: string | null;
          metadata?: NonNullable<Json>;
          pack_after?: number;
          pack_delta?: number;
          reason?: Database['public']['Enums']['credit_reason'];
          sub_after?: number;
          sub_delta?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'credit_ledger_code_id_fkey';
            columns: ['code_id'];
            isOneToOne: false;
            referencedRelation: 'codes';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'credit_ledger_effect_id_fkey';
            columns: ['effect_id'];
            isOneToOne: false;
            referencedRelation: 'effects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'credit_ledger_generation_id_fkey';
            columns: ['generation_id'];
            isOneToOne: false;
            referencedRelation: 'generations';
            referencedColumns: ['id'];
          },
        ];
      };
      effect_secrets: {
        Row: {
          effect_id: string;
          helpers: string[];
          model: string;
          params: NonNullable<Json>;
          prompt: string;
          prompt_no_sky: string | null;
          step: string | null;
          step_params: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          effect_id: string;
          helpers?: string[];
          model: string;
          params?: NonNullable<Json>;
          prompt: string;
          prompt_no_sky?: string | null;
          step?: string | null;
          step_params?: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          effect_id?: string;
          helpers?: string[];
          model?: string;
          params?: NonNullable<Json>;
          prompt?: string;
          prompt_no_sky?: string | null;
          step?: string | null;
          step_params?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'effect_secrets_effect_id_fkey';
            columns: ['effect_id'];
            isOneToOne: true;
            referencedRelation: 'effects';
            referencedColumns: ['id'];
          },
        ];
      };
      effects: {
        Row: {
          after_path: string | null;
          before_path: string | null;
          cost: number;
          cover_path: string | null;
          created_at: string;
          description: NonNullable<Json>;
          est_seconds: number;
          id: string;
          is_active: boolean;
          is_featured: boolean;
          name: NonNullable<Json>;
          published_at: string;
          series: Json | null;
          slug: string;
          sort_order: number;
          tagline: NonNullable<Json>;
          tip: Json | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          after_path?: string | null;
          before_path?: string | null;
          cost?: number;
          cover_path?: string | null;
          created_at?: string;
          description: NonNullable<Json>;
          est_seconds?: number;
          id?: string;
          is_active?: boolean;
          is_featured?: boolean;
          name: NonNullable<Json>;
          published_at?: string;
          series?: Json | null;
          slug: string;
          sort_order?: number;
          tagline: NonNullable<Json>;
          tip?: Json | null;
          updated_at?: string;
        };
        Update: {
          after_path?: string | null;
          before_path?: string | null;
          cost?: number;
          cover_path?: string | null;
          created_at?: string;
          description?: NonNullable<Json>;
          est_seconds?: number;
          id?: string;
          is_active?: boolean;
          is_featured?: boolean;
          name?: NonNullable<Json>;
          published_at?: string;
          series?: Json | null;
          slug?: string;
          sort_order?: number;
          tagline?: NonNullable<Json>;
          tip?: Json | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      generation_errors: {
        Row: {
          attempt: number;
          code: string;
          created_at: string;
          effect_id: string | null;
          generation_id: string | null;
          id: number;
          message: string | null;
          provider_request_id: string | null;
          step: string;
        };
        ComputedFields: never;
        Insert: {
          attempt?: number;
          code: string;
          created_at?: string;
          effect_id?: string | null;
          generation_id?: string | null;
          id?: never;
          message?: string | null;
          provider_request_id?: string | null;
          step: string;
        };
        Update: {
          attempt?: number;
          code?: string;
          created_at?: string;
          effect_id?: string | null;
          generation_id?: string | null;
          id?: never;
          message?: string | null;
          provider_request_id?: string | null;
          step?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'generation_errors_effect_id_fkey';
            columns: ['effect_id'];
            isOneToOne: false;
            referencedRelation: 'effects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'generation_errors_generation_id_fkey';
            columns: ['generation_id'];
            isOneToOne: false;
            referencedRelation: 'generations';
            referencedColumns: ['id'];
          },
        ];
      };
      generation_steps: {
        Row: {
          attempt: number;
          created_at: string;
          finished_at: string | null;
          generation_id: string;
          output: Json | null;
          provider_request_id: string | null;
          status: string;
          step: string;
          token: string;
        };
        ComputedFields: never;
        Insert: {
          attempt?: number;
          created_at?: string;
          finished_at?: string | null;
          generation_id: string;
          output?: Json | null;
          provider_request_id?: string | null;
          status?: string;
          step: string;
          token?: string;
        };
        Update: {
          attempt?: number;
          created_at?: string;
          finished_at?: string | null;
          generation_id?: string;
          output?: Json | null;
          provider_request_id?: string | null;
          status?: string;
          step?: string;
          token?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'generation_steps_generation_id_fkey';
            columns: ['generation_id'];
            isOneToOne: false;
            referencedRelation: 'generations';
            referencedColumns: ['id'];
          },
        ];
      };
      generations: {
        Row: {
          adjustments: NonNullable<Json>;
          charged_pack: number;
          charged_sub: number;
          completed_at: string | null;
          cost: number;
          created_at: string;
          effect_id: string;
          effect_strength: number;
          error_code: string | null;
          id: string;
          input_path: string;
          model: string | null;
          output_path: string | null;
          provider_request_id: string | null;
          refunded_at: string | null;
          status: Database['public']['Enums']['generation_status'];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          adjustments?: NonNullable<Json>;
          charged_pack?: number;
          charged_sub?: number;
          completed_at?: string | null;
          cost: number;
          created_at?: string;
          effect_id: string;
          effect_strength?: number;
          error_code?: string | null;
          id?: string;
          input_path: string;
          model?: string | null;
          output_path?: string | null;
          provider_request_id?: string | null;
          refunded_at?: string | null;
          status?: Database['public']['Enums']['generation_status'];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          adjustments?: NonNullable<Json>;
          charged_pack?: number;
          charged_sub?: number;
          completed_at?: string | null;
          cost?: number;
          created_at?: string;
          effect_id?: string;
          effect_strength?: number;
          error_code?: string | null;
          id?: string;
          input_path?: string;
          model?: string | null;
          output_path?: string | null;
          provider_request_id?: string | null;
          refunded_at?: string | null;
          status?: Database['public']['Enums']['generation_status'];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'generations_effect_id_fkey';
            columns: ['effect_id'];
            isOneToOne: false;
            referencedRelation: 'effects';
            referencedColumns: ['id'];
          },
        ];
      };
      helper_models: {
        Row: {
          key: string;
          model: string;
          params: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          key: string;
          model: string;
          params?: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          key?: string;
          model?: string;
          params?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          ai_consent_at: string | null;
          ai_consent_version: number | null;
          attribution_code_id: string | null;
          created_at: string;
          id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ai_consent_at?: string | null;
          ai_consent_version?: number | null;
          attribution_code_id?: string | null;
          created_at?: string;
          id: string;
          updated_at?: string;
        };
        Update: {
          ai_consent_at?: string | null;
          ai_consent_version?: number | null;
          attribution_code_id?: string | null;
          created_at?: string;
          id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_attribution_code_id_fkey';
            columns: ['attribution_code_id'];
            isOneToOne: false;
            referencedRelation: 'codes';
            referencedColumns: ['id'];
          },
        ];
      };
      reports: {
        Row: {
          created_at: string;
          effect_id: string | null;
          generation_id: string | null;
          id: number;
          reason: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          effect_id?: string | null;
          generation_id?: string | null;
          id?: never;
          reason: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          effect_id?: string | null;
          generation_id?: string | null;
          id?: never;
          reason?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'reports_effect_id_fkey';
            columns: ['effect_id'];
            isOneToOne: false;
            referencedRelation: 'effects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reports_generation_id_fkey';
            columns: ['generation_id'];
            isOneToOne: false;
            referencedRelation: 'generations';
            referencedColumns: ['id'];
          },
        ];
      };
      saved_effects: {
        Row: {
          created_at: string;
          effect_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          effect_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          effect_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'saved_effects_effect_id_fkey';
            columns: ['effect_id'];
            isOneToOne: false;
            referencedRelation: 'effects';
            referencedColumns: ['id'];
          },
        ];
      };
      server_settings: {
        Row: {
          daily_generation_limit: number | null;
          id: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          daily_generation_limit?: number | null;
          id?: boolean;
          updated_at?: string;
        };
        Update: {
          daily_generation_limit?: number | null;
          id?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      apply_credits: {
        Args: {
          p_code_id?: string;
          p_effect_id?: string;
          p_generation_id?: string;
          p_idempotency_key?: string;
          p_metadata?: Json;
          p_pack_delta?: number;
          p_reason: Database['public']['Enums']['credit_reason'];
          p_sub_delta?: number;
          p_user_id: string;
        };
        Returns: {
          amount: number | null;
          code_id: string | null;
          created_at: string;
          effect_id: string | null;
          generation_id: string | null;
          id: number;
          idempotency_key: string | null;
          metadata: NonNullable<Json>;
          pack_after: number;
          pack_delta: number;
          reason: Database['public']['Enums']['credit_reason'];
          sub_after: number;
          sub_delta: number;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'credit_ledger';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      complete_generation: {
        Args: { p_generation_id: string; p_output_path: string };
        Returns: {
          adjustments: NonNullable<Json>;
          charged_pack: number;
          charged_sub: number;
          completed_at: string | null;
          cost: number;
          created_at: string;
          effect_id: string;
          effect_strength: number;
          error_code: string | null;
          id: string;
          input_path: string;
          model: string | null;
          output_path: string | null;
          provider_request_id: string | null;
          refunded_at: string | null;
          status: Database['public']['Enums']['generation_status'];
          updated_at: string;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'generations';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      effect_weekly_uses: {
        Args: Record<PropertyKey, never>;
        Returns: {
          effect_id: string;
          uses: number;
        }[];
      };
      fail_generation: {
        Args: { p_error_code: string; p_generation_id: string };
        Returns: {
          adjustments: NonNullable<Json>;
          charged_pack: number;
          charged_sub: number;
          completed_at: string | null;
          cost: number;
          created_at: string;
          effect_id: string;
          effect_strength: number;
          error_code: string | null;
          id: string;
          input_path: string;
          model: string | null;
          output_path: string | null;
          provider_request_id: string | null;
          refunded_at: string | null;
          status: Database['public']['Enums']['generation_status'];
          updated_at: string;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'generations';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      give_ai_consent: { Args: { p_version: number }; Returns: string };
      grant_pack_credits: {
        Args: { p_amount: number; p_idempotency_key: string; p_metadata?: Json; p_user_id: string };
        Returns: {
          amount: number | null;
          code_id: string | null;
          created_at: string;
          effect_id: string | null;
          generation_id: string | null;
          id: number;
          idempotency_key: string | null;
          metadata: NonNullable<Json>;
          pack_after: number;
          pack_delta: number;
          reason: Database['public']['Enums']['credit_reason'];
          sub_after: number;
          sub_delta: number;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'credit_ledger';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      mark_generation_processing: {
        Args: { p_generation_id: string; p_model: string; p_provider_request_id: string };
        Returns: {
          adjustments: NonNullable<Json>;
          charged_pack: number;
          charged_sub: number;
          completed_at: string | null;
          cost: number;
          created_at: string;
          effect_id: string;
          effect_strength: number;
          error_code: string | null;
          id: string;
          input_path: string;
          model: string | null;
          output_path: string | null;
          provider_request_id: string | null;
          refunded_at: string | null;
          status: Database['public']['Enums']['generation_status'];
          updated_at: string;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'generations';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      redeem_code: { Args: { p_code: string }; Returns: Json };
      report_generation: {
        Args: { p_generation_id: string; p_reason: string };
        Returns: undefined;
      };
      set_subscription_credits: {
        Args: { p_amount: number; p_idempotency_key: string; p_metadata?: Json; p_user_id: string };
        Returns: {
          pack_credits: number;
          sub_credits: number;
          total: number | null;
          updated_at: string;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'credit_balances';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      start_generation: {
        Args: { p_effect_id: string; p_input_path: string; p_user_id: string };
        Returns: {
          adjustments: NonNullable<Json>;
          charged_pack: number;
          charged_sub: number;
          completed_at: string | null;
          cost: number;
          created_at: string;
          effect_id: string;
          effect_strength: number;
          error_code: string | null;
          id: string;
          input_path: string;
          model: string | null;
          output_path: string | null;
          provider_request_id: string | null;
          refunded_at: string | null;
          status: Database['public']['Enums']['generation_status'];
          updated_at: string;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'generations';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      withdraw_ai_consent: { Args: Record<PropertyKey, never>; Returns: undefined };
    };
    Enums: {
      credit_reason:
        | 'pack_purchase'
        | 'subscription_grant'
        | 'subscription_expire'
        | 'generation_charge'
        | 'generation_refund'
        | 'code_redeem'
        | 'store_refund'
        | 'admin_adjust';
      generation_status: 'pending' | 'processing' | 'succeeded' | 'failed';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      credit_reason: [
        'pack_purchase',
        'subscription_grant',
        'subscription_expire',
        'generation_charge',
        'generation_refund',
        'code_redeem',
        'store_refund',
        'admin_adjust',
      ],
      generation_status: ['pending', 'processing', 'succeeded', 'failed'],
    },
  },
} as const;
