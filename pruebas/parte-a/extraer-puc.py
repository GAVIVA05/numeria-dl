import re,json
L=open('cat.txt').read().split('\n')[1:]
E=[]
for l in L:
    if l in('Notas de Vigencia','Legislación Anterior'): E.append(None); continue
    m=re.match(r'^(\d+) (.*)$',l)
    abierta=E and E[-1] is not None and E[-1][1].count('<')>E[-1][1].count('>')
    if m and abierta: E[-1][1]+=' '+l; continue
    if m and m.group(1)=='5' and 'ACREEDORAS DE CONTROL' in m.group(2): E.append(['9395',m.group(2)]); continue
    if m and not re.match(r'^[aA] \d+',m.group(2)): E.append([m.group(1),m.group(2)])
    elif m: E.append(None)
    elif E and E[-1] is not None: E[-1][1]+=' '+l
    # else: text after notes - ignore
E=[e for e in E if e]
out={};notas=[];elim=[]
for c,n in E:
    nota=' '.join(re.findall(r'<([^>]*)>?',n)); nm=re.sub(r'<[^>]*>?','',n).strip().rstrip('.').strip()
    if c=='002320': notas.append(('2320','Fuente muestra 002320; corregido a 2320 (cuenta del grupo 23, subcuentas 232001-232098)')); c='2320'
    if 'eliminad' in nota.lower(): elim.append((c,nm,nota)); continue
    if len(c) not in(1,2,4,6): notas.append((c,'longitud no válida, omitido: '+nm)); continue
    if c in out: notas.append((c,'duplicado en fuente: '+nm+' / '+out[c]['n'])); continue
    out[c]={'n':nm,'nota':nota}
out['9395']['rec']=True
json.dump({'c':out,'notas':notas,'elim':elim},open('puc.json','w'),ensure_ascii=False,indent=0)
print(len(out),len(elim));[print(x) for x in notas]
from collections import Counter;print(Counter(len(k) for k in out))
miss=[k for k in out if len(k)>1 and k[:{2:1,4:2,6:4}[len(k)]] not in out];print('sin superior',miss)
inf=[k for k,v in out.items() if 'INFLACI' in v['n'].upper()];print('inflacion',len(inf))
