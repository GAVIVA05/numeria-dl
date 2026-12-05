import os,requests,json
U=os.environ["SUPABASE_URL"];K=os.environ["SUPABASE_SERVICE_ROLE_KEY"]
h={"apikey":K,"Authorization":"Bearer "+K}
ids={}
for n in ["prueba-admin","prueba-contador","prueba-revisor","prueba-ajeno"]:
  r=requests.post(U+"/auth/v1/admin/users",headers=h,json={"email":n+"@prueba.numeria.test","password":"PruebaParteA-2026!","email_confirm":True})
  ids[n]=r.json().get("id") or r.text
print(json.dumps(ids))
