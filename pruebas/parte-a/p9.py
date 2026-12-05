exec(open("pruebas.py").read().split("out=[]")[0])
A="0a000000-0000-4000-8000-0000000000a1"
print("9f desactivar 110505019",upd("contador",f"cuentas_contables?empresa_id=eq.{A}&codigo=eq.110505019",{"activa":False})[0])
print("9g desactivar 11050501 (hijas ya inactivas)",upd("contador",f"cuentas_contables?empresa_id=eq.{A}&codigo=eq.11050501",{"activa":False})[1][:120])
print("9h crear hija activa bajo inactiva",ins("contador",row(A,"110505018",idc(A,"11050501"))))
print("9i cuenta inactiva con movimientos",upd("contador",f"cuentas_contables?empresa_id=eq.{A}&codigo=eq.11050501",{"permite_movimientos":True}))
print("9j conservadas",get("admin",f"cuentas_contables?empresa_id=eq.{A}&codigo=like.1105050*&select=codigo,activa"))
print("9k service_role borra cuenta",requests.delete(U+"/rest/v1/cuentas_contables?codigo=eq.11050501001",headers={"apikey":os.environ["SUPABASE_SERVICE_ROLE_KEY"],"Authorization":"Bearer "+os.environ["SUPABASE_SERVICE_ROLE_KEY"]}).text[:200])
print("5e service_role borra historial",requests.delete(U+"/rest/v1/cuenta_historial?id=gt.0",headers={"apikey":os.environ["SUPABASE_SERVICE_ROLE_KEY"],"Authorization":"Bearer "+os.environ["SUPABASE_SERVICE_ROLE_KEY"]}).text[:200])
