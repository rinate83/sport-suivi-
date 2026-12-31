# Insignes des rangs (v35.0) : python rangs3d.py 0,0_1,0_2 640 72 (rang_grade, taille, qualité) avec bpy ; images dans /tmp/b3/o, puis WebP 384 dans rangs/
import bpy, math, sys, random
from math import sin,cos,pi,radians as rad,hypot
from mathutils import Vector
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MAT.clear()
MAT={}
PAL={ # couleur, rugosité
 'fer':((.30,.31,.33),.33),'ferF':((.055,.06,.07),.5),
 'bronze':((.62,.27,.095),.30),'bronzeF':((.17,.062,.022),.42),
 'acier':((.50,.56,.64),.25),'acierF':((.05,.07,.10),.40),
 'or':((1.0,.52,.10),.20),'orF':((.075,.034,.008),.40),
 'noir':((.075,.08,.095),.27),'noirF':((.012,.014,.018),.42),
 'platine':((.80,.84,.88),.18),'platineF':((.20,.25,.28),.32)}
def mat(n):
    if n in MAT: return MAT[n]
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; N=t.nodes; L=t.links; b=next(x for x in N if x.type=='BSDF_PRINCIPLED')
    if n.startswith('email'):
        c={'emailV':(.004,.30,.10),'emailR':(.42,.008,.012),'emailB':(.008,.07,.42)}[n]; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=.12; b.inputs['Coat Weight'].default_value=1; b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=(.0 if n in('emailB',) else 2.2); MAT[n]=m; return m
    c,r=PAL[n]; b.inputs['Metallic'].default_value=1
    tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(2.2,60,2.2); no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=3; no.inputs['Detail'].default_value=6
    n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=5; n2.inputs['Detail'].default_value=8
    L.new(tc.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],no.inputs['Vector']); L.new(tc.outputs['Object'],n2.inputs['Vector'])
    rr=N.new('ShaderNodeMapRange'); rr.inputs['From Min'].default_value=.3; rr.inputs['From Max'].default_value=.7; rr.inputs['To Min'].default_value=r-.06; rr.inputs['To Max'].default_value=r+.09; L.new(n2.outputs[0],rr.inputs[0]); L.new(rr.outputs[0],b.inputs['Roughness'])
    bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.045 if n.startswith(('or','plat')) else .09; bu.inputs['Distance'].default_value=.02; L.new(no.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
    ao=N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value=.10; ao.samples=8; cr=N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.25; cr.color_ramp.elements[0].color=(*[x*.10 for x in c],1); cr.color_ramp.elements[1].position=.85; cr.color_ramp.elements[1].color=(*c,1); L.new(ao.outputs['AO'],cr.inputs[0]); L.new(cr.outputs[0],b.inputs['Base Color'])
    MAT[n]=m; return m
def add(o,m): bpy.context.collection.objects.link(o); o.data.materials.append(mat(m)); return o
def area(p): return sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p)))/2
def inset(p,d):
    if area(p)<0:p=p[::-1]
    o=[];n=len(p)
    for i in range(n):
        a,b,c=p[i-1],p[i],p[(i+1)%n]; l1=hypot(b[0]-a[0],b[1]-a[1]) or 1; l2=hypot(c[0]-b[0],c[1]-b[1]) or 1
        n1=(-(b[1]-a[1])/l1,(b[0]-a[0])/l1); n2=(-(c[1]-b[1])/l2,(c[0]-b[0])/l2); k=max(.3,1+n1[0]*n2[0]+n1[1]*n2[1]); o.append((b[0]+(n1[0]+n2[0])*d/k,b[1]+(n1[1]+n2[1])*d/k))
    return o
def clean(p):
    o=[]
    for q in p:
        if not o or hypot(q[0]-o[-1][0],q[1]-o[-1][1])>.012: o.append(q)
    if hypot(o[0][0]-o[-1][0],o[0][1]-o[-1][1])<.012: o.pop()
    return o
