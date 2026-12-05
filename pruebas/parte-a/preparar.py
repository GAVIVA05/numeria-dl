# Recrea usuarios y empresas ficticias de prueba (solo borrador aislado)
import os,requests,json
U=os.environ["SUPABASE_URL"];K=os.environ["SUPABASE_SERVICE_ROLE_KEY"]
h={"apikey":K,"Authorization":"Bearer "+K,"Content-Type":"application/json","Prefer":"return=representation,resolution=merge-duplicates"}
ids={}
for n in ["admin","contador","revisor","ajeno"]:
  e=f"prueba-{n}@prueba.numeria.test"
  r=requests.post(U+"/auth/v1/admin/users",headers=h,json={"email":e,"password":"PruebaParteA-2026!","email_confirm":True})
  if r.ok: ids[n]=r.json()["id"]
  else:
    us=requests.get(U+"/auth/v1/admin/users?per_page=200",headers=h).json()["users"]; ids[n]=[u["id"] for u in us if u["email"]==e][0]
requests.post(U+"/rest/v1/user_roles",headers=h,json={"user_id":ids["admin"],"role":"admin"})
E={"A":"0a000000-0000-4000-8000-0000000000a1","B":"0a000000-0000-4000-8000-0000000000b2","C":"0a000000-0000-4000-8000-0000000000c3"}
nom={"A":"PRUEBA A","B":"PRUEBA B","C":"PRUEBA C Concurrencia"}
for k,v in E.items():
  print(k,requests.post(U+"/rest/v1/empresas",headers=h,json={"id":v,"razon_social":nom[k],"nit":"90000000"+str(ord(k)),"dv":"1","periodo_inicio":"2026-01-01","periodo_fin":"2026-12-31","demo":True,"created_by":ids["admin"]}).status_code)
for n,p in [("contador","contador"),("revisor","revisor_fiscal")]:
  print(n,requests.post(U+"/rest/v1/empresa_miembros",headers=h,json={"empresa_id":E["A"],"user_id":ids[n],"perfil":p}).status_code)
print(json.dumps(ids))
