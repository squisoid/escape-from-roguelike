# Сирена миссии «Плен»: один виток записи, склеенный в петлю без щелчка, кладётся в src/sfx-data.js под именем siren.
# Запуск: python3 tools/cut_siren.py ФАЙЛ — запись https://freesound.org/s/412171/ (CC0). Нужны ffmpeg и numpy.
import subprocess,sys,os,re,base64,numpy as np
SR,AT,LOOP,X=32000,13.38,13.34,.3 # начало витка, его длина (SIREN_LOOP в src/sfx.js), нахлёст на стыке, с
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
x=x[int((AT-X)*SR):].copy();f=int(X*SR);y=x[f:f+int(LOOP*SR)].copy();t=np.linspace(0,np.pi/2,f)
y[-f:]=y[-f:]*np.cos(t)+x[:f]*np.sin(t);y*=.7/abs(y).max();y=np.concatenate([y,y[:f]]) # начало повторено в конце: там петля и замыкается
m=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','56k','-f','mp3','-'],input=y.astype(np.float32).tobytes(),capture_output=True,check=True).stdout
p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src','sfx-data.js');s=open(p,encoding='utf8').read()
open(p,'w',encoding='utf8',newline='\n').write(re.sub(r'"siren": "[^"]*"',lambda _:'"siren": "'+base64.b64encode(m).decode()+'"',s));print(len(m))
