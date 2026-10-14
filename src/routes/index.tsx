import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";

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
          onSubmit={(e) => { e.preventDefault(); navigate({ to: "/app" }); }}
        >
          <div className="lg:hidden"><Logo dark /></div>
          <div>
            <h2 className="text-2xl font-semibold">Iniciar sesión</h2>
            <p className="mt-1 text-sm text-muted-foreground">Ingresa con tu correo y contraseña.</p>
          </div>
          <Campo label="Correo electrónico"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="nombre@correo.com" /></Campo>
          <Campo label="Contraseña"><input type="password" required value={clave} onChange={(e) => setClave(e.target.value)} className="input" placeholder="••••••••" /></Campo>
          <button className="btn-primary w-full">Entrar</button>
          <p className="rounded-lg bg-secondary p-3 text-xs text-secondary-foreground">Fase 1 (demostración): el acceso aún no valida credenciales. La autenticación real se activará junto con la base de datos.</p>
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
