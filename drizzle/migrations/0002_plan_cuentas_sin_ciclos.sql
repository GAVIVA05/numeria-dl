ALTER TABLE public.cuentas_contables ADD CONSTRAINT cuentas_no_autorreferencia CHECK (cuenta_superior_id IS NULL OR cuenta_superior_id <> id);

CREATE FUNCTION public.cuentas_impedir_ciclos() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare hay_ciclo boolean;
begin
  if new.cuenta_superior_id is null then return new; end if;
  if new.cuenta_superior_id = new.id then
    raise exception 'Ciclo en la jerarquía: la cuenta % no puede ser su propia cuenta superior', new.codigo;
  end if;
  with recursive ancestros(id, sup, prof) as (
    select c.id, c.cuenta_superior_id, 1 from public.cuentas_contables c where c.id = new.cuenta_superior_id
    union all
    select c.id, c.cuenta_superior_id, a.prof + 1
      from public.cuentas_contables c join ancestros a on c.id = a.sup
      where a.prof < 64 and a.id <> new.id
  )
  select exists (select 1 from ancestros where id = new.id) or exists (select 1 from ancestros where prof >= 64)
    into hay_ciclo;
  if hay_ciclo then
    raise exception 'Ciclo en la jerarquía: la cuenta % no puede depender de una de sus propias subcuentas', new.codigo;
  end if;
  return new;
end $$;
REVOKE ALL ON FUNCTION public.cuentas_impedir_ciclos() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER cuentas_sin_ciclos BEFORE INSERT OR UPDATE OF cuenta_superior_id ON public.cuentas_contables
  FOR EACH ROW EXECUTE FUNCTION public.cuentas_impedir_ciclos();