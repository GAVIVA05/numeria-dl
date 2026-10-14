import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Search, Download, Pencil, Trash2 } from "lucide-react";
import { MODULOS } from "@/lib/modulos";
import { useEmpresas, type Empresa } from "@/lib/empresas";
import { Campo } from "./index";

export const Route = createFileRoute("/app/$modulo")({
  loader: ({ params }) => {
    const m = MODULOS.find((x) => x.slug === params.modulo);
    if (!m) throw notFound();
    return { slug: m.slug };
  },
  component: ModuloPage,
});

function ModuloPage() {
  const { slug } = Route.useLoaderData();
  const m = MODULOS.find((x) => x.slug === slug)!;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{m.nombre}</h1>
          <p className="text-sm text-muted-foreground">{m.descripcion}</p>
        </div>
      </div>
      {slug === "empresas" ? <Empresas /> : <Generico columnas={m.columnas} />}
    </div>
  );
}

function Barra({ onNuevo, filtro, setFiltro }: { onNuevo?: () => void; filtro: string; setFiltro: (s: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <div className="relative min-w-48 flex-1">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input className="input pl-9" placeholder="Buscar…" value={filtro} onChange={(e) => setFiltro(e.target.value)} />
      </div>
      <button className="btn-outline" disabled title="Disponible en una próxima fase"><Download className="size-4" /> Exportar</button>
      <button className="btn-primary" onClick={onNuevo} disabled={!onNuevo}><Plus className="size-4" /> Nuevo</button>
    </div>
  );
}

function Generico({ columnas }: { columnas: string[] }) {
  const [f, setF] = useState("");
  const { activa } = useEmpresas();
  return (
    <div className="space-y-4">
      <Barra filtro={f} setFiltro={setF} />
      <div className="overflow-x-auto rounded-2xl border bg-card shadow-card">
        <table className="tabla">
          <thead><tr>{columnas.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody><tr><td colSpan={columnas.length} className="py-12 text-center text-muted-foreground">
            {activa ? `Sin registros para ${activa.razonSocial}. Este módulo se habilitará en una próxima etapa.` : "Selecciona o registra una empresa primero."}
          </td></tr></tbody>
        </table>
      </div>
    </div>
  );
}

const VACIA: Omit<Empresa, "id"> = { razonSocial: "", nit: "", dv: "", direccion: "", ciudad: "", moneda: "COP", periodoInicio: "", periodoFin: "", regimen: "Responsable de IVA", decimales: 2 };

function Empresas() {
  const { empresas, guardar, eliminar } = useEmpresas();
  const [f, setF] = useState("");
  const [form, setForm] = useState<Empresa | null>(null);
  const lista = empresas.filter((e) => (e.razonSocial + e.nit).toLowerCase().includes(f.toLowerCase()));
  const set = (k: keyof Empresa, v: string | number) => setForm((p) => (p ? { ...p, [k]: v } : p));

  return (
    <div className="space-y-4">
      <Barra filtro={f} setFiltro={setF} onNuevo={() => setForm({ id: crypto.randomUUID(), ...VACIA })} />
      {form && (
        <form
          className="space-y-5 rounded-2xl border bg-card p-5 shadow-card"
          onSubmit={(e) => { e.preventDefault(); guardar(form); setForm(null); }}
        >
          <h2 className="font-semibold">Datos de la empresa</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2"><Campo label="Razón social *"><input required className="input" value={form.razonSocial} onChange={(e) => set("razonSocial", e.target.value)} /></Campo></div>
            <div className="grid grid-cols-[1fr_4rem] gap-2">
              <Campo label="NIT *"><input required inputMode="numeric" pattern="[0-9]{5,15}" className="input" value={form.nit} onChange={(e) => set("nit", e.target.value)} /></Campo>
              <Campo label="DV"><input required maxLength={1} pattern="[0-9]" className="input" value={form.dv} onChange={(e) => set("dv", e.target.value)} /></Campo>
            </div>
            <div className="sm:col-span-2"><Campo label="Dirección"><input className="input" value={form.direccion} onChange={(e) => set("direccion", e.target.value)} /></Campo></div>
            <Campo label="Ciudad"><input className="input" value={form.ciudad} onChange={(e) => set("ciudad", e.target.value)} /></Campo>
          </div>
          <h2 className="font-semibold">Configuración contable</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Campo label="Moneda"><select className="input" value={form.moneda} onChange={(e) => set("moneda", e.target.value)}><option value="COP">Peso colombiano (COP)</option><option value="USD">Dólar (USD)</option></select></Campo>
            <Campo label="Inicio del periodo *"><input required type="date" className="input" value={form.periodoInicio} onChange={(e) => set("periodoInicio", e.target.value)} /></Campo>
            <Campo label="Fin del periodo *"><input required type="date" min={form.periodoInicio} className="input" value={form.periodoFin} onChange={(e) => set("periodoFin", e.target.value)} /></Campo>
            <Campo label="Régimen"><select className="input" value={form.regimen} onChange={(e) => set("regimen", e.target.value)}><option>Responsable de IVA</option><option>No responsable de IVA</option><option>Régimen simple</option></select></Campo>
            <Campo label="Decimales"><select className="input" value={form.decimales} onChange={(e) => set("decimales", Number(e.target.value))}><option value={0}>0</option><option value={2}>2</option></select></Campo>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={() => setForm(null)}>Cancelar</button>
            <button className="btn-primary">Guardar empresa</button>
          </div>
        </form>
      )}
      <div className="overflow-x-auto rounded-2xl border bg-card shadow-card">
        <table className="tabla">
          <thead><tr><th>Razón social</th><th>NIT</th><th>Ciudad</th><th>Moneda</th><th>Periodo</th><th></th></tr></thead>
          <tbody>
            {lista.length === 0 && <tr><td colSpan={6} className="py-12 text-center text-muted-foreground">No hay empresas registradas.</td></tr>}
            {lista.map((e) => (
              <tr key={e.id}>
                <td className="font-medium">{e.razonSocial}</td><td>{e.nit}-{e.dv}</td><td>{e.ciudad}</td><td>{e.moneda}</td><td className="whitespace-nowrap">{e.periodoInicio} → {e.periodoFin}</td>
                <td className="whitespace-nowrap text-right">
                  <button className="p-1.5 text-muted-foreground hover:text-primary" aria-label="Editar" onClick={() => setForm(e)}><Pencil className="size-4" /></button>
                  <button className="p-1.5 text-muted-foreground hover:text-destructive" aria-label="Eliminar" onClick={() => confirm(`¿Eliminar ${e.razonSocial}?`) && eliminar(e.id)}><Trash2 className="size-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
