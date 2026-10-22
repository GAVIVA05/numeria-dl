import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LayoutDashboard, Menu, X, LogOut, UserCog, KeyRound } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { NOMBRE_PERFIL } from "@/lib/empresas";
import { EmpresasProvider, useEmpresas } from "@/lib/empresas";
import { MODULOS } from "@/lib/modulos";
import { Logo } from "../index";

export const Route = createFileRoute("/_authenticated/app")({
  head: () => ({ meta: [{ title: "Panel · Conta DafLu" }, { name: "description", content: "Panel contable multiempresa." }] }),
  component: () => (
    <EmpresasProvider>
      <Shell />
    </EmpresasProvider>
  ),
});

function Shell() {
  const [abierto, setAbierto] = useState(false);
  const { empresas, activa, setActiva, esAdmin, email, perfilEn, cargando } = useEmpresas();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const salir = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  };
  const perfil = activa ? perfilEn(activa.id) : esAdmin ? "administradora" : null;
  const navCls = "flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";
  const activeCls = { className: "bg-sidebar-accent text-sidebar-accent-foreground font-semibold" };
  return (
    <div className="flex min-h-screen">
      {abierto && <div className="fixed inset-0 z-30 bg-foreground/40 lg:hidden" onClick={() => setAbierto(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-sidebar p-4 text-sidebar-foreground transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${abierto ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-6 flex items-center justify-between px-2 text-sidebar-accent-foreground">
          <Logo />
          <button className="lg:hidden" onClick={() => setAbierto(false)} aria-label="Cerrar menú"><X className="size-5" /></button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto" onClick={() => setAbierto(false)}>
          <Link to="/app" activeOptions={{ exact: true }} className={navCls} activeProps={activeCls}><LayoutDashboard className="size-4" /> Inicio</Link>
          <p className="px-3 pb-1 pt-4 text-xs uppercase tracking-wider text-sidebar-foreground/50">Módulos</p>
          {MODULOS.map((m) => (
            <Link key={m.slug} to="/app/$modulo" params={{ modulo: m.slug }} className={navCls} activeProps={activeCls}>
              <m.icono className="size-4" /> {m.nombre}
            </Link>
          ))}
          {esAdmin && (
            <>
              <p className="px-3 pb-1 pt-4 text-xs uppercase tracking-wider text-sidebar-foreground/50">Administración</p>
              <Link to="/app/usuarios" className={navCls} activeProps={activeCls}><UserCog className="size-4" /> Usuarios y permisos</Link>
            </>
          )}
        </nav>
        <button onClick={salir} className={navCls}><LogOut className="size-4" /> Cerrar sesión</button>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b bg-card/90 px-4 py-3 backdrop-blur lg:px-8">
          <button className="lg:hidden" onClick={() => setAbierto(true)} aria-label="Abrir menú"><Menu className="size-5" /></button>
          <span className="hidden text-sm text-muted-foreground sm:inline">Empresa:</span>
          {empresas.length ? (
            <select className="input max-w-xs py-1.5" value={activa?.id} onChange={(e) => setActiva(e.target.value)} aria-label="Seleccionar empresa">
              {empresas.map((e) => <option key={e.id} value={e.id}>{e.razonSocial}</option>)}
            </select>
          ) : (
            <Link to="/app/$modulo" params={{ modulo: "empresas" }} className="text-sm font-medium text-primary underline">Registrar primera empresa</Link>
          )}
          <span className="ml-auto hidden text-right text-xs leading-tight text-muted-foreground md:block">{email}<br />{cargando ? "Cargando…" : perfil ? NOMBRE_PERFIL[perfil] : "Sin permisos"}</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button aria-label="Menú de perfil" className="grid size-8 place-items-center rounded-full bg-secondary text-xs font-semibold md:ml-0 ml-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">{email.slice(0, 2).toUpperCase()}</button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel className="font-normal">
                <p className="truncate text-sm font-semibold" data-testid="perfil-email">{email}</p>
                <p className="text-xs text-muted-foreground" data-testid="perfil-rol">{cargando ? "Cargando…" : perfil ? NOMBRE_PERFIL[perfil] : "Sin permisos"}{activa && !esAdmin ? ` · ${activa.razonSocial}` : ""}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => navigate({ to: "/establecer-clave" })}><KeyRound className="size-4" /> Cambiar contraseña</DropdownMenuItem>
              {esAdmin && (
                <DropdownMenuItem onSelect={() => navigate({ to: "/app/usuarios" })}><UserCog className="size-4" /> Usuarios y permisos</DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={salir}><LogOut className="size-4" /> Cerrar sesión</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="flex-1 p-4 lg:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
