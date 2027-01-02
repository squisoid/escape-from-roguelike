# Собирает src/sfx-guns.js: выстрелы для игры из одобренного варианта Sonniss (src/range-tark.js + src/range-sonniss.js)
import os,re,json,base64,subprocess,numpy as np
H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src');D={};SR=44100
for n in ('tark','sonniss'): D.update(re.findall(r'"(t_\w+)": "([^"]+)"',open(f'{H}/range-{n}.js',encoding='utf8').read()))
T=json.loads(re.search(r'RANGE_TAIL = (\{.*?\})',open(f'{H}/range-tark.js',encoding='utf8').read())[1])
CLS=dict(pm='pistol',aps='pistol',deagle='deagle',kedr='smg',bizon='smg',mp5='smg',ump='smg',ak74='ar',aks74u='ar',rpk='mg',akm='akm',val='val',m16='ar',pkm='mg',sks='rifle',svd='rifle',mosin='rifle',mp133='shotgun',saiga='shotgun',toz='shotgun',obrez='shotgun')
LOUD=dict(pistol=.11,smg=.115,ar=.155,rifle=.185,mg=.17,shotgun=.18,val=.11,deagle=.155,akm=.165) # как RR_LOUD в тире: громкость по калибру
# издали похожие стволы звучат одинаково, запись у них общая
FAR=dict(aks74u='ak74',rpk='ak74',sks='akm',val='svd',pkm='mosin',pm='aps',kedr='aps',bizon='aps',mp5='aps',ump='aps',mp133='saiga',toz='saiga',obrez='saiga')
def loud(b):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','-','-ac','2','-ar',str(SR),'-f','f32le','-'],input=base64.b64decode(b),capture_output=True,check=True).stdout,np.float32).reshape(-1,2)[:,0]
    a=int(np.argmax(np.abs(x)>=.02));return float(np.sqrt((x[a:a+SR//4]**2).mean()))
O={};G={}
for k in CLS:
    f=FAR.get(k,k);O[f'g_{k}']=D[f't_{k}_n0'];O[f'g_{k}_t']=D[f't_{k}_t0'];O[f'g_{f}_x']=D[f't_{f}_x0'];G[k]=[round(.85*min(1.6,LOUD[CLS[k]]/loud(D[f't_{k}_n0'])),3),T[k],f]
p=f'{H}/sfx-guns.js'
with open(p,'w',encoding='utf8',newline='\n') as h: h.write('// Выстрелы игры: MP3 в base64, собирает tools/sfx_guns.py. Авторы — CREDITS.md. GUN_MIX: оружие → [громкость, доля раската, чья запись издали]\nconst GUN_MIX = '+json.dumps(G)+';\nObject.assign(SFX_DATA, {\n'+',\n'.join(f'"{k}": "{v}"' for k,v in O.items())+'\n});\n')
print(len(O),os.path.getsize(p)//1024,'KB',G)
