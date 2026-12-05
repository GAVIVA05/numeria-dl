-- NUMERIA · Parte A · Plan de cuentas (aditiva; no modifica tablas existentes)

CREATE TYPE public.nivel_cuenta AS ENUM ('clase','grupo','cuenta','subcuenta','auxiliar');
CREATE TYPE public.naturaleza_cuenta AS ENUM ('debito','credito');
CREATE TYPE public.clasificacion_financiera AS ENUM ('activo','pasivo','patrimonio','ingresos','gastos','costos_ventas','costos_produccion');
CREATE TYPE public.tipo_cuenta AS ENUM ('financiera','orden');
CREATE TYPE public.origen_cuenta AS ENUM ('plantilla','manual','importacion');
CREATE TYPE public.informe_financiero AS ENUM ('balance_general','estado_resultados','flujo_efectivo');

CREATE FUNCTION public.es_contador(_empresa_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select exists (select 1 from public.empresa_miembros
    where empresa_id = _empresa_id and user_id = auth.uid() and perfil = 'contador')
$$;
REVOKE ALL ON FUNCTION public.es_contador(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.es_contador(uuid) TO authenticated, service_role;

CREATE FUNCTION public.codigo_cuenta_valido(_c text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  select _c ~ '^[0-9]+$' and (length(_c) in (1,2,4,6) or length(_c) >= 8)
$$;

CREATE FUNCTION public.naturaleza_sugerida(_c text) RETURNS public.naturaleza_cuenta
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  select case
    when left(_c,1) in ('1','5','6','7') then 'debito'
    when left(_c,1) in ('2','3','4') then 'credito'
    when left(_c,1) = '8' then case when length(_c) >= 2 and substr(_c,2,1) in ('4','5','6') then 'credito' else 'debito' end
    when left(_c,1) = '9' then case when length(_c) >= 2 and substr(_c,2,1) in ('4','5','6') then 'debito' else 'credito' end
  end::public.naturaleza_cuenta
$$;

CREATE FUNCTION public.clasificacion_por_clase(_c text) RETURNS public.clasificacion_financiera
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  select case left(_c,1) when '1' then 'activo' when '2' then 'pasivo' when '3' then 'patrimonio'
    when '4' then 'ingresos' when '5' then 'gastos' when '6' then 'costos_ventas' when '7' then 'costos_produccion' end::public.clasificacion_financiera
$$;

CREATE TABLE public.plantillas_contables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL CHECK (btrim(nombre) <> ''),
  referencia_normativa text NOT NULL,
  version text NOT NULL,
  descripcion text NOT NULL DEFAULT '',
  es_referencia boolean NOT NULL DEFAULT true,
  publicada boolean NOT NULL DEFAULT false,
  publicada_en timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (nombre, version)
);
GRANT SELECT ON public.plantillas_contables TO authenticated;
GRANT SELECT ON public.plantillas_contables TO service_role;
ALTER TABLE public.plantillas_contables ENABLE ROW LEVEL SECURITY;
CREATE POLICY "leer plantillas publicadas" ON public.plantillas_contables
  FOR SELECT TO authenticated USING (publicada);

CREATE TABLE public.plantilla_cuentas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plantilla_id uuid NOT NULL REFERENCES public.plantillas_contables(id) ON DELETE RESTRICT,
  codigo text NOT NULL CHECK (public.codigo_cuenta_valido(codigo)),
  nombre text NOT NULL CHECK (btrim(nombre) <> ''),
  codigo_superior text,
  naturaleza public.naturaleza_cuenta NOT NULL,
  motivo_excepcion text,
  permite_movimientos boolean NOT NULL DEFAULT false,
  UNIQUE (plantilla_id, codigo)
);
GRANT SELECT ON public.plantilla_cuentas TO authenticated;
GRANT SELECT ON public.plantilla_cuentas TO service_role;
ALTER TABLE public.plantilla_cuentas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "leer cuentas de plantillas publicadas" ON public.plantilla_cuentas
  FOR SELECT TO authenticated USING (exists (select 1 from public.plantillas_contables p where p.id = plantilla_id and p.publicada));

CREATE FUNCTION public.proteger_plantilla_publicada() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
declare _pid uuid; _pub boolean;
begin
  if tg_table_name = 'plantillas_contables' then
    if old.publicada then raise exception 'Las versiones publicadas de una plantilla son inmutables; cree una nueva versión'; end if;
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  _pid := case when tg_op = 'INSERT' then new.plantilla_id else old.plantilla_id end;
  select publicada into _pub from public.plantillas_contables where id = _pid;
  if _pub then raise exception 'Las versiones publicadas de una plantilla son inmutables; cree una nueva versión'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
CREATE TRIGGER plantillas_inmutables BEFORE UPDATE OR DELETE ON public.plantillas_contables
  FOR EACH ROW EXECUTE FUNCTION public.proteger_plantilla_publicada();
CREATE TRIGGER plantilla_cuentas_inmutables BEFORE INSERT OR UPDATE OR DELETE ON public.plantilla_cuentas
  FOR EACH ROW EXECUTE FUNCTION public.proteger_plantilla_publicada();

CREATE TABLE public.cuentas_contables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE RESTRICT,
  codigo text NOT NULL CHECK (public.codigo_cuenta_valido(codigo)),
  nombre text NOT NULL CHECK (btrim(nombre) <> ''),
  cuenta_superior_id uuid,
  nivel public.nivel_cuenta NOT NULL,
  naturaleza public.naturaleza_cuenta NOT NULL,
  clasificacion_financiera public.clasificacion_financiera,
  tipo_cuenta public.tipo_cuenta NOT NULL,
  configuracion_orden jsonb,
  motivo_excepcion text,
  permite_movimientos boolean NOT NULL DEFAULT false,
  exige_centro_costos boolean NOT NULL DEFAULT false,
  exige_tercero boolean NOT NULL DEFAULT false,
  cuenta_bancaria boolean NOT NULL DEFAULT false,
  cuenta_impuestos boolean NOT NULL DEFAULT false,
  permite_conciliacion boolean NOT NULL DEFAULT false,
  activa boolean NOT NULL DEFAULT true,
  origen public.origen_cuenta NOT NULL DEFAULT 'manual',
  plantilla_cuenta_id uuid REFERENCES public.plantilla_cuentas(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid NOT NULL,
  UNIQUE (empresa_id, codigo),
  UNIQUE (empresa_id, id),
  FOREIGN KEY (empresa_id, cuenta_superior_id) REFERENCES public.cuentas_contables(empresa_id, id) ON DELETE RESTRICT,
  CHECK (cuenta_superior_id IS NULL OR cuenta_superior_id <> id),
  CHECK (NOT (permite_movimientos AND NOT activa)),
  CHECK (tipo_cuenta = 'orden' OR configuracion_orden IS NULL),
  CHECK (configuracion_orden IS NULL OR jsonb_typeof(configuracion_orden) = 'object')
);
CREATE INDEX cuentas_contables_superior_idx ON public.cuentas_contables (cuenta_superior_id);
GRANT SELECT, INSERT, UPDATE ON public.cuentas_contables TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.cuentas_contables TO service_role;
ALTER TABLE public.cuentas_contables ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ver catálogo autorizado" ON public.cuentas_contables FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.es_miembro(empresa_id));
CREATE POLICY "crear cuentas admin o contador" ON public.cuentas_contables FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.es_contador(empresa_id));
CREATE POLICY "editar cuentas admin o contador" ON public.cuentas_contables FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.es_contador(empresa_id))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.es_contador(empresa_id));

