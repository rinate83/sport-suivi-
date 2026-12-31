import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); import obj3 as Q; import obj4; from obj3 import *; import numpy as np, time
from PIL import Image
st=sys.argv[1]; Mx={'orange':'or','vert':'acier','vertc':'or','rouge':'bronze','blanc':'platine','creme':'platine','bleu':'acierF','violet':'noir','gomme':'noir','jaune':'platine','rose':'bronze','pierre':'noir','pierre2':'acier','bois':'bronze'}
base=Q.mat
def argile(n):
    if 'argile' in MAT: return MAT['argile']
    m=bpy.data.materials.new('argile'); m.use_nodes=True; b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(.42,.42,.42,1); b.inputs['Roughness'].default_value=.55; MAT['argile']=m; return m
new=(lambda n: om(Mx.get(n,n))) if st=='metal' else argile
Q.mat=new; R.mat=new; obj4.mat=new; Q.O=obj4.O
for n in Q.O:
    reset(); Q.O[n](); scene(420,56); S=bpy.context.scene; S.view_settings.look='High Contrast'
    if st!='ligne':
        S.render.filepath=f'/tmp/b3/{st}/{n}.png'; bpy.ops.render.render(write_still=True); continue
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); N=560; cam=Vector((0,0,8.2)); t=18/85; D=np.full((N,N),np.nan); O_=np.zeros((N,N),int); A=np.array([.30,.62,.72]); A/=np.linalg.norm(A); F_=np.zeros((N,N)); ids={}; G=np.zeros((N,N,3))
    for j in range(N):
        for i in range(N):
            d=Vector((((i+.5)/N*2-1)*t,(1-(j+.5)/N*2)*t,-1)).normalized(); h=S.ray_cast(dg,cam,d)
            if h[0]: p=h[1]; D[j,i]=p.dot(A); F_[j,i]=1; O_[j,i]=ids.setdefault(h[4].name if h[4] else '',len(ids)+1); G[j,i]=h[2]
    np.savez(f'/tmp/b3/ligne/{n}.npz',D=D,O=O_,G=G)
