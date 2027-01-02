# Собирает src/range-data.js: варианты звуков для звукового тира (src/range.js)
import json,base64,subprocess,numpy as np,os,glob
from concurrent.futures import ProcessPoolExecutor
SR=44100;W=os.environ.get('RANGE_SRC','/tmp/w');L=W+'/lib/x/Prepared SFX Library/'  # W/lib — библиотека с opengameart, W/fs/<id>.mp3 — записи с freesound.org
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float)
def cut(f,ts,ln,pre=.004):
    x=load(f);r=[]
    for a in ts:
        w=x[max(0,int((a-.03)*SR)):int((a+.05)*SR)];m=np.abs(w).max(1);on=max(0,int((a-.03)*SR))+int(np.argmax(m>.3*m.max()))
        s=x[max(0,on-int(pre*SR)):on+int(ln*SR)].copy();k=int(.35*len(s));s[-k:]*=np.cos(np.linspace(0,np.pi/2,k))[:,None]**2;s[:40]*=np.linspace(0,1,40)[:,None];r.append(s/np.abs(s).max())
    return r
def times(f,ln,mx):
    x=np.abs(load(f)).max(1);w=441;e=x[:len(x)//w*w].reshape(-1,w).max(1);m=e.max();t=[];i=0
    while i<len(e):
        if e[i]>.5*m and (not t or i*.01-t[-1]>1.2): t.append(i*.01)
        i+=1
    return [a for a in t if a*SR+ln*SR<len(x)+SR*.2][:mx] or t[:1]
lib={ # запись вблизи, запись издали
'pm':('Bersa/F_47P','Bersa/F_41P'),'aps':('PPQ/X_39P','PPQ/X_31P'),'smg':('PPSh/P_30P','PPSh/P_16P'),'mp5':('Gustav/G_31P','Gustav/G_20P'),'c45':('1911/A_42P','1911/A_34P'),
'm44':('1917/B_24P','1917/B_16P'),'ak':('AK-47/C_28P','AK-47/C_31P'),'ar15':('AR-15/D_32P','AR-15/D_24P'),'sks':('SKS/U_14P','SKS/U_19P'),'svd':('Tikka/W_29P','Tikka/W_24P'),'mosin':('Mosin Nagant/M_21P','Mosin Nagant/M_26P'),
'blk':('Savage/T_27P','Savage/T_17P'),'ari':('Arisaka/E_25P','Arisaka/E_18P'),'m12':('Model 12/K_22P','Model 12/K_17P'),'nova':('Nova/O_21P','Nova/O_17P'),'moss':('Mossberg/N_30P','Mossberg/N_26P')}
fsG={'ak74':[('855841',[0]),('855842',[.18]),('855843',[0])],'akm':[('156073',[.02])],'svd':[('876005',[.02])],'mosin':[('876004',[.02])],'pm':[('217805',[0.])],'smg':[('390663',[.2])],'shot':[('159710',[.1])],'pkm':[('882745',[0.])]}
# попадания и пули мимо: набор, материал -> [id, время, длина]
imp={
'a':{'metal':[(30932,.02,.8),(30932,.98,.55),(30932,1.62,.6)],'wood':[(569723,.01,.3),(66780,.01,.45),(443293,.01,.38)],'stone':[(321478,.44,.35),(332058,.03,.5),(429402,.8,.5)],'dirt':[(319222,.28,.4),(132901,.28,.6),(570977,.04,.35)],'flesh':[(452155,.0,.5),(452155,.78,.5),(452155,2.58,.4)],'whiz':[(138680,.1,.55),(138680,.8,.38),(138680,1.22,.9)]},
'b':{'metal':[(262516,.01,.5),(340495,.16,.5),(351371,.04,.35)],'wood':[(434146,.01,.5),(325274,.5,.5),(164472,.16,.4)],'stone':[(711656,.04,.7),(385938,.16,.5),(350750,.62,.28)],'dirt':[(504626,.42,.6),(739466,.0,.3),(319229,.32,.3)],'flesh':[(423301,.0,.35),(399183,.1,.35),(517744,.46,.3)],'whiz':[(886465,.1,1.),(886465,1.22,1.2),(886465,2.68,.7)]},
'c':{'whiz':[(529925,.08,.4),(675833,.04,.45),(394099,.12,.3)]}}
def enc(x,br,ch):
    o=f'/tmp/range{os.getpid()}.mp3';subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-ac',str(ch),'-b:a',br,o],input=(x*.95).astype(np.float32).tobytes(),check=True);return base64.b64encode(open(o,'rb').read()).decode()
def find(p):
    d,f=p.split('/');g=[q for q in glob.glob(L+'**/*'+f+'*.wav',recursive=True)];assert len(g)==1,(p,g);return g[0]
def job(a):
    kind,k,v=a;R={};info=''
    if kind=='lib':
        n,m=map(find,v);tn,tm=times(n,.5,3),times(m,1.6,2)
        for i,s in enumerate(cut(n,tn,.5)): R[f'{k}_n{i}']=enc(s,'112k',1)
        for i,s in enumerate(cut(m,tm,1.6)): R[f'{k}_m{i}']=enc(s,'128k',2)
        info=f'{k} near {tn} mid {tm}'
    elif kind=='fs':
        i=0
        for f,ts in v:
            for s in cut(f'{W}/fs/{f}.mp3',ts,1.8): R[f'{k}_f{i}']=enc(s,'128k',2);i+=1
    else:
        s0,mat=k
        for i,(f,t,ln) in enumerate(v): q=cut(f'{W}/fs/{f}.mp3',[t],ln,.002)[0];q=q*min(1,.2/np.sqrt((q[:int(.12*SR)]**2).mean()));R[f'{s0}_{mat}{i}']=enc(q,'96k',1)
    return R,info
if __name__=='__main__':
    J=[('lib',k,v) for k,v in lib.items()]+[('fs',k,v) for k,v in fsG.items()]+[('imp',(s,m),v) for s,M in imp.items() for m,v in M.items()];A={}
    with ProcessPoolExecutor(4) as p:
        for r,i in p.map(job,J): A.update(r);i and print(i)
    R=os.path.join(os.path.dirname(__file__),'../src/range-data.js')
    open(R,'w').write('// Варианты звуков для тира (src/range.js): грузятся только при входе в тир. MP3 в base64; источники — CREDITS.md, раздел про тир.\nconst RANGE_DATA = {\n'+',\n'.join(f'"{k}": "{v}"' for k,v in A.items())+'\n};\n')
    print(len(A),os.path.getsize(R)//1024,'KB')
