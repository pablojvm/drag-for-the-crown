import json,cv2,numpy as np,os
A='/tmp/v3/public/images/armario/'; lm=json.load(open('/tmp/lm.json'))
OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
CARAS=['tw-f3d06','tw-f3d04','tw-f3d05','tw-bc309','tw-bc313','tw-bc302']
W,H=360,600; EI,ED,BO=np.float32([118,232]),np.float32([242,232]),np.float32([180,352])  # sitio de los ojos y la boca
os.makedirs('caras',exist_ok=True); info=[]
from scipy.spatial import Delaunay
def canon(i):
    im=cv2.imread(A+i+'.webp',cv2.IMREAD_UNCHANGED); h,w=im.shape[:2]; P=np.array(lm[i],np.float32)*[w,h]
    M=cv2.getAffineTransform(np.float32([P[[33,133]].mean(0),P[[362,263]].mean(0),P[[61,291,13,14]].mean(0)]),np.float32([EI,ED,BO]))
    return im,M,(np.c_[P,np.ones(len(P))]@M.T).astype(np.float32)
_,_,T0=canon('tw-f3d06'); mir=T0*[-1,1]+[W,0]
par=[int(np.argmin(((mir-t)**2).sum(1))) for t in T0]
T=((T0+mir[par])/2).astype(np.float32); TRI=[t for t in Delaunay(T).simplices]
def bas(p):
    x,y=(p[:,0]-180)/140,(p[:,1]-260)/180
    return np.stack([np.ones_like(x),x,y,x*x,x*y,y*y,x**3,x*x*y,x*y*y,y**3],1)
def malla(im,q):
    '''Lleva la cara a la plantilla de frente con una deformación suave y espeja la mitad buena.'''
    I=T[:,0]<200; w=np.ones(I.sum()); X=bas(T[I]); R=np.diag([0,0,0]+[.35]*3+[1.2]*4)*4
    C=np.linalg.solve(X.T@X+R,X.T@q[I])
    yy,xx=np.mgrid[0:H,0:W]; g=(bas(np.stack([xx.ravel(),yy.ravel()],1).astype(np.float64))@C).astype(np.float32).reshape(H,W,2)
    out=cv2.remap(im,g[...,0],g[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    f=np.clip((180-xx+9)/18,0,1)[...,None]; return out*f+out[:,::-1]*(1-f)
for n,i in enumerate(CARAS):
    im=cv2.imread(A+i+'.webp',cv2.IMREAD_UNCHANGED); h,w=im.shape[:2]; P=np.array(lm[i],np.float32)*[w,h]
    if i=='tw-f3d10': continue
    a,b,c=P[[33,133]].mean(0),P[[362,263]].mean(0),P[[61,291,13,14]].mean(0)
    M=cv2.getAffineTransform(np.float32([a,b,c]),np.float32([EI,ED,BO]))
    src=im[...,:3].copy(); src[im[...,3]<128]=(200,190,190)
    out=cv2.warpAffine(src,M,(W,H),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
    q=(np.c_[P,np.ones(len(P))]@M.T).astype(np.float32); out=np.clip(malla(out,q),0,255).astype(np.uint8); q=T; hull=cv2.convexHull(q[OVAL])[:,0]; cc=hull.mean(0)
    m=np.zeros((H,W),np.uint8); cv2.fillConvexPoly(m,np.round(cc+(hull-cc)*.95).astype(np.int32),255)
    # pelo que cruza la cara: fuera (se rellena con piel)
    hsv=cv2.cvtColor(out,cv2.COLOR_BGR2HSV)
    # tono de piel medio (mejillas y frente)
    skin=np.median(np.vstack([out[int(q[k][1])-3:int(q[k][1])+3,int(q[k][0])-3:int(q[k][0])+3].reshape(-1,3) for k in (50,280,151,9,205,425)]),0)
    # fuera de la cara, la piel del borde se extiende suave
    lab=cv2.cvtColor(out,cv2.COLOR_BGR2LAB).astype(np.float32); ls=cv2.cvtColor(np.uint8([[skin]]),cv2.COLOR_BGR2LAB)[0,0].astype(np.float32)
    er=cv2.erode(m,np.ones((9,9)))/255.; ok=er*np.exp(-(((lab-ls)/[34,13,15])**2).sum(2))
    B=lambda a:cv2.GaussianBlur(a,(0,0),26)
    base=(B(out.astype(np.float32)*ok[...,None])+skin*1e-3)/(B(ok.astype(np.float32))+1e-3)[...,None]; base=cv2.GaussianBlur(base.astype(np.float32),(0,0),8)
    # cabeza entera: óvalo grande (lo tapa el pelo) y cuello, con sombra
    head=np.zeros((H,W),np.uint8); cv2.ellipse(head,(180,232),(140,196),0,0,360,255,-1)
    cuello=np.zeros((H,W),np.uint8); cv2.fillPoly(cuello,[np.int32([[128,330],[232,330],[230,470],[250,600],[110,600],[130,470]])],255)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    chin=hull[:,1].max(); som=1-.42*np.exp(-np.clip(yy-chin,0,None)/38)*(yy>chin-6); lado=1-.22*np.clip(np.abs(xx-180)/52,0,1.3)**2
    neck=np.ones((H,W,3),np.float32)*skin*(som*lado)[...,None]; borde=1-.20*np.clip(((xx-180)/140)**2+((yy-232)/196)**2,0,1)**3
    dentro=cv2.GaussianBlur(head.astype(np.float32)/255,(0,0),1.6)[...,None]
    bajo=232+196*np.sqrt(np.clip(1-((xx-180)/140)**2,0,1)); som=1-.45*np.exp(-np.clip(yy-bajo,0,None)/34); neck=np.ones((H,W,3),np.float32)*skin*(som*lado)[...,None]
    full=neck*(1-dentro)+base*borde[...,None]*dentro
    mf=cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),9)[...,None]; mf=np.clip(mf*1.7-.62,0,1)
    res=out*mf+full*(1-mf); al=cv2.GaussianBlur(cv2.max(head,cuello),(0,0),1.3)
    res=res+(res-cv2.GaussianBlur(res,(0,0),1.6))*.5*mf
    o=np.dstack([np.clip(res,0,255),al]).astype(np.uint8); cv2.imwrite(f'caras/c{len(info)}.png',o); info.append([int(x) for x in skin[::-1]]+[int(chin)])
    print(i,info[-1])
json.dump(info,open('caras.json','w'))
S=np.hstack([(lambda r:(r[...,:3]*(r[...,3:]/255.)+np.array([255,200,120])*(1-r[...,3:]/255.)))(cv2.imread(f'caras/c{k}.png',-1)) for k in range(len(info))]); cv2.imwrite('/home/claude/rev/caras.png',S)