CREATE FUNCTION public.cuentas_validar() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare
  p public.cuentas_contables;
  n int := length(new.codigo);
  tiene_hijos boolean := false;
  esperada public.clasificacion_financiera;
  sug public.naturaleza_cuenta;
begin
  if auth.uid() is null then raise exception 'Se requiere un usuario autenticado para modificar el plan de cuentas'; end if;
  if tg_op = 'UPDATE' then
    if new.empresa_id <> old.empresa_id then raise exception 'No se puede cambiar la empresa de una cuenta'; end if;
    new.created_at := old.created_at; new.created_by := old.created_by;
    new.origen := old.origen; new.plantilla_cuenta_id := old.plantilla_cuenta_id;
    tiene_hijos := exists (select 1 from public.cuentas_contables where cuenta_superior_id = old.id);
    if tiene_hijos and (new.codigo <> old.codigo or new.cuenta_superior_id is distinct from old.cuenta_superior_id) then
      raise exception 'No se puede cambiar el código o la cuenta superior de una cuenta con subcuentas (%)', old.codigo;
    end if;
    if old.activa and not new.activa and exists (select 1 from public.cuentas_contables where cuenta_superior_id = old.id and activa) then
      raise exception 'Desactive primero las subcuentas activas de %', old.codigo;
    end if;
  else
    new.created_at := now(); new.created_by := auth.uid();
  end if;
  new.updated_at := now(); new.updated_by := auth.uid();
  new.nivel := case n when 1 then 'clase' when 2 then 'grupo' when 4 then 'cuenta' when 6 then 'subcuenta' else 'auxiliar' end;

  if n = 1 then
    if new.cuenta_superior_id is not null then raise exception 'Una clase no puede tener cuenta superior'; end if;
  else
    if new.cuenta_superior_id is null then raise exception 'La cuenta % requiere cuenta superior explícita', new.codigo; end if;
    select * into p from public.cuentas_contables where id = new.cuenta_superior_id;
    if not found or p.empresa_id <> new.empresa_id then raise exception 'La cuenta superior debe existir en la misma empresa'; end if;
    if not (length(p.codigo) < n and left(new.codigo, length(p.codigo)) = p.codigo) then
      raise exception 'La cuenta superior % debe ser más corta y prefijo de %', p.codigo, new.codigo;
    end if;
    if n in (2,4,6) and length(p.codigo) <> (case n when 2 then 1 when 4 then 2 else 4 end) then
      raise exception 'Jerarquía inválida: % no puede depender de %', new.codigo, p.codigo;
    end if;
    if n >= 8 and length(p.codigo) < 6 then raise exception 'Un auxiliar debe depender de una subcuenta o de otro auxiliar'; end if;
    if new.activa and not p.activa then raise exception 'La cuenta superior % está inactiva', p.codigo; end if;
  end if;

  if left(new.codigo,1) in ('8','9') then
    new.tipo_cuenta := 'orden';
    if new.clasificacion_financiera is not null then raise exception 'Las cuentas de orden no llevan clasificación financiera ordinaria'; end if;
  else
    new.tipo_cuenta := 'financiera';
    esperada := public.clasificacion_por_clase(new.codigo);
    if new.clasificacion_financiera is null then new.clasificacion_financiera := esperada;
    elsif new.clasificacion_financiera <> esperada then
      raise exception 'La clasificación % no corresponde a la clase %', new.clasificacion_financiera, left(new.codigo,1);
    end if;
  end if;

  sug := public.naturaleza_sugerida(new.codigo);
  if new.naturaleza is null then new.naturaleza := sug;
  elsif new.naturaleza <> sug and coalesce(btrim(new.motivo_excepcion),'') = '' then
    raise exception 'La naturaleza de % difiere de la sugerida (%); registre el motivo de la excepción', new.codigo, sug;
  end if;

  if new.permite_movimientos and tiene_hijos then
    raise exception 'La cuenta % tiene subcuentas y no puede admitir movimientos', new.codigo;
  end if;
  return new;
