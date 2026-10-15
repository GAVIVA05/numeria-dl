import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Entrada = z.object({
  empresaId: z.string().uuid(),
  email: z.string().trim().toLowerCase().email().max(255),
  perfil: z.enum(["contador", "revisor_fiscal"]),
});

/** Crea una invitación (solo administradora) y envía el correo de acceso si la persona aún no tiene cuenta. */
export const invitarUsuario = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => Entrada.parse(d))
  .handler(async ({ data, context }) => {
    const { data: esAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!esAdmin) throw new Error("Solo la administradora puede invitar usuarios.");

    // La inserción pasa por las reglas de la base de datos como la usuaria actual.
    const { error } = await context.supabase.from("invitaciones").insert({
      empresa_id: data.empresaId, email: data.email, perfil: data.perfil,
    });
    if (error) throw new Error("No se pudo crear la invitación: " + error.message);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const origen = new URL(getRequest()?.url ?? "http://localhost").origin;
    const { error: e2 } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
      redirectTo: `${origen}/establecer-clave`,
    });
    // Si ya tiene cuenta, la invitación queda registrada y se acepta en su próximo ingreso.
    const yaExiste = !!e2 && /already|registered|exists/i.test(e2.message);
    if (e2 && !yaExiste) throw new Error("La invitación quedó registrada, pero el correo no se pudo enviar: " + e2.message);
    return { correoEnviado: !e2, yaExiste };
  });