def plate(ps,m,z=0,d=.12,b=.03,seg=2):
    if not isinstance(ps[0],list): ps=[ps]
    ps=[clean(p) for p in ps]
    c=bpy.data.curves.new('p','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=max(.001,d/2-b); c.bevel_depth=b; c.bevel_resolution=seg; c.offset=-b
    for p in ps:
        s=c.splines.new('POLY'); s.points.add(len(p)-1); s.use_cyclic_u=True
        for q,r in zip(s.points,p): q.co=(r[0],r[1],0,1)
    o=bpy.data.objects.new('p',c); o.location.z=z+d/2; return add(o,m)
def frame(p,w,m,mf,z=0,d=.2,b=.035,fd=.1):   # cadre épais et fond en creux
    i=inset(p,w); plate([p,i],m,z,d,b); plate(inset(p,w*.6),mf,z,fd,.004); return i
def mesh(v,f,m,smooth=False,bv=.008):
    d=bpy.data.meshes.new('m'); d.from_pydata(v,[],f); d.validate(); [p.flip() for p in d.polygons if p.normal.z<-1e-3]; d.update(); o=bpy.data.objects.new('m',d); add(o,m)
    if smooth: d.polygons.foreach_set('use_smooth',[True]*len(d.polygons))
    if bv: k=o.modifiers.new('b','BEVEL'); k.width=bv; k.segments=2; k.limit_method='ANGLE'; k.angle_limit=.3
    return o
def star(x,y,R,m,z=0,h=.16,n=5,k=.40,a0=90):
    P=[(x+(R if i%2==0 else R*k)*cos(rad(a0+i*180/n)),y+(R if i%2==0 else R*k)*sin(rad(a0+i*180/n))) for i in range(2*n)]; N=2*n
    v=[(a,b,z) for a,b in P]+[(a,b,z+h*.3) for a,b in P]+[(x,y,z+h)]
    return mesh(v,[(i,(i+1)%N,N+(i+1)%N,N+i) for i in range(N)]+[(N+i,N+(i+1)%N,2*N) for i in range(N)],m)
def gem(x,y,w,h,m,z=0,d=.1): # losange taillé en pointe
    P=[(x,y+h),(x-w,y),(x,y-h),(x+w,y)]; v=[(a,b,z) for a,b in P]+[(a,b,z+d*.35) for a,b in P]+[(x,y,z+d)]
    return mesh(v,[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)]+[(4+i,4+(i+1)%4,8) for i in range(4)],m)
def leaf(x,y,a,l,w,m,z=0,h=.07): # feuille ou lame à arête
    c,s=cos(a),sin(a); q=lambda u,v,zz:(x+c*u-s*v,y+s*u+c*v,zz); U=[0,.18,.42,.68,.88,1]; W=[.12,.75,1,.78,.4,.02]; n=len(U)
    v=[]
    for u,k in zip(U,W): v+= [q(u*l,-w*k,z),q(u*l,-w*k,z+h*.25),q(u*l,0,z+h*(.45+.55*k)),q(u*l,w*k,z+h*.25),q(u*l,w*k,z)]
    f=[]
    for i in range(n-1):
        for j in range(4): f.append((i*5+j,(i+1)*5+j,(i+1)*5+j+1,i*5+j+1))
    f+=[(0,1,2,3,4),tuple(range((n-1)*5+4,(n-1)*5-1,-1))]; return mesh(f=f,v=v,m=m,bv=.004)
def T(ps,a=0,dx=0,dy=0,s=1,fx=1): c,q=cos(a),sin(a); return [((x*c-y*q)*s*fx+dx,(x*q+y*c)*s+dy) for x,y in ps]
def mir(h): return h+[(-x,y) for x,y in h[::-1] if abs(x)>1e-6]
def bez(a,b,c,n=10): return [((1-t)**2*a[0]+2*t*(1-t)*b[0]+t*t*c[0],(1-t)**2*a[1]+2*t*(1-t)*b[1]+t*t*c[1]) for t in [i/n for i in range(n+1)]]
def ngon(x,y,r,n=48,a0=0): return [(x+r*cos(a0+i*2*pi/n),y+r*sin(a0+i*2*pi/n)) for i in range(n)]
# ---------- pièces ----------
def ridge(A,B,m,z,h): # bande à deux pans entre deux lignes A (dehors) et B (dedans)
    n=len(A); v=[]
    for a,b in zip(A,B): v+=[(*a,z),((a[0]+b[0])/2,(a[1]+b[1])/2,z+h),(*b,z)]
    f=[]
    for i in range(n-1): f+=[(i*3,i*3+1,(i+1)*3+1,(i+1)*3),(i*3+1,i*3+2,(i+1)*3+2,(i+1)*3+1)]
    f+=[(0,2,1),((n-1)*3,(n-1)*3+1,(n-1)*3+2)]; mesh(v,f,m,bv=.006)