end $$;
CREATE TRIGGER cuentas_validar BEFORE INSERT OR UPDATE ON public.cuentas_contables
  FOR EACH ROW EXECUTE FUNCTION public.cuentas_validar();

CREATE FUNCTION public.cuentas_bloquear_borrado() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
begin
  raise exception 'Las cuentas no se eliminan; use la desactivación';
end $$;
CREATE TRIGGER cuentas_sin_borrado BEFORE DELETE ON public.cuentas_contables
  FOR EACH ROW EXECUTE FUNCTION public.cuentas_bloquear_borrado();
CREATE TRIGGER cuentas_sin_truncate BEFORE TRUNCATE ON public.cuentas_contables
  FOR EACH STATEMENT EXECUTE FUNCTION public.cuentas_bloquear_borrado();

CREATE FUNCTION public.cuentas_superior_sin_movimientos() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
begin
  if new.cuenta_superior_id is not null then
    update public.cuentas_contables set permite_movimientos = false
      where id = new.cuenta_superior_id and permite_movimientos;
  end if;
  return null;
end $$;
CREATE TRIGGER cuentas_superior_sin_mov AFTER INSERT OR UPDATE OF cuenta_superior_id ON public.cuentas_contables
  FOR EACH ROW EXECUTE FUNCTION public.cuentas_superior_sin_movimientos();

CREATE TABLE public.cuenta_presentaciones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE RESTRICT,
  cuenta_id uuid NOT NULL,
  informe public.informe_financiero NOT NULL,
  grupo_presentacion text NOT NULL CHECK (btrim(grupo_presentacion) <> ''),
  orden integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid NOT NULL,
  UNIQUE (cuenta_id, informe),
  FOREIGN KEY (empresa_id, cuenta_id) REFERENCES public.cuentas_contables(empresa_id, id) ON DELETE RESTRICT
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cuenta_presentaciones TO authenticated;
GRANT ALL ON public.cuenta_presentaciones TO service_role;
ALTER TABLE public.cuenta_presentaciones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ver presentaciones autorizadas" ON public.cuenta_presentaciones FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.es_miembro(empresa_id));
CREATE POLICY "crear presentaciones" ON public.cuenta_presentaciones FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.es_contador(empresa_id));
CREATE POLICY "editar presentaciones" ON public.cuenta_presentaciones FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.es_contador(empresa_id))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.es_contador(empresa_id));
CREATE POLICY "quitar presentaciones" ON public.cuenta_presentaciones FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.es_contador(empresa_id));

