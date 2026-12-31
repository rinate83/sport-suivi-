import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from obj3 import *; import obj3 as Q
def rond(p,r):
    from shapely.geometry import Polygon
    q=Polygon(p).buffer(0).buffer(-r,quad_segs=12).buffer(r,quad_segs=12); q=max(q.geoms,key=lambda g:g.area) if q.geom_type!='Polygon' else q; return [(x,y) for x,y in q.exterior.coords][:-1][::-1]
def doux(p,r): # arrondit aussi les creux
    from shapely.geometry import Polygon
    q=Polygon(p).buffer(0).buffer(r,quad_segs=12).buffer(-2*r,quad_segs=12).buffer(r,quad_segs=12); return [(x,y) for x,y in q.exterior.coords][:-1][::-1]
def tourn(Z,m,n=96): # pièce tournée autour de l’axe vertical
    v=[];f=[]
    for r,y in Z:
        for j in range(n): v.append((r*cos(2*pi*j/n),y,r*sin(2*pi*j/n)))
    for i in range(len(Z)-1):
        for j in range(n): f.append((i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n))
    d=bpy.data.meshes.new('p'); d.from_pydata(v,[],f); bm=bmesh.new(); bm.from_mesh(d); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(d); o=bpy.data.objects.new('p',d); bpy.context.collection.objects.link(o); return fin(o,m)
def coupe(o,co,no): bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=co,plane_no=no,clear_inner=True); bm.to_mesh(o.data); return o
def eclair(): plate(doux([(.35,1.3),(-.75,-.12),(-.10,-.12),(-.38,-1.3),(.78,.22),(.12,.22),(.52,1.3)],.11),'orange',0,.40,.10,6); tourne((-12,-30,-4))
def coche(): cyl((0,0,0),1.15,.34,'vert',bv=.11); tor((0,0,.16),.98,.035,'platine'); plate(doux([(-.66,.02),(-.42,.26),(-.14,-.04),(.44,.56),(.68,.32),(-.14,-.52)],.05),'blanc',.12,.26,.08,5); tourne((-18,28,0))
def coeur():
    p=[(16*sin(t)**3/13.5,(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))/13.5) for t in [i*2*pi/140 for i in range(140)]]; plate(rond(T(p,0,0,.1,.86),.16),'rouge',0,.62,.24,8); q=[(-1.25,.08),(-.5,.08),(-.32,.42),(-.06,-.42),(.16,.22),(.28,.08),(1.25,.08)]
    for a,b in zip(q,q[1:]): rod((*a,.68),(*b,.68),.045,'blanc'); sph((*b,.68),.045,'blanc')
    tourne((-10,-28,6))
def batterie():
    cyl((-1.12,0,0),.6,.14,'platine',X,.05); cyl((1.12,0,0),.6,.14,'platine',X,.05); cyl((1.28,0,0),.24,.22,'platine',X,.05); cyl((0,0,0),.5,2.1,'gomme',X)
    for k,m in((-.68,'vertc'),(0,'vertc'),(.68,'vertc')): cyl((k,0,0),.57,.56,m,X,.07)
    tourne((22,-30,32))
def boucle():
    for g in(0,1):
        e=[]; a0=g*pi; pts=[(1.0*cos(a0+rad(18+i*126/40)),1.0*sin(a0+rad(18+i*126/40)),0) for i in range(41)]; c=bpy.data.curves.new('b','CURVE'); c.dimensions='3D'; s=c.splines.new('POLY'); s.points.add(40); [setattr(k,'co',(*p,1)) for k,p in zip(s.points,pts)]; c.bevel_depth=.19; c.bevel_resolution=8; c.use_fill_caps=True; o=bpy.data.objects.new('b',c); m='orange' if g==0 else 'platine'; add(o,m); sph(pts[0],.19,m)
        a=a0+rad(18+126); P=Vector((cos(a),sin(a),0)); d=Vector((-sin(a),cos(a),0)); bpy.ops.mesh.primitive_cone_add(vertices=64,radius1=.46,radius2=.03,depth=.62,location=P+d*.22); k=last(); k.rotation_euler=d.to_track_quat('Z','Y').to_euler(); fin(k,m,False,.05); [setattr(q,'use_smooth',len(q.vertices)==4) for q in k.data.polygons]
    tourne((-24,26,0))
def bouclier():
    k=rond(kite(1.12,.05),.13); k2=rond(kite(.92,.07),.10); plate([k,k2],'platine',0,.34,.06,4); plate(rond(kite(.97,.065),.1),'rouge',.0,.18,.004); plate([(-.11,-.72),(.11,-.72),(.11,.96),(-.11,.96)],'blanc',.15,.12,.03); plate([(-.62,.24),(.62,.24),(.62,.46),(-.62,.46)],'blanc',.15,.12,.03); sph((0,.35,.24),.24,'platine',(1,1,.6)); tourne((-10,-28,4))
