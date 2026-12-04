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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: number
          new_values: Json | null
          old_values: Json | null
          par_id: string | null
          personnel_id: string | null
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: never
          new_values?: Json | null
          old_values?: Json | null
          par_id?: string | null
          personnel_id?: string | null
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: never
          new_values?: Json | null
          old_values?: Json | null
          par_id?: string | null
          personnel_id?: string | null
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      cadet_records: {
        Row: {
          assigned_fto_id: string | null
          created_at: string
          department: string | null
          graduation_date: string | null
          graduation_status: string
          id: string
          personnel_id: string
          training_date: string | null
          training_notes: string | null
          training_progress: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_fto_id?: string | null
          created_at?: string
          department?: string | null
          graduation_date?: string | null
          graduation_status?: string
          id?: string
          personnel_id: string
          training_date?: string | null
          training_notes?: string | null
          training_progress?: number | null
          updated_at?: string
        }
        Update: {
          assigned_fto_id?: string | null
          created_at?: string
          department?: string | null
          graduation_date?: string | null
          graduation_status?: string
          id?: string
          personnel_id?: string
          training_date?: string | null
          training_notes?: string | null
          training_progress?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cadet_records_assigned_fto_id_fkey"
            columns: ["assigned_fto_id"]
            isOneToOne: false
            referencedRelation: "personnel"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadet_records_personnel_id_fkey"
            columns: ["personnel_id"]
            isOneToOne: true
            referencedRelation: "personnel"
            referencedColumns: ["id"]
          },
        ]
      }
      career_events: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          event_date: string
          event_type: string
          from_value: string | null
          id: string
          par_id: string | null
          personnel_id: string
          title: string
          to_value: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date?: string
          event_type: string
          from_value?: string | null
          id?: string
          par_id?: string | null
          personnel_id: string
          title: string
          to_value?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date?: string
          event_type?: string
          from_value?: string | null
          id?: string
          par_id?: string | null
          personnel_id?: string
          title?: string
          to_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "career_events_par_id_fkey"
            columns: ["par_id"]
            isOneToOne: false
            referencedRelation: "personnel_action_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "career_events_personnel_id_fkey"
            columns: ["personnel_id"]
            isOneToOne: false
            referencedRelation: "personnel"
            referencedColumns: ["id"]
          },
        ]
      }
      disciplinary_appeals: {
        Row: {
          created_at: string
          created_by: string | null
          decided_by: string | null
          decided_on: string | null
          filed_on: string
          grounds: string
          id: string
          outcome: string | null
          record_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          decided_by?: string | null
          decided_on?: string | null
          filed_on?: string
          grounds: string
          id?: string
          outcome?: string | null
          record_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          decided_by?: string | null
          decided_on?: string | null
          filed_on?: string
          grounds?: string
          id?: string
          outcome?: string | null
          record_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "disciplinary_appeals_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "disciplinary_records"
            referencedColumns: ["id"]
          },
        ]
      }
      disciplinary_records: {
        Row: {
          action_date: string
          action_type: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          issuing_authority: string | null
          personnel_id: string
          reference: string
          resolution: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_date?: string
          action_type: string
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          issuing_authority?: string | null
          personnel_id: string
          reference: string
          resolution?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          action_date?: string
          action_type?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          issuing_authority?: string | null
          personnel_id?: string
          reference?: string
          resolution?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "disciplinary_records_personnel_id_fkey"
            columns: ["personnel_id"]
            isOneToOne: false
            referencedRelation: "personnel"
            referencedColumns: ["id"]
          },
        ]
      }
      import_batches: {
        Row: {
          finalized_at: string | null
          finalized_by: string | null
          id: string
          imported_at: string
          source_file: string
          status: string
          summary: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          finalized_at?: string | null
          finalized_by?: string | null
          id?: string
          imported_at?: string
          source_file: string
          status?: string
          summary?: NonNullable<Json>
        }
        Update: {
          finalized_at?: string | null
          finalized_by?: string | null
          id?: string
          imported_at?: string
          source_file?: string
          status?: string
          summary?: NonNullable<Json>
        }
        Relationships: []
      }
      import_rows: {
        Row: {
          batch_id: string
          callsign: string | null
          classification: string
          id: string
          issues: string[]
          personnel_id: string | null
          raw: NonNullable<Json>
          row_number: number
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          callsign?: string | null
          classification: string
          id?: string
          issues?: string[]
          personnel_id?: string | null
          raw: NonNullable<Json>
          row_number: number
        }
        Update: {
          batch_id?: string
          callsign?: string | null
          classification?: string
          id?: string
          issues?: string[]
          personnel_id?: string | null
          raw?: NonNullable<Json>
          row_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "import_rows_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "import_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      par_approvals: {
        Row: {
          action: string
          actor_id: string | null
          comment: string | null
          created_at: string
          from_status: string | null
          id: string
          par_id: string
          to_status: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          comment?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          par_id: string
          to_status?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          comment?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          par_id?: string
          to_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "par_approvals_par_id_fkey"
            columns: ["par_id"]
            isOneToOne: false
            referencedRelation: "personnel_action_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      par_attachments: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          id: string
          par_id: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          id?: string
          par_id: string
          uploaded_by?: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          id?: string
          par_id?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "par_attachments_par_id_fkey"
            columns: ["par_id"]
            isOneToOne: false
            referencedRelation: "personnel_action_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      par_types: {
        Row: {
          active: boolean
          created_at: string
          custom_fields: NonNullable<Json>
          description: string | null
          effect: string
          independent_review: boolean
          is_system: boolean
          key: string
          label: string
          min_approval_level: number
          restricted: boolean
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          custom_fields?: NonNullable<Json>
          description?: string | null
          effect?: string
          independent_review?: boolean
          is_system?: boolean
          key: string
          label: string
          min_approval_level?: number
          restricted?: boolean
          sort_order?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          custom_fields?: NonNullable<Json>
          description?: string | null
          effect?: string
          independent_review?: boolean
          is_system?: boolean
          key?: string
          label?: string
          min_approval_level?: number
          restricted?: boolean
          sort_order?: number
        }
        Relationships: []
      }
      personnel: {
        Row: {
          callsign: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          current_assignment: string | null
          departure_date: string | null
          departure_reason: string | null
          discord: string | null
          division: string | null
          employment_status: string
          full_name: string
          id: string
          import_batch_id: string | null
          internal_notes: string | null
          join_date: string | null
          kind: string
          last_rank_change_date: string | null
          loa_end: string | null
          loa_start: string | null
          photo_path: string | null
          rank_id: string | null
          source_notes: string | null
          supervisor_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          callsign?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          current_assignment?: string | null
          departure_date?: string | null
          departure_reason?: string | null
          discord?: string | null
          division?: string | null
          employment_status?: string
          full_name: string
          id?: string
          import_batch_id?: string | null
          internal_notes?: string | null
          join_date?: string | null
          kind?: string
          last_rank_change_date?: string | null
          loa_end?: string | null
          loa_start?: string | null
          photo_path?: string | null
          rank_id?: string | null
          source_notes?: string | null
          supervisor_id?: string | null
          updated_at?: string
        }
        Update: {
          callsign?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          current_assignment?: string | null
          departure_date?: string | null
          departure_reason?: string | null
          discord?: string | null
          division?: string | null
          employment_status?: string
          full_name?: string
          id?: string
          import_batch_id?: string | null
          internal_notes?: string | null
          join_date?: string | null
          kind?: string
          last_rank_change_date?: string | null
          loa_end?: string | null
          loa_start?: string | null
          photo_path?: string | null
          rank_id?: string | null
          source_notes?: string | null
          supervisor_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "personnel_import_batch_id_fkey"
            columns: ["import_batch_id"]
            isOneToOne: false
            referencedRelation: "import_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personnel_rank_id_fkey"
            columns: ["rank_id"]
            isOneToOne: false
            referencedRelation: "ranks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personnel_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "personnel"
            referencedColumns: ["id"]
          },
        ]
      }
      personnel_action_requests: {
        Row: {
          completed_at: string | null
          completed_by: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_comment: string | null
          details: NonNullable<Json>
          id: string
          reference: string
          status: string
          subject_personnel_id: string
          submitted_at: string | null
          submitted_by: string
          summary: string | null
          type_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_comment?: string | null
          details?: NonNullable<Json>
          id?: string
          reference: string
          status?: string
          subject_personnel_id: string
          submitted_at?: string | null
          submitted_by: string
          summary?: string | null
          type_key: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_comment?: string | null
          details?: NonNullable<Json>
          id?: string
          reference?: string
          status?: string
          subject_personnel_id?: string
          submitted_at?: string | null
          submitted_by?: string
          summary?: string | null
          type_key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "personnel_action_requests_subject_personnel_id_fkey"
            columns: ["subject_personnel_id"]
            isOneToOne: false
            referencedRelation: "personnel"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personnel_action_requests_type_key_fkey"
            columns: ["type_key"]
            isOneToOne: false
            referencedRelation: "par_types"
            referencedColumns: ["key"]
          },
        ]
      }
      personnel_documents: {
        Row: {
          category: string
          created_at: string
          disciplinary_record_id: string | null
          file_name: string
          file_path: string
          id: string
          personnel_id: string
          title: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          disciplinary_record_id?: string | null
          file_name: string
          file_path: string
          id?: string
          personnel_id: string
          title: string
          uploaded_by?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          disciplinary_record_id?: string | null
          file_name?: string
          file_path?: string
          id?: string
          personnel_id?: string
          title?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "personnel_documents_disciplinary_record_id_fkey"
            columns: ["disciplinary_record_id"]
            isOneToOne: false
            referencedRelation: "disciplinary_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personnel_documents_personnel_id_fkey"
            columns: ["personnel_id"]
            isOneToOne: false
            referencedRelation: "personnel"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          personnel_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          personnel_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          personnel_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_personnel_id_fkey"
            columns: ["personnel_id"]
            isOneToOne: false
            referencedRelation: "personnel"
            referencedColumns: ["id"]
          },
        ]
      }
      ranks: {
        Row: {
          active: boolean
          created_at: string
          division: string | null
          id: string
          is_cadet: boolean
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          division?: string | null
          id?: string
          is_cadet?: boolean
          name: string
          sort_order: number
        }
        Update: {
          active?: boolean
          created_at?: string
          division?: string | null
          id?: string
          is_cadet?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          permission: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          permission: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          permission?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
      roster_positions: {
        Row: {
          callsign: string
          created_at: string
          division: string | null
          id: string
          notes: string | null
          personnel_id: string | null
          rank_id: string
          source_notes: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          callsign: string
          created_at?: string
          division?: string | null
          id?: string
          notes?: string | null
          personnel_id?: string | null
          rank_id: string
          source_notes?: string | null
          updated_at?: string
        }
        Update: {
          callsign?: string
          created_at?: string
          division?: string | null
          id?: string
          notes?: string | null
          personnel_id?: string | null
          rank_id?: string
          source_notes?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "roster_positions_personnel_id_fkey"
            columns: ["personnel_id"]
            isOneToOne: true
            referencedRelation: "personnel"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roster_positions_rank_id_fkey"
            columns: ["rank_id"]
            isOneToOne: false
            referencedRelation: "ranks"
            referencedColumns: ["id"]
          },
        ]
      }
      subdivision_leadership: {
        Row: {
          added_by: string | null
          appointed_on: string | null
          created_at: string
          ended_on: string | null
          id: string
          notes: string | null
          personnel_id: string
          subdivision_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          appointed_on?: string | null
          created_at?: string
          ended_on?: string | null
          id?: string
          notes?: string | null
          personnel_id: string
          subdivision_id: string
          title?: string
        }
        Update: {
          added_by?: string | null
          appointed_on?: string | null
          created_at?: string
          ended_on?: string | null
          id?: string
          notes?: string | null
          personnel_id?: string
          subdivision_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "subdivision_leadership_personnel_id_fkey"
            columns: ["personnel_id"]
            isOneToOne: false
            referencedRelation: "personnel"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subdivision_leadership_subdivision_id_fkey"
            columns: ["subdivision_id"]
            isOneToOne: false
            referencedRelation: "subdivisions"
            referencedColumns: ["id"]
          },
        ]
      }
      subdivision_memberships: {
        Row: {
          added_by: string | null
          created_at: string
          id: string
          joined_on: string | null
          left_on: string | null
          notes: string | null
          personnel_id: string
          subdivision_id: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          id?: string
          joined_on?: string | null
          left_on?: string | null
          notes?: string | null
          personnel_id: string
          subdivision_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          id?: string
          joined_on?: string | null
          left_on?: string | null
          notes?: string | null
          personnel_id?: string
          subdivision_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subdivision_memberships_personnel_id_fkey"
            columns: ["personnel_id"]
            isOneToOne: false
            referencedRelation: "personnel"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subdivision_memberships_subdivision_id_fkey"
            columns: ["subdivision_id"]
            isOneToOne: false
            referencedRelation: "subdivisions"
            referencedColumns: ["id"]
          },
        ]
      }
      subdivisions: {
        Row: {
          created_at: string
          description: string | null
          established_date: string | null
          id: string
          internal_notes: string | null
          min_rank_id: string | null
          name: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          established_date?: string | null
          id?: string
          internal_notes?: string | null
          min_rank_id?: string | null
          name: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          established_date?: string | null
          id?: string
          internal_notes?: string | null
          min_rank_id?: string | null
          name?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subdivisions_min_rank_id_fkey"
            columns: ["min_rank_id"]
            isOneToOne: false
            referencedRelation: "ranks"
            referencedColumns: ["id"]
          },
        ]
      }
      system_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      training_records: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          instructor: string | null
          kind: string
          notes: string | null
          personnel_id: string
          record_date: string
          result: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          instructor?: string | null
          kind?: string
          notes?: string | null
          personnel_id: string
          record_date?: string
          result?: string | null
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          instructor?: string | null
          kind?: string
          notes?: string | null
          personnel_id?: string
          record_date?: string
          result?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_records_personnel_id_fkey"
            columns: ["personnel_id"]
            isOneToOne: false
            referencedRelation: "personnel"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      _apply_personnel_action: {
        Args: {
          p_details: Json
          p_effect: string
          p_par: string
          p_personnel: string
          p_position: string
        }
        Returns: undefined
      }
      _assign_position: {
        Args: { p_personnel: string; p_position: string }
        Returns: undefined
      }
      assign_position: {
        Args: { p_personnel: string; p_position: string }
        Returns: undefined
      }
      can_view_par: { Args: { _par: string }; Returns: boolean }
      create_personnel: { Args: { p: Json }; Returns: string }
      finalize_import: { Args: { p_batch: string }; Returns: undefined }
      graduate_cadet: {
        Args: {
          p_date?: string
          p_personnel: string
          p_position?: string
          p_rank: string
        }
        Returns: undefined
      }
      has_any_role: { Args: { _user_id: string }; Returns: boolean }
      has_permission: {
        Args: { _perm: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_access: { Args: Record<PropertyKey, never>; Returns: Json }
      my_personnel_id: { Args: Record<PropertyKey, never>; Returns: string }
      par_act: {
        Args: {
          p_action: string
          p_comment?: string
          p_id: string
          p_position?: string
        }
        Returns: string
      }
      par_save: {
        Args: {
          p_details: Json
          p_id: string
          p_subject: string
          p_submit: boolean
          p_summary: string
          p_type: string
        }
        Returns: string
      }
      personnel_action: {
        Args: {
          p_details?: Json
          p_effect: string
          p_personnel: string
          p_position?: string
        }
        Returns: undefined
      }
      role_level: { Args: { _user_id: string }; Returns: number }
      search_personnel: {
        Args: { p_limit?: number; p_q: string }
        Returns: {
          callsign: string
          employment_status: string
          full_name: string
          id: string
          kind: string
          rank_name: string
          subdivisions: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "high_command" | "supervisor" | "viewer"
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
      app_role: ["admin", "high_command", "supervisor", "viewer"],
    },
  },
} as const