CREATE FUNCTION public.presentaciones_validar() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare c public.cuentas_contables;
begin
  if auth.uid() is null then raise exception 'Se requiere un usuario autenticado'; end if;
  if tg_op = 'UPDATE' then
    if new.empresa_id <> old.empresa_id or new.cuenta_id <> old.cuenta_id then raise exception 'No se puede cambiar la empresa ni la cuenta de una presentación'; end if;
    new.created_at := old.created_at; new.created_by := old.created_by;
  else
    new.created_at := now(); new.created_by := auth.uid();
  end if;
  new.updated_at := now(); new.updated_by := auth.uid();
  select * into c from public.cuentas_contables where id = new.cuenta_id;
  if c.tipo_cuenta = 'orden' then raise exception 'Las cuentas de orden se presentan por separado, no en informes ordinarios'; end if;
  if new.informe = 'balance_general' and c.clasificacion_financiera not in ('activo','pasivo','patrimonio') then
    raise exception 'Solo activo, pasivo y patrimonio van al balance general';
  elsif new.informe = 'estado_resultados' and c.clasificacion_financiera not in ('ingresos','gastos','costos_ventas','costos_produccion') then
    raise exception 'Solo ingresos, gastos y costos van al estado de resultados';
  elsif new.informe = 'flujo_efectivo' and new.grupo_presentacion not in ('operacion','inversion','financiacion') then
    raise exception 'El flujo de efectivo usa operacion, inversion o financiacion';
  end if;
  return new;
end $$;
CREATE TRIGGER presentaciones_validar BEFORE INSERT OR UPDATE ON public.cuenta_presentaciones
  FOR EACH ROW EXECUTE FUNCTION public.presentaciones_validar();

CREATE TABLE public.cuenta_historial (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE RESTRICT,
  cuenta_id uuid NOT NULL,
  tabla text NOT NULL,
  operacion text NOT NULL CHECK (operacion in ('INSERT','UPDATE','DELETE')),
  usuario_id uuid NOT NULL,
  fecha timestamptz NOT NULL DEFAULT now(),
  valores_anteriores jsonb,
  valores_nuevos jsonb,
  FOREIGN KEY (empresa_id, cuenta_id) REFERENCES public.cuentas_contables(empresa_id, id) ON DELETE RESTRICT
);
CREATE INDEX cuenta_historial_cuenta_idx ON public.cuenta_historial (cuenta_id, fecha);
GRANT SELECT ON public.cuenta_historial TO authenticated;
GRANT SELECT ON public.cuenta_historial TO service_role;
ALTER TABLE public.cuenta_historial ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ver historial autorizado" ON public.cuenta_historial FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.es_miembro(empresa_id));

CREATE FUNCTION public.historial_inmutable() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
begin
  raise exception 'El historial del plan de cuentas no se puede modificar ni eliminar';
end $$;
CREATE TRIGGER historial_sin_cambios BEFORE UPDATE OR DELETE ON public.cuenta_historial
  FOR EACH ROW EXECUTE FUNCTION public.historial_inmutable();
CREATE TRIGGER historial_sin_truncate BEFORE TRUNCATE ON public.cuenta_historial
  FOR EACH STATEMENT EXECUTE FUNCTION public.historial_inmutable();

CREATE FUNCTION public.registrar_historial_cuenta() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare v_old jsonb; v_new jsonb; v jsonb;
begin
  if auth.uid() is null then raise exception 'Se requiere un usuario autenticado para registrar el historial'; end if;
  if tg_op <> 'INSERT' then v_old := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then v_new := to_jsonb(new); end if;
  v := coalesce(v_new, v_old);
  insert into public.cuenta_historial (empresa_id, cuenta_id, tabla, operacion, usuario_id, fecha, valores_anteriores, valores_nuevos)
  values ((v->>'empresa_id')::uuid,
          (case when tg_table_name = 'cuentas_contables' then v->>'id' else v->>'cuenta_id' end)::uuid,
          tg_table_name, tg_op, auth.uid(), now(), v_old, v_new);
  return null;
end $$;
CREATE TRIGGER cuentas_historial AFTER INSERT OR UPDATE ON public.cuentas_contables
  FOR EACH ROW EXECUTE FUNCTION public.registrar_historial_cuenta();
CREATE TRIGGER presentaciones_historial AFTER INSERT OR UPDATE OR DELETE ON public.cuenta_presentaciones
  FOR EACH ROW EXECUTE FUNCTION public.registrar_historial_cuenta();

