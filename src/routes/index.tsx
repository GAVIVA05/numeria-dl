import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Iniciar sesión · Conta DafLu" },
      { name: "description", content: "Accede a Conta DafLu, contabilidad multiempresa para Colombia." },
      { property: "og:title", content: "Conta DafLu" },
      { property: "og:description", content: "Software contable multiempresa en la nube para Colombia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    // Enlaces de invitación o recuperación llegan con el tipo en la dirección.
    if (/type=(invite|recovery)/.test(window.location.hash)) {
      navigate({ to: "/establecer-clave", hash: window.location.hash.slice(1), replace: true });
      return;
    }
    supabase.auth.getUser().then(({ data }) => { if (data.user) navigate({ to: "/app", replace: true }); });
  }, [navigate]);

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-brand p-12 text-primary-foreground lg:flex">
        <Logo />
        <div>
          <h1 className="text-4xl font-semibold leading-tight">Todas tus empresas,<br />una sola contabilidad ordenada.</h1>
          <p className="mt-4 max-w-md opacity-80">Lleva la contabilidad de varias empresas colombianas desde una sola cuenta, con la información de cada una aislada y protegida.</p>
        </div>
        <p className="flex items-center gap-2 text-sm opacity-70"><ShieldCheck className="size-4" /> Datos separados por empresa y por usuario autorizado</p>
      </aside>
      <main className="flex items-center justify-center p-6">
        <form
          className="w-full max-w-sm space-y-5"
          onSubmit={async (e) => {
            e.preventDefault(); setEnviando(true); setMsg(null);
            const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: clave });
            setEnviando(false);
            if (error) return setMsg({ ok: false, t: "Correo o contraseña incorrectos." });
            navigate({ to: "/app", replace: true });
          }}
        >
          <div className="lg:hidden"><Logo dark /></div>
          <div>
            <h2 className="text-2xl font-semibold">Iniciar sesión</h2>
            <p className="mt-1 text-sm text-muted-foreground">Ingresa con tu correo y contraseña.</p>
          </div>
          <Campo label="Correo electrónico"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="nombre@correo.com" autoComplete="email" /></Campo>
          <Campo label="Contraseña"><input type="password" required value={clave} onChange={(e) => setClave(e.target.value)} className="input" placeholder="••••••••" autoComplete="current-password" /></Campo>
          <button className="btn-primary w-full" disabled={enviando}>{enviando ? "Entrando…" : "Entrar"}</button>
          <button
            type="button"
            className="w-full text-sm font-medium text-primary underline"
            onClick={async () => {
              if (!email) return setMsg({ ok: false, t: "Escribe tu correo arriba y vuelve a pulsar aquí." });
              await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/establecer-clave` });
              setMsg({ ok: true, t: "Si el correo tiene una cuenta, recibirás un enlace para crear una nueva contraseña." });
            }}
          >¿Olvidaste tu contraseña?</button>
          {msg && <p className={`text-sm ${msg.ok ? "text-primary" : "text-destructive"}`}>{msg.t}</p>}
          <p className="rounded-lg bg-secondary p-3 text-xs text-secondary-foreground">El acceso es solo por invitación. No hay registro público.</p>
        </form>
      </main>
    </div>
  );
}

export function Campo({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block space-y-1.5"><span className="text-sm font-medium">{label}</span>{children}</label>;
}

export function Logo({ dark }: { dark?: boolean }) {
  return (
    <div className={`flex items-center gap-2 font-display text-lg font-semibold ${dark ? "text-foreground" : ""}`}>
      <span className="grid size-8 place-items-center rounded-lg bg-accent text-accent-foreground">D</span>
      Conta DafLu
    </div>
  );
}
