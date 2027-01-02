# Собирает src/range-extra.js для звукового тира: выстрелы с глушителем и попадания по телу
import sys,re,os,base64,subprocess,json,numpy as np
from concurrent.futures import ProcessPoolExecutor
from range_sfx import cut,SR,W
from range_tark import rs,filt,pk,sat,add,env,fade,old,src0,HERE,G
_=0
# ---------- глушитель ----------
# А — настоящая запись с глушителем: винтовка #182815 (пуля сверхзвуковая, щелчок остаётся), пистолет 1911 #627087 (дозвук).
# Б — выстрел самого ствола: пороховой удар срезан, слышны газы и затвор
RIF,PIS=('182815',[1.01],.75),('627087',[0.],.75)
S={ # запись для А, её скорость, громкость затвора, скорость затвора
'ak74':(RIF,1.06,.3,1.7),'aks74u':(RIF,1.12,.34,1.8),'akm':(RIF,.95,.34,1.55),'m16':(RIF,1.1,.28,1.8),'val':(PIS,.8,.42,1.5),
'sks':(RIF,.95,.3,1.5),'svd':(RIF,.9,.28,1.45),'mosin':(RIF,.86,0,1),
'pm':(PIS,1.14,.34,2.),'aps':(PIS,1.1,.36,1.9),'deagle':(PIS,.84,.36,1.6),'kedr':(PIS,1.18,.4,2.1),'bizon':(PIS,1.1,.4,1.9),'mp5':(PIS,1.12,.34,2.),'ump':(PIS,.97,.4,1.7)}
def enc(x,br,ch=2):
    o=f'/tmp/rtark/e{os.getpid()}.mp3';subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-ac',str(ch),'-b:a',br,o],input=(x*.95).astype(np.float32).tobytes(),check=True);return base64.b64encode(open(o,'rb').read()).decode()
def bands(o):
    X=np.abs(np.fft.rfft(o.mean(1)))**2;f=np.fft.rfftfreq(len(o),1/SR);s=X.sum();return [round(100*X[(f>=p)&(f<q)].sum()/s) for p,q in((0,150),(150,500),(500,1500),(1500,5000),(5000,20000))]
def score(x):
    try: import ear
    except ImportError: return ''
    return ear.ear('',np.interp(np.arange(0,len(x),SR/16000),np.arange(len(x)),x.mean(1)).astype('f4')).split('|')[1][:75]
def gun(k):
    s,r,bv,br=S[k];R={};bolt=old('bolt');own=G[k]['a'][0];own=src0(own)[0];rng=np.random.default_rng(3);I=[]
    real=rs(src0(s)[0],r);gas=filt(src0(RIF)[0],hi=1800,lo=9000)
    for v in 'ab':
        for i in range(3): # три копии отличаются только моментом лязга
            o=np.zeros((int(.7*SR),2))
            if v=='a':
                add(o,sat(real,1.3),1)
                if s is RIF: w=pk(filt(rs(own,G[k]['r']),lo=420));add(o,w*env(len(w),.02,.05),.4,.001) # немного веса своего калибра
            else:
                low=s is PIS;add(o,sat(filt(rs(own,G[k]['r']),lo=1500 if low else 2600,hi=90),1.6)*env(len(rs(own,G[k]['r'])),.008,.03 if low else .045),1)
                add(o,pk(gas)*env(len(gas),.012,.05),.3 if low else .45,.001)
            if bv: q=pk(filt(rs(bolt,br),hi=700))[:int(.14*SR)];add(o,fade(q,.14),bv*(1 if v=='a' else 1.35),(.03 if s is PIS else .042)+rng.uniform(0,.005))
            o=pk(fade(o,.7,.6));R[f's{v}_{k}_n{i}']=enc(o,'96k')
        I.append(f"{v} {bands(o)} {score(np.concatenate([o,np.zeros((SR//2,2))]))}")
    return R,f'{k:7}'+' || '.join(I)
# ---------- попадания по телу ----------
P=lambda i,t,ln=.3: cut(f'{W}/fs/{i}.mp3',[t],ln,.002)[0]
def body(_):
    R={};I=[]
    punch=[4.66,1.24,3.19];slap=[1.55,2.98,4.46];wet=[.1,1.17,1.87];sack=[.52,2.14,3.72];spit=[2.86,3.91,10.63];oof=[1.63,2.94,14.31]
    for i in range(3):
        L=pk(filt(P('241950',punch[i]),lo=220));S_=pk(filt(P('396345',slap[i]),lo=5000));W_=pk(P('423301',wet[i],.28));K=pk(filt(P('232358',sack[i],.35),lo=2600));Z=pk(P('104042',spit[i],.25))
        M={ # кто: e — враг, m — герой; слои: [звук, громкость, сдвиг]
        'ea':[(L,.5,0),(S_,.75,0),(filt(W_,hi=1500),.5,.002)],
        'eb':[(L,.45,0),(W_,.8,0),(filt(Z,hi=900),.3,.02)],
        'ec':[(L,.6,0),(K,.9,0),(filt(W_,hi=1500),.2,.004)],
        'ma':[(rs(L,.8),.6,0),(rs(K,.85),.9,0),(filt(W_,hi=1200,lo=6000),.4,.003)],
        'mb':[(rs(L,.85),.6,0),(S_,.75,0),(W_,.45,.003)],
        'mc':[(rs(L,.7),.7,0),(rs(K,.8),.6,0),(rs(S_,.8),.5,0),(filt(W_,hi=1200,lo=4000),.2,.004)]}
        for k,v in M.items():
            o=np.zeros((int(.45*SR),2))
            for x,g,at in v: add(o,x,g,at)
            o=pk(sat(fade(o,.4,.5),1.5));o=o*min(1,.24/np.sqrt((o[:int(.12*SR)]**2).mean()));R[f'h_{k}{i}']=enc(o,'96k',1)
            if not i: I.append(f'{k} {bands(o)} {score(np.concatenate([o,np.zeros((SR//2,2))]))}')
        R[f'h_oof{i}']=enc(pk(P('528732',oof[i],.45)),'80k',1)
    return R,'\n'.join(I)
if __name__=='__main__':
    A={}
    with ProcessPoolExecutor(4) as p:
        for f in [p.submit(gun,k) for k in S]+[p.submit(body,0)]: r,i=f.result();A.update(r);print(i)
    f=HERE+'/../src/range-extra.js';open(f,'w').write('// Глушители и попадания по телу для тира (src/range.js); собирает tools/range_extra.py. MP3 в base64.\nObject.assign(RANGE_DATA, {\n'+',\n'.join(f'"{k}": "{v}"' for k,v in A.items())+'\n});\n');print(len(A),os.path.getsize(f)//1024,'KB')
