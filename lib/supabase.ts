import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      lists: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string | null;
          position: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string | null;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      cards: {
        Row: {
          id: string;
          list_id: string | null;
          user_id: string;
          url: string | null;
          type: string;
          platform: string | null;
          title: string;
          description: string | null;
          thumbnail_url: string | null;
          embed_url: string | null;
          ai_generated_title: boolean;
          image_url: string | null;
          gradient_seed: string | null;
          metadata: Record<string, any>;
          position: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          list_id?: string | null;
          user_id: string;
          url?: string | null;
          type: string;
          platform?: string | null;
          title: string;
          description?: string | null;
          thumbnail_url?: string | null;
          embed_url?: string | null;
          ai_generated_title?: boolean;
          image_url?: string | null;
          gradient_seed?: string | null;
          metadata?: Record<string, any>;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          list_id?: string | null;
          user_id?: string;
          url?: string | null;
          type?: string;
          platform?: string | null;
          title?: string;
          description?: string | null;
          thumbnail_url?: string | null;
          embed_url?: string | null;
          ai_generated_title?: boolean;
          image_url?: string | null;
          gradient_seed?: string | null;
          metadata?: Record<string, any>;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      scrape_cache: {
        Row: {
          id: string;
          url: string;
          og_title: string | null;
          og_description: string | null;
          og_image: string | null;
          og_type: string | null;
          og_video: string | null;
          platform: string | null;
          metadata: Record<string, any>;
          created_at: string;
        };
        Insert: {
          id?: string;
          url: string;
          og_title?: string | null;
          og_description?: string | null;
          og_image?: string | null;
          og_type?: string | null;
          og_video?: string | null;
          platform?: string | null;
          metadata?: Record<string, any>;
          created_at?: string;
        };
        Update: {
          id?: string;
          url?: string;
          og_title?: string | null;
          og_description?: string | null;
          og_image?: string | null;
          og_type?: string | null;
          og_video?: string | null;
          platform?: string | null;
          metadata?: Record<string, any>;
          created_at?: string;
        };
      };
    };
  };
};
