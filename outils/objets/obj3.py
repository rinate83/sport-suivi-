import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../blasons'))
import rangs3d as R; from rangs3d import *; import bmesh
from mathutils import Matrix, Euler
COL={'orange':((1,.22,.02),.3),'vert':((.05,.42,.09),.35),'vertc':((.22,.62,.12),.35),'rouge':((.62,.02,.03),.3),'blanc':((.85,.85,.82),.35),'creme':((.86,.62,.42),.5),'bleu':((.02,.13,.6),.3),'violet':((.22,.08,.6),.4),'gomme':((.02,.021,.025),.55),'jaune':((1,.55,.03),.3),'rose':((.9,.25,.25),.45),'pierre':((.16,.17,.2),.6),'pierre2':((.42,.38,.34),.6),'bois':((.6,.3,.1),.5)}
om=R.mat
def mat(n):
    if n not in COL: return om(n)
    if n in MAT: return MAT[n]
    m=bpy.data.materials.new(n); m.use_nodes=True; b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); c,r=COL[n]; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Coat Weight'].default_value=.35; b.inputs['Coat Roughness'].default_value=.15; MAT[n]=m; return m
R.mat=mat
def fin(o,m,sm=True,bv=0):
    o.data.materials.append(mat(m))
    if sm: [setattr(p,'use_smooth',True) for p in o.data.polygons]
    if bv: k=o.modifiers.new('b','BEVEL'); k.width=bv; k.segments=4; k.limit_method='ANGLE'
    return o
def last(): return bpy.context.object
def sph(p,r,m,s=(1,1,1)): bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=r,location=p); o=last(); o.scale=s; return fin(o,m)
def cyl(p,r,h,m,rot=(0,0,0),bv=.03,n=96): bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=p,rotation=rot); o=fin(last(),m,False,bv); [setattr(q,'use_smooth',len(q.vertices)==4) for q in o.data.polygons]; return o
def tor(p,R_,r,m,rot=(0,0,0),s=(1,1,1)): bpy.ops.mesh.primitive_torus_add(major_radius=R_,minor_radius=r,major_segments=96,minor_segments=24,location=p,rotation=rot); o=last(); o.scale=s; return fin(o,m)
def box(p,d,m,bv=.08,rot=(0,0,0)): bpy.ops.mesh.primitive_cube_add(size=1,location=p,rotation=rot); o=last(); o.scale=d; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return fin(o,m,False,bv)
def rod(a,b,r,m,bv=0): a,b=Vector(a),Vector(b); d=b-a; o=cyl((a+b)/2,r,d.length,m,bv=bv,n=24); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return o
X=(0,pi/2,0); Y=(pi/2,0,0)
def tourne(r): # incline tout l’objet
    e=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(e)
    for o in list(bpy.context.scene.objects):
        if o.type in('MESH','CURVE') and not o.parent: o.parent=e
    e.rotation_euler=[rad(x) for x in r]; return e
def kettle(): sph((0,-.35,0),.82,'noir',(1,.95,1)); cyl((0,-1.1,0),.5,.12,'noir',Y,.05); tor((0,.55,0),.46,.13,'acier',s=(1.05,1.1,1)); cyl((0,-.33,.74),.46,.12,'orange',bv=.04); cyl((0,-.33,.80),.3,.06,'blanc',bv=.02); tourne((-12,24,-8))
def barre():
    rod((-1.75,0,0),(1.75,0,0),.055,'platine')
    for s in(1,-1):
        for x,r,w,m in((.72,.82,.17,'orange'),(.93,.82,.17,'gomme'),(1.12,.6,.14,'acier'),(1.27,.4,.12,'or')): cyl((s*x,0,0),r,w,m,X,.045); 
        cyl((s*.62,0,0),.17,.08,'platine',X); 
        for x,r in((.80,.82),(1.01,.82)): tor((s*x,0,0),.62,.02,'platine',X)
    tourne((18,38,10))
def roue():
    tor((0,0,0),1.22,.085,'gomme'); tor((0,0,0),1.10,.055,'orange'); cyl((0,0,0),.13,.34,'platine'); 
    for i in range(24): a=i*pi/12; z=.13*(1 if i%2 else -1); rod((.12*cos(a+.5),.12*sin(a+.5),z),(1.08*cos(a),1.08*sin(a),0),.011,'platine')
    cyl((0,0,.12),.34,.05,'acier'); tourne((-14,38,0))
