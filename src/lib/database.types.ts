export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      access_tokens: {
        Row: {
          created_at: string;
          id: string;
          last_used_at: string | null;
          name: string;
          revoked_at: string | null;
          token_prefix: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          last_used_at?: string | null;
          name: string;
          revoked_at?: string | null;
          token_prefix: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          last_used_at?: string | null;
          name?: string;
          revoked_at?: string | null;
          token_prefix?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      keeps: {
        Row: {
          created_at: string;
          session_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          session_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          session_id?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          content: string;
          created_at: string;
          id: string;
          model: string | null;
          role: string;
          seq: number;
          session_id: string;
          user_id: string;
        };
        Insert: {
          content: string;
          created_at?: string;
          id?: string;
          model?: string | null;
          role: string;
          seq: number;
          session_id: string;
          user_id: string;
        };
        Update: {
          content?: string;
          created_at?: string;
          id?: string;
          model?: string | null;
          role?: string;
          seq?: number;
          session_id?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          bio: string;
          created_at: string;
          display_name: string;
          headline: string;
          id: string;
          organization: string;
          preferred_client: string;
          preferred_model: string;
          locale: string;
          updated_at: string;
        };
        Insert: {
          bio?: string;
          created_at?: string;
          display_name?: string;
          headline?: string;
          id: string;
          organization?: string;
          preferred_client?: string;
          preferred_model?: string;
          locale?: string;
          updated_at?: string;
        };
        Update: {
          bio?: string;
          created_at?: string;
          display_name?: string;
          headline?: string;
          id?: string;
          organization?: string;
          preferred_client?: string;
          preferred_model?: string;
          locale?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      sessions: {
        Row: {
          created_at: string;
          id: string;
          parent_id: string | null;
          slug: string;
          source_model: string | null;
          source_platform: string;
          status: string;
          summary: string | null;
          title: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          parent_id?: string | null;
          slug: string;
          source_model?: string | null;
          source_platform?: string;
          status?: string;
          summary?: string | null;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          parent_id?: string | null;
          slug?: string;
          source_model?: string | null;
          source_platform?: string;
          status?: string;
          summary?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      messages_decrypted: {
        Row: {
          content: string | null;
          created_at: string | null;
          id: string | null;
          model: string | null;
          role: string | null;
          seq: number | null;
          session_id: string | null;
          user_id: string | null;
        };
        Relationships: [];
      };
      session_list: {
        Row: {
          created_at: string | null;
          id: string | null;
          kept: boolean | null;
          message_count: number | null;
          parent_id: string | null;
          slug: string | null;
          source_model: string | null;
          source_platform: string | null;
          status: string | null;
          summary: string | null;
          title: string | null;
          updated_at: string | null;
          user_id: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      create_access_token: { Args: { p_name: string }; Returns: Json };
      decrypt_message_content: { Args: { p_content: string; p_user_id: string }; Returns: string };
      revoke_access_token: { Args: { p_id: string }; Returns: undefined };
      session_share_secret: { Args: { p_id: string }; Returns: string };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type SessionRow = Database["public"]["Tables"]["sessions"]["Row"];
export type MessageRow = Database["public"]["Tables"]["messages"]["Row"];
export type SessionListRow = Database["public"]["Views"]["session_list"]["Row"];
export type AccessTokenRow = Database["public"]["Tables"]["access_tokens"]["Row"];
export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
