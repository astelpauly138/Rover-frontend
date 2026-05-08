/**
 * Supabase database types. Mirror of `supabase/schema.sql`.
 * Regenerate with `npx supabase gen types typescript` once CLI is installed,
 * or update by hand when the schema changes.
 */

import type { TechSpec, ProductLifecycle } from './index';

export type Plan = 'free' | 'premium';
export type Role = 'user' | 'admin';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Views: Record<string, never>;
    Functions: {
      increment_chat_usage: {
        Args: {
          p_user_id: string;
          p_prompt_tokens: number;
          p_completion_tokens: number;
        };
        Returns: void;
      };
      is_admin_email: {
        Args: { email: string };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
    Tables: {
      vendors: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          accent_color: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          name: string;
          description?: string | null;
          accent_color?: string | null;
        };
        Update: Partial<Database['public']['Tables']['vendors']['Insert']>;
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          icon: string | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id: string;
          name: string;
          description?: string | null;
          icon?: string | null;
          sort_order?: number;
        };
        Update: Partial<Database['public']['Tables']['categories']['Insert']>;
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          name: string;
          part_number: string;
          vendor_id: string;
          category_id: string;
          description: string | null;
          specs: TechSpec[];
          in_stock: boolean;
          tags: string[];
          price: number | null;
          price_currency: 'USD' | 'EUR' | 'AED' | null;
          lifecycle: ProductLifecycle;
          created_at: string;
        };
        Insert: {
          id: string;
          name: string;
          part_number: string;
          vendor_id: string;
          category_id: string;
          description?: string | null;
          specs?: TechSpec[];
          in_stock?: boolean;
          tags?: string[];
          price?: number | null;
          price_currency?: 'USD' | 'EUR' | 'AED' | null;
          lifecycle: ProductLifecycle;
        };
        Update: Partial<Database['public']['Tables']['products']['Insert']>;
        Relationships: [];
      };
      news: {
        Row: {
          id: string;
          title: string;
          date: string;
          summary: string | null;
          source: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          date: string;
          summary?: string | null;
          source?: string | null;
        };
        Update: Partial<Database['public']['Tables']['news']['Insert']>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          company: string | null;
          phone: string | null;
          role: Role;
          plan: Plan;
          plan_started: string | null;
          plan_expires_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          company?: string | null;
          phone?: string | null;
          role?: Role;
          plan?: Plan;
          plan_started?: string | null;
          plan_expires_at?: string | null;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
        Relationships: [];
      };
      chat_usage: {
        Row: {
          user_id: string;
          date: string;
          prompt_tokens: number;
          completion_tokens: number;
          message_count: number;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          date?: string;
          prompt_tokens?: number;
          completion_tokens?: number;
          message_count?: number;
        };
        Update: Partial<Database['public']['Tables']['chat_usage']['Insert']>;
        Relationships: [];
      };
      chat_messages: {
        Row: {
          id: number;
          user_id: string;
          session_id: string;
          role: 'user' | 'assistant';
          content: string;
          created_at: string;
        };
        Insert: {
          id?: number;
          user_id: string;
          session_id: string;
          role: 'user' | 'assistant';
          content: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['chat_messages']['Insert']>;
        Relationships: [];
      };
      bom_items: {
        Row: {
          id: string;
          user_id: string;
          original_part_number: string;
          original_name: string;
          manufacturer: string | null;
          quantity: number;
          lifecycle: ProductLifecycle;
          recommended_part_number: string | null;
          recommended_name: string | null;
          recommended_product_id: string | null;
          old_physical: Json | null;
          new_physical: Json | null;
          old_wiring: Json | null;
          new_wiring: Json | null;
          roi: Json | null;
          engineer_note: string | null;
          confidence: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          original_part_number: string;
          original_name: string;
          manufacturer?: string | null;
          quantity?: number;
          lifecycle: ProductLifecycle;
          recommended_part_number?: string | null;
          recommended_name?: string | null;
          recommended_product_id?: string | null;
          old_physical?: Json | null;
          new_physical?: Json | null;
          old_wiring?: Json | null;
          new_wiring?: Json | null;
          roi?: Json | null;
          engineer_note?: string | null;
          confidence?: number;
        };
        Update: Partial<Database['public']['Tables']['bom_items']['Insert']>;
        Relationships: [];
      };
    };
  };
}
