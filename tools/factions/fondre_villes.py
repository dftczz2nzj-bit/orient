import zipfile,io,re,os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
Z=zipfile.ZipFile('/home/claude/recus/Lot0102-0836.zip');os.makedirs('/tmp/jeu/w/st4',exist_ok=True)
for n in Z.namelist():
    if not re.fullmatch(r'b_essai_c[a-z]+_[14]_[12]\.jpg',n): continue
    A=np.asarray(Image.open(io.BytesIO(Z.read(n))).convert('RGB')).astype(float);H,W=A.shape[:2]
    bg=np.median(np.concatenate([A[2:8].reshape(-1,3),A[:,2:8].reshape(-1,3),A[:,-8:-2].reshape(-1,3)]),0)
    d=np.abs(A-bg).max(2);lab,k=nd.label(d<22);b=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]]));al=(~np.isin(lab,b[b>0]))
    l2,k2=nd.label(al);t=nd.sum(al,l2,range(1,k2+1));al=np.isin(l2,[i+1 for i in range(k2) if t[i]>.02*t.max()]);al=nd.gaussian_filter(nd.binary_erosion(al).astype(float),.9)
    B=np.clip(A*255/np.maximum(bg,1),0,255);g=B.mean(2,keepdims=True);C=np.clip(g+(B-g)*1.0,0,255)*np.array([246,236,212.])/255;C=C*.97+np.array([196,178,140.])*.03
    ys=np.where(al.max(1)>.1)[0];y0,y1=ys.min(),ys.max();f=np.clip((y1-np.arange(H)[:,None])/((y1-y0)*.10),0,1)*.75+.25;x=np.where(al.max(0)>.1)[0]
    Image.fromarray(np.dstack([C,al*f*255]).clip(0,255).astype('uint8'),'RGBA').crop((x.min(),y0,x.max()+1,y1+1)).save('/tmp/jeu/w/st4/'+n[9:-4]+'.png')
