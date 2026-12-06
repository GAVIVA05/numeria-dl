import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import type { Perfil } from "@/lib/empresas";

export type Cuenta = Tables<"cuentas_contables">;
export type Plantilla = Tables<"plantillas_contables">;
export const SIN_PERMISO = "No tiene permisos para realizar esta acción en esta empresa";

export function puedeEditarCatalogo(perfil: Perfil | null) {
  return perfil === "administradora" || perfil === "contador";
}

export function nivelCodigo(codigo: string): Cuenta["nivel"] | null {
  if (!/^[0-9]+$/.test(codigo)) return null;
  switch (codigo.length) {
    case 1: return "clase";
    case 2: return "grupo";
    case 4: return "cuenta";
    case 6: return "subcuenta";
    default: return codigo.length >= 8 ? "auxiliar" : null;
  }
}

export function sugerencia(codigo: string): { naturaleza: Cuenta["naturaleza"]; clasificacion: Cuenta["clasificacion_financiera"] } {
  const clase = codigo.charAt(0);
  const clasificaciones: Record<string, Cuenta["clasificacion_financiera"]> = {
    "1": "activo", "2": "pasivo", "3": "patrimonio", "4": "ingresos", "5": "gastos", "6": "costos_ventas", "7": "costos_produccion",
  };
  let credito = ["2", "3", "4", "9"].includes(clase);
  if (["8", "9"].includes(clase) && ["4", "5", "6"].includes(codigo.charAt(1))) credito = !credito;
  return { naturaleza: credito ? "credito" : "debito", clasificacion: clasificaciones[clase] ?? null };
}

export function verificarEscritura<T>(filas: T[] | null) {
  const fila = filas?.[0];
  if (!fila) throw new Error(SIN_PERMISO);
  return fila;
}

export function mensajeCatalogo(error: unknown) {
  const e = error as { code?: string; message?: string };
  if (e?.code === "23505") return "Ya existe una cuenta con este código en la empresa.";
  if (e?.code === "42501") return SIN_PERMISO;
  return e?.message ?? "No se pudo completar la operación. Intente nuevamente.";
}

export const catalogoOptions = (empresaId: string) => queryOptions({
  queryKey: ["catalogo", empresaId],
  queryFn: async () => {
    const cuentas: Cuenta[] = [];
    // The tree needs every parent. Each request is explicitly paginated, not silently capped at 1000.
    for (let desde = 0; ; desde += 500) {
      const { data, error } = await supabase.from("cuentas_contables").select("*").eq("empresa_id", empresaId).order("codigo").range(desde, desde + 499);
      if (error) throw error;
      cuentas.push(...(data ?? []));
      if ((data?.length ?? 0) < 500) break;
    }
    const { data: plantillas, error } = await supabase.from("plantillas_contables").select("*").eq("publicada", true).order("version", { ascending: false }).limit(100);
    if (error) throw error;
    return { cuentas, plantillas: plantillas ?? [] };
  },
  staleTime: 0,
});

export async function guardarCuenta(empresaId: string, cuenta: Cuenta) {
  const nivel = nivelCodigo(cuenta.codigo);
  if (!nivel) throw new Error("El código debe contener 1, 2, 4, 6 u 8 o más dígitos.");
  if (!cuenta.nombre.trim()) throw new Error("Ingrese el nombre de la cuenta.");
  const { data: usuario, error: errorUsuario } = await supabase.auth.getUser();
  if (errorUsuario || !usuario.user) throw new Error("Inicie sesión nuevamente.");
  const valores: TablesInsert<"cuentas_contables"> = {
    empresa_id: empresaId, codigo: cuenta.codigo, nombre: cuenta.nombre.trim(), cuenta_superior_id: cuenta.cuenta_superior_id,
    naturaleza: cuenta.naturaleza, nivel, tipo_cuenta: ["8", "9"].includes(cuenta.codigo.charAt(0)) ? "orden" : "financiera",
    clasificacion_financiera: sugerencia(cuenta.codigo).clasificacion, motivo_excepcion: cuenta.motivo_excepcion?.trim() || null,
    configuracion_orden: cuenta.configuracion_orden, permite_movimientos: cuenta.permite_movimientos && cuenta.activa,
    exige_tercero: cuenta.exige_tercero, exige_centro_costos: cuenta.exige_centro_costos,
    cuenta_bancaria: cuenta.cuenta_bancaria, cuenta_impuestos: cuenta.cuenta_impuestos, permite_conciliacion: cuenta.permite_conciliacion,
    activa: cuenta.activa, created_by: usuario.user.id, updated_by: usuario.user.id,
  };
  const q = cuenta.id
    ? supabase.from("cuentas_contables").update(valores).eq("empresa_id", empresaId).eq("id", cuenta.id)
    : supabase.from("cuentas_contables").insert(valores);
  const { data, error } = await q.select("id");
  if (error) throw error;
  return verificarEscritura(data);
}

export function cuentaVacia(empresaId: string): Cuenta {
  return { id: "", empresa_id: empresaId, codigo: "", nombre: "", naturaleza: "debito", nivel: "clase", tipo_cuenta: "financiera",
    clasificacion_financiera: "activo", cuenta_superior_id: null, configuracion_orden: null, motivo_excepcion: null,
    permite_movimientos: false, exige_tercero: false, exige_centro_costos: false, cuenta_bancaria: false, cuenta_impuestos: false,
    permite_conciliacion: false, activa: true, origen: "manual", plantilla_cuenta_id: null,
    created_at: "", updated_at: "", created_by: "", updated_by: "" };
}