def chevron(y,w,h,t,m,mf,z=0,d=.18,cut=.10,inv=1):
    e=.09*(t/.4)**.5; P=lambda k:[(-w+cut*k*.9+(e if k in(0,1) else 0)*0,y-h-t*.72*k),(0,y-t*k),(w-cut*k*.9,y-h-t*.72*k)]
    O,I=P(0),P(1); p=[(x,q*inv) for x,q in O+I[::-1]]; p=p if area(p)>0 else p[::-1]
    hole=inset(p,t*.17); plate([p,hole],m,z,d,min(.03,t*.075)); plate(inset(p,t*.1),mf,z,d*.5,.004)
    q=inset(p,t*.215); q=[(x,yy*inv) for x,yy in q]; q.sort(key=lambda a:a[0]); L=sorted(q[:2],key=lambda a:-a[1]);M_=sorted(q[2:4],key=lambda a:-a[1]);R=sorted(q[4:],key=lambda a:-a[1])
    ridge([(x,yy*inv) for x,yy in (L[0],M_[0],R[0])],[(x,yy*inv) for x,yy in (L[1],M_[1],R[1])],m,z+d*.62,t*.095)
def kite(s=1,dy=0): return T(mir([(0,1.0)]+bez((.30,1.0),(.66,.92),(.70,.55),8)+bez((.70,.50),(.66,-.25),(.045,-1.09),12)+[(0,-1.12)]),0,0,dy,s)
def sword(a,m,mg,L=1.25,z=0,w=.085,dx=0,dy=0):
    c,s=cos(a),sin(a); q=lambda u,v,zz:(dx+c*u-s*v,dy+s*u+c*v,zz); v=[];U=[-.35*L,L*.82,L];W=[w,w*.8,.004]
    for u,k in zip(U,W): v+=[q(u,-k,z),q(u,-k,z+.03),q(u,-k*.28,z+.085 if k>.01 else z+.03),q(u,k*.28,z+.055 if k>.01 else z+.03),q(u,k,z+.03),q(u,k,z)]
    f=[(i*6+j,(i+1)*6+j,(i+1)*6+j+1,i*6+j+1) for i in range(2) for j in range(5)]+[(5,4,3,2,1,0)]; mesh(v,f,m,bv=.005)
    G=T([(-.35*L-.10,-.27),(-.35*L-.02,-.30),(-.35*L+.05,-.05),(-.35*L+.05,.05),(-.35*L-.02,.30),(-.35*L-.10,.27)],a,dx,dy); plate(G,mg,z-.01,.13,.03)
    plate(T([(-.35*L-.40,-.042),(-.35*L-.08,-.05),(-.35*L-.08,.05),(-.35*L-.40,.042)],a,dx,dy),'noirF',z+.01,.09,.03)
    for i in range(4): plate(T([(-.35*L-.16-i*.065,-.055),(-.35*L-.13-i*.065,-.055),(-.35*L-.13-i*.065,.055),(-.35*L-.16-i*.065,.055)],a,dx,dy),mg,z+.01,.10,.01)
    p=T([(-.35*L-.45,0)],a,dx,dy)[0]; plate(ngon(*p,.078,24),mg,z,.12,.035)
def feather(x,y,a,L,w,m,z,sg=1,bend=.35,d=.09):
    c=bez((0,0),(L*.5,-bend*L*.35),(L,bend*L*.18),14); up=[];dn=[]
    for i,(u,v) in enumerate(c):
        t=i/14; k=w*(.55+.45*min(1,t*3))*(1 if t<.72 else 1); up.append((u,v+k*.5)); dn.append((u,v-k*.5))
    up=up[:-1]; tip=(c[-1][0]+w*.55,c[-1][1]+w*.62); dn=dn[:-2]
    p=T(up+[tip]+dn[::-1],a); p=[(sg*(q[0])+sg*x,q[1]+y) for q in p]; plate(p,m,z,d,.024)
    r=[(u,v+w*.16) for u,v in c[2:-1]]+[(u,v+w*.05) for u,v in c[2:-1]][::-1]; r=T(r,a); 
