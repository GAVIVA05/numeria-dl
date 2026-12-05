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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      cuenta_historial: {
        Row: {
          cuenta_id: string
          empresa_id: string
          fecha: string
          id: number
          operacion: string
          tabla: string
          usuario_id: string
          valores_anteriores: Json | null
          valores_nuevos: Json | null
        }
        ComputedFields: never
        Insert: {
          cuenta_id: string
          empresa_id: string
          fecha?: string
          id?: never
          operacion: string
          tabla: string
          usuario_id: string
          valores_anteriores?: Json | null
          valores_nuevos?: Json | null
        }
        Update: {
          cuenta_id?: string
          empresa_id?: string
          fecha?: string
          id?: never
          operacion?: string
          tabla?: string
          usuario_id?: string
          valores_anteriores?: Json | null
          valores_nuevos?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "cuenta_historial_empresa_id_cuenta_id_fkey"
            columns: ["empresa_id", "cuenta_id"]
            isOneToOne: false
            referencedRelation: "cuentas_contables"
            referencedColumns: ["empresa_id", "id"]
          },
          {
            foreignKeyName: "cuenta_historial_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      cuenta_presentaciones: {
        Row: {
          created_at: string
          created_by: string
          cuenta_id: string
          empresa_id: string
          grupo_presentacion: string
          id: string
          informe: Database["public"]["Enums"]["informe_financiero"]
          orden: number
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          cuenta_id: string
          empresa_id: string
          grupo_presentacion: string
          id?: string
          informe: Database["public"]["Enums"]["informe_financiero"]
          orden?: number
          updated_at?: string
          updated_by: string
        }
        Update: {
          created_at?: string
          created_by?: string
          cuenta_id?: string
          empresa_id?: string
          grupo_presentacion?: string
          id?: string
          informe?: Database["public"]["Enums"]["informe_financiero"]
          orden?: number
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "cuenta_presentaciones_empresa_id_cuenta_id_fkey"
            columns: ["empresa_id", "cuenta_id"]
            isOneToOne: false
            referencedRelation: "cuentas_contables"
            referencedColumns: ["empresa_id", "id"]
          },
          {
            foreignKeyName: "cuenta_presentaciones_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      cuentas_contables: {
        Row: {
          activa: boolean
          clasificacion_financiera:
            | Database["public"]["Enums"]["clasificacion_financiera"]
            | null
          codigo: string
          configuracion_orden: Json | null
          created_at: string
          created_by: string
          cuenta_bancaria: boolean
          cuenta_impuestos: boolean
          cuenta_superior_id: string | null
          empresa_id: string
          exige_centro_costos: boolean
          exige_tercero: boolean
          id: string
          motivo_excepcion: string | null
          naturaleza: Database["public"]["Enums"]["naturaleza_cuenta"]
          nivel: Database["public"]["Enums"]["nivel_cuenta"]
          nombre: string
          origen: Database["public"]["Enums"]["origen_cuenta"]
          permite_conciliacion: boolean
          permite_movimientos: boolean
          plantilla_cuenta_id: string | null
          tipo_cuenta: Database["public"]["Enums"]["tipo_cuenta"]
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          activa?: boolean
          clasificacion_financiera?:
            | Database["public"]["Enums"]["clasificacion_financiera"]
            | null
          codigo: string
          configuracion_orden?: Json | null
          created_at?: string
          created_by: string
          cuenta_bancaria?: boolean
          cuenta_impuestos?: boolean
          cuenta_superior_id?: string | null
          empresa_id: string
          exige_centro_costos?: boolean
          exige_tercero?: boolean
          id?: string
          motivo_excepcion?: string | null
          naturaleza: Database["public"]["Enums"]["naturaleza_cuenta"]
          nivel: Database["public"]["Enums"]["nivel_cuenta"]
          nombre: string
          origen?: Database["public"]["Enums"]["origen_cuenta"]
          permite_conciliacion?: boolean
          permite_movimientos?: boolean
          plantilla_cuenta_id?: string | null
          tipo_cuenta: Database["public"]["Enums"]["tipo_cuenta"]
          updated_at?: string
          updated_by: string
        }
        Update: {
          activa?: boolean
          clasificacion_financiera?:
            | Database["public"]["Enums"]["clasificacion_financiera"]
            | null
          codigo?: string
          configuracion_orden?: Json | null
          created_at?: string
          created_by?: string
          cuenta_bancaria?: boolean
          cuenta_impuestos?: boolean
          cuenta_superior_id?: string | null
          empresa_id?: string
          exige_centro_costos?: boolean
          exige_tercero?: boolean
          id?: string
          motivo_excepcion?: string | null
          naturaleza?: Database["public"]["Enums"]["naturaleza_cuenta"]
          nivel?: Database["public"]["Enums"]["nivel_cuenta"]
          nombre?: string
          origen?: Database["public"]["Enums"]["origen_cuenta"]
          permite_conciliacion?: boolean
          permite_movimientos?: boolean
          plantilla_cuenta_id?: string | null
          tipo_cuenta?: Database["public"]["Enums"]["tipo_cuenta"]
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "cuentas_contables_empresa_id_cuenta_superior_id_fkey"
            columns: ["empresa_id", "cuenta_superior_id"]
            isOneToOne: false
            referencedRelation: "cuentas_contables"
            referencedColumns: ["empresa_id", "id"]
          },
          {
            foreignKeyName: "cuentas_contables_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cuentas_contables_plantilla_cuenta_id_fkey"
            columns: ["plantilla_cuenta_id"]
            isOneToOne: false
            referencedRelation: "plantilla_cuentas"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_miembros: {
        Row: {
          created_at: string
          empresa_id: string
          id: string
          perfil: Database["public"]["Enums"]["perfil_empresa"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          empresa_id: string
          id?: string
          perfil: Database["public"]["Enums"]["perfil_empresa"]
          user_id: string
        }
        Update: {
          created_at?: string
          empresa_id?: string
          id?: string
          perfil?: Database["public"]["Enums"]["perfil_empresa"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresa_miembros_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      empresas: {
        Row: {
          actividad_economica: string
          ciudad: string
          correo: string
          created_at: string
          created_by: string
          decimales: number
          demo: boolean
          direccion: string
          dv: string
          id: string
          moneda: string
          nit: string
          periodo_fin: string
          periodo_inicio: string
          razon_social: string
          regimen: string
          telefono: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actividad_economica?: string
          ciudad?: string
          correo?: string
          created_at?: string
          created_by?: string
          decimales?: number
          demo?: boolean
          direccion?: string
          dv: string
          id?: string
          moneda?: string
          nit: string
          periodo_fin: string
          periodo_inicio: string
          razon_social: string
          regimen?: string
          telefono?: string
          updated_at?: string
        }
        Update: {
          actividad_economica?: string
          ciudad?: string
          correo?: string
          created_at?: string
          created_by?: string
          decimales?: number
          demo?: boolean
          direccion?: string
          dv?: string
          id?: string
          moneda?: string
          nit?: string
          periodo_fin?: string
          periodo_inicio?: string
          razon_social?: string
          regimen?: string
          telefono?: string
          updated_at?: string
        }
        Relationships: []
      }
      invitaciones: {
        Row: {
          aceptada_en: string | null
          created_at: string
          email: string
          empresa_id: string
          expira_en: string
          id: string
          invitada_por: string
          perfil: Database["public"]["Enums"]["perfil_empresa"]
          revocada: boolean
        }
        ComputedFields: never
        Insert: {
          aceptada_en?: string | null
          created_at?: string
          email: string
          empresa_id: string
          expira_en?: string
          id?: string
          invitada_por?: string
          perfil: Database["public"]["Enums"]["perfil_empresa"]
          revocada?: boolean
        }
        Update: {
          aceptada_en?: string | null
          created_at?: string
          email?: string
          empresa_id?: string
          expira_en?: string
          id?: string
          invitada_por?: string
          perfil?: Database["public"]["Enums"]["perfil_empresa"]
          revocada?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "invitaciones_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      plantilla_cuentas: {
        Row: {
          codigo: string
          codigo_reconstruido: boolean
          codigo_superior: string | null
          historica: boolean
          id: string
          motivo_excepcion: string | null
          naturaleza: Database["public"]["Enums"]["naturaleza_cuenta"]
          nombre: string
          nota_fuente: string | null
          permite_movimientos: boolean
          plantilla_id: string
        }
        ComputedFields: never
        Insert: {
          codigo: string
          codigo_reconstruido?: boolean
          codigo_superior?: string | null
          historica?: boolean
          id?: string
          motivo_excepcion?: string | null
          naturaleza: Database["public"]["Enums"]["naturaleza_cuenta"]
          nombre: string
          nota_fuente?: string | null
          permite_movimientos?: boolean
          plantilla_id: string
        }
        Update: {
          codigo?: string
          codigo_reconstruido?: boolean
          codigo_superior?: string | null
          historica?: boolean
          id?: string
          motivo_excepcion?: string | null
          naturaleza?: Database["public"]["Enums"]["naturaleza_cuenta"]
          nombre?: string
          nota_fuente?: string | null
          permite_movimientos?: boolean
          plantilla_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plantilla_cuentas_plantilla_id_fkey"
            columns: ["plantilla_id"]
            isOneToOne: false
            referencedRelation: "plantillas_contables"
            referencedColumns: ["id"]
          },
        ]
      }
      plantillas_contables: {
        Row: {
          created_at: string
          descripcion: string
          es_referencia: boolean
          id: string
          nombre: string
          publicada: boolean
          publicada_en: string | null
          referencia_normativa: string
          version: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descripcion?: string
          es_referencia?: boolean
          id?: string
          nombre: string
          publicada?: boolean
          publicada_en?: string | null
          referencia_normativa: string
          version: string
        }
        Update: {
          created_at?: string
          descripcion?: string
          es_referencia?: boolean
          id?: string
          nombre?: string
          publicada?: boolean
          publicada_en?: string | null
          referencia_normativa?: string
          version?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          nombre: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id: string
          nombre?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          nombre?: string | null
        }
        Relationships: []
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      aceptar_invitaciones: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      aplicar_plantilla_contable: {
        Args: { _empresa_id: string; _plantilla_id: string }
        Returns: number
      }
      clasificacion_por_clase: {
        Args: { _c: string }
        Returns: Database["public"]["Enums"]["clasificacion_financiera"]
      }
      codigo_cuenta_valido: { Args: { _c: string }; Returns: boolean }
      es_contador: { Args: { _empresa_id: string }; Returns: boolean }
      es_miembro: { Args: { _empresa_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      naturaleza_sugerida: {
        Args: { _c: string }
        Returns: Database["public"]["Enums"]["naturaleza_cuenta"]
      }
    }
    Enums: {
      app_role: "admin"
      clasificacion_financiera:
        | "activo"
        | "pasivo"
        | "patrimonio"
        | "ingresos"
        | "gastos"
        | "costos_ventas"
        | "costos_produccion"
      informe_financiero:
        | "balance_general"
        | "estado_resultados"
        | "flujo_efectivo"
      naturaleza_cuenta: "debito" | "credito"
      nivel_cuenta: "clase" | "grupo" | "cuenta" | "subcuenta" | "auxiliar"
      origen_cuenta: "plantilla" | "manual" | "importacion"
      perfil_empresa: "contador" | "revisor_fiscal"
      tipo_cuenta: "financiera" | "orden"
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
      app_role: ["admin"],
      clasificacion_financiera: [
        "activo",
        "pasivo",
        "patrimonio",
        "ingresos",
        "gastos",
        "costos_ventas",
        "costos_produccion",
      ],
      informe_financiero: [
        "balance_general",
        "estado_resultados",
        "flujo_efectivo",
      ],
      naturaleza_cuenta: ["debito", "credito"],
      nivel_cuenta: ["clase", "grupo", "cuenta", "subcuenta", "auxiliar"],
      origen_cuenta: ["plantilla", "manual", "importacion"],
      perfil_empresa: ["contador", "revisor_fiscal"],
      tipo_cuenta: ["financiera", "orden"],
    },
  },
} as const