def trophee():
    tourn([(.02,-.42),(.16,-.40),(.40,-.20),(.62,.15),(.72,.60),(.75,1.05),(.80,1.10),(.80,1.16),(.70,1.16),(.66,1.05),(.60,.55),(.40,.0),(.02,-.15)],'or'); tourn([(.12,-.40),(.09,-.62),(.14,-.78),(.42,-.86),(.42,-.92),(.02,-.92)],'or'); box((0,-1.12,0),(1.0,.36,1.0),'gomme',.06); box((0,-1.12,.5),(.5,.16,.05),'or',.02)
    for g in(1,-1): tor((g*.80,.50,0),.33,.065,'or',s=(.95,1.15,1))
    star(0,.55,.26,'platine',.66,.10); tourne((14,-22,0))
def barres():
    box((0,-1.02,0),(2.5,.14,.95),'gomme',.05)
    for i,(h,m) in enumerate(((.65,'bleu'),(1.1,'bleu'),(.9,'bleu'),(1.85,'orange'))): box((-.87+i*.58,-.95+h/2,0),(.44,h,.6),m,.08)
    tourne((20,-34,0))
def bloc():
    box((0,-.12,0),(2.0,1.85,.36),'blanc',.12); box((0,.72,.02),(2.02,.46,.40),'rouge',.12)
    for g in(-.5,.5): tor((g,1.0,0),.17,.05,'platine',X)
    for i in range(4):
        for j in range(3): box((-.66+i*.44,.22-j*.42,.19),(.27,.25,.05),'orange' if (i,j)==(2,1) else 'pierre',.03)
    tourne((-14,28,-6))
def feuille():
    p=[(-.85,-1.15),(.85,-1.15),(.85,.65),(.35,1.15),(-.85,1.15)]; plate(rond(p,.08),'blanc',0,.16,.03,4); plate([(.35,1.13),(.35,.65),(.83,.65)],'orange',.10,.10,.02)
    for y,w in((.55,.75),(.32,1.1)): box((-.62+w/2,y,.18),(w,.09,.05),'pierre',.02)
    for i,h in enumerate((.35,.6,.48,.85)): box((-.5+i*.34,-.92+h/2,.18),(.22,h,.08),'orange' if i==3 else 'bleu',.03)
    tourne((-12,-28,-8))
def pions():
    def un(x,z,s,m): 
        for o in (tourn([(0.001,.28),(.20,.26),(.34,.10),(.46,-.35),(.52,-.95),(.50,-1.05),(.001,-1.05)],m),): o.scale=(s,s,s); o.location=(x,0,z)
        sph((x,.62*s,z),.36*s,'creme')
    un(.55,-.55,.92,'bleu'); un(-.42,.15,1.12,'orange'); tourne((10,-14,0))
def sifflet():
    cyl((.35,-.25,0),.78,.78,'orange',bv=.09); box((-.62,.30,0),(1.5,.46,.70),'orange',.09); box((-1.42,.30,0),(.24,.50,.74),'platine',.06); box((-.12,.52,0),(.34,.14,.50),'gomme',.02); cyl((.35,-.25,.36),.46,.10,'platine',bv=.03); cyl((.35,-.25,.40),.30,.08,'gomme',bv=.02); tor((1.26,.05,0),.2,.05,'platine'); tourne((14,34,-10))
def dents(r0,r1,n):
    P=[]
    for i in range(n):
        a=2*pi*i/n; w=pi/n
        for u,r in((-.62,r0),(-.36,r1),(.36,r1),(.62,r0)): P.append((r*cos(a+u*w),r*sin(a+u*w)))
    return P
def engrenage(): plate([dents(.82,1.10,9),ngon(0,0,.40,48)],'pierre2',0,.42,.05,3); plate([ngon(0,0,.52,48),ngon(0,0,.36,48)],'platine',.05,.44,.03,3); q=[(x+1.08,y-.92) for x,y in T(dents(.42,.60,8),.2)]; plate([q,ngon(1.08,-.92,.2,40)],'orange',.05,.34,.04,3); e=tourne((-20,26,0)); e.scale=(.84,)*3; e.location=(-.22,.18,0)
def cadenas():
    box((0,-.42,0),(1.7,1.35,.62),'orange',.17); o=coupe(tor((0,.35,0),.55,.13,'platine'),(0,0,0),(0,1,0)); [cyl((g*.55,.28,0),.13,.24,'platine',Y) for g in(1,-1)]; cyl((0,-.33,.31),.17,.08,'gomme',bv=.02); box((0,-.58,.31),(.12,.38,.08),'gomme',.02); tourne((-6,-30,4))
