import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Search, Download, Pencil, Trash2, Eye } from "lucide-react";
import { MODULOS } from "@/lib/modulos";
import { useEmpresas, type Empresa } from "@/lib/empresas";
import { Campo } from "../index";

export const Route = createFileRoute("/_authenticated/app/$modulo")({
  head: ({ params }) => {
    const modulo = MODULOS.find((m) => m.slug === params.modulo);
    const title = `${modulo?.nombre ?? "Módulo"} · NUMERIA`;
    const description = modulo?.descripcion ?? "Contabilidad multiempresa en NUMERIA.";
    return { meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] };
  },
  loader: ({ params }) => {
    const m = MODULOS.find((x) => x.slug === params.modulo);
    if (!m) throw notFound();
    return { slug: m.slug };
  },
  component: ModuloPage,
});

function ModuloPage() {
  const { modulo: slug } = Route.useParams();
  const m = MODULOS.find((x) => x.slug === slug);
  if (!m) return null;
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

function Barra({ onNuevo, filtro, setFiltro }: { onNuevo?: (() => void) | undefined; filtro: string; setFiltro: (s: string) => void }) {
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

const VACIA: Omit<Empresa, "id"> = { razonSocial: "", nit: "", dv: "", direccion: "", ciudad: "", telefono: "", correo: "", actividadEconomica: "", moneda: "COP", periodoInicio: "", periodoFin: "", regimen: "Responsable de IVA", decimales: 2 };

function Empresas() {
  const { empresas, activa, guardar, eliminar, setActiva, cargarDemo, esAdmin, error, cargando } = useEmpresas();
  const [f, setF] = useState("");
  const [form, setForm] = useState<Empresa | null>(null);
  const [ver, setVer] = useState<Empresa | null>(null);
  const lista = empresas.filter((e) => (e.razonSocial + e.nit + e.ciudad).toLowerCase().includes(f.toLowerCase()));
  const set = (k: keyof Empresa, v: string | number) => setForm((p) => (p ? { ...p, [k]: v } : p));

  return (
    <div className="space-y-4">
      <Barra filtro={f} setFiltro={setF} onNuevo={esAdmin ? () => { setVer(null); setForm({ id: "", nueva: true, ...VACIA }); } : undefined} />
      {error && <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      {esAdmin ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed bg-secondary/50 p-3 text-sm">
          <span className="text-muted-foreground">Etapa de prueba: no registres información contable real todavía.</span>
          <button className="btn-outline ml-auto" onClick={cargarDemo}>Cargar empresas de demostración</button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Solo ves las empresas en las que tienes permiso. Únicamente la administradora puede crearlas o modificarlas.</p>
      )}
      {form && (
        <form
          className="space-y-5 rounded-2xl border bg-card p-5 shadow-card"
          onSubmit={async (e) => { e.preventDefault(); if (await guardar(form)) setForm(null); }}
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
            <Campo label="Teléfono"><input type="tel" className="input" value={form.telefono} onChange={(e) => set("telefono", e.target.value)} /></Campo>
            <Campo label="Correo electrónico"><input type="email" className="input" value={form.correo} onChange={(e) => set("correo", e.target.value)} /></Campo>
            <Campo label="Actividad económica (CIIU)"><input className="input" placeholder="Ej.: 4711 - Comercio al por menor" value={form.actividadEconomica} onChange={(e) => set("actividadEconomica", e.target.value)} /></Campo>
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
      {ver && !form && (
        <div className="rounded-2xl border bg-card p-5 shadow-card">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-semibold">{ver.razonSocial}{ver.demo && <span className="ml-2 rounded bg-accent px-2 py-0.5 text-xs text-accent-foreground">Demostración</span>}</h2>
            <button className="btn-outline" onClick={() => setVer(null)}>Cerrar</button>
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {([["NIT", `${ver.nit}-${ver.dv}`], ["Dirección", ver.direccion], ["Ciudad", ver.ciudad], ["Teléfono", ver.telefono], ["Correo", ver.correo], ["Actividad económica", ver.actividadEconomica], ["Periodo contable", `${ver.periodoInicio} → ${ver.periodoFin}`], ["Moneda", ver.moneda], ["Régimen", ver.regimen]] as const).map(([k, v]) => (
              <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v || "—"}</dd></div>
            ))}
          </dl>
        </div>
      )}
      <div className="overflow-x-auto rounded-2xl border bg-card shadow-card">
        <table className="tabla">
          <thead><tr><th>Razón social</th><th>NIT</th><th>Ciudad</th><th>Teléfono</th><th>Periodo</th><th></th></tr></thead>
          <tbody>
            {lista.length === 0 && <tr><td colSpan={6} className="py-12 text-center text-muted-foreground">{cargando ? "Cargando…" : "No hay empresas disponibles."}</td></tr>}
            {lista.map((e) => {
              const esActiva = activa?.id === e.id;
              return (
                <tr key={e.id}>
                  <td className="font-medium">{e.razonSocial}{e.demo && <span className="ml-2 rounded bg-accent px-1.5 py-0.5 text-xs text-accent-foreground">Demo</span>}</td>
                  <td>{e.nit}-{e.dv}</td><td>{e.ciudad}</td><td>{e.telefono}</td><td className="whitespace-nowrap">{e.periodoInicio} → {e.periodoFin}</td>
                  <td className="whitespace-nowrap text-right">
                    <button className={esActiva ? "btn-primary py-1 text-xs" : "btn-outline py-1 text-xs"} onClick={() => setActiva(e.id)} disabled={esActiva}>{esActiva ? "Activa" : "Seleccionar"}</button>
                    <button className="p-1.5 text-muted-foreground hover:text-primary" aria-label="Consultar" onClick={() => { setForm(null); setVer(e); }}><Eye className="size-4" /></button>
                    {esAdmin && <button className="p-1.5 text-muted-foreground hover:text-primary" aria-label="Editar" onClick={() => { setVer(null); setForm(e); }}><Pencil className="size-4" /></button>}
                    {esAdmin && <button className="p-1.5 text-muted-foreground hover:text-destructive" aria-label="Eliminar" onClick={() => confirm(`¿Eliminar ${e.razonSocial}?`) && eliminar(e.id)}><Trash2 className="size-4" /></button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