def wings(x,y,L,m,z=0,s=1,m2=None):
    for i,(a,l,w,dy) in enumerate(L):
        for g in (1,-1): feather(x,y+dy*s,rad(a),l*s,w*s,m2 if m2 and i%2 else m,z-i*.045,g)
def laurel(r,a0,a1,n,m,z=0,l=.27,w=.075,cy=0):
    for g in (1,-1):
        pts=[(g*cos(rad(a0+(a1-a0)*i/30))*r,cy+sin(rad(a0+(a1-a0)*i/30))*r) for i in range(31)]
        out=[(p[0]*(1+.012),cy+(p[1]-cy)*(1+.012)) for p in pts]; inn=[(p[0]*(1-.012),cy+(p[1]-cy)*(1-.012)) for p in pts]; plate(out+inn[::-1],m,z,.05,.008)
        for i in range(n):
            t=rad(a0+(a1-a0)*(i+.3)/n); b=t+pi/2; k=1-.30*i/n
            for q in (-.50,.50):
                an=b+q; x,y=cos(t)*r,cy+sin(t)*r; leaf(g*x,y,an if g>0 else pi-an,l*k,w*k,m,z+.02)
        t=rad(a1); an=t+pi/2; leaf(g*cos(t)*r,cy+sin(t)*r,an if g>0 else pi-an,l*.75,w*.7,m,z+.02)
def bar(y,w,m,md,z=0,s=1): # barre chargée
    plate([(-w,y-.045*s),(w,y-.045*s),(w,y+.045*s),(-w,y+.045*s)],m,z+.03,.09,.035)
    for g in (1,-1):
        for x,h,t in((.60,.33,.12),(.755,.25,.10),(.88,.15,.07)): x0=g*(x*w); plate([(x0-t*s/2,y-h*s),(x0+t*s/2,y-h*s),(x0+t*s/2,y+h*s),(x0-t*s/2,y+h*s)],md,z,.2-.03*(x>.7),.035)
def helm(cy,s,m,mt,z=0,eye='emailV',spire=.42,mask=True):
    n=96;K=28; v=[];f=[]
    for k in range(K+1):
        t=k/K; pr=max(0,1-(1-t)**1.8)**.5*(.93+.07*t); yy=.66*(1-t)
        for i in range(n+1):
            a=pi*i/n; fl=1+.030*abs(sin(a*7))-.030*(abs(cos(a*7))**8); rr=.56*pr*fl; v.append((-cos(a)*rr*s,cy+yy*s,z+sin(a)*rr*.62*s))
    for k in range(K):
        for i in range(n): a=k*(n+1)+i; f.append((a,a+n+1,a+n+2,a+1))
    mesh(v,f,m,True,0)
    zb=z+.30*s
    B=T(mir([(0,.10),(.60,.08),(.61,-.10),(0,-.12)]),0,0,cy,s); plate(B,mt,z+.04*s,.36*s,.035*s)
    for i in range(-4,5): plate(ngon(i*.13*s,cy-.012*s,.030*s,20),mt,z+.38*s,.045*s,.018*s)
    c=[(0,.86),(.055,.70),(.085,.60),(0,.56)]; plate(T(mir([(0,.70),(.07,.64),(.045,.16),(0,.13)]),0,0,cy,s),mt,z+.30*s,.08*s,.02*s)
    leaf(0,cy+.58*s,pi/2,spire*s,.075*s,mt,z+.05,.12*s); plate(ngon(0,cy+.66*s,.085*s,28),mt,z+.04*s,.17*s,.06*s)
    if mask:
        P=mir([(0,-.09),(.55,-.07),(.55,-.30),(.42,-.56),(.16,-.78),(0,-.84)]); E=[(.10,-.24),(.24,-.17),(.46,-.18),(.42,-.29),(.24,-.33)]; H=[T(P,0,0,cy,s),T(E,0,0,cy,s),T([(-x,y) for x,y in E][::-1],0,0,cy,s)]
        for g in(1,-1):
            for j in range(2): x=.15+j*.10; H.append(T([(g*x,-.44+j*.02),(g*(x+.035),-.435+j*.02),(g*(x+.02),-.62+j*.05),(g*(x-.01),-.63+j*.05)],0,0,cy,s))
        plate(H,m,z+.05*s,.26*s,.028*s); plate(T(inset(P,.05),0,0,cy,s),'noirF',z,.12*s,.004)
        for g in(1,-1): plate(T([(g*x,y) for x,y in inset(E,.012)],0,0,cy,s),'noirF',z+.12*s,.04*s,.004)
        for g in(1,-1): plate(T([(g*x,y) for x,y in [(.16,-.262),(.26,-.222),(.41,-.222),(.385,-.262),(.26,-.272)]],0,0,cy,s),eye,z+.17*s,.03*s,.004)
        F=T(mir([(0,-.06),(.075,-.06),(.055,-.40),(.10,-.72),(0,-.88)]),0,0,cy,s); plate(F,mt,z+.10*s,.29*s,.035*s)
        for g in(1,-1): plate(T([(g*x,y) for x,y in [(.07,-.20),(.22,-.115),(.50,-.12),(.50,-.075),(.07,-.09)]],0,0,cy,s),mt,z+.10*s,.27*s,.02*s)