def bouee():
    o=tor((0,0,0),.88,.33,'rouge'); o.data.materials.append(mat('blanc'))
    for p in o.data.polygons:
        a=math.atan2(p.center.y,p.center.x)%(pi/2)
        if abs(a-pi/4)<.26: p.material_index=1
    tourne((-24,30,0))
def cloche(): tourn([(.001,.85),(.16,.84),(.40,.72),(.55,.42),(.60,.0),(.72,-.45),(.98,-.68),(1.0,-.78),(.92,-.82),(.001,-.78)],'jaune'); sph((0,-.92,0),.22,'pierre'); tor((0,.98,0),.16,.06,'platine'); tourne((12,-16,-14))
def montre():
    for g in(1,-1):
        for k in range(5): box((0,g*(.92+k*.22),-.05-k*k*.045),(.86-k*.02,.20,.13),'orange',.05,(-g*rad(10+k*9),0,0))
    cyl((0,0,0),.92,.34,'gomme',bv=.09); tor((0,0,.16),.80,.06,'platine'); cyl((0,0,.13),.74,.12,'gomme',bv=.02); 
    for i in range(36):
        if i<26: a=pi/2-i*2*pi/36; box((.6*cos(a),.6*sin(a),.20),(.11,.045,.02),'vertc',.0,(0,0,a))
    q=[(-.42,0),(-.18,0),(-.08,.24),(.06,-.24),(.16,.10),(.22,0),(.42,0)]
    for a,b in zip(q,q[1:]): rod((*a,.21),(*b,.21),.028,'blanc')
    for g in(.3,-.3): cyl((.98,g,0),.1,.16,'platine',X,.03)
    e=tourne((-14,30,-14)); e.scale=(.80,)*3
def metre():
    cyl((-.1,.1,0),.95,.62,'orange',bv=.14); cyl((-.1,.1,.30),.58,.1,'platine',bv=.03); cyl((-.1,.1,.34),.40,.08,'gomme',bv=.02); box((.75,-.72,0),(1.9,.05,.42),'jaune',.01); box((1.72,-.80,0),(.06,.24,.46),'platine',.02)
    for i in range(9): box((.0+i*.2,-.69,.12 if i%2 else .06),(.025,.03,.16 if i%2 else .28),'gomme',0)
    e=tourne((26,-24,6)); e.scale=(.84,)*3; e.location=(-.32,.1,0)
def badge():
    box((0,-.1,0),(1.75,2.05,.16),'blanc',.16); box((0,.72,.04),(1.76,.42,.12),'orange',.05); sph((0,.22,.10),.27,'creme',(1,1,.35)); plate(rond([(-.46,-.42),(.46,-.42),(.40,-.16),(.2,-.02),(-.2,-.02),(-.40,-.16)],.06),'bleu',.06,.10,.03)
    for y,w in((-.62,1.1),(-.84,.7)): box((0,y,.09),(w,.1,.05),'pierre',.02)
    box((0,1.05,.02),(.42,.18,.2),'platine',.05); tourne((-10,28,-6))
def etoile(): 
    P=[((1.2 if i%2==0 else .60)*cos(pi/2+i*pi/5),(1.2 if i%2==0 else .60)*sin(pi/2+i*pi/5)) for i in range(10)]; plate(rond(P,.17),'jaune',0,.48,.15,7); tourne((-14,-28,6))
def loupe(): tor((-.25,.3,0),.78,.12,'platine'); cyl((-.25,.3,0),.74,.05,'bleu',bv=.01); rod((.34,-.28,0),(.52,-.46,0),.11,'platine'); rod((.5,-.44,0),(1.15,-1.1,0),.17,'orange',.06); tourne((-16,24,0))
O={k:globals()[k] for k in 'eclair coche coeur batterie boucle bouclier trophee barres bloc feuille pions sifflet engrenage cadenas bouee cloche montre metre badge etoile loupe'.split()}
if __name__=='__main__':
    res,sp=int(sys.argv[2]),int(sys.argv[3])
    for n in (O if sys.argv[1]=='tout' else sys.argv[1].split(',')):
        try: reset(); O[n](); scene(res,sp); bpy.context.scene.view_settings.look='High Contrast'; bpy.context.scene.render.filepath=f'/tmp/b3/ob/{n}.png'; bpy.ops.render.render(write_still=True)
        except Exception as e: import traceback; print('RATE',n,traceback.format_exc()[-500:])
