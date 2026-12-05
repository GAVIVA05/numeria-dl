import os,requests,json,threading
U=os.environ["SUPABASE_URL"];K=os.environ["SUPABASE_PUBLISHABLE_KEY"]
A="0a000000-0000-4000-8000-0000000000a1";B="0a000000-0000-4000-8000-0000000000b2";C="0a000000-0000-4000-8000-0000000000c3"
P="5a1e0000-0000-4000-8000-000000002650"
def tok(n):
  r=requests.post(U+"/auth/v1/token?grant_type=password",headers={"apikey":K},json={"email":n+"@prueba.numeria.test","password":"PruebaParteA-2026!"});return r.json()["access_token"]
T={n:tok("prueba-"+n) for n in ["admin","contador","revisor","ajeno"]}
def H(n,extra={}): return {"apikey":K,"Authorization":"Bearer "+T[n],"Content-Type":"application/json","Prefer":"return=representation",**extra}
def rpc(n,f,b): r=requests.post(f"{U}/rest/v1/rpc/{f}",headers=H(n),json=b);return r.status_code,r.text[:300]
def ins(n,row): r=requests.post(U+"/rest/v1/cuentas_contables",headers=H(n),json=row);return r.status_code,r.text[:300]
def get(n,q): r=requests.get(U+"/rest/v1/"+q,headers=H(n));return r.status_code,r.json() if r.ok else r.text[:300]
def upd(n,q,b): r=requests.patch(U+"/rest/v1/"+q,headers=H(n),json=b);return r.status_code,r.text[:300]
def dele(n,q): r=requests.delete(U+"/rest/v1/"+q,headers=H(n));return r.status_code,r.text[:300]
def idc(e,c): return get("admin",f"cuentas_contables?empresa_id=eq.{e}&codigo=eq.{c}&select=id")[1][0]["id"]
def row(e,c,sup,nom="Prueba"): return {"empresa_id":e,"codigo":c,"nombre":nom,"cuenta_superior_id":sup,"nivel":"clase","naturaleza":"debito","tipo_cuenta":"financiera","created_by":"00000000-0000-0000-0000-000000000000","updated_by":"00000000-0000-0000-0000-000000000000"}
out=[]
def L(k,v): out.append(f"{k}: {v}");print(f"{k}: {v}",flush=True)
# 7 permisos (antes de aplicar)
L("7a ajeno aplica plantilla en A",rpc("ajeno","aplicar_plantilla_contable",{"_empresa_id":A,"_plantilla_id":P}))
L("7b revisor aplica plantilla en A",rpc("revisor","aplicar_plantilla_contable",{"_empresa_id":A,"_plantilla_id":P}))
L("7c contador aplica plantilla en B (no es miembro)",rpc("contador","aplicar_plantilla_contable",{"_empresa_id":B,"_plantilla_id":P}))
# 6 copias
L("6a contador aplica plantilla en A",rpc("contador","aplicar_plantilla_contable",{"_empresa_id":A,"_plantilla_id":P}))
L("6b admin aplica plantilla en B",rpc("admin","aplicar_plantilla_contable",{"_empresa_id":B,"_plantilla_id":P}))
L("6c reaplicar en A",rpc("admin","aplicar_plantilla_contable",{"_empresa_id":A,"_plantilla_id":P}))
L("6d renombrar 1105 en A",upd("contador",f"cuentas_contables?empresa_id=eq.{A}&codigo=eq.1105",{"nombre":"Caja (editada en A)"}))
L("6e nombre 1105 en B",get("admin",f"cuentas_contables?empresa_id=eq.{B}&codigo=eq.1105&select=nombre"))
L("6f nombre 1105 en plantilla",get("admin",f"plantilla_cuentas?codigo=eq.1105&select=nombre"))
L("6g admin edita plantilla",upd("admin","plantilla_cuentas?codigo=eq.1105",{"nombre":"X"}))
# 1 duplicados
L("1a duplicar 1105 en A",ins("contador",row(A,"1105",idc(A,"11"))))
c1105A=idc(A,"1105")
L("1b crear 110505 en A",ins("contador",row(A,"110505",c1105A,"Caja general")))
L("1c mismo 110505 en B",ins("admin",row(B,"110505",idc(B,"1105"),"Caja general B")))
L("1d código no numérico 11A5",ins("contador",row(A,"11A5",idc(A,"11"))))
L("1e código de 3 dígitos 110",ins("contador",row(A,"110",idc(A,"11"))))
# 2 auxiliares
s=idc(A,"110505")
L("2a auxiliar 8 dígitos 11050501",ins("contador",row(A,"11050501",s,"Caja sede principal")))
L("2b auxiliar 11 dígitos 11050501001",ins("contador",row(A,"11050501001",idc(A,"11050501"),"Caja punto")))
L("2c auxiliar 10 dígitos directo bajo 6 dígitos 1105050199",ins("contador",row(A,"1105050199",s,"Aux 10")))
L("2d ceros a la izquierda conservados",get("admin",f"cuentas_contables?empresa_id=eq.{A}&codigo=like.11050501*&select=codigo,nivel,cuenta_superior_id"))
L("2e superior de 110505 ya no admite movimientos",get("admin",f"cuentas_contables?id=eq.{s}&select=permite_movimientos"))
# 3 jerarquía
L("3a superior inexistente",ins("contador",row(A,"110510",'11111111-1111-4111-8111-111111111111')))
L("3b sin superior en 4 dígitos",ins("contador",row(A,"1199",None)))
L("3c superior no es prefijo (110599 bajo 1110)",ins("contador",row(A,"110599",idc(A,"1110"))))
L("3d salto de nivel (110598 bajo grupo 11)",ins("contador",row(A,"110598",idc(A,"11"))))
L("3e clase con superior",ins("contador",{**row(A,"7",idc(A,"1"))}))
L("3f ciclo: 1105 bajo su hija 110505",upd("contador",f"cuentas_contables?id=eq.{c1105A}",{"cuenta_superior_id":s}))
aux=idc(A,"11050501001")
L("3g ciclo: auxiliar se apunta a sí mismo",upd("contador",f"cuentas_contables?id=eq.{aux}",{"cuenta_superior_id":aux}))
# 4 entre empresas
L("4a crear en A con superior de B",ins("admin",row(A,"110520",idc(B,"1105"))))
L("4b mover cuenta de A a empresa B",upd("admin",f"cuentas_contables?id=eq.{aux}",{"empresa_id":B}))
L("4c presentación en B apuntando a cuenta de A",(lambda r:(r.status_code,r.text[:300]))(requests.post(U+"/rest/v1/cuenta_presentaciones",headers=H("admin"),json={"empresa_id":B,"cuenta_id":aux,"informe":"balance_general","grupo_presentacion":"x","orden":1})))
# 9 desactivación
L("9a borrar cuenta (contador)",dele("contador",f"cuentas_contables?id=eq.{aux}"))
L("9b desactivar padre con hija activa (11050501)",upd("contador",f"cuentas_contables?empresa_id=eq.{A}&codigo=eq.11050501",{"activa":False}))
L("9c desactivar auxiliar 11050501001",upd("contador",f"cuentas_contables?id=eq.{aux}",{"activa":False,"permite_movimientos":False}))
L("9d sigue existiendo",get("admin",f"cuentas_contables?id=eq.{aux}&select=codigo,activa"))
L("9e crear hija activa bajo cuenta inactiva",ins("contador",row(A,"11050501002",idc(A,"11050501")) if False else row(A,"110505019",idc(A,"11050501"))))
# 7 permisos sobre catálogo
L("7d revisor lee A (cuentas)",(lambda r:(r[0],len(r[1]) if isinstance(r[1],list) else r[1]))(get("revisor",f"cuentas_contables?empresa_id=eq.{A}&select=id")))
L("7e revisor lee B",(lambda r:(r[0],len(r[1])))(get("revisor",f"cuentas_contables?empresa_id=eq.{B}&select=id")))
L("7f revisor crea cuenta en A",ins("revisor",row(A,"110530",c1105A)))
L("7g revisor edita en A (filas afectadas)",upd("revisor",f"cuentas_contables?id=eq.{c1105A}",{"nombre":"hack"}))
L("7h contador lee B",(lambda r:(r[0],len(r[1])))(get("contador",f"cuentas_contables?empresa_id=eq.{B}&select=id")))
L("7i contador crea en B",ins("contador",row(B,"110530",idc(B,"1105"))))
L("7j ajeno lee A y B",(lambda r:(r[0],len(r[1])))(get("ajeno",f"cuentas_contables?select=id")))
L("7k ajeno lee historial",(lambda r:(r[0],len(r[1])))(get("ajeno","cuenta_historial?select=id")))
L("7l revisor lee historial de A",(lambda r:(r[0],len(r[1])))(get("revisor",f"cuenta_historial?empresa_id=eq.{A}&select=id")))
L("7m sin sesión lee cuentas",(lambda r:(r.status_code,r.text[:150]))(requests.get(U+"/rest/v1/cuentas_contables?select=id",headers={"apikey":K})))
L("7n created_by falsificado se reemplaza por usuario real",get("admin",f"cuentas_contables?id=eq.{aux}&select=created_by"))
# 5 historial
L("5a historial de A (registros)",(lambda r:(r[0],len(r[1])))(get("admin",f"cuenta_historial?empresa_id=eq.{A}&select=id")))
L("5b admin modifica historial por app",upd("admin","cuenta_historial?id=gt.0",{"operacion":"DELETE"}))
L("5c admin borra historial por app",dele("admin","cuenta_historial?id=gt.0"))
L("5d contador inserta historial falso",(lambda r:(r.status_code,r.text[:200]))(requests.post(U+"/rest/v1/cuenta_historial",headers=H("contador"),json={"empresa_id":A,"cuenta_id":aux,"tabla":"x","operacion":"INSERT","usuario_id":T and "5050a844-d321-4244-82ea-89c9cf9cb9c9"})))
# 8 concurrencia
res=[]
def go(n): res.append((n,rpc(n,"aplicar_plantilla_contable",{"_empresa_id":C,"_plantilla_id":P})))
th=[threading.Thread(target=go,args=(n,)) for n in ["admin"]*4]
[t.start() for t in th];[t.join() for t in th]
for r in res: L("8 aplicación simultánea en C",r)
L("8 total cuentas en C",(lambda r:len(r[1]))(get("admin",f"cuentas_contables?empresa_id=eq.{C}&select=id")))
json.dump(out,open("resultados.json","w"),ensure_ascii=False,indent=1)
