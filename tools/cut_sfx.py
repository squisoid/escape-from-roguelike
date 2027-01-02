# Собирает src/sfx-data.js: режет записи, ровняет пиковую громкость, пакует в MP3 (нужны ffmpeg и numpy).
# Запуск: python3 tools/cut_sfx.py ПАПКА [имя ...] — в ней распакованные архивы из CREDITS.md (lib, sg, foley, misc, cc, bang, boom, storm).
# С именами записей (ar150 ar151 ...) пересобираются только они, остальные остаются как есть: нужен лишь их архив.
import subprocess,numpy as np,os,base64,json,sys,tempfile
from concurrent.futures import ThreadPoolExecutor
D=os.path.join(sys.argv[1],'');TMP=tempfile.mkdtemp();L=D+'lib/Prepared SFX Library/';F=D+'foley/DailySounds_Real_Foley_SFX_CC-BY/WAV/DailySounds_';SR=44100
# name: file, start, length, fade, kind (g=gunshot), kbps
C={}
# выстрелы — ближние записи как есть: стерео, без эквалайзера и эффектов (так выбрал Paul), только вырезаны
def shot(n,f,ts,ln):
    for i,t in enumerate(ts): C[f'{n}{i}']=(L+f,t-.02,ln,'r')
shot('ak','AK-47/C_28P.wav',[3.25,6.02],1.2)
shot('akm','AK-47/C_28P.wav',[.61,9.15],1.2)
shot('svd','Mosin Nagant/M_21P.wav',[5.01,9.15],1.5)
shot('sks','SKS/U_14P.wav',[6.75,13.29],1.2)
shot('pm','Bersa/F_47P.wav',[.33,4.40],.9)
shot('aps','Walther PPQ/X_39P.wav',[1.40,10.66],.9)
shot('ar15','AR-15/D_32P.wav',[.70,5.65],1.2)
shot('c45','1911/A_42P.wav',[.94,5.0],.9)
shot('m44','Model 1894/L_23P.wav',[.57,4.12],1.2)
shot('smg','Carl Gustav M45/G_31P.wav',[.31,3.50],.9)
shot('pump','Nova/O_21P.wav',[.43,3.46],1.4)
shot('dbl','CD/H_21P.wav',[.46,3.07],1.4)
def s(n,f,a,l): C[n]=(f,a,l,'s')
s('magout',D+'misc/assaultriflereload1_0.wav',.20,.40);s('magin',D+'misc/assaultriflereload1_0.wav',.98,.2);s('bolt',D+'misc/assaultriflereload1_0.wav',1.18,.36)
s('pmagout',D+'misc/reload.wav',.05,.4);s('pmagin',D+'misc/reload.wav',.55,.35);s('slide',D+'misc/reload.wav',.98,.5)
s('shell0',D+'sg/ShotgunSounds/Subsequent Shells.mp3',.62,.72);s('rack',D+'sg/ShotgunSounds/Rack.mp3',.55,.56)
s('pumpact',F+'Shotgun_Pump.wav',.05,.6)
s('dry',D+'cc/switch_01.ogg',0,.12)
s('brass0',F+'Bullet_Shell_Drop_on_Concrete.wav',.22,.3);s('brass1',F+'Bullet_Shell_Drop_on_Concrete.wav',.53,.22);s('brass2',F+'Bullet_Shell_Drop_on_Concrete.wav',.75,.6)
s('hull0',F+'Shotgun_Shells_Falling.wav',.27,.28)
for i,f in enumerate(['metal_02','metal_11','metal_06']): s(f'metal{i}',D+f'cc/{f}.ogg',[0,.06,.04][i],.4)
for i,f in enumerate(['hit_01','hit_02','slam_04']): s(f'stone{i}',D+f'cc/{f}.ogg',0,.28)
for i,f in enumerate(['wooden_02','wooden_03']): s(f'wood{i}',D+f'cc/{f}.ogg',[.04,.02][i],.35)
s('glass0',D+'cc/glass_01.ogg',0,.36)
s('flesh0',D+'cc/hit_03.ogg',0,.3);s('flesh1',D+'cc/hit_04.ogg',.05,.3)
C['thun0']=(D+'storm/close.wav',0.7,6.5,'t');C['thun1']=(D+'storm/far.ogg',21.2,9.5,'t') # гром: близкий и дальний
C['boom0']=(D+'boom/explosions/explode.wav',0,1.6,'b');C['boom1']=(D+'bang/cannon_02.ogg',0,1.1,'b')
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src','sfx-data.js');ONLY=sys.argv[2:]
def load(f,ch=1):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac',str(ch),'-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,ch)
def shelf(x,f,db): # простая полка низов через БПФ
    X=np.fft.rfft(x,len(x)*2);fr=np.fft.rfftfreq(len(x)*2,1/SR);X*=1+(10**(db/20)-1)/(1+(fr/f)**4);return np.fft.irfft(X)[:len(x)]
def make(kv):
    n,(f,a,l,k)=kv;ch=2 if k=='r' else 1;x=load(f,ch)[int(a*SR):][:int(l*SR)].astype(float);p0=np.abs(x).max()
    if k=='b': x=shelf(x[:,0]-x.mean(),140,4);x/=np.abs(x).max();x=(np.tanh(x*2.4)/np.tanh(2.4))[:,None]
    m=np.abs(x).max(1); on=max(0,int(np.argmax(m>(.25 if k=='r' else .06)*m.max()))-(88 if k=='r' else 40)); x=x[on:]
    N=len(x);t=np.arange(N)/N; env=np.minimum(1,(1-t)/.5) if k=='t' else np.minimum(1,(1-t)/.3) if k=='r' else np.where(t>.45,np.cos((t-.45)/.55*np.pi/2)**1.5,1.) if k=='b' else np.minimum(1,(1-t)/.2)
    env[:20]*=np.linspace(0,1,20); x=x*env[:,None]; x*=.95/np.abs(x).max()
    o=f'{TMP}/{n}.mp3'
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-b:a',{'r':'192k','b':'80k','t':'56k'}.get(k,'64k'),o],input=x.astype(np.float32).tobytes(),check=True)
    r=lambda q:20*np.log10(np.sqrt((q**2).mean())+1e-9)
    return n,os.path.getsize(o),f'{N/SR:.2f}s src_pk={p0:.2f} rms200={r(x[:8820]):.1f} rms400+={r(x[17640:]) if N>18000 else 0:.1f}'
with ThreadPoolExecutor(4) as p: R=list(p.map(make,[(n,v) for n,v in C.items() if not ONLY or n in ONLY]))
for r in R: print(*r)
print(sum(r[1] for r in R))
t=open(OUT).read();old=json.loads(t[t.index('{'):t.rindex('}')+1]) # сирену собирает tools/cut_siren.py
new={r[0]:base64.b64encode(open(f'{TMP}/{r[0]}.mp3','rb').read()).decode() for r in R}
b=json.dumps({**{n:new.get(n) or old[n] for n in C},'siren':old['siren']},indent=0)
open(OUT,'w').write('// Записи настоящего оружия и предметов: MP3 в base64, чтобы звук работал и при открытии index.html с диска.\n// Собирает tools/cut_sfx.py, авторы и лицензии — в CREDITS.md и SFX_CREDITS (src/sfx.js).\nconst SFX_DATA = '+b+';\n')
