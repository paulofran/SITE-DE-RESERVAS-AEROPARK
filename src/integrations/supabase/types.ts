export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      blocked_periods: {
        Row: {
          created_at: string
          end_date: string
          end_time: string
          id: string
          reason: string
          start_date: string
          start_time: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          end_date: string
          end_time: string
          id?: string
          reason: string
          start_date: string
          start_time: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_date?: string
          end_time?: string
          id?: string
          reason?: string
          start_date?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: []
      }
      parking_prices: {
        Row: {
          coberta_daily: number
          coberta_weekly: number
          created_at: string
          descoberta_daily: number
          descoberta_weekly: number
          galpao_daily: number
          galpao_weekly: number
          id: string
          updated_at: string
        }
        Insert: {
          coberta_daily?: number
          coberta_weekly?: number
          created_at?: string
          descoberta_daily?: number
          descoberta_weekly?: number
          galpao_daily?: number
          galpao_weekly?: number
          id?: string
          updated_at?: string
        }
        Update: {
          coberta_daily?: number
          coberta_weekly?: number
          created_at?: string
          descoberta_daily?: number
          descoberta_weekly?: number
          galpao_daily?: number
          galpao_weekly?: number
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      reservas: {
        Row: {
          id: string
          codigo_reserva: string
          nome_cliente: string
          email_cliente: string
          telefone_cliente: string
          data_entrada: string
          hora_entrada: string
          data_saida: string
          hora_saida: string
          tipo_vaga: string
          servicos_opcionais: string | null
          valor_total: number
          status: string
          veiculos: Json
          metadados: Json | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          codigo_reserva: string
          nome_cliente: string
          email_cliente: string
          telefone_cliente: string
          data_entrada: string
          hora_entrada: string
          data_saida: string
          hora_saida: string
          tipo_vaga: string
          servicos_opcionais?: string | null
          valor_total: number
          status?: string
          veiculos: Json
          metadados?: Json | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          codigo_reserva?: string
          nome_cliente?: string
          email_cliente?: string
          telefone_cliente?: string
          data_entrada?: string
          hora_entrada?: string
          data_saida?: string
          hora_saida?: string
          tipo_vaga?: string
          servicos_opcionais?: string | null
          valor_total?: number
          status?: string
          veiculos?: Json
          metadados?: Json | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      reservations: {
        Row: {
          id: string
          reservation_code: string
          customer_name: string
          customer_email: string
          customer_phone: string
          entry_date: string
          entry_time: string
          exit_date: string
          exit_time: string
          spot_type: string
          optional_services: string | null
          total_amount: number
          status: string
          payment_status: string
          vehicles: Json
          created_at: string
          updated_at: string
          metadata: Json
        }
        Insert: {
          id?: string
          reservation_code: string
          customer_name: string
          customer_email: string
          customer_phone: string
          entry_date: string
          entry_time: string
          exit_date: string
          exit_time: string
          spot_type: string
          optional_services?: string | null
          total_amount: number
          status?: string
          payment_status?: string
          vehicles?: Json
          created_at?: string
          updated_at?: string
          metadata?: Json
        }
        Update: {
          id?: string
          reservation_code?: string
          customer_name?: string
          customer_email?: string
          customer_phone?: string
          entry_date?: string
          entry_time?: string
          exit_date?: string
          exit_time?: string
          spot_type?: string
          optional_services?: string | null
          total_amount?: number
          status?: string
          payment_status?: string
          vehicles?: Json
          created_at?: string
          updated_at?: string
          metadata?: Json
        }
        Relationships: []
      }
      reservation_vehicles: {
        Row: {
          id: string
          reservation_id: string
          plate: string
          brand: string
          model: string
          color: string
          created_at: string
        }
        Insert: {
          id?: string
          reservation_id: string
          plate: string
          brand: string
          model: string
          color: string
          created_at?: string
        }
        Update: {
          id?: string
          reservation_id?: string
          plate?: string
          brand?: string
          model?: string
          color?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservation_vehicles_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] &
        PublicSchema["Views"])
    ? (PublicSchema["Tables"] &
        PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  PublicEnumNameOrOptions extends
    | keyof PublicSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof PublicSchema["Enums"]
    ? PublicSchema["Enums"][PublicEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof PublicSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof PublicSchema["CompositeTypes"]
    ? PublicSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never