def dome(x,y,r,m,z,h):
    n=48;K=12;v=[];f=[]
    for k in range(K+1):
        a=pi/2*k/K
        for i in range(n): v.append((x+r*cos(a)*cos(2*pi*i/n),y+r*cos(a)*sin(2*pi*i/n),z+h*sin(a)))
    for k in range(K):
        for i in range(n): f.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
    mesh(v,f,m,True,0)
def studs(n,y,m,z=.0,s=1):
    for i in range(n): gem((i-(n-1)/2)*.24*s,y,.085*s,.085*s,m,z,.09)
# ---------- les dix rangs ----------
def lz(n,x,y,m,z,r=.12):
    for a,b in {1:[(0,0)],2:[(-.135,0),(.135,0)],3:[(-.135,-.07),(.135,-.07),(0,.09)]}[n]: gem(x+a*r/.12,y+b*r/.12*1.15,r,r,m,z,.10)
def rank(i,g=0):
    if i==0:
        chevron(.62,1.1,.86,.50,'fer','ferF'); 
    if i==1: chevron(.82,.95,.74,.38,'bronze','bronzeF'); plate([ngon(0,-.42,.44,72),ngon(0,-.42,.345,72)],'bronze',0,.2,.035); plate(ngon(0,-.42,.37,72),'bronzeF',0,.09,.004); plate([ngon(0,-.42,.25,64),ngon(0,-.42,.205,64)],'bronze',.05,.08,.015); plate([ngon(0,-.42,.15,48),ngon(0,-.42,.07,32)],'bronze',.02,.17,.03)
    if i==2: chevron(.50,.95,.72,.31,'bronze','bronzeF'); chevron(.08,.95,.72,.31,'bronze','bronzeF'); sword(pi/2,'acier','bronze',1.30,.19,.11,0,-.18)
    if i==3:
        frame(kite(),.13,'acier','acierF',0,.24)
        if 1:
            ridge([(-.07,.88),(-.02,-.92)],[(.07,.88),(.02,-.92)],'acier',.10,.035); ridge([(-.57,.29),(.57,.29)],[(-.57,.15),(.57,.15)],'acier',.10,.035)
            plate([ngon(0,.22,.36,72),ngon(0,.22,.25,72)],'acier',.08,.16,.035); dome(0,.22,.26,'platine',.10,.24)
            for k in range(8): dome(.305*cos(k*pi/4+pi/8),.22+.305*sin(k*pi/4+pi/8),.026,'platine',.23,.03)
    if i==4:
        for k in(1,-1): sword(pi/2-k*rad(42),'acier','acier',1.50,-.22,.095,0,-.04)
        frame(kite(.88,.02),.12,'acier','acierF',0,.24)
        for k in range(3): chevron(.60-k*.34,.40,.27,.23,'platine','acierF',.08,.13,.05)
    if i==5:
        laurel(.98,-82,20,8,'or',-.06,.29,.085,-.05); frame(kite(.92,.05),.125,'or','orF',0,.25); star(0,.46,.35,'or',.09,.13); bar(-.20,.80,'platine','or',.22,.80)
    if i==6:
        wings(.42,.0,[(58,1.12,.21,.32),(43,1.15,.21,.17),(28,1.06,.20,.02),(13,.90,.19,-.13)],'or',-.05)
        frame(kite(.92,.02),.125,'or','orF',0,.25); star(0,.44,.35,'or',.09,.13)
        for k in range(2): chevron(.03-k*.27,.34-k*.07,.23-k*.05,.19,'or','orF',.08,.13,.05,1)
    if i==7:
        for k in(1,-1): sword(pi/2-k*rad(132),'platine','or',1.20,-.32,.095,0,.10)
        wings(.42,.02,[(62,1.18,.21,.36),(47,1.22,.21,.21),(32,1.14,.20,.05),(16,.98,.19,-.11),(0,.76,.18,-.26)],'or',-.10,1,'noir')
        frame(kite(.94,.02),.13,'or','noir',0,.27); star(0,.18,.47,'or',.10,.17); lz(1,0,-.55,'or',.10,.12)
    if i==8:
        laurel(1.04,-84,34,10,'or',-.10,.30,.085,-.05)
        for k in(1,-1): sword(pi/2-k*rad(36),'platine','or',1.46,-.34,.095,0,-.10)
        frame(kite(1.0,.04),.13,'or','noirF',-.02,.25); helm(.17,.80,'noir','or',.10,'emailR',.30)
    if i==9:
        for k in range(17): leaf(.38*cos(rad(-6+k*12)),.08+.38*sin(rad(-6+k*12)),rad(-6+k*12),(1.0 if k%2 else .82),.085,'platine' if k%2 else 'or',-.36+(k%2)*.03,.09)
        wings(.36,-.10,[(52,1.12,.21,.26),(36,1.16,.21,.12),(20,1.06,.20,-.03),(4,.86,.19,-.17)],'or',-.12)
        laurel(.98,-86,-8,7,'or',.02,.29,.085,-.14); helm(-.02,1.02,'or','platine',.06,'emailV',.36); star(0,-1.12,.20,'or',.08,.13)
