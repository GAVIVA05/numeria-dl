import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Empresa = {
  id: string;
  razonSocial: string;
  nit: string;
  dv: string;
  direccion: string;
  ciudad: string;
  moneda: string;
  periodoInicio: string;
  periodoFin: string;
  regimen: string;
  decimales: number;
};

type Ctx = {
  empresas: Empresa[];
  activa: Empresa | null;
  setActiva: (id: string) => void;
  guardar: (e: Empresa) => void;
  eliminar: (id: string) => void;
};

const EmpresasContext = createContext<Ctx | null>(null);
const KEY = "contadaflu.empresas.v1"; // Fase 1: almacenamiento local temporal, se reemplazará por la base de datos.

export function EmpresasProvider({ children }: { children: ReactNode }) {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [activaId, setActivaId] = useState<string | null>(null);
  const [cargado, setCargado] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        setEmpresas(d.empresas ?? []);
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
        eliminar: (id) => setEmpresas((prev) => prev.filter((p) => p.id !== id)),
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
