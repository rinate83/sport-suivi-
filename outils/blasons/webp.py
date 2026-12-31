# Rogne et convertit les rendus de rangs3d.py en images de l’appli (rangs/*.webp)
from PIL import Image; import glob,os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../rangs')
F=sorted(f for f in glob.glob('/tmp/b3/o/*.png'))
B={}
for f in F:
    k=os.path.basename(f)[0]; x=Image.open(f).convert('RGBA').getchannel('A').point(lambda v:255 if v>20 else 0).getbbox(); q=B.get(k,x); B[k]=(min(q[0],x[0]),min(q[1],x[1]),max(q[2],x[2]),max(q[3],x[3]))
W=max(max(q[2]-q[0],q[3]-q[1]) for q in B.values())+8
os.makedirs(R,exist_ok=True); T=0
for f in F:
    q=B[os.path.basename(f)[0]]; w=int(max(W/1.22,max(q[2]-q[0],q[3]-q[1])+8)); x0=320-w//2; y0=(q[1]+q[3])//2-w//2; im=Image.open(f).convert('RGBA').crop((x0,y0,x0+w,y0+w)).resize((384,384),3); o=R+'/'+os.path.basename(f)[:-4].replace('_','-')+'.webp'; im.save(o,quality=86,method=6,alpha_quality=90); T+=os.path.getsize(o)
print(len(F),T//1024,'Ko')
