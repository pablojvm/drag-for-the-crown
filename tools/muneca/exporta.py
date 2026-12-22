import json,os,cv2,shutil
from PIL import Image
O='/tmp/v3/public/images/muneca/'; shutil.rmtree(O,ignore_errors=True)
for d in('pelo','look','cara'): os.makedirs(O+d)
P=json.load(open('pel.json'));L=json.load(open('look.json'));C=json.load(open('caras.json'))
for i in P:
    q=cv2.resize(cv2.imread(f'pelo/{i}.png',0),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA); Image.fromarray(q).convert('RGB').save(O+f'pelo/{i}.webp',quality=45,method=6)
for i in L:
    q=cv2.resize(cv2.cvtColor(cv2.imread(f'looks/{i}.png'),cv2.COLOR_BGR2RGB),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA); Image.fromarray(q).save(O+f'look/{i}.webp',quality=55,method=6)
for k in range(len(C)): Image.open(f'caras/c{k}.png').save(O+f'cara/{k}.webp',quality=86,method=6)
json.dump({'caras':[c[:3] for c in C],'pelo':{i:[*v['I'],*v['D'],*v['M'],v['fw']] for i,v in P.items()},'look':{i:v['n'] for i,v in L.items()}},open(O+'datos.json','w'),separators=(',',':'))