GY=[-.72,-1.18,-1.42,-1.44,-1.42,-1.42,-1.42,-1.44,-1.44]
GM=['fer','bronze','bronze','acier','acier','or','or','or','or']
def grade(i,g): # un, deux ou trois losanges sous l’insigne
    for k in range(g): gem((k-(g-1)/2)*.40,GY[i],.17,.17,GM[i],.02,.13)
def scene(res,sp):
    S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=sp; S.cycles.use_denoising=True; S.render.film_transparent=True; S.render.resolution_x=S.render.resolution_y=res; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.view_settings.view_transform='Filmic'
    try: S.view_settings.look='Very High Contrast'
    except Exception as e: print(e)
    S.view_settings.exposure=.62
    c=bpy.data.cameras.new('c'); c.lens=85; c.sensor_width=36; o=bpy.data.objects.new('c',c); o.location=(0,0,8.2); S.collection.objects.link(o); S.camera=o
    def L(loc,sz,e,col=(1,1,1),sy=None):
        l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=sz; l.color=col
        if sy: l.shape='RECTANGLE'; l.size_y=sy
        q=bpy.data.objects.new('l',l); q.location=loc; q.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(q)
    L((-2.2,2.9,2.5),1.6,150,(1,.97,.92)); L((1.2,1.6,5.5),2.5,55); L((3.8,.8,1.6),1.0,70,(.75,.86,1),3); L((0,-4,2.0),3,28,(1,.8,.6),.8); L((-3.8,-.8,1.2),.6,40,(.8,.9,1),2.6)
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; N=w.node_tree.nodes; K=w.node_tree.links; bg=next(x for x in N if x.type=='BACKGROUND'); tc=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); cr=N.new('ShaderNodeValToRGB'); mr=N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=-1; K.new(tc.outputs['Generated'],sx.inputs[0]); K.new(sx.outputs['Y'],mr.inputs[0]); K.new(mr.outputs[0],cr.inputs[0]); e=cr.color_ramp.elements; e[0].color=(.05,.045,.045,1); e[1].color=(.25,.28,.32,1); e[1].position=1
    for p,q in((.40,.03),(.52,.12),(.62,.75),(.74,.9),(.82,.15)): x=e.new(p); x.color=(q,q*1.0,q*1.03,1)
    K.new(cr.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.8
if __name__=='__main__':
    ids=sys.argv[1].split(','); res=int(sys.argv[2]); sp=int(sys.argv[3])
    for i in ids: reset(); scene(res,sp); r,g=(i.split('_')+['0'])[:2]; rank(int(r)); grade(int(r),int(g)); bpy.context.scene.render.filepath=f'/tmp/b3/o/{i}.png'; bpy.ops.render.render(write_still=True)
