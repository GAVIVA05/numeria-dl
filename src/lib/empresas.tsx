import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Empresa = {
  id: string;
  razonSocial: string;
  nit: string;
  dv: string;
  direccion: string;
  ciudad: string;
  telefono: string;
  correo: string;
  actividadEconomica: string;
  moneda: string;
  periodoInicio: string;
  periodoFin: string;
  regimen: string;
  decimales: number;
  demo?: boolean;
  nueva?: boolean;
};

export type Perfil = "administradora" | "contador" | "revisor_fiscal";

/** Todo registro contable lleva empresaId; la base de datos filtra por permisos. */
export type RegistroEmpresa = { id: string; empresaId: string };

type Fila = {
  id: string; razon_social: string; nit: string; dv: string; direccion: string; ciudad: string; telefono: string;
  correo: string; actividad_economica: string; moneda: string; periodo_inicio: string; periodo_fin: string;
  regimen: string; decimales: number; demo: boolean;
};

const deFila = (f: Fila): Empresa => ({
  id: f.id, razonSocial: f.razon_social, nit: f.nit, dv: f.dv, direccion: f.direccion, ciudad: f.ciudad,
  telefono: f.telefono, correo: f.correo, actividadEconomica: f.actividad_economica, moneda: f.moneda,
  periodoInicio: f.periodo_inicio, periodoFin: f.periodo_fin, regimen: f.regimen, decimales: f.decimales, demo: f.demo,
});
const aFila = (e: Empresa) => ({
  razon_social: e.razonSocial, nit: e.nit, dv: e.dv, direccion: e.direccion, ciudad: e.ciudad, telefono: e.telefono,
  correo: e.correo, actividad_economica: e.actividadEconomica, moneda: e.moneda, periodo_inicio: e.periodoInicio,
  periodo_fin: e.periodoFin, regimen: e.regimen, decimales: e.decimales, demo: !!e.demo,
});

type Ctx = {
  empresas: Empresa[];
  activa: Empresa | null;
  esAdmin: boolean;
  email: string;
  perfilEn: (empresaId: string) => Perfil | null;
  cargando: boolean;
  error: string | null;
  setActiva: (id: string) => void;
  guardar: (e: Empresa) => Promise<boolean>;
  eliminar: (id: string) => Promise<void>;
  cargarDemo: () => Promise<void>;
  recargar: () => Promise<void>;
};

const EmpresasContext = createContext<Ctx | null>(null);
const KEY_ACTIVA = "contadaflu.empresaActiva";

const BASE = { moneda: "COP", regimen: "Responsable de IVA", decimales: 2, periodoInicio: "2026-01-01", periodoFin: "2026-12-31", demo: true };
const DEMO: Omit<Empresa, "id">[] = [
  { ...BASE, razonSocial: "Empresa Demo Uno S.A.S.", nit: "900000001", dv: "0", direccion: "Calle Demo 1", ciudad: "Bogotá", telefono: "000 000 0000", correo: "demo1@ejemplo.com", actividadEconomica: "4711 - Comercio al por menor (demo)" },
  { ...BASE, razonSocial: "Empresa Demo Dos S.A.S.", nit: "900000002", dv: "0", direccion: "Carrera Demo 2", ciudad: "Medellín", telefono: "000 000 0000", correo: "demo2@ejemplo.com", actividadEconomica: "6201 - Desarrollo de software (demo)" },
];

export function EmpresasProvider({ children }: { children: ReactNode }) {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [activaId, setActivaId] = useState<string | null>(null);
  const [esAdmin, setEsAdmin] = useState(false);
  const [email, setEmail] = useState("");
  const [membresias, setMembresias] = useState<Record<string, Perfil>>({});
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    setError(null);
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    setEmail(u.user.email ?? "");
    await supabase.rpc("aceptar_invitaciones");
    const [roles, emp, mem] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", u.user.id),
      supabase.from("empresas").select("*").order("razon_social"),
      supabase.from("empresa_miembros").select("empresa_id, perfil").eq("user_id", u.user.id),
    ]);
    if (emp.error) setError("No se pudieron cargar las empresas.");
    setEsAdmin(!!roles.data?.some((r) => r.role === "admin"));
    setEmpresas((emp.data ?? []).map(deFila));
    setMembresias(Object.fromEntries((mem.data ?? []).map((m) => [m.empresa_id, m.perfil as Perfil])));
    setCargando(false);
  }, []);

  useEffect(() => {
    setActivaId(localStorage.getItem(KEY_ACTIVA));
    recargar();
  }, [recargar]);

  const setActiva = (id: string) => { setActivaId(id); localStorage.setItem(KEY_ACTIVA, id); };
  const activa = empresas.find((e) => e.id === activaId) ?? empresas[0] ?? null;

  return (
    <EmpresasContext.Provider
      value={{
        empresas, activa, esAdmin, email, cargando, error, setActiva, recargar,
        perfilEn: (id) => (esAdmin ? "administradora" : membresias[id] ?? null),
        guardar: async (e) => {
          const q = e.nueva
            ? supabase.from("empresas").insert(aFila(e))
            : supabase.from("empresas").update(aFila(e)).eq("id", e.id);
          const { error } = await q;
          if (error) { setError("No se pudo guardar la empresa: " + error.message); return false; }
          await recargar();
          return true;
        },
        eliminar: async (id) => {
          const { error } = await supabase.from("empresas").delete().eq("id", id);
          if (error) setError("No se pudo eliminar la empresa.");
          await recargar();
        },
        cargarDemo: async () => {
          const faltan = DEMO.filter((d) => !empresas.some((p) => p.nit === d.nit));
          if (faltan.length) {
            const { error } = await supabase.from("empresas").insert(faltan.map((d) => aFila({ ...d, id: "" })));
            if (error) setError("No se pudieron cargar las empresas de demostración.");
          }
          await recargar();
        },
      }}
    >
      {children}
    </EmpresasContext.Provider>
  );
}

export function useEmpresas() {
  const c = useContext(EmpresasContext);
  if (!c) throw new Error("useEmpresas fuera de EmpresasProvider");
  return c;
}

export const NOMBRE_PERFIL: Record<Perfil, string> = {
  administradora: "Administradora del sistema",
  contador: "Contador",
  revisor_fiscal: "Revisor fiscal",
};
