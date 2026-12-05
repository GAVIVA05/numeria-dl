import json
d=json.load(open('puc.json'));c=d['c']
c['125040']={'n':'ACEPTACIONES BANCARIAS O FINANCIERAS','nota':'','fix':'En la fuente, 125040 y 125095 aparecen unidas en una sola línea; se separaron.'}
c['125095']={'n':'OTROS','nota':'','fix':'Separada de la línea de 125040 en la fuente.'}
c['2320']['fix']='La fuente muestra «002320»; se corrigió a 2320 (grupo 23, subcuentas 232001 a 232098 en rango libre).'
c['9395']['fix']='RECONSTRUIDA: la fuente muestra solo «5 OTRAS CUENTAS DE ORDEN ACREEDORAS DE CONTROL»; el código 9395 se dedujo de sus subcuentas 939505 a 939599. No es transcripción literal confirmada.'
prel=dict(l.split('|') for l in open('prel.txt').read().split())
inf=set(k for k,v in c.items() if 'INFLACI' in v['n'].upper())
hist=set(k for k in c if any(k.startswith(a) for a in inf))
defn={'1':'debito','2':'credito','3':'credito','4':'credito','5':'debito','6':'debito','7':'debito','8':'debito','9':'credito'}
sup=lambda k:None if len(k)==1 else k[:{2:1,4:2,6:4}[len(k)]]
nat={}
for k in sorted(c,key=lambda k:(len(k),k)):
    n=c[k]['n'].upper()
    if '(CR)' in n: nat[k]='credito'
    elif '(DB)' in n: nat[k]='debito'
    elif k in prel: nat[k]=prel[k]
    elif sup(k): nat[k]=nat[sup(k)]
    else: nat[k]=defn[k]
hijos=set(sup(k) for k in c if sup(k))
q=lambda s:"null" if s is None else "'"+s.replace("'","''")+"'"
P='5a1e0000-0000-4000-8000-000000002651'
rows=[]
for k in sorted(c,key=lambda k:(len(k),k)):
    v=c[k]; mot=None if nat[k]==defn[k[0]] else 'Naturaleza contraria a la clase según el PUC (cuenta correctora o marcada DB/CR)'
    notas=[x for x in [v.get('fix'), ('Nota de vigencia en la fuente: '+v['nota']) if v['nota'] else None] if x]
    h=k in hist
    rows.append(f"('{P}',{q(k)},{q(v['n'])},{q(sup(k))},'{nat[k]}',{q(mot)},{'true' if (k not in hijos and not h) else 'false'},{'true' if h else 'false'},{q(' '.join(notas) or None)},{'true' if k=='9395' else 'false'})")
sql=f"""alter table public.plantilla_cuentas add column if not exists historica boolean not null default false;
alter table public.plantilla_cuentas add column if not exists nota_fuente text;
alter table public.plantilla_cuentas add column if not exists codigo_reconstruido boolean not null default false;
comment on column public.plantilla_cuentas.historica is 'Cuenta histórica o de compatibilidad (p. ej. ajustes por inflación); no para uso ordinario';
comment on column public.plantilla_cuentas.codigo_reconstruido is 'El código no aparece literal en la fuente; se dedujo de sus subcuentas';
insert into public.plantillas_contables (id,nombre,referencia_normativa,version,descripcion,es_referencia,publicada)
values ('{P}','PUC comerciantes Decreto 2650 (referencia histórica)','Decreto 2650 de 1993 (texto compilado CREG, con modificaciones de los Decretos 2894/1994, 2116/1996 y 95/1997)','1993-ref-2',
'Referencia histórica del Decreto 2650 de 1993, no catálogo obligatorio ni adaptado a NIIF. Fuente: https://gestornormativo.creg.gov.co/gestor/entorno/docs/decreto_2650_1993.htm. Incluye clases, grupos, cuentas y subcuentas con código fijo en el texto; los rangos libres (p. ej. 7101 a 7199) no se convierten en cuentas y las cuentas eliminadas por normas posteriores se omiten. Las cuentas de ajustes por inflación quedan marcadas como históricas. Código 9395 reconstruido.',true,false);
insert into public.plantilla_cuentas (plantilla_id,codigo,nombre,codigo_superior,naturaleza,motivo_excepcion,permite_movimientos,historica,nota_fuente,codigo_reconstruido) values
"""+",\n".join(rows)+f""";
update public.plantillas_contables set publicada=true, publicada_en=now() where id='{P}';
"""
open('mig.sql','w').write(sql)
import collections
print(len(rows),len(hist),collections.Counter(len(k) for k in c),sum(1 for k in c if k not in hijos and k not in hist))
json.dump({'inflacion_nombre':sorted(inf),'historicas':sorted(hist)},open('hist.json','w'))
