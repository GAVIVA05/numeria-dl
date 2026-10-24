import { createFileRoute, Link } from "@tanstack/react-router";
import { TrendingUp, Wallet, Scale, PiggyBank, Building2 } from "lucide-react";
import { useEmpresas } from "@/lib/empresas";
import { MODULOS } from "@/lib/modulos";

export const Route = createFileRoute("/_authenticated/app/")({
  head: () => ({ meta: [
    { title: "Inicio · NUMERIA" },
    { name: "description", content: "Resumen y empresas activas en NUMERIA." },
    { property: "og:title", content: "Inicio · NUMERIA" },
    { property: "og:description", content: "Resumen y empresas activas en NUMERIA." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Panel,
});

const INDICADORES = [
  { nombre: "Activos totales", icono: Wallet },
  { nombre: "Pasivos totales", icono: Scale },
  { nombre: "Patrimonio", icono: PiggyBank },
  { nombre: "Utilidad del periodo", icono: TrendingUp },
];

function Panel() {
  const { activa, empresas, setActiva } = useEmpresas();
  if (!activa)
    return (
      <div className="mx-auto mt-12 max-w-md rounded-2xl border bg-card p-8 text-center shadow-card">
        <Building2 className="mx-auto size-10 text-primary" />
        <h1 className="mt-4 text-xl font-semibold">Bienvenida a NUMERIA</h1>
        <p className="mt-2 text-sm text-muted-foreground">Registra tu primera empresa o carga las de demostración para empezar.</p>
        <Link to="/app/$modulo" params={{ modulo: "empresas" }} className="btn-primary mt-6 inline-flex">Ir a Empresas</Link>
      </div>
    );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{activa.razonSocial}{activa.demo && <span className="ml-2 rounded bg-accent px-2 py-0.5 align-middle text-xs text-accent-foreground">Demostración</span>}</h1>
          <p className="text-sm text-muted-foreground">NIT {activa.nit}-{activa.dv} · Periodo {activa.periodoInicio} a {activa.periodoFin} · {activa.moneda}</p>
        </div>
        <label className="text-sm">
          <span className="mb-1 block text-muted-foreground">Empresa activa</span>
          <select className="input min-w-56" value={activa.id} onChange={(e) => setActiva(e.target.value)}>
            {empresas.map((e) => <option key={e.id} value={e.id}>{e.razonSocial}</option>)}
          </select>
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {INDICADORES.map((i) => (
          <div key={i.nombre} className="rounded-2xl border bg-card p-5 shadow-card">
            <div className="flex items-center justify-between text-sm text-muted-foreground">{i.nombre}<i.icono className="size-4" /></div>
            <p className="mt-3 font-display text-2xl font-semibold text-muted-foreground">—</p>
            <p className="mt-1 text-xs text-muted-foreground">Sin movimientos registrados</p>
          </div>
        ))}
      </div>
      <div className="rounded-2xl border bg-card p-5 shadow-card">
        <h2 className="font-semibold">Accesos rápidos</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {MODULOS.slice(1).map((m) => (
            <Link key={m.slug} to="/app/$modulo" params={{ modulo: m.slug }} className="flex flex-col items-center gap-2 rounded-xl border p-4 text-center text-sm hover:border-primary hover:bg-secondary">
              <m.icono className="size-5 text-primary" />{m.nombre}
            </Link>
          ))}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Los indicadores se calcularán a partir de los comprobantes contables cuando se registren. No se muestran cifras de ejemplo.</p>
    </div>
  );
}