def chrono():
    cyl((0,-.15,0),1.0,.34,'orange',bv=.09); cyl((0,-.15,.16),.84,.08,'platine',bv=.03); cyl((0,-.15,.19),.77,.06,'blanc',bv=.01)
    for i in range(12): a=i*pi/6; box((.64*cos(a),-.15+.64*sin(a),.235),(.14 if i%3==0 else .08,.035,.02),'gomme',0,(0,0,a))
    rod((0,-.15,.27),(.34,.33,.27),.03,'rouge'); cyl((0,-.15,.27),.075,.07,'gomme',bv=.02); cyl((0,1.0,0),.12,.26,'platine',Y); cyl((0,1.2,0),.22,.2,'gomme',Y,.05); o=cyl((.76,.66,0),.12,.24,'platine',Y,.04); o.rotation_euler=(pi/2,0,-rad(-45)+pi/2); tourne((-16,-22,8))
def pousse():
    rod((0,-1.05,0),(.02,.05,0),.05,'vert'); 
    for a,l,w in((62,1.2,.36),(140,.95,.30)): o=leaf(0,-.05,rad(a),l,w,'vertc',0,.16); [setattr(p,'use_smooth',True) for p in o.data.polygons]; k=o.modifiers.new('s','SUBSURF'); k.levels=k.render_levels=3
    sph((0,-1.15,0),.62,'bois',(1.25,.32,1.1)); tourne((-14,18,0))
def balance():
    box((0,0,0),(2.0,2.0,.26),'blanc',.22); cyl((0,.55,.13),.36,.06,'platine',bv=.02); cyl((0,.55,.15),.30,.06,'gomme',bv=.01); rod((0,.42,.2),(.12,.72,.2),.022,'orange'); 
    for x in(-.45,.45): box((x,-.28,.14),(.42,1.0,.05),'orange',.02) if 0 else sph((x,-.3,.12),.3,'creme',(.75,1.5,.12))
    tourne((-38,0,24))
def tapis():
    p=[];n=170
    for i in range(n+1): a=i/n*2*pi*4.1; r=.16+.115*a/(2*pi)*1.55; p.append((r*cos(a),r*sin(a)))
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; s=c.splines.new('POLY'); s.points.add(n); [setattr(q,'co',(x,y,0,1)) for q,(x,y) in zip(s.points,p)]; c.extrude=.95; c.bevel_depth=0; o=bpy.data.objects.new('t',c); add(o,'violet'); k=o.modifiers.new('s','SOLIDIFY'); k.thickness=.115; k.offset=0; tor((0,0,.0),.93,.035,'orange',s=(1,1,3.2)); tourne((-28,52,0))
def ballon():
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1.12); bmesh.ops.bevel(bm,geom=bm.verts[:],offset=100/3,offset_type='PERCENT',affect='VERTICES',segments=1); [setattr(f,'material_index',1 if len(f.verts)==5 else 0) for f in bm.faces]
    F=bm.faces[:]; bmesh.ops.split_edges(bm,edges=bm.edges[:]); me=bpy.data.meshes.new('b'); bm.to_mesh(me); o=bpy.data.objects.new('b',me); bpy.context.collection.objects.link(o); me.materials.append(mat('blanc')); me.materials.append(mat('gomme'))
    a=o.modifiers.new('u','SUBSURF'); a.subdivision_type='SIMPLE'; a.levels=a.render_levels=4; c=o.modifiers.new('c','CAST'); c.factor=1; c.radius=1.12; c.size=1.12; s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.09; b=o.modifiers.new('b','BEVEL'); b.width=.035; b.segments=3; b.limit_method='ANGLE'; b.angle_limit=.9; [setattr(q,'use_smooth',True) for q in me.polygons]; sph((0,0,0),1.05,'gomme'); tourne((20,14,8))
