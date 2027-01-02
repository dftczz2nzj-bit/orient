import zipfile,io,os
import numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
Z=zipfile.ZipFile('/home/claude/recus/Auto0102-0156.zip')
CH={1:1,2:2,3:1,4:2,5:2,6:1,7:1,8:2,9:1,10:2,11:1,12:2,13:2,14:1,15:2}
for n in range(1,16):
  for v in (1,2):
    a=Image.open(io.BytesIO(Z.read(f'b_essai_{n:02d}_{v}.jpg'))).convert('RGB')
    if (n,v)==(13,1): a=a.crop((22,22,490,478))
    A=np.asarray(a).astype(float);H,W=A.shape[:2];bg=np.median(np.concatenate([A[2:8].reshape(-1,3),A[-8:-2].reshape(-1,3)]),0)
    d=np.abs(A-bg).max(2);m=d<20;lab,k=nd.label(m);b=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]]));ext=np.isin(lab,b[b>0])
    al=(~ext).astype(float);l2,k2=nd.label(al>0);t=nd.sum(al>0,l2,range(1,k2+1));keep=np.isin(l2,[i+1 for i in range(k2) if t[i]>.01*t.max()]);al=al*keep
    al=nd.gaussian_filter(nd.binary_erosion(al>0,iterations=1).astype(float),.9)
    B=np.clip(A*255/np.maximum(bg,1),0,255)
    # teinte du papier de la carte, contraste adouci
    P=np.array([243,230,200.])/255;g=B.mean(2,keepdims=True);C=(B*.82+g*.18);C=C*P;C=C*.9+np.array([196,178,140.])*.1
    # le bas s'efface
    ys=np.where(al.max(1)>.1)[0];y0,y1=ys.min(),ys.max();h=y1-y0;Y=np.arange(H)[:,None];f=np.clip((y1-Y)/(h*.10),0,1)*.75+.25
    o=np.dstack([C,al*f*255]);x=np.where(al.max(0)>.1)[0];im=Image.fromarray(o.clip(0,255).astype('uint8'),'RGBA').crop((x.min(),y0,x.max()+1,y1+1))
    im.save(f'/tmp/jeu/w/st/e{n:02d}_{v}.png')
