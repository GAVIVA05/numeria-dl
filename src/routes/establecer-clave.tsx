import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Campo, Logo } from "./index";

export const Route = createFileRoute("/establecer-clave")({
  head: () => ({
    meta: [
      { title: "Crear contraseña · Conta DafLu" },
      { name: "description", content: "Crea o restablece tu contraseña de Conta DafLu." },
      { property: "og:title", content: "Crear contraseña · Conta DafLu" },
      { property: "og:description", content: "Crea o restablece tu contraseña de Conta DafLu." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EstablecerClave,
});

function EstablecerClave() {
  const navigate = useNavigate();
  const [listo, setListo] = useState(false);
  const [clave, setClave] = useState("");
  const [clave2, setClave2] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { if (s) setListo(true); });
    supabase.auth.getSession().then(({ data: d }) => { if (d.session) setListo(true); });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <form
        className="w-full max-w-sm space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (clave.length < 8) return setMsg("La contraseña debe tener al menos 8 caracteres.");
          if (clave !== clave2) return setMsg("Las contraseñas no coinciden.");
          const { error } = await supabase.auth.updateUser({ password: clave });
          if (error) return setMsg(/pwned|leak|weak/i.test(error.message) ? "Esa contraseña aparece en filtraciones conocidas o es débil. Elige otra." : "No se pudo guardar: " + error.message);
          navigate({ to: "/app", replace: true });
        }}
      >
        <Logo dark />
        <div>
          <h2 className="text-2xl font-semibold">Crea tu contraseña</h2>
          <p className="mt-1 text-sm text-muted-foreground">Mínimo 8 caracteres. No la compartas con nadie.</p>
        </div>
        {!listo ? (
          <p className="rounded-lg bg-secondary p-3 text-sm">Abre esta página desde el enlace que llegó a tu correo. Si el enlace venció, solicita uno nuevo desde «¿Olvidaste tu contraseña?».</p>
        ) : (
          <>
            <Campo label="Nueva contraseña"><input type="password" required className="input" value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="new-password" /></Campo>
            <Campo label="Repite la contraseña"><input type="password" required className="input" value={clave2} onChange={(e) => setClave2(e.target.value)} autoComplete="new-password" /></Campo>
            <button className="btn-primary w-full">Guardar contraseña</button>
          </>
        )}
        {msg && <p className="text-sm text-destructive">{msg}</p>}
      </form>
    </main>
  );
}