def pans():
    for k,z in((1,0),(-1,.16)):
        P=T([(x*1.35*(1),y) for x,y in []] or [(1.0+.36*cos(a),.36*sin(a)) for a in [(-90+i*15)*pi/180 for i in range(13)]]+[(-1.0+.36*cos(a),.36*sin(a)) for a in [(90+i*15)*pi/180 for i in range(13)]],k*pi/4); plate(P,'creme',z,.13,.05); plate(T([(-.34,-.3),(.34,-.3),(.34,.3),(-.34,.3)],k*pi/4),'blanc',z+.1,.07,.025)
        for u in(-.9,-.66,.66,.9):
            for v in(-.14,.14): x,y=T([(u,v)],k*pi/4)[0]; cyl((x,y,z+.13),.035,.02,'bois',bv=0,n=20)
    tourne((-22,18,0))
def flamme():
    o=[(0,1.3)]+bez((0,1.3),(.18,.75),(.55,.45),8)[1:]+bez((.55,.45),(1.05,-.1),(.72,-.75),8)[1:]+bez((.72,-.75),(.45,-1.15),(0,-1.15),8)[1:]+bez((0,-1.15),(-.62,-1.15),(-.78,-.6),8)[1:]+bez((-.78,-.6),(-.92,-.05),(-.52,.38),8)[1:]+bez((-.52,.38),(-.42,.05),(-.26,.02),6)[1:]+bez((-.26,.02),(-.35,.75),(0,1.3),8)[1:-1]
    from shapely.geometry import Polygon
    def rond(p,r): q=Polygon(p).buffer(0).buffer(-r,quad_segs=12).buffer(r,quad_segs=12); q=max(q.geoms,key=lambda g:g.area) if q.geom_type!='Polygon' else q; return [(x,y) for x,y in q.exterior.coords][:-1][::-1]
    plate(rond(o,.17),'orange',0,.46,.15,6); plate(rond(T(o,0,.02,-.42,.6),.13),'jaune',.34,.24,.10,5); plate(rond(T(o,0,.04,-.74,.32),.08),'blanc',.52,.13,.055,4); tourne((-12,-26,4))
def pin():
    n=72;v=[];f=[];Z=[]
    for i in range(41):
        a=pi*i/40*.70; Z.append((.72*sin(a),.45+.72*cos(a)))
    Z.append((.03,-1.2)); 
    for r,z in Z:
        for j in range(n): v.append((r*cos(2*pi*j/n),z,r*sin(2*pi*j/n)))
    for i in range(len(Z)-1):
        for j in range(n): f.append((i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n))
    d=bpy.data.meshes.new('p'); d.from_pydata(v,[],f); o=bpy.data.objects.new('p',d); bpy.context.collection.objects.link(o); fin(o,'orange'); bm=bmesh.new(); bm.from_mesh(d); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(d)
    sph((0,.45,.52),.32,'blanc'); tor((0,-1.18,0),.62,.035,'platine',Y); tor((0,-1.18,0),.95,.025,'acier',Y); tourne((22,-14,6))
def audio():
    o=tor((0,.05,0),1.0,.10,'gomme'); 
    for g in(1,-1): cyl((g*.98,-.35,0),.46,.26,'orange',X,.09); cyl((g*.82,-.35,0),.42,.2,'gomme',X,.09); cyl((g*1.12,-.35,0),.28,.06,'platine',X,.02)
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,-.25,0),plane_no=(0,1,0),clear_inner=True); bm.to_mesh(o.data); tourne((-10,34,0))
def rames():
    for g in(1,-1): a=rad(48*g+(90 if 0 else 0)); u=lambda t:(t*cos(a)*g*g,t*sin(a),.09*g); rod(u(-1.35),u(.75),.05,'bois'); q=T([(.6,-.05),(.85,-.2),(1.55,-.24),(1.66,-.1),(1.66,.1),(1.55,.24),(.85,.2),(.6,.05)],a); plate(q,'orange',.09*g-.05,.1,.04); rod(u(-1.45),u(-1.1),.075,'gomme')
    tourne((-20,16,0))
def galets(): sph((0,-.75,0),1.0,'pierre',(1.1,.36,.9)); sph((.06,-.17,0),.78,'pierre2',(1.05,.34,.9)); sph((-.05,.3,0),.56,'pierre',(1.05,.36,.9)); sph((.03,.66,0),.34,'orange',(1.05,.45,.95)); tourne((16,20,0))
def calc():
    box((0,0,0),(1.7,2.3,.3),'gomme',.16); box((0,.72,.15),(1.36,.5,.06),'vertc',.03)
    for i in range(3):
        for j in range(4): box((-.45+i*.45,.18-j*.38,.18),(.34,.28,.14),'orange' if (i==2 and j==3) else 'blanc',.06)
    tourne((-32,0,-20))