REVOKE ALL ON FUNCTION public.cuentas_validar() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cuentas_superior_sin_movimientos() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.presentaciones_validar() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.registrar_historial_cuenta() FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.aplicar_plantilla_contable(_empresa_id uuid, _plantilla_id uuid) RETURNS integer
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
declare r record; _sup uuid; _n int := 0; _conflictos text;
begin
  if auth.uid() is null then raise exception 'Se requiere un usuario autenticado'; end if;
  if not (public.has_role(auth.uid(), 'admin') or public.es_contador(_empresa_id)) then
    raise exception 'No autorizado para aplicar plantillas en esta empresa';
  end if;
  if not exists (select 1 from public.empresas where id = _empresa_id) then raise exception 'Empresa no encontrada'; end if;
  if not exists (select 1 from public.plantillas_contables where id = _plantilla_id and publicada) then
    raise exception 'La plantilla no existe o no está publicada';
  end if;
  perform pg_advisory_xact_lock(hashtext('plan_cuentas:' || _empresa_id::text));
  select string_agg(c.codigo, ', ' order by c.codigo) into _conflictos
    from public.cuentas_contables c join public.plantilla_cuentas pc on pc.codigo = c.codigo
   where c.empresa_id = _empresa_id and pc.plantilla_id = _plantilla_id;
  if _conflictos is not null then
    raise exception 'La empresa ya tiene cuentas con códigos de la plantilla; no se sobrescribe nada. Conflictos: %', _conflictos;
  end if;
  for r in select * from public.plantilla_cuentas where plantilla_id = _plantilla_id order by length(codigo), codigo loop
    _sup := null;
    if r.codigo_superior is not null then
      select id into _sup from public.cuentas_contables where empresa_id = _empresa_id and codigo = r.codigo_superior;
      if _sup is null then raise exception 'Plantilla inconsistente: falta la superior % de %', r.codigo_superior, r.codigo; end if;
    end if;
    insert into public.cuentas_contables (empresa_id, codigo, nombre, cuenta_superior_id, naturaleza, motivo_excepcion,
      permite_movimientos, origen, plantilla_cuenta_id, nivel, tipo_cuenta, created_by, updated_by)
    values (_empresa_id, r.codigo, r.nombre, _sup, r.naturaleza, r.motivo_excepcion,
      r.permite_movimientos, 'plantilla', r.id, 'clase', 'financiera', auth.uid(), auth.uid());
    _n := _n + 1;
  end loop;
  return _n;
