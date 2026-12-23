// Supabase database types.
// Generated from the live schema (Supabase generate_typescript_types). Do not edit by hand;
// regenerate when the schema changes. (Repeated service_requests row shape is factored out.)

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

type ServiceRequestRow = {
  accepted_at: string | null
  address: string | null
  animal_id: number | null
  cancel_reason: string | null
  cancelled_by: string | null
  closed_at: string | null
  completed_at: string | null
  created_at: string
  description: string | null
  dispute_reason: string | null
  disputed_at: string | null
  en_route_at: string | null
  farmer_id: string
  farmer_paid_at: string | null
  fee_npr: number
  id: string
  latitude: number
  longitude: number
  matching_since: string
  medicine_cost_npr: number | null
  photo_urls: string[]
  preferred_technician_id: string | null
  preferred_until: string | null
  rated_at: string | null
  rating: number | null
  rating_comment: string | null
  scheduled_for: string | null
  service_code: string
  started_at: string | null
  status: string
  technician_id: string | null
  technician_paid_at: string | null
  updated_at: string
  urgency: string
  visit_notes: string | null
  visit_photo_urls: string[]
}

type ServiceRequestSingle = {
  Returns: ServiceRequestRow
  SetofOptions: {
    from: "*"
    to: "service_requests"
    isOneToOne: true
    isSetofReturn: false
  }
}

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.12"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          appointment_date: string | null
          appointment_time: string | null
          clinic_id: string | null
          end_time: string | null
          id: string
          notes: string | null
          owner_id: string | null
          pet_id: number | null
          reason: string | null
          start_time: string | null
          status: string | null
          veterinarian_id: string | null
        }
        ComputedFields: never
        Insert: {
          appointment_date?: string | null
          appointment_time?: string | null
          clinic_id?: string | null
          end_time?: string | null
          id?: string
          notes?: string | null
          owner_id?: string | null
          pet_id?: number | null
          reason?: string | null
          start_time?: string | null
          status?: string | null
          veterinarian_id?: string | null
        }
        Update: {
          appointment_date?: string | null
          appointment_time?: string | null
          clinic_id?: string | null
          end_time?: string | null
          id?: string
          notes?: string | null
          owner_id?: string | null
          pet_id?: number | null
          reason?: string | null
          start_time?: string | null
          status?: string | null
          veterinarian_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointments_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_veterinarian_id_fkey"
            columns: ["veterinarian_id"]
            isOneToOne: false
            referencedRelation: "veterinarians"
            referencedColumns: ["id"]
          },
        ]
      }
      clinics: {
        Row: {
          address: string | null
          city: string | null
          coordinates: Json | null
          created_at: string | null
          description: string | null
          email: string | null
          emergency_contact: string | null
          hours: Json | null
          id: string
          insurance_accepted: string[] | null
          latitude: number | null
          license_number: string | null
          longitude: number | null
          name: string
          payment_methods: string[] | null
          phone: string | null
          photos: string[] | null
          rating: number | null
          review_count: number | null
          services: string[] | null
          state: string | null
          updated_at: string | null
          website: string | null
          zip_code: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          coordinates?: Json | null
          created_at?: string | null
          description?: string | null
          email?: string | null
          emergency_contact?: string | null
          hours?: Json | null
          id?: string
          insurance_accepted?: string[] | null
          latitude?: number | null
          license_number?: string | null
          longitude?: number | null
          name: string
          payment_methods?: string[] | null
          phone?: string | null
          photos?: string[] | null
          rating?: number | null
          review_count?: number | null
          services?: string[] | null
          state?: string | null
          updated_at?: string | null
          website?: string | null
          zip_code?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          coordinates?: Json | null
          created_at?: string | null
          description?: string | null
          email?: string | null
          emergency_contact?: string | null
          hours?: Json | null
          id?: string
          insurance_accepted?: string[] | null
          latitude?: number | null
          license_number?: string | null
          longitude?: number | null
          name?: string
          payment_methods?: string[] | null
          phone?: string | null
          photos?: string[] | null
          rating?: number | null
          review_count?: number | null
          services?: string[] | null
          state?: string | null
          updated_at?: string | null
          website?: string | null
          zip_code?: string | null
        }
        Relationships: []
      }
      pets: {
        Row: {
          age: number | null
          breed: string | null
          created_at: string | null
          gender: string | null
          id: number
          medical_history: string[] | null
          name: string
          owner_id: string | null
          photo_url: string | null
          species: string | null
          updated_at: string | null
          weight: number | null
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          breed?: string | null
          created_at?: string | null
          gender?: string | null
          id?: number
          medical_history?: string[] | null
          name: string
          owner_id?: string | null
          photo_url?: string | null
          species?: string | null
          updated_at?: string | null
          weight?: number | null
        }
        Update: {
          age?: number | null
          breed?: string | null
          created_at?: string | null
          gender?: string | null
          id?: number
          medical_history?: string[] | null
          name?: string
          owner_id?: string | null
          photo_url?: string | null
          species?: string | null
          updated_at?: string | null
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pets_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_deactivated: boolean | null
          account_deactivated_at: string | null
          created_at: string | null
          email: string
          id: string
          name: string
          notification_appointment_reminders: boolean | null
          notification_email_enabled: boolean | null
          notification_marketing_emails: boolean | null
          notification_push_enabled: boolean | null
          phone: string | null
          photo_url: string | null
          privacy_data_sharing: boolean | null
          privacy_location_sharing: boolean | null
          privacy_profile_visible: boolean | null
          privacy_search_visible: boolean | null
          security_2fa_enabled: boolean | null
          security_biometric_enabled: boolean | null
          updated_at: string | null
          user_type: string
        }
        ComputedFields: never
        Insert: {
          account_deactivated?: boolean | null
          account_deactivated_at?: string | null
          created_at?: string | null
          email: string
          id: string
          name: string
          notification_appointment_reminders?: boolean | null
          notification_email_enabled?: boolean | null
          notification_marketing_emails?: boolean | null
          notification_push_enabled?: boolean | null
          phone?: string | null
          photo_url?: string | null
          privacy_data_sharing?: boolean | null
          privacy_location_sharing?: boolean | null
          privacy_profile_visible?: boolean | null
          privacy_search_visible?: boolean | null
          security_2fa_enabled?: boolean | null
          security_biometric_enabled?: boolean | null
          updated_at?: string | null
          user_type: string
        }
        Update: {
          account_deactivated?: boolean | null
          account_deactivated_at?: string | null
          created_at?: string | null
          email?: string
          id?: string
          name?: string
          notification_appointment_reminders?: boolean | null
          notification_email_enabled?: boolean | null
          notification_marketing_emails?: boolean | null
          notification_push_enabled?: boolean | null
          phone?: string | null
          photo_url?: string | null
          privacy_data_sharing?: boolean | null
          privacy_location_sharing?: boolean | null
          privacy_profile_visible?: boolean | null
          privacy_search_visible?: boolean | null
          security_2fa_enabled?: boolean | null
          security_biometric_enabled?: boolean | null
          updated_at?: string | null
          user_type?: string
        }
        Relationships: []
      }
      schedule_exceptions: {
        Row: {
          break_end_time: string | null
          break_start_time: string | null
          created_at: string | null
          end_time: string | null
          exception_date: string
          exception_type: string
          id: string
          notes: string | null
          slot_duration: number | null
          start_time: string | null
          veterinarian_id: string
        }
        ComputedFields: never
        Insert: {
          break_end_time?: string | null
          break_start_time?: string | null
          created_at?: string | null
          end_time?: string | null
          exception_date: string
          exception_type: string
          id?: string
          notes?: string | null
          slot_duration?: number | null
          start_time?: string | null
          veterinarian_id: string
        }
        Update: {
          break_end_time?: string | null
          break_start_time?: string | null
          created_at?: string | null
          end_time?: string | null
          exception_date?: string
          exception_type?: string
          id?: string
          notes?: string | null
          slot_duration?: number | null
          start_time?: string | null
          veterinarian_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_exceptions_veterinarian_id_fkey"
            columns: ["veterinarian_id"]
            isOneToOne: false
            referencedRelation: "veterinarians"
            referencedColumns: ["id"]
          },
        ]
      }
      security_activity_log: {
        Row: {
          activity_type: string | null
          created_at: string
          device_info: Json | null
          id: number
          ip_address: string | null
          metadata: Json | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          activity_type?: string | null
          created_at?: string
          device_info?: Json | null
          id?: number
          ip_address?: string | null
          metadata?: Json | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          activity_type?: string | null
          created_at?: string
          device_info?: Json | null
          id?: number
          ip_address?: string | null
          metadata?: Json | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "security_activity_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      service_request_declines: {
        Row: {
          declined_at: string
          reason: string | null
          request_id: string
          technician_id: string
        }
        ComputedFields: never
        Insert: {
          declined_at?: string
          reason?: string | null
          request_id: string
          technician_id: string
        }
        Update: {
          declined_at?: string
          reason?: string | null
          request_id?: string
          technician_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_request_declines_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_request_declines_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      service_requests: {
        Row: ServiceRequestRow & {
          request_search_radius_km: number | null
        }
        ComputedFields: "request_search_radius_km"
        Insert: {
          accepted_at?: string | null
          address?: string | null
          animal_id?: number | null
          cancel_reason?: string | null
          cancelled_by?: string | null
          closed_at?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          dispute_reason?: string | null
          disputed_at?: string | null
          en_route_at?: string | null
          farmer_id: string
          farmer_paid_at?: string | null
          fee_npr: number
          id?: string
          latitude: number
          longitude: number
          matching_since?: string
          medicine_cost_npr?: number | null
          photo_urls?: string[]
          preferred_technician_id?: string | null
          preferred_until?: string | null
          rated_at?: string | null
          rating?: number | null
          rating_comment?: string | null
          scheduled_for?: string | null
          service_code: string
          started_at?: string | null
          status?: string
          technician_id?: string | null
          technician_paid_at?: string | null
          updated_at?: string
          urgency: string
          visit_notes?: string | null
          visit_photo_urls?: string[]
        }
        Update: {
          accepted_at?: string | null
          address?: string | null
          animal_id?: number | null
          cancel_reason?: string | null
          cancelled_by?: string | null
          closed_at?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          dispute_reason?: string | null
          disputed_at?: string | null
          en_route_at?: string | null
          farmer_id?: string
          farmer_paid_at?: string | null
          fee_npr?: number
          id?: string
          latitude?: number
          longitude?: number
          matching_since?: string
          medicine_cost_npr?: number | null
          photo_urls?: string[]
          preferred_technician_id?: string | null
          preferred_until?: string | null
          rated_at?: string | null
          rating?: number | null
          rating_comment?: string | null
          scheduled_for?: string | null
          service_code?: string
          started_at?: string | null
          status?: string
          technician_id?: string | null
          technician_paid_at?: string | null
          updated_at?: string
          urgency?: string
          visit_notes?: string | null
          visit_photo_urls?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "service_requests_farmer_id_fkey"
            columns: ["farmer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_preferred_technician_id_fkey"
            columns: ["preferred_technician_id"]
            isOneToOne: false
            referencedRelation: "veterinarians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_service_code_fkey"
            columns: ["service_code"]
            isOneToOne: false
            referencedRelation: "service_types"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "service_requests_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "veterinarians"
            referencedColumns: ["id"]
          },
        ]
      }
      service_types: {
        Row: {
          allowed_roles: string[]
          base_fee_npr: number
          category: string
          code: string
          is_active: boolean
          name: string
          name_ne: string | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          allowed_roles?: string[]
          base_fee_npr: number
          category: string
          code: string
          is_active?: boolean
          name: string
          name_ne?: string | null
          sort_order?: number
        }
        Update: {
          allowed_roles?: string[]
          base_fee_npr?: number
          category?: string
          code?: string
          is_active?: boolean
          name?: string
          name_ne?: string | null
          sort_order?: number
        }
        Relationships: []
      }
      time_slots: {
        Row: {
          appointment_id: string | null
          created_at: string | null
          end_time: string
          id: string
          is_available: boolean
          is_booked: boolean
          slot_date: string
          slot_type: string
          start_time: string
          veterinarian_id: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          created_at?: string | null
          end_time: string
          id?: string
          is_available?: boolean
          is_booked?: boolean
          slot_date: string
          slot_type?: string
          start_time: string
          veterinarian_id: string
        }
        Update: {
          appointment_id?: string | null
          created_at?: string | null
          end_time?: string
          id?: string
          is_available?: boolean
          is_booked?: boolean
          slot_date?: string
          slot_type?: string
          start_time?: string
          veterinarian_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_slots_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_slots_veterinarian_id_fkey"
            columns: ["veterinarian_id"]
            isOneToOne: false
            referencedRelation: "veterinarians"
            referencedColumns: ["id"]
          },
        ]
      }
      veterinarian_schedules: {
        Row: {
          break_end_time: string | null
          break_start_time: string | null
          created_at: string | null
          day_of_week: number
          end_time: string
          id: string
          is_active: boolean
          is_working: boolean
          slot_duration: number
          start_time: string
          updated_at: string | null
          veterinarian_id: string
        }
        ComputedFields: never
        Insert: {
          break_end_time?: string | null
          break_start_time?: string | null
          created_at?: string | null
          day_of_week: number
          end_time?: string
          id?: string
          is_active?: boolean
          is_working?: boolean
          slot_duration?: number
          start_time?: string
          updated_at?: string | null
          veterinarian_id: string
        }
        Update: {
          break_end_time?: string | null
          break_start_time?: string | null
          created_at?: string | null
          day_of_week?: number
          end_time?: string
          id?: string
          is_active?: boolean
          is_working?: boolean
          slot_duration?: number
          start_time?: string
          updated_at?: string | null
          veterinarian_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "veterinarian_schedules_veterinarian_id_fkey"
            columns: ["veterinarian_id"]
            isOneToOne: false
            referencedRelation: "veterinarians"
            referencedColumns: ["id"]
          },
        ]
      }
      veterinarians: {
        Row: {
          base_area: string | null
          base_latitude: number | null
          base_longitude: number | null
          clinic_id: string | null
          created_at: string | null
          experience: number | null
          id: string
          is_online: boolean
          is_verified: boolean
          last_latitude: number | null
          last_longitude: number | null
          last_seen_at: string | null
          provider_role: string
          rating: number | null
          registration_council: string | null
          registration_number: string | null
          review_count: number | null
          specialties: string[] | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          base_area?: string | null
          base_latitude?: number | null
          base_longitude?: number | null
          clinic_id?: string | null
          created_at?: string | null
          experience?: number | null
          id: string
          is_online?: boolean
          is_verified?: boolean
          last_latitude?: number | null
          last_longitude?: number | null
          last_seen_at?: string | null
          provider_role?: string
          rating?: number | null
          registration_council?: string | null
          registration_number?: string | null
          review_count?: number | null
          specialties?: string[] | null
          updated_at?: string | null
        }
        Update: {
          base_area?: string | null
          base_latitude?: number | null
          base_longitude?: number | null
          clinic_id?: string | null
          created_at?: string | null
          experience?: number | null
          id?: string
          is_online?: boolean
          is_verified?: boolean
          last_latitude?: number | null
          last_longitude?: number | null
          last_seen_at?: string | null
          provider_role?: string
          rating?: number | null
          registration_council?: string | null
          registration_number?: string | null
          review_count?: number | null
          specialties?: string[] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "veterinarians_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "veterinarians_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      my_base_location: {
        Args: Record<PropertyKey, never>
        Returns: { latitude: number; longitude: number }[]
      }
      vet_places: {
        Args: Record<PropertyKey, never>
        Returns: {
          clinic_id: string
          is_approximate: boolean
          latitude: number
          longitude: number
          place_name: string
          provider_role: string
          rating: number
          review_count: number
          vet_id: string
          vet_name: string
        }[]
      }
      accept_service_request: { Args: { p_request_id: string } } & ServiceRequestSingle
      advance_service_request: {
        Args: {
          p_medicine_cost_npr?: number
          p_request_id: string
          p_status: string
          p_visit_notes?: string
          p_visit_photo_urls?: string[]
        }
      } & ServiceRequestSingle
      available_service_requests: {
        Args: Record<PropertyKey, never>
        Returns: {
          address: string
          animal_species: string
          asked_for_you: boolean
          created_at: string
          description: string
          distance_km: number
          fee_npr: number
          id: string
          latitude: number
          longitude: number
          photo_urls: string[]
          service_code: string
          service_name: string
          urgency: string
        }[]
      }
      cancel_service_request: {
        Args: { p_reason: string; p_request_id: string }
      } & ServiceRequestSingle
      confirm_cash_payment: { Args: { p_request_id: string } } & ServiceRequestSingle
      create_service_request: {
        Args: {
          p_address?: string
          p_animal_id?: number
          p_description?: string
          p_latitude: number
          p_longitude: number
          p_photo_urls?: string[]
          p_scheduled_for?: string
          p_service_code: string
          p_technician_id?: string
          p_urgency: string
        }
      } & ServiceRequestSingle
      decline_service_request: { Args: { p_request_id: string }; Returns: undefined }
      distance_km: {
        Args: { lat1: number; lat2: number; lng1: number; lng2: number }
        Returns: number
      }
      generate_time_slots: {
        Args: { end_date: string; start_date: string; vet_id: string }
        Returns: number
      }
      is_vet_reachable: { Args: { p_technician_id: string }; Returns: boolean }
      is_veterinarian: { Args: Record<PropertyKey, never>; Returns: boolean }
      service_request_animal: {
        Args: { p_request_id: string }
        Returns: {
          age: number
          breed: string
          gender: string
          name: string
          species: string
        }[]
      }
      my_service_requests: {
        Args: Record<PropertyKey, never>
        Returns: ServiceRequestRow[]
        SetofOptions: {
          from: "*"
          to: "service_requests"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      rate_service_request: {
        Args: { p_comment?: string; p_rating: number; p_request_id: string }
      } & ServiceRequestSingle
      report_service_problem: {
        Args: { p_reason: string; p_request_id: string }
      } & ServiceRequestSingle
      request_search_radius_km: {
        Args: {
          r: Omit<
            Database["public"]["Tables"]["service_requests"]["Row"],
            Database["public"]["Tables"]["service_requests"]["ComputedFields"]
          >
        }
        Returns: number
      }
      service_request_contacts: {
        Args: { p_request_id: string }
        Returns: {
          farmer_name: string
          farmer_phone: string
          technician_name: string
          technician_phone: string
          technician_photo_url: string
          technician_role: string
        }[]
      }
      set_technician_status: {
        Args: { p_latitude?: number; p_longitude?: number; p_online: boolean }
        Returns: undefined
      }
      settle_service_request: { Args: { p_request_id: string } } & ServiceRequestSingle
      sweep_unmatched_requests: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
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
  T extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]),
> = (DefaultSchema["Tables"] & DefaultSchema["Views"])[T] extends { Row: infer R } ? R : never

export type TablesInsert<T extends keyof DefaultSchema["Tables"]> =
  DefaultSchema["Tables"][T] extends { Insert: infer I } ? I : never

export type TablesUpdate<T extends keyof DefaultSchema["Tables"]> =
  DefaultSchema["Tables"][T] extends { Update: infer U } ? U : never