def crayon(): cyl((0,.1,0),.26,1.9,'orange',Y,.02,6); cyl((0,1.12,0),.27,.2,'platine',Y,.02,48); cyl((0,1.32,0),.25,.26,'rose',Y,.06,48); bpy.ops.mesh.primitive_cone_add(vertices=6,radius1=.26,radius2=.05,depth=.5,location=(0,-1.1,0),rotation=(pi/2,0,0)); fin(last(),'creme',False); bpy.ops.mesh.primitive_cone_add(vertices=24,radius1=.07,radius2=.004,depth=.16,location=(0,-1.42,0),rotation=(pi/2,0,0)); fin(last(),'gomme'); tourne((10,24,-38))
def cible():
    for r,m,z in((1.15,'rouge',0),(.88,'blanc',.05),(.62,'rouge',.1),(.36,'blanc',.15),(.14,'rouge',.2)): cyl((0,0,z),r,.16,m,bv=.03)
    rod((0,0,.2),(.75,.62,1.3),.035,'bois'); 
    for k in range(3): a=k*2*pi/3; box((.70+.09*cos(a),.58+.09*sin(a),1.2),(.03,.16,.34),'orange',.01,(rad(-28),rad(30),a))
    tourne((-20,24,0))
def maison():
    box((0,-.45,0),(1.5,1.2,1.3),'blanc',.05); v=[(-1.0,.12,-.85),(1.0,.12,-.85),(1.0,.12,.85),(-1.0,.12,.85),(0,1.15,-.85),(0,1.15,.85)]; o=mesh(v,[(0,1,2,3),(0,4,1),(3,2,5),(0,3,5,4),(1,4,5,2)],'orange',bv=.06)
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data)
    box((-.32,-.68,.65),(.42,.74,.08),'orange',.03); sph((-.19,-.68,.71),.04,'platine'); box((.36,-.42,.65),(.46,.46,.06),'gomme',.03); box((.36,-.42,.69),(.38,.38,.03),'jaune',.01); box((.5,.8,-.2),(.24,.6,.24),'pierre2',.03); tourne((18,-32,0))
def disque(): cyl((0,0,0),1.2,.26,'gomme',bv=.07); tor((0,0,.13),1.02,.05,'orange'); tor((0,0,.12),.5,.05,'orange'); cyl((0,0,.03),.30,.30,'platine',bv=.04); cyl((0,0,.10),.15,.22,'gomme',bv=.02); [box((.76*cos(k*2*pi/3),.76*sin(k*2*pi/3),.13),(.12,.44,.05),'orange',.02,(0,0,k*2*pi/3)) for k in range(3)]; tourne((-20,32,0))
def camera():
    box((0,0,0),(1.9,1.15,.7),'gomme',.16); cyl((.0,0,.42),.46,.3,'platine',bv=.05); cyl((0,0,.56),.38,.1,'orange',bv=.03); sph((0,0,.5),.3,'bleu',(1,1,.45)); cyl((-.6,.68,0),.17,.2,'orange',Y,.04); box((.62,.36,.36),(.3,.16,.05),'blanc',.03); tourne((-8,-28,6))
O={'maison':maison,'disque':disque,'camera':camera,'kettle':kettle,'barre':barre,'roue':roue,'chrono':chrono,'pousse':pousse,'balance':balance,'tapis':tapis,'ballon':ballon,'pans':pans,'flamme':flamme,'pin':pin,'audio':audio,'rames':rames,'galets':galets,'calc':calc,'crayon':crayon,'cible':cible}
if __name__=='__main__':
    res,sp=int(sys.argv[2]),int(sys.argv[3])
    for n in (O if sys.argv[1]=='tout' else sys.argv[1].split(',')):
        try: reset(); O[n](); scene(res,sp); bpy.context.scene.view_settings.look='High Contrast'; bpy.context.scene.render.filepath=f'/tmp/b3/ob/{n}.png'; bpy.ops.render.render(write_still=True)
        except Exception as e: import traceback; print('RATE',n,traceback.format_exc()[-400:])
