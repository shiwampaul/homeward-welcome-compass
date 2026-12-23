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
      clubs: {
        Row: {
          closing_time: string | null
          country_communities_served: string[]
          days_open: string[]
          description: string | null
          entry_fee: number | null
          listing_id: string
          opening_time: string | null
          photos: string[]
          visitor_demographics: Json | null
        }
        ComputedFields: never
        Insert: {
          closing_time?: string | null
          country_communities_served?: string[]
          days_open?: string[]
          description?: string | null
          entry_fee?: number | null
          listing_id: string
          opening_time?: string | null
          photos?: string[]
          visitor_demographics?: Json | null
        }
        Update: {
          closing_time?: string | null
          country_communities_served?: string[]
          days_open?: string[]
          description?: string | null
          entry_fee?: number | null
          listing_id?: string
          opening_time?: string | null
          photos?: string[]
          visitor_demographics?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "clubs_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: true
            referencedRelation: "provider_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      countries: {
        Row: {
          code: string
          currency_code: string
          demonym: string
          id: string
          language_code: string
          language_name: string
          lat: number | null
          lng: number | null
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          currency_code: string
          demonym: string
          id?: string
          language_code: string
          language_name: string
          lat?: number | null
          lng?: number | null
          name: string
        }
        Update: {
          code?: string
          currency_code?: string
          demonym?: string
          id?: string
          language_code?: string
          language_name?: string
          lat?: number | null
          lng?: number | null
          name?: string
        }
        Relationships: []
      }
      country_benefits: {
        Row: {
          applicable_user_type: string
          application_process: string | null
          country_id: string
          created_at: string
          description: string
          eligibility: string | null
          id: string
          last_verified_at: string | null
          official_source_url: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applicable_user_type?: string
          application_process?: string | null
          country_id: string
          created_at?: string
          description: string
          eligibility?: string | null
          id?: string
          last_verified_at?: string | null
          official_source_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          applicable_user_type?: string
          application_process?: string | null
          country_id?: string
          created_at?: string
          description?: string
          eligibility?: string | null
          id?: string
          last_verified_at?: string | null
          official_source_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "country_benefits_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      country_contacts: {
        Row: {
          country_id: string
          created_at: string
          details: string | null
          home_country_id: string | null
          id: string
          kind: string
          last_verified_at: string | null
          phone: string | null
          title: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          country_id: string
          created_at?: string
          details?: string | null
          home_country_id?: string | null
          id?: string
          kind: string
          last_verified_at?: string | null
          phone?: string | null
          title: string
          url?: string | null
        }
        Update: {
          country_id?: string
          created_at?: string
          details?: string | null
          home_country_id?: string | null
          id?: string
          kind?: string
          last_verified_at?: string | null
          phone?: string | null
          title?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "country_contacts_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "country_contacts_home_country_id_fkey"
            columns: ["home_country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      country_rules: {
        Row: {
          applicable_user_type: string
          category: string
          country_id: string
          created_at: string
          description: string
          id: string
          is_official: boolean
          last_verified_at: string | null
          mandatory_or_prohibited: string
          official_source_url: string | null
          possible_consequences: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applicable_user_type?: string
          category: string
          country_id: string
          created_at?: string
          description: string
          id?: string
          is_official?: boolean
          last_verified_at?: string | null
          mandatory_or_prohibited: string
          official_source_url?: string | null
          possible_consequences?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          applicable_user_type?: string
          category?: string
          country_id?: string
          created_at?: string
          description?: string
          id?: string
          is_official?: boolean
          last_verified_at?: string | null
          mandatory_or_prohibited?: string
          official_source_url?: string | null
          possible_consequences?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "country_rules_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      currency_exchanges: {
        Row: {
          closing_time: string | null
          currencies_supported: string[]
          description: string | null
          exchange_rates: Json | null
          listing_id: string
          opening_time: string | null
          photos: string[]
          service_fee: number | null
        }
        ComputedFields: never
        Insert: {
          closing_time?: string | null
          currencies_supported?: string[]
          description?: string | null
          exchange_rates?: Json | null
          listing_id: string
          opening_time?: string | null
          photos?: string[]
          service_fee?: number | null
        }
        Update: {
          closing_time?: string | null
          currencies_supported?: string[]
          description?: string | null
          exchange_rates?: Json | null
          listing_id?: string
          opening_time?: string | null
          photos?: string[]
          service_fee?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "currency_exchanges_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: true
            referencedRelation: "provider_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_lessons: {
        Row: {
          created_at: string
          destination_language: string
          id: string
          lesson_category: string
          lesson_day: number
          lesson_title: string
          phrases: NonNullable<Json>
          source_language: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destination_language: string
          id?: string
          lesson_category: string
          lesson_day: number
          lesson_title: string
          phrases: NonNullable<Json>
          source_language: string
        }
        Update: {
          created_at?: string
          destination_language?: string
          id?: string
          lesson_category?: string
          lesson_day?: number
          lesson_title?: string
          phrases?: NonNullable<Json>
          source_language?: string
        }
        Relationships: []
      }
      provider_listings: {
        Row: {
          address: string
          city: string
          country_id: string
          created_at: string
          email: string | null
          google_place_id: string | null
          house_number: string | null
          id: string
          is_active: boolean
          latitude: number
          longitude: number
          mobile_number: string | null
          owner_id: string | null
          owner_name: string | null
          possible_duplicate: boolean
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          service_name: string
          service_type: string
          updated_at: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          address: string
          city: string
          country_id: string
          created_at?: string
          email?: string | null
          google_place_id?: string | null
          house_number?: string | null
          id?: string
          is_active?: boolean
          latitude: number
          longitude: number
          mobile_number?: string | null
          owner_id?: string | null
          owner_name?: string | null
          possible_duplicate?: boolean
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_name: string
          service_type: string
          updated_at?: string
          verification_status?: string
        }
        Update: {
          address?: string
          city?: string
          country_id?: string
          created_at?: string
          email?: string | null
          google_place_id?: string | null
          house_number?: string | null
          id?: string
          is_active?: boolean
          latitude?: number
          longitude?: number
          mobile_number?: string | null
          owner_id?: string | null
          owner_name?: string | null
          possible_duplicate?: boolean
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_name?: string
          service_type?: string
          updated_at?: string
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_listings_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_listings_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          listing_id: string
          reason: string
          reporter_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          listing_id: string
          reason: string
          reporter_id: string
          status?: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          listing_id?: string
          reason?: string
          reporter_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "provider_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          closing_time: string | null
          communities_served: string[]
          cuisine_country: string | null
          description: string | null
          food_categories: string[]
          halal_available: boolean
          listing_id: string
          menu: Json | null
          opening_time: string | null
          other_dietary_options: string[]
          photos: string[]
          price_range_max: number | null
          price_range_min: number | null
          vegetarian_available: boolean
        }
        ComputedFields: never
        Insert: {
          closing_time?: string | null
          communities_served?: string[]
          cuisine_country?: string | null
          description?: string | null
          food_categories?: string[]
          halal_available?: boolean
          listing_id: string
          menu?: Json | null
          opening_time?: string | null
          other_dietary_options?: string[]
          photos?: string[]
          price_range_max?: number | null
          price_range_min?: number | null
          vegetarian_available?: boolean
        }
        Update: {
          closing_time?: string | null
          communities_served?: string[]
          cuisine_country?: string | null
          description?: string | null
          food_categories?: string[]
          halal_available?: boolean
          listing_id?: string
          menu?: Json | null
          opening_time?: string | null
          other_dietary_options?: string[]
          photos?: string[]
          price_range_max?: number | null
          price_range_min?: number | null
          vegetarian_available?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "restaurants_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: true
            referencedRelation: "provider_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      rooms: {
        Row: {
          available_from: string | null
          available_rooms: number
          country_communities_accepted: string[]
          currency_code: string
          description: string | null
          facilities: string[]
          listing_id: string
          monthly_rent: number
          photos: string[]
          room_type: string
          security_deposit: number | null
          total_residents: number | null
        }
        ComputedFields: never
        Insert: {
          available_from?: string | null
          available_rooms?: number
          country_communities_accepted?: string[]
          currency_code?: string
          description?: string | null
          facilities?: string[]
          listing_id: string
          monthly_rent: number
          photos?: string[]
          room_type: string
          security_deposit?: number | null
          total_residents?: number | null
        }
        Update: {
          available_from?: string | null
          available_rooms?: number
          country_communities_accepted?: string[]
          currency_code?: string
          description?: string | null
          facilities?: string[]
          listing_id?: string
          monthly_rent?: number
          photos?: string[]
          room_type?: string
          security_deposit?: number | null
          total_residents?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "rooms_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: true
            referencedRelation: "provider_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_listings: {
        Row: {
          created_at: string
          listing_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          listing_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_listings_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "provider_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_listings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_languages: {
        Row: {
          language: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          language: string
          user_id: string
        }
        Update: {
          language?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_languages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_progress: {
        Row: {
          completed_at: string
          completion_status: string
          id: string
          lesson_id: string
          score: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          completion_status?: string
          id?: string
          lesson_id: string
          score?: number | null
          user_id: string
        }
        Update: {
          completed_at?: string
          completion_status?: string
          id?: string
          lesson_id?: string
          score?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "learning_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      users: {
        Row: {
          auth_user_id: string | null
          company_name: string | null
          created_at: string
          current_city: string
          destination_country_id: string
          email: string
          full_name: string
          home_country_id: string
          id: string
          mobile_number: string
          mobile_verified: boolean
          preferred_language: string
          profile_picture: string | null
          university_name: string | null
          university_workplace_lat: number | null
          university_workplace_lng: number | null
          updated_at: string
          user_type: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          company_name?: string | null
          created_at?: string
          current_city: string
          destination_country_id: string
          email?: string
          full_name: string
          home_country_id: string
          id?: string
          mobile_number: string
          mobile_verified?: boolean
          preferred_language?: string
          profile_picture?: string | null
          university_name?: string | null
          university_workplace_lat?: number | null
          university_workplace_lng?: number | null
          updated_at?: string
          user_type: string
        }
        Update: {
          auth_user_id?: string | null
          company_name?: string | null
          created_at?: string
          current_city?: string
          destination_country_id?: string
          email?: string
          full_name?: string
          home_country_id?: string
          id?: string
          mobile_number?: string
          mobile_verified?: boolean
          preferred_language?: string
          profile_picture?: string | null
          university_name?: string | null
          university_workplace_lat?: number | null
          university_workplace_lng?: number | null
          updated_at?: string
          user_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "users_destination_country_id_fkey"
            columns: ["destination_country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "users_home_country_id_fkey"
            columns: ["home_country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_logs: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          remarks: string | null
          reviewer_id: string | null
          verification_method: string
          verification_result: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          remarks?: string | null
          reviewer_id?: string | null
          verification_method: string
          verification_result: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          remarks?: string | null
          reviewer_id?: string | null
          verification_method?: string
          verification_result?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_logs_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "provider_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      visa_records: {
        Row: {
          created_at: string
          expiry_date: string
          id: string
          renew_by: string | null
          updated_at: string
          user_id: string
          visa_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expiry_date: string
          id?: string
          renew_by?: string | null
          updated_at?: string
          user_id: string
          visa_type: string
        }
        Update: {
          created_at?: string
          expiry_date?: string
          id?: string
          renew_by?: string | null
          updated_at?: string
          user_id?: string
          visa_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "visa_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_legacy_profile: {
        Args: { _auth_user_id: string; _email: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_listing_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
