# De cada look: dónde está el cuello del maniquí (para poner la cabeza) y qué es «piel» (para teñirla)
import json,cv2,numpy as np,os
from multiprocessing import Pool
A='/tmp/v3/public/images/armario/'
# Looks que traen cabeza en la foto: el cuello, a mano (la nuestra la tapa)
MANO={'ld-pierrot':(.52,.175,.066),'ld-plumas-azules':(.5,.24,.066),'ld-nube-azul':(.53,.29,.06),'tr-df10a':(.5,.185,.06),'tr-df11b':(.5,.17,.06)}
def main(i):
    im=cv2.imread(A+i+'.webp',cv2.IMREAD_UNCHANGED)
    if im is None: return i,None
    H,W=im.shape[:2]; al=im[...,3]; hsv=cv2.cvtColor(im[...,:3],cv2.COLOR_BGR2HSV); S,V=hsv[...,1],hsv[...,2]
    bl=((S<45)&(V>120)&(al>150)).astype(np.uint8)
    # el cuello: primeras filas con un tramo claro, estrecho y constante, cerca del centro
    xs=np.where(al.max(0)>60)[0]; mid=(xs[0]+xs[-1])/2; best=None
    for y in range(0,int(H*.30)):
        r=bl[y].astype(int); d=np.diff(np.r_[0,r,0]); a=np.where(d==1)[0]; b=np.where(d==-1)[0]
        for x0,x1 in zip(a,b):
            w=x1-x0
            if H*.028<w<H*.16 and abs((x0+x1)/2-mid)<W*.2:
                # el mismo tramo sigue debajo
                ok=sum(1 for k in range(2,int(H*.02)+2) if y+k<H and bl[y+k,x0+1:x1-1].mean()>.9)
                if ok>H*.018: best=(y,x0,x1); break
        if best: break
    if best:
        y,x0,x1=best; w0=x1-x0
        # ancho del cuello: el mínimo un poco más abajo
        ws=[]; cx=(x0+x1)//2
        for k in range(0,int(H*.05)):
            r=bl[min(H-1,y+k)]
            if not r[cx]: break
            l=cx
            while l>0 and r[l-1]: l-=1
            q=cx
            while q<W-1 and r[q+1]: q+=1
            ws.append((q-l+1,l,q))
        j=min(range(len(ws)),key=lambda k:(ws[k][0] if k>=len(ws)//4 else 9999)); w,l,q=ws[j]
        nx,ny,nw=(l+q)/2,y+j,w
        # piel: lo blanco unido al cuello, hasta el escote
        lim=np.zeros((H,W),np.uint8); lim[:int(min(H,ny+H*.30))]=1
        g=cv2.GaussianBlur(im[...,:3],(0,0),1.2).astype(np.int16)
        ff=np.zeros((H+2,W+2),np.uint8); img=cv2.GaussianBlur(im[...,:3],(0,0),1.0).copy()
        ff[1:-1,1:-1]=((bl==0)|(lim==0)).astype(np.uint8)
        ff0=ff.copy(); piel=None
        yy,xx=np.mgrid[0:H,0:W]; dy=yy-ny; cono=(dy<nw*4.2)&(np.abs(xx-nx)<nw*.62+np.clip(dy,0,None)*1.35)&(np.abs(xx-nx)<nw*2.1)
        for tol in (5,3,2):
            ff=ff0.copy(); cv2.floodFill(img,ff,(int(nx),int(min(H-1,ny+3))),(0,0,0),(tol,)*3,(tol,)*3,4|cv2.FLOODFILL_MASK_ONLY|(2<<8))
            piel=(ff[1:-1,1:-1]==2).astype(np.uint8)
            if (piel&~cono).sum()<piel.sum()*.12:
                # los hombros o el escote que quedan al otro lado de un tirante también son maniquí
                g2=np.abs(cv2.Laplacian(cv2.GaussianBlur(im[...,:3],(0,0),1.5),cv2.CV_32F)).max(2)
                r=((S<28)&(V>184)&(al>200)&(cv2.blur(g2,(5,5))<6)&(dy>-2)&(dy<nw*4.5)&(np.abs(xx-nx)<nw*2.3)).astype(np.uint8)
                if tol==5 and r.sum()<H*H*.03 and np.median(S[(al>200)&(bl==0)] if ((al>200)&(bl==0)).sum()>99 else [0])>45: piel|=cv2.dilate(r,np.ones((5,5)))&bl
                break
        else:
            # la ropa también es blanca: solo el cuello, difuminado hacia abajo
            corto=(dy<nw*.55)&(np.abs(xx-nx)<nw*.8); piel=(piel&corto).astype(np.uint8)
        piel=piel.astype(np.uint8); piel=cv2.morphologyEx(piel,cv2.MORPH_CLOSE,np.ones((5,5)))
        piel=cv2.dilate(piel,np.ones((3,3)))
    else:
        ys=np.where(al.max(1)>60)[0]; t=ys[0]; cc=np.where(al[t]>60)[0].mean(); f=None
        # sin blanco (terciopelo, cuello alto): se sigue la silueta desde el remate hasta que tiene ancho de cuello
        def tramo(y,cx):
            r=al[y]>60; c=int(cx)
            if not r[c]: return None
            l=q=c
            while l>0 and r[l-1]: l-=1
            while q<W-1 and r[q+1]: q+=1
            return l,q
        for y in range(t,min(H-1,t+int(H*.25))):
            x=tramo(y,cc)
            if not x: continue
            w=x[1]-x[0]+1
            if w>=H*.05: f=(y,x,w); break
            cc=(x[0]+x[1])/2
        if f: ny,(l,q),w=f; nx=cc if w>H*.13 else (l+q)/2; nw=min(w,H*.066); ny=ny+H*.012
        else: nx,ny,nw=cc,t+H*.02,H*.062
        piel=np.zeros((H,W),np.uint8)
    if i in MANO: a,b,c=MANO[i]; nx,ny,nw=a*W,b*H,c*H
    # quitar: el remate de madera por encima del cuello y las manchas grises del estudio
    fuera=np.zeros((H,W),np.uint8)
    if i not in MANO: fuera[:int(ny),max(0,int(nx-nw*1.1)):int(nx+nw*1.1)]=1
    gris=((S<16)&(V>150)&(V<232)&(al>20)).astype(np.uint8); lap=np.abs(cv2.Laplacian(cv2.GaussianBlur(im[...,:3],(0,0),1.5),cv2.CV_32F)).max(2)
    m=((gris>0)&(cv2.blur(lap,(7,7))<np.where(np.arange(H)[:,None]<H*.42,1.0,2.6))&(piel==0)&(S<11)&(V>188)).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5)))
    n,L,st,_=cv2.connectedComponentsWithStats(m); ext=cv2.dilate((al<20).astype(np.uint8),np.ones((7,7)))
    m2=np.zeros_like(m)
    for k in range(1,n):
        if st[k,4]>H*W*.0012 and (ext[L==k].mean()>.06): m2[L==k]=1
    if m2.sum()<H*W*.16: fuera|=cv2.dilate(m2,np.ones((7,7)))*(piel==0)
    out=np.dstack([np.zeros((H,W),np.uint8),cv2.GaussianBlur(fuera*255,(0,0),1),cv2.GaussianBlur(piel*255,(0,0),1)])
    os.makedirs('looks',exist_ok=True); cv2.imwrite(f'looks/{i}.png',out)
    return i,dict(W=W,H=H,n=[round(nx/W,4),round(ny/H,4),round(nw/H,4)],ok=bool(best))
if __name__=='__main__':
    ids=json.load(open('/tmp/ids.json'))['look']
    with Pool(2) as p: R=dict(p.map(main,ids,chunksize=4))
    json.dump(R,open('look.json','w')); print(len(R),'sin foto',[k for k,v in R.items() if not v],'sin cuello',sum(1 for v in R.values() if v and not v['ok']))
