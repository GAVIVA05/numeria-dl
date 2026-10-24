import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import { UserPlus, Trash2, Ban } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useEmpresas, NOMBRE_PERFIL, type Perfil } from "@/lib/empresas";
import { invitarUsuario } from "@/lib/invitaciones.functions";
import { Campo } from "../index";

export const Route = createFileRoute("/_authenticated/app/usuarios")({
  head: () => ({ meta: [{ title: "Usuarios y permisos · NUMERIA" }, { name: "description", content: "Invitaciones y permisos por empresa en NUMERIA." }, { property: "og:title", content: "Usuarios y permisos · NUMERIA" }, { property: "og:description", content: "Invitaciones y permisos por empresa en NUMERIA." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Usuarios,
});

type Miembro = { id: string; user_id: string; perfil: Perfil; email?: string | undefined };
type Invitacion = { id: string; email: string; perfil: Perfil; expira_en: string; aceptada_en: string | null; revocada: boolean };

function estado(i: Invitacion) {
  if (i.aceptada_en) return "Aceptada";
  if (i.revocada) return "Revocada";
  if (new Date(i.expira_en) < new Date()) return "Vencida";
  return "Pendiente";
}

function Usuarios() {
  const { activa, esAdmin } = useEmpresas();
  const invitar = useServerFn(invitarUsuario);
  const [miembros, setMiembros] = useState<Miembro[]>([]);
  const [invs, setInvs] = useState<Invitacion[]>([]);
  const [email, setEmail] = useState("");
  const [perfil, setPerfil] = useState<"contador" | "revisor_fiscal">("contador");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(async () => {
    if (!activa) return;
    const [m, i] = await Promise.all([
      supabase.from("empresa_miembros").select("id, user_id, perfil").eq("empresa_id", activa.id),
      supabase.from("invitaciones").select("*").eq("empresa_id", activa.id).order("created_at", { ascending: false }),
    ]);
    const ids = (m.data ?? []).map((x) => x.user_id);
    const p = ids.length ? await supabase.from("profiles").select("id, email").in("id", ids) : { data: [] };
    setMiembros((m.data ?? []).map((x) => ({ ...x, perfil: x.perfil as Perfil, email: p.data?.find((y) => y.id === x.user_id)?.email })));
    setInvs((i.data ?? []) as Invitacion[]);
  }, [activa]);
  useEffect(() => { cargar(); }, [cargar]);

  if (!esAdmin) return <p className="text-muted-foreground">Esta sección es exclusiva de la administradora del sistema.</p>;
  if (!activa) return <p className="text-muted-foreground">Registra o selecciona una empresa primero.</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Usuarios y permisos</h1>
        <p className="text-sm text-muted-foreground">Permisos para {activa.razonSocial}. Una misma persona puede tener perfiles distintos en cada empresa.</p>
      </div>
      <form
        className="grid gap-4 rounded-2xl border bg-card p-5 shadow-card sm:grid-cols-[1fr_14rem_auto] sm:items-end"
        onSubmit={async (e) => {
          e.preventDefault(); setEnviando(true); setMsg(null);
          try {
            const r = await invitar({ data: { empresaId: activa.id, email, perfil } });
            setMsg({ ok: true, t: r.yaExiste ? "Invitación registrada. La persona ya tiene cuenta: obtendrá el acceso en su próximo ingreso." : "Invitación enviada. El enlace del correo permite crear la contraseña; el permiso vence en 7 días." });
            setEmail(""); cargar();
          } catch (err) { setMsg({ ok: false, t: err instanceof Error ? err.message : "No se pudo invitar." }); }
          setEnviando(false);
        }}
      >
        <Campo label="Correo de la persona"><input type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nombre@correo.com" /></Campo>
        <Campo label="Perfil en esta empresa">
          <select className="input" value={perfil} onChange={(e) => setPerfil(e.target.value as typeof perfil)}>
            <option value="contador">Contador</option><option value="revisor_fiscal">Revisor fiscal</option>
          </select>
        </Campo>
        <button className="btn-primary" disabled={enviando}><UserPlus className="size-4" /> {enviando ? "Enviando…" : "Invitar"}</button>
        {msg && <p className={`text-sm sm:col-span-3 ${msg.ok ? "text-primary" : "text-destructive"}`}>{msg.t}</p>}
      </form>

      <section className="overflow-x-auto rounded-2xl border bg-card shadow-card">
        <table className="tabla">
          <thead><tr><th>Persona con acceso</th><th>Perfil</th><th></th></tr></thead>
          <tbody>
            {miembros.length === 0 && <tr><td colSpan={3} className="py-8 text-center text-muted-foreground">Nadie más tiene acceso a esta empresa.</td></tr>}
            {miembros.map((m) => (
              <tr key={m.id}>
                <td>{m.email ?? "—"}</td><td>{NOMBRE_PERFIL[m.perfil]}</td>
                <td className="text-right"><button className="p-1.5 text-muted-foreground hover:text-destructive" aria-label="Quitar acceso" onClick={async () => { if (confirm("¿Quitar el acceso a esta empresa?")) { await supabase.from("empresa_miembros").delete().eq("id", m.id); cargar(); } }}><Trash2 className="size-4" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="overflow-x-auto rounded-2xl border bg-card shadow-card">
        <table className="tabla">
          <thead><tr><th>Invitación</th><th>Perfil</th><th>Vence</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            {invs.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Sin invitaciones.</td></tr>}
            {invs.map((i) => (
              <tr key={i.id}>
                <td>{i.email}</td><td>{NOMBRE_PERFIL[i.perfil]}</td><td className="whitespace-nowrap">{new Date(i.expira_en).toLocaleDateString("es-CO")}</td><td>{estado(i)}</td>
                <td className="text-right">{estado(i) === "Pendiente" && <button className="p-1.5 text-muted-foreground hover:text-destructive" aria-label="Revocar" onClick={async () => { await supabase.from("invitaciones").update({ revocada: true }).eq("id", i.id); cargar(); }}><Ban className="size-4" /></button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
