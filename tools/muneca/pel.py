# De cada peluca: máscara del maniquí (cara, cuello y peana) para quedarse solo con el pelo, y dónde va la cara
import json,cv2,numpy as np,os,sys
from multiprocessing import Pool
A='/tmp/v3/public/images/armario/'
lm=json.load(open('/tmp/lm.json'))
OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
MAL=set('payaso-rizos arcoiris-lisa pl-rastas-cuchillas pl-rockera-calaveras pl-rulos-casa pl-corona-hierro pl-barco pl-espiral pl-tarta-nupcial pl-castillo pl-abanico-flamenco pl-marionetas pl-cofia-bordada pl-cono-rosa pl-corona-real pl-gorrito-payasa pl-corona-orquideas tirabuzones-azul tw-a4906 afro-leopardo pl-mariposas tw-a4902 bob-bicolor pl-ciudad-noche'.split())
# (centro x, mentón y, ancho de cara) a mano: tocados y capuchas sin maniquí, y los que el detector no ve
MANO={'tw-f3d10':(.52,.77,.30),'tw-f3d02':(.50,.79,.52),'tw-bc314':(.71,.70,.44),'tw-bc312':(.43,.66,.36),'tw-bc311':(.62,.69,.34),'tw-dc709':(.47,.78,.52),'tw-a4905':(.47,.95,.42),'tw-a4906':(.47,.88,.42),'tw-a4909':(.60,.95,.44),'tw-a4910':(.50,.86,.36),'tw-a5008':(.5,.95,.40),'pl-cono-helado':(.5,1.32,.72),'pl-ola-surf':(.5,1.45,.42),'pl-girasol':(.5,1.45,.42),'pl-capucha-dragon':(.5,1.0,.55),'pl-cono-rosa':(.5,1.4,.72),'pl-seta-hielo':(.52,1.2,.5),'pl-tocado-rojo-negro':(.5,1.45,.42),'pl-corona-loto':(.5,1.15,.6),'pl-kokoshnik-rubies':(.5,1.15,.52),'pl-gorro-marinero':(.5,.80,.52),'pl-capucha-jirafa':(.5,.92,.5),'pl-cofia-bordada':(.55,1.05,.46),'pl-corona-real':(.5,1.75,.72),'pl-gorrito-payasa':(.5,1.65,.55),'pl-corona-orquideas':(.55,.80,.5),'pl-diadema-flores':(.52,.92,.62),'pl-barco':(.5,1.42,.36),'pl-pompa-chicle':(.5,1.22,.40),'pl-diva-platino':(.49,.70,.44),'pl-mariposas':(.48,.80,.27),'pl-reversible':(.30,.28,.52),'pl-rockera-cadenas':(.5,.62,.45),'pl-rockera-roja':(.5,.62,.45),'pl-cometa':(.80,.85,.21),'pl-mohicana':(.62,.68,.42),'pl-trenzas-lazos':(.30,.37,.36),'pl-tupe':(.5,.62,.47),'pl-velo-tul':(.5,.55,.36),'pl-ondas-cobre':(.48,.62,.52),'pl-aureola':(.5,.72,.32)}
# Sin maniquí que quitar
LIMPIO=set('tw-a4905 tw-a4906 tw-a4909 tw-a5008 pl-cono-helado pl-ola-surf pl-girasol pl-capucha-dragon pl-cono-rosa pl-seta-hielo pl-tocado-rojo-negro pl-corona-loto pl-kokoshnik-rubies pl-capucha-jirafa pl-corona-real pl-gorrito-payasa pl-barco pl-pompa-chicle pl-cofia-bordada'.split())
def main(i):
    im=cv2.imread(A+i+'.webp',cv2.IMREAD_UNCHANGED)
    if im is None: return i,None
    H,W=im.shape[:2]; al=im[...,3]; hsv=cv2.cvtColor(im[...,:3],cv2.COLOR_BGR2HSV); S,V=hsv[...,1],hsv[...,2]
    pts=lm.get(i); cara=None
    blanco=((S<34)&(V>165)&(al>200)).astype(np.uint8)
    maq=i[:5] in('tw-f3','tw-bc','tw-dc','tw-a4','tw-a5') and i not in MAL
    if i in MANO:
        cx,yc,w=MANO[i]; cx*=W; yc*=H; w*=W
        t=np.linspace(0,2*np.pi,40); cara=dict(ojoI=np.array([cx-w*.23,yc-w*.70]),ojoD=np.array([cx+w*.23,yc-w*.70]),boca=np.array([cx,yc-w*.25]),menton=np.array([cx,yc]),hull=np.stack([cx+np.cos(t)*w*.5,yc-w*.62+np.sin(t)*w*.64],1))
    elif isinstance(pts,list) and i not in MAL:
        P=np.array(pts)*[W,H]; hull=cv2.convexHull(P[OVAL].astype(np.float32))[:,0]
        cara=dict(ojoI=P[[33,133]].mean(0),ojoD=P[[362,263]].mean(0),boca=P[[61,291,13,14]].mean(0),menton=P[152],hull=hull)
    else:
        # Maniquí sin facciones: la mancha blanca lisa con forma de huevo más centrada
        g=cv2.GaussianBlur(im[...,:3],(0,0),2); lap=np.abs(cv2.Laplacian(cv2.cvtColor(g,cv2.COLOR_BGR2GRAY),cv2.CV_32F))
        m=((blanco>0)&(cv2.blur(lap,(9,9))<2.2)).astype(np.uint8); m=cv2.erode(m,np.ones((7,7)))
        n,L,st,c=cv2.connectedComponentsWithStats(m); 
        if n<2: return i,None
        sc=[st[k,4]*np.exp(-((c[k][0]-W/2)/(W*.22))**2) for k in range(1,n)]; k=1+int(np.argmax(sc))
        if st[k,4]<W*H*.004: return i,None
        m=(L==k).astype(np.uint8); m=cv2.dilate(m,np.ones((7,7)))
        anc=m.sum(1).astype(float); ys=np.where(anc>0)[0]; y0,y1=ys[0],ys[-1]; h=y1-y0
        anc=np.convolve(anc,np.ones(max(1,int(h*.03)))/max(1,int(h*.03)),'same')
        ym=y0+int(np.argmax(anc[y0:y0+int(h*.55)+1])); wm=anc[ym]
        # mentón: donde se estrecha hacia el cuello
        yc=min(y1,int(ym+wm*.85)); 
        for y in range(ym,y1):
            if anc[y]<wm*.62: yc=int(y+wm*.02); break
        xs=np.where(m[ym]>0)[0]; cx=(xs[0]+xs[-1])/2; w=wm
        cara=dict(ojoI=np.array([cx-w*.23,yc-w*.70]),ojoD=np.array([cx+w*.23,yc-w*.70]),boca=np.array([cx,yc-w*.25]),menton=np.array([cx,yc]))
        t=np.linspace(0,2*np.pi,40); cy=yc-w*.62; hull=np.stack([cx+np.cos(t)*w*.5,cy+np.sin(t)*w*.64],1); cara['hull']=hull
    hull=cara['hull']; e=np.linalg.norm(cara['ojoD']-cara['ojoI']); cx=cara['menton'][0]; ch=cara['menton'][1]; fw=np.ptp(hull[:,0])
    r=lambda p:[round(float(p[0]/W),4),round(float(p[1]/H),4)]
    info=dict(W=W,H=H,I=r(cara['ojoI']),D=r(cara['ojoD']),B=r(cara['boca']),M=r(cara['menton']),fw=round(float(fw/W),4))
    os.makedirs('pelo',exist_ok=True)
    if i in LIMPIO: cv2.imwrite(f'pelo/{i}.png',np.zeros((H,W),np.uint8)); return i,info
    # GrabCut: maniquí (cara y cuello) contra pelo
    m=np.full((H,W),cv2.GC_BGD,np.uint8); z=lambda p,v:cv2.fillPoly(m,[np.round(p).astype(np.int32)],int(v))
    c0=hull.mean(0); z(c0+(hull-c0)*1.12,cv2.GC_PR_BGD)
    cv2.rectangle(m,(int(cx-fw*.62),int(ch-fw*.12)),(int(cx+fw*.62),H),int(cv2.GC_PR_BGD),-1)
    z(c0+(hull-c0)*.97,cv2.GC_PR_FGD); z(c0+(hull-c0)*(.9 if maq else .62),cv2.GC_FGD)
    nw=fw*.24; cv2.rectangle(m,(int(cx-nw),int(ch-fw*.1)),(int(cx+nw),min(H,int(ch+fw*.35))),int(cv2.GC_PR_FGD),-1)
    zona=m!=cv2.GC_BGD; cv2.rectangle(m,(int(cx-nw*.8),int(ch-fw*.05)),(int(cx+nw*.8),min(H,int(ch+fw*.45))),int(cv2.GC_FGD),-1)
    m[(blanco>0)&(m==cv2.GC_PR_BGD)&(np.arange(H)[:,None]>ch)]=cv2.GC_PR_FGD
    m[al<30]=cv2.GC_BGD
    try: cv2.grabCut(im[...,:3].copy(),m,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK)
    except Exception as ex: return i,None
    q=((m==1)|(m==3)).astype(np.uint8)
    # peana: gris liso bajo el cuello, unido al centro
    gris=((S<40)&(V>40)&(V<175)&(al>60)&(np.arange(H)[:,None]>ch+fw*.25)&zona).astype(np.uint8)
    disco=((S<30)&(V>55)&(V<150)&(al>60)&(np.arange(H)[:,None]>ch+fw*.35)).astype(np.uint8)
    u=((q|gris|disco)>0).astype(np.uint8); u=cv2.morphologyEx(u,cv2.MORPH_OPEN,np.ones((3,3)))
    n,L=cv2.connectedComponents(u); 
    ks={L[int(np.clip(c0[1],0,H-1)),int(np.clip(c0[0],0,W-1))]}|{L[y,int(np.clip(cx,0,W-1))] for y in range(int(min(H-1,ch)),H,4)}
    q=np.isin(L,[k for k in ks if k]).astype(np.uint8)
    q=cv2.morphologyEx(q,cv2.MORPH_CLOSE,np.ones((5,5))); 
    # halo gris claro que quedó del fondo de estudio
    halo=((S<14)&(V>150)&(V<215)).astype(np.uint8)
    # Lo blanco (o el gris del estudio) que toca al maniquí también es maniquí, salvo en pelucas claras
    fuera=(al>120)&(q==0)&~cv2.dilate(q,np.ones((9,9))).astype(bool)
    c2=np.zeros((H,W),np.uint8); cv2.fillPoly(c2,[np.round(c0+(hull-c0)*1.5).astype(np.int32)],1); cv2.rectangle(c2,(int(cx-fw*.7),int(ch)),(int(cx+fw*.7),H),1,-1); fuera&=c2==0
    claro=((S<40)&(V>120)&fuera).sum()/max(1,fuera.sum())
    if claro<.22:
        resto=((S<42)&(V>118)&(al>20)).astype(np.uint8)
        u=((resto|q)>0).astype(np.uint8); n,L=cv2.connectedComponents(u,connectivity=4)
        ks=set(np.unique(L[q>0]))-{0}; cm=np.zeros((H,W),np.uint8); cv2.fillPoly(cm,[np.round(c0+(hull-c0)*1.55).astype(np.int32)],1); cv2.rectangle(cm,(int(cx-fw*1.1),int(ch-fw*.1)),(int(cx+fw*1.1),H),1,-1); cerca=cm>0
        q=(np.isin(L,list(ks))&(cerca|(q>0))).astype(np.uint8); q=cv2.dilate(q,np.ones((3,3)))
    q=cv2.dilate(q,np.ones((3,3)))
    # Manchas lisas del estudio y peana, también en pelucas claras
    lp=np.abs(cv2.Laplacian(cv2.GaussianBlur(im[...,:3],(0,0),1.5),cv2.CV_32F)).max(2); lp=cv2.blur(lp,(7,7))
    f=((S<12)&(V>186)&(V<236)&(al>20)&(lp<2.2)&(q==0)).astype(np.uint8); f=cv2.morphologyEx(f,cv2.MORPH_OPEN,np.ones((5,5)))
    n,L,st,_=cv2.connectedComponentsWithStats(f); ext=cv2.dilate((al<20).astype(np.uint8),np.ones((9,9)))
    for k in range(1,n):
        if st[k,4]>W*H*.0012 and ext[L==k].mean()>.05 and i not in ('cisne','bob-bicolor','bob-plata','tw-a5010','tw-a4901','pl-diva-platino','pl-cisne-blanco','pl-nubes','pl-barco'): q[cv2.dilate((L==k).astype(np.uint8),np.ones((9,9)))>0]=1
    vis=(al>150)&(q==0)
    if vis.sum() and np.median(V[vis])>105:
        yy=np.arange(H)[:,None]; xx=np.arange(W)[None]
        q[(S<48)&(V<165)&(al>20)&(yy>ch+fw*.2)&(np.abs(xx-cx)<fw*.42)]=1; q=cv2.morphologyEx(q,cv2.MORPH_CLOSE,np.ones((7,7)))
    # Restos sueltos y grises (peana, sombras del estudio): fuera
    v=((al>40)&(q==0)).astype(np.uint8); n,L,st,_=cv2.connectedComponentsWithStats(v,connectivity=4)
    if n>2:
        g=int(np.argmax(st[1:,4]))+1
        for k in range(1,n):
            if k!=g and (st[k,4]<30 or S[L==k].mean()<45): q[L==k]=1
    # Peanas que el recorte no pilla: a mano (x0, y0, x1, y1)
    for a,b,c,d_ in {'platino':[(.40,.48,.76,.73),(.46,.70,.60,1)],'negra-lisa':[(.30,.66,.78,.80),(.44,.78,.60,1)]}.get(i,[]): q[int(b*H):int(d_*H),int(a*W):int(c*W)]=1
    q=cv2.GaussianBlur(q.astype(np.float32)*255,(0,0),1.1)
    cv2.imwrite(f'pelo/{i}.png',q.astype(np.uint8))
    return i,info
if __name__=='__main__':
    ids=json.load(open('/tmp/ids.json'))['peluca']
    with Pool(2) as p: R=dict(p.map(main,ids,chunksize=4))
    json.dump(R,open('pel.json','w')); print(len(R),'sin cara',[k for k,v in R.items() if not v])
