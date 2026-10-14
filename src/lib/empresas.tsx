import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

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
};

/**
 * Estructura preparada para separar los datos por empresa.
 * Todo registro contable lleva empresaId; nunca se consulta sin filtrar por la empresa activa.
 */
export type RegistroEmpresa = { id: string; empresaId: string };
export type Tercero = RegistroEmpresa & { identificacion: string; nombre: string; tipo: string; ciudad: string };
export type CuentaContable = RegistroEmpresa & { codigo: string; nombre: string; naturaleza: "Débito" | "Crédito"; nivel: number };
export type Comprobante = RegistroEmpresa & { numero: string; tipo: string; fecha: string; terceroId: string };
export type CuentaBancaria = RegistroEmpresa & { banco: string; numero: string; tipo: string };
export type Producto = RegistroEmpresa & { codigo: string; nombre: string; unidad: string };

export function deEmpresa<T extends RegistroEmpresa>(lista: T[], empresaId: string | undefined): T[] {
  return empresaId ? lista.filter((r) => r.empresaId === empresaId) : [];
}

type Ctx = {
  empresas: Empresa[];
  activa: Empresa | null;
  setActiva: (id: string) => void;
  guardar: (e: Empresa) => void;
  eliminar: (id: string) => void;
  cargarDemo: () => void;
};

const EmpresasContext = createContext<Ctx | null>(null);
const KEY = "contadaflu.empresas.v1"; // Almacenamiento temporal del navegador; se reemplazará por la base de datos.

const BASE = { moneda: "COP", regimen: "Responsable de IVA", decimales: 2, periodoInicio: "2026-01-01", periodoFin: "2026-12-31", demo: true };
const DEMO: Empresa[] = [
  { ...BASE, id: "demo-1", razonSocial: "Empresa Demo Uno S.A.S.", nit: "900000001", dv: "0", direccion: "Calle Demo 1", ciudad: "Bogotá", telefono: "000 000 0000", correo: "demo1@ejemplo.com", actividadEconomica: "4711 - Comercio al por menor (demo)" },
  { ...BASE, id: "demo-2", razonSocial: "Empresa Demo Dos S.A.S.", nit: "900000002", dv: "0", direccion: "Carrera Demo 2", ciudad: "Medellín", telefono: "000 000 0000", correo: "demo2@ejemplo.com", actividadEconomica: "6201 - Desarrollo de software (demo)" },
];

export function EmpresasProvider({ children }: { children: ReactNode }) {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [activaId, setActivaId] = useState<string | null>(null);
  const [cargado, setCargado] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        setEmpresas((d.empresas ?? []).map((e: Partial<Empresa>) => ({ telefono: "", correo: "", actividadEconomica: "", ...e })));
        setActivaId(d.activaId ?? null);
      }
    } catch {}
    setCargado(true);
  }, []);

  useEffect(() => {
    if (cargado) localStorage.setItem(KEY, JSON.stringify({ empresas, activaId }));
  }, [empresas, activaId, cargado]);

  const activa = empresas.find((e) => e.id === activaId) ?? empresas[0] ?? null;

  return (
    <EmpresasContext.Provider
      value={{
        empresas,
        activa,
        setActiva: setActivaId,
        guardar: (e) =>
          setEmpresas((prev) => {
            const existe = prev.some((p) => p.id === e.id);
            if (!existe && prev.length === 0) setActivaId(e.id);
            return existe ? prev.map((p) => (p.id === e.id ? e : p)) : [...prev, e];
          }),
        eliminar: (id) => {
          setEmpresas((prev) => prev.filter((p) => p.id !== id));
          if (activaId === id) setActivaId(null);
        },
        cargarDemo: () => setEmpresas((prev) => [...prev, ...DEMO.filter((d) => !prev.some((p) => p.id === d.id))]),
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