end $$;
REVOKE ALL ON FUNCTION public.aplicar_plantilla_contable(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.aplicar_plantilla_contable(uuid, uuid) TO authenticated;

INSERT INTO public.plantillas_contables (id, nombre, referencia_normativa, version, descripcion, es_referencia)
VALUES ('5a1e0000-0000-4000-8000-000000002650',
  'PUC comerciantes (referencia)', 'Decreto 2650 de 1993', '1993-ref-1',
  'Plantilla de referencia, no catálogo obligatorio. Incluye las 9 clases, todos los grupos y una selección de cuentas de 4 dígitos; no es el PUC completo (sin subcuentas de 6 dígitos ni la totalidad de cuentas). Cada empresa recibe una copia editable.',
  true);

INSERT INTO public.plantilla_cuentas (plantilla_id, codigo, nombre, codigo_superior, naturaleza, motivo_excepcion)
SELECT '5a1e0000-0000-4000-8000-000000002650', v.codigo, v.nombre,
  case length(v.codigo) when 1 then null when 2 then left(v.codigo,1) else left(v.codigo,2) end,
  coalesce(x.nat, public.naturaleza_sugerida(v.codigo)), x.motivo
FROM (VALUES
('1','Activo'),('11','Disponible'),('1105','Caja'),('1110','Bancos'),('1115','Remesas en tránsito'),('1120','Cuentas de ahorro'),('1125','Fondos'),
('12','Inversiones'),('1205','Acciones'),('1210','Cuotas o partes de interés social'),('1215','Bonos'),('1220','Cédulas'),('1225','Certificados'),('1230','Papeles comerciales'),('1295','Otras inversiones'),('1299','Provisiones'),
('13','Deudores'),('1305','Clientes'),('1310','Cuentas corrientes comerciales'),('1315','Cuentas por cobrar a casa matriz'),('1320','Cuentas por cobrar a vinculados económicos'),('1323','Cuentas por cobrar a directores'),('1325','Cuentas por cobrar a socios y accionistas'),('1328','Aportes por cobrar'),('1330','Anticipos y avances'),('1332','Cuentas de operación conjunta'),('1335','Depósitos'),('1340','Promesas de compraventa'),('1345','Ingresos por cobrar'),('1350','Retención sobre contratos'),('1355','Anticipo de impuestos y contribuciones o saldos a favor'),('1360','Reclamaciones'),('1365','Cuentas por cobrar a trabajadores'),('1370','Préstamos a particulares'),('1380','Deudores varios'),('1385','Derechos de recompra de cartera negociada'),('1390','Deudas de difícil cobro'),('1399','Provisiones'),
('14','Inventarios'),('1405','Materias primas'),('1410','Productos en proceso'),('1415','Obras de construcción en curso'),('1417','Obras de urbanismo'),('1420','Contratos en ejecución'),('1425','Cultivos en desarrollo'),('1428','Plantaciones agrícolas'),('1430','Productos terminados'),('1435','Mercancías no fabricadas por la empresa'),('1440','Bienes raíces para la venta'),('1445','Semovientes'),('1450','Terrenos'),('1455','Materiales, repuestos y accesorios'),('1460','Envases y empaques'),('1465','Inventarios en tránsito'),('1499','Provisiones'),
('15','Propiedades, planta y equipo'),('1504','Terrenos'),('1508','Construcciones en curso'),('1512','Maquinaria y equipos en montaje'),('1516','Construcciones y edificaciones'),('1520','Maquinaria y equipo'),('1524','Equipo de oficina'),('1528','Equipo de computación y comunicación'),('1532','Equipo médico-científico'),('1536','Equipo de hoteles y restaurantes'),('1540','Flota y equipo de transporte'),('1544','Flota y equipo fluvial y/o marítimo'),('1548','Flota y equipo aéreo'),('1552','Flota y equipo férreo'),('1556','Acueductos, plantas y redes'),('1560','Armamento de vigilancia'),('1562','Envases y empaques'),('1564','Plantaciones agrícolas y forestales'),('1568','Vías de comunicación'),('1572','Minas y canteras'),('1576','Pozos artesianos'),('1580','Yacimientos'),('1584','Semovientes'),('1588','Propiedades, planta y equipo en tránsito'),('1592','Depreciación acumulada'),('1597','Amortización acumulada'),('1599','Provisiones'),
('16','Intangibles'),('1605','Crédito mercantil'),('1610','Marcas'),('1615','Patentes'),('1620','Concesiones y franquicias'),('1625','Derechos'),('1630','Know how'),('1635','Licencias'),('1698','Amortización acumulada'),('1699','Provisiones'),
('17','Diferidos'),('1705','Gastos pagados por anticipado'),('1710','Cargos diferidos'),('1715','Costos de exploración por amortizar'),('1720','Costos de explotación y desarrollo'),('1730','Cargos por corrección monetaria diferida'),('1798','Amortización acumulada'),
('18','Otros activos'),('1805','Bienes de arte y cultura'),('1895','Diversos'),('1899','Provisiones'),
('19','Valorizaciones'),('1905','De inversiones'),('1910','De propiedades, planta y equipo'),('1995','De otros activos'),
('2','Pasivo'),('21','Obligaciones financieras'),('2105','Bancos nacionales'),('2110','Bancos del exterior'),('2115','Corporaciones financieras'),('2120','Compañías de financiamiento comercial'),('2125','Corporaciones de ahorro y vivienda'),('2130','Entidades financieras del exterior'),('2135','Compromisos de recompra de inversiones negociadas'),('2140','Compromisos de recompra de cartera negociada'),('2145','Obligaciones gubernamentales'),('2195','Otras obligaciones'),
('22','Proveedores'),('2205','Nacionales'),('2210','Del exterior'),('2215','Cuentas corrientes comerciales'),('2220','Casa matriz'),('2225','Compañías vinculadas'),
('23','Cuentas por pagar'),('2305','Cuentas corrientes comerciales'),('2310','A casa matriz'),('2315','A compañías vinculadas'),('2320','A contratistas'),('2330','Órdenes de compra por utilizar'),('2335','Costos y gastos por pagar'),('2340','Instalamentos por pagar'),('2345','Acreedores oficiales'),('2350','Regalías por pagar'),('2355','Deudas con accionistas o socios'),('2357','Deudas con directores'),('2360','Dividendos o participaciones por pagar'),('2365','Retención en la fuente'),('2367','Impuesto a las ventas retenido'),('2368','Impuesto de industria y comercio retenido'),('2370','Retenciones y aportes de nómina'),('2375','Cuotas por devolver'),('2380','Acreedores varios'),
('24','Impuestos, gravámenes y tasas'),('2404','De renta y complementarios'),('2408','Impuesto sobre las ventas por pagar'),('2412','De industria y comercio'),('2416','A la propiedad raíz'),('2420','Derechos sobre instrumentos públicos'),('2424','De valorización'),('2428','De turismo'),('2432','Tasa por utilización de puertos'),('2436','De vehículos'),('2440','De espectáculos públicos'),('2444','De hidrocarburos y minas'),('2448','Regalías e impuestos a la pequeña y mediana minería'),('2452','A las exportaciones cafeteras'),('2456','A las importaciones'),('2460','Cuotas de fomento'),('2464','De licores, cervezas y cigarrillos'),('2468','Al sacrificio de ganado'),('2472','Al azar y juegos'),('2476','Gravámenes y regalías por utilización del suelo'),('2495','Otros'),
('25','Obligaciones laborales'),('2505','Salarios por pagar'),('2510','Cesantías consolidadas'),('2515','Intereses sobre cesantías'),('2520','Prima de servicios'),('2525','Vacaciones consolidadas'),('2530','Prestaciones extralegales'),('2532','Pensiones por pagar'),('2535','Cuotas partes pensiones de jubilación'),('2540','Indemnizaciones laborales'),
('26','Pasivos estimados y provisiones'),('2605','Para costos y gastos'),('2610','Para obligaciones laborales'),('2615','Para obligaciones fiscales'),('2620','Pensiones de jubilación'),('2625','Para obras de urbanismo'),('2630','Para mantenimiento y reparaciones'),('2635','Para contingencias'),('2640','Para obligaciones de garantías'),('2695','Provisiones diversas'),
('27','Diferidos'),('2705','Ingresos recibidos por anticipado'),('2710','Abonos diferidos'),('2715','Utilidad diferida en ventas a plazos'),('2720','Crédito por corrección monetaria diferida'),('2725','Impuestos diferidos'),
('28','Otros pasivos'),('2805','Anticipos y avances recibidos'),('2810','Depósitos recibidos'),('2815','Ingresos recibidos para terceros'),('2820','Cuentas de operación conjunta'),('2825','Retenciones a terceros sobre contratos'),('2830','Embargos judiciales'),('2835','Acreedores del sistema'),('2840','Cuentas en participación'),('2895','Diversos'),
('29','Bonos y papeles comerciales'),('2905','Bonos en circulación'),('2910','Bonos obligatoriamente convertibles en acciones'),('2915','Papeles comerciales'),('2920','Bonos pensionales'),('2925','Títulos pensionales'),
('3','Patrimonio'),('31','Capital social'),('3105','Capital suscrito y pagado'),('3115','Aportes sociales'),('3120','Capital asignado'),('3125','Inversión suplementaria al capital asignado'),('3130','Capital de personas naturales'),('3135','Aportes del Estado'),('3140','Fondo social'),
('32','Superávit de capital'),('3205','Prima en colocación de acciones, cuotas o partes de interés social'),('3210','Donaciones'),('3215','Crédito mercantil'),('3220','Know how'),('3225','Superávit método de participación'),
('33','Reservas'),('3305','Reservas obligatorias'),('3310','Reservas estatutarias'),('3315','Reservas ocasionales'),
('34','Revalorización del patrimonio'),('3405','Ajustes por inflación'),('3410','Saneamiento fiscal'),('3415','Ajustes por inflación Decreto 3019 de 1989'),
('35','Dividendos o participaciones decretados en acciones, cuotas o partes de interés social'),('3505','Dividendos decretados en acciones'),('3510','Participaciones decretadas en cuotas o partes de interés social'),
('36','Resultados del ejercicio'),('3605','Utilidad del ejercicio'),('3610','Pérdida del ejercicio'),
('37','Resultados de ejercicios anteriores'),('3705','Utilidades acumuladas'),('3710','Pérdidas acumuladas'),
('38','Superávit por valorizaciones'),('3805','De inversiones'),('3810','De propiedades, planta y equipo'),('3895','De otros activos'),
('4','Ingresos'),('41','Operacionales'),('4105','Agricultura, ganadería, caza y silvicultura'),('4110','Pesca'),('4115','Explotación de minas y canteras'),('4120','Industrias manufactureras'),('4125','Suministro de electricidad, gas y agua'),('4130','Construcción'),('4135','Comercio al por mayor y al por menor'),('4140','Hoteles y restaurantes'),('4145','Transporte, almacenamiento y comunicaciones'),('4150','Actividad financiera'),('4155','Actividades inmobiliarias, empresariales y de alquiler'),('4160','Enseñanza'),('4165','Servicios sociales y de salud'),('4170','Otras actividades de servicios comunitarios, sociales y personales'),('4175','Devoluciones en ventas'),
('42','No operacionales'),('4205','Otras ventas'),('4210','Financieros'),('4215','Dividendos y participaciones'),('4218','Ingresos método de participación'),('4220','Arrendamientos'),('4225','Comisiones'),('4230','Honorarios'),('4235','Servicios'),('4240','Utilidad en venta de inversiones'),('4245','Utilidad en venta de propiedades, planta y equipo'),('4248','Utilidad en venta de otros bienes'),('4250','Recuperaciones'),('4255','Indemnizaciones'),('4260','Participaciones en concesiones'),('4265','Ingresos de ejercicios anteriores'),('4275','Devoluciones en otras ventas'),('4295','Diversos'),
('47','Ajustes por inflación'),('4705','Corrección monetaria'),
('5','Gastos'),('51','Operacionales de administración'),('5105','Gastos de personal'),('5110','Honorarios'),('5115','Impuestos'),('5120','Arrendamientos'),('5125','Contribuciones y afiliaciones'),('5130','Seguros'),('5135','Servicios'),('5140','Gastos legales'),('5145','Mantenimiento y reparaciones'),('5150','Adecuación e instalación'),('5155','Gastos de viaje'),('5160','Depreciaciones'),('5165','Amortizaciones'),('5195','Diversos'),('5199','Provisiones'),
('52','Operacionales de ventas'),('5205','Gastos de personal'),('5210','Honorarios'),('5215','Impuestos'),('5220','Arrendamientos'),('5225','Contribuciones y afiliaciones'),('5230','Seguros'),('5235','Servicios'),('5240','Gastos legales'),('5245','Mantenimiento y reparaciones'),('5250','Adecuación e instalación'),('5255','Gastos de viaje'),('5260','Depreciaciones'),('5265','Amortizaciones'),('5295','Diversos'),('5299','Provisiones'),
('53','No operacionales'),('5305','Financieros'),('5310','Pérdida en venta y retiro de bienes'),('5313','Pérdidas en método de participación'),('5315','Gastos extraordinarios'),('5395','Gastos diversos'),
('54','Impuesto de renta y complementarios'),('5405','Impuesto de renta y complementarios'),
('59','Ganancias y pérdidas'),('5905','Ganancias y pérdidas'),
('6','Costos de ventas'),('61','Costo de ventas y de prestación de servicios'),('6105','Agricultura, ganadería, caza y silvicultura'),('6110','Pesca'),('6115','Explotación de minas y canteras'),('6120','Industrias manufactureras'),('6125','Suministro de electricidad, gas y agua'),('6130','Construcción'),('6135','Comercio al por mayor y al por menor'),('6140','Hoteles y restaurantes'),('6145','Transporte, almacenamiento y comunicaciones'),('6150','Actividad financiera'),('6155','Actividades inmobiliarias, empresariales y de alquiler'),('6160','Enseñanza'),('6165','Servicios sociales y de salud'),('6170','Otras actividades de servicios comunitarios, sociales y personales'),
('62','Compras'),('6205','De mercancías'),('6210','De materias primas'),('6215','De materiales indirectos'),('6220','Compra de energía'),('6225','Devoluciones en compras'),
('7','Costos de producción o de operación'),('71','Materia prima'),('72','Mano de obra directa'),('73','Costos indirectos'),('74','Contratos de servicios'),
('8','Cuentas de orden deudoras'),('81','Derechos contingentes'),('8105','Bienes y valores entregados en custodia'),('8110','Bienes y valores entregados en garantía'),('8115','Bienes y valores en poder de terceros'),('8120','Litigios y/o demandas'),('8125','Promesas de compraventa'),('8195','Diversos'),
('82','Deudoras fiscales'),('83','Deudoras de control'),('8305','Bienes recibidos en arrendamiento financiero'),('8310','Títulos de inversión no colocados'),('8315','Propiedades, planta y equipo totalmente depreciados, agotados y/o amortizados'),('8320','Créditos a favor no utilizados'),('8325','Activos castigados'),('8330','Títulos de inversión amortizados'),('8395','Otras cuentas deudoras de control'),
('84','Derechos contingentes por contra (CR)'),('85','Deudoras fiscales por contra (CR)'),('86','Deudoras de control por contra (CR)'),
('9','Cuentas de orden acreedoras'),('91','Responsabilidades contingentes'),('9105','Bienes y valores recibidos en custodia'),('9110','Bienes y valores recibidos en garantía'),('9115','Bienes y valores recibidos de terceros'),('9120','Litigios y/o demandas'),('9125','Promesas de compraventa'),('9130','Contratos de administración delegada'),('9135','Cuentas en participación'),('9195','Otras responsabilidades contingentes'),
('92','Acreedoras fiscales'),('93','Acreedoras de control'),('9305','Contratos de arrendamiento financiero'),('9395','Otras cuentas de orden acreedoras de control'),
('94','Responsabilidades contingentes por contra (DB)'),('95','Acreedoras fiscales por contra (DB)'),('96','Acreedoras de control por contra (DB)')
) AS v(codigo, nombre)
LEFT JOIN (VALUES
('1299','credito'::public.naturaleza_cuenta,'Cuenta correctora (provisión) según PUC'),
('1399','credito','Cuenta correctora (provisión) según PUC'),
('1499','credito','Cuenta correctora (provisión) según PUC'),
('1592','credito','Cuenta correctora (depreciación acumulada) según PUC'),
('1597','credito','Cuenta correctora (amortización acumulada) según PUC'),
('1599','credito','Cuenta correctora (provisión) según PUC'),
('1698','credito','Cuenta correctora (amortización acumulada) según PUC'),
('1699','credito','Cuenta correctora (provisión) según PUC'),
('1798','credito','Cuenta correctora (amortización acumulada) según PUC'),
('1899','credito','Cuenta correctora (provisión) según PUC'),
('3610','debito','Pérdida del ejercicio: saldo de naturaleza débito según PUC'),
('3710','debito','Pérdidas acumuladas: saldo de naturaleza débito según PUC'),
('4175','debito','Devoluciones: cuenta correctora del ingreso según PUC'),
('4275','debito','Devoluciones: cuenta correctora del ingreso según PUC'),
('6225','credito','Devoluciones en compras: cuenta correctora según PUC')
) AS x(codigo, nat, motivo) ON x.codigo = v.codigo;

UPDATE public.plantillas_contables SET publicada = true, publicada_en = now()
WHERE id = '5a1e0000-0000-4000-8000-000000002650';