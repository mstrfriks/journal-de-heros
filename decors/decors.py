# Décors des quêtes, calculés avec Blender (tout est construit ici, aucun modèle extérieur).
# blender -b -P decors.py -- theme(foret|donjon|cimetiere|temple|tour) vue(region|chemin) etat(sombre|allume) largeur echantillons sortie
import bpy, bmesh, json, math, random, sys, time
from mathutils import Vector, noise
theme, vue, etat, LARG, ECH, OUT = sys.argv[sys.argv.index('--')+1:][:6]; LARG=int(LARG); ECH=int(ECH); ON = etat=='allume'
T = {
 'donjon': dict(g=7, dalle=[((.055,.035,.045),(.14,.09,.095)),((.045,.03,.045),(.11,.075,.09)),((.08,.045,.045),(.17,.10,.09))], pierre=((.10,.075,.09),(.24,.18,.19)), sombre=((.03,.022,.035),(.09,.06,.075)),
   fluide=((.05,.004,.001),(.62,.035,.002),(1,.30,.015),.48), lueur=(1,.22,.03), flamme=((1,.20,.008),(1,.60,.08),(1,.42,.10)), cris=((.25,.05,.005),(.35,.1,.01),(1,.16,.004)), oeil=(1,.22,.02), boss=(1,.35,.12), ciel=(.10,.07,.17), soleil=(.50,.46,1), contre=(1,.55,.35), force=1, seuil=.17),
 'foret': dict(g=11, herbe=((.012,.05,.018),(.055,.17,.04)), pierre=((.07,.10,.07),(.22,.26,.17)), sombre=((.03,.045,.035),(.09,.12,.075)),
   fluide=((.002,.03,.04),(.005,.10,.12),(.03,.30,.30),.35), lueur=(.1,.7,.7), flamme=((1,.26,.01),(1,.68,.12),(1,.55,.18)), cris=((.02,.2,.2),(.05,.4,.35),(.03,.8,.6)), oeil=(1,.75,.05), boss=(1,.75,.35), ciel=(.06,.12,.14), soleil=(.55,.75,1), contre=(1,.75,.4), force=1.25, seuil=.27),
 'cimetiere': dict(g=23, herbe=((.022,.016,.04),(.085,.055,.13)), pierre=((.11,.09,.17),(.29,.25,.38)), sombre=((.03,.022,.055),(.085,.065,.14)),
   fluide=((.01,.03,.01),(.03,.20,.05),(.20,.75,.18),.42), lueur=(.2,1,.25), flamme=((.36,.05,1),(.75,.45,1),(.62,.30,1)), cris=((.1,.02,.25),(.25,.06,.5),(.42,.06,1)), oeil=(.55,.12,1), boss=(.75,.5,1), ciel=(.09,.06,.20), soleil=(.55,.45,1), contre=(.75,.45,1), force=1.2, seuil=.25),
 'temple': dict(g=31, dalle=[((.30,.33,.42),(.56,.58,.64)),((.26,.30,.40),(.50,.53,.60)),((.36,.36,.42),(.62,.60,.60))], pierre=((.50,.50,.54),(.82,.79,.74)), sombre=((.22,.27,.38),(.42,.47,.56)),
   fluide=((.10,.28,.62),(.28,.50,.85),(.80,.90,1),.75), lueur=(.4,.7,1), flamme=((1,.26,.01),(1,.70,.12),(1,.58,.20)), cris=((.3,.17,.01),(.5,.3,.03),(1,.45,.02)), oeil=(.2,.75,1), boss=(1,.8,.5), ciel=(.13,.20,.38), soleil=(.60,.75,1), contre=(1,.8,.5), force=.62, seuil=.15),
 'tour': dict(g=41, dalle=[((.10,.06,.15),(.22,.14,.29)),((.085,.05,.14),(.18,.12,.26)),((.13,.07,.16),(.27,.16,.29))], pierre=((.17,.12,.25),(.38,.29,.46)), sombre=((.06,.035,.10),(.15,.09,.20)),
   fluide=((.16,.05,.30),(.60,.14,.38),(1,.46,.36),.5), lueur=(1,.35,.5), flamme=((1,.16,.05),(1,.55,.15),(1,.42,.22)), cris=((.3,.03,.15),(.5,.08,.25),(1,.06,.35)), oeil=(1,.15,.4), boss=(1,.5,.55), ciel=(.16,.08,.22), soleil=(.65,.5,1), contre=(1,.45,.4), force=1.05, seuil=.17),
}[theme]
R = random.Random(T['g']); FEUX=[]
if vue=='region': Y0,Y1,S = -140,200,1.0; PTS=[(40+i*14, 88+30*math.cos(i*math.pi/4)) for i in range(21)]
else: Y0,Y1,S = 0,1000,1.75; PTS=[(180+108*math.cos(i*math.pi/4), 956-i*43) for i in range(21)]
E=math.radians(52); YC=(Y0+Y1)/2; HAUT=Y1-Y0
def sol(x,y): return ((x-180)/10, -(y-YC)/10/math.sin(E))
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; col=sc.collection

def mat(nom, c1, c2=None, rug=.85, metal=0, em=None, force=0, ech=2.5, relief=.35):
    m=bpy.data.materials.new(nom); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links
    b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=rug; b.inputs['Metallic'].default_value=metal
    t=n.new('ShaderNodeNewGeometry'); ns=n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=ech; ns.inputs['Detail'].default_value=8; l.new(t.outputs['Position'],ns.inputs['Vector'])
    r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[1].position=.68
    r.color_ramp.elements[0].color=(*c1,1); r.color_ramp.elements[1].color=(*(c2 or c1),1); l.new(ns.outputs[0],r.inputs[0])
    l.new(r.outputs[0], b.inputs['Base Color'])
    if relief: 
        bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=relief; bp.inputs['Distance'].default_value=.12; l.new(ns.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    if em: b.inputs['Emission Color'].default_value=(*em,1); b.inputs['Emission Strength'].default_value=force
    return m
DALLE=[mat('d%d'%i,a,b) for i,(a,b) in enumerate(T.get('dalle',[]))]
if ON and theme=='temple': CHEM=mat('chem',(.50,.22,.03),(.85,.45,.08),em=(1,.45,.05),force=.2)
PIERRE=mat('pierre',*T['pierre']); SOMBRE=mat('sombre',*T['sombre'])
CHEM=mat('chem',(.50,.28,.08),(.90,.58,.20),em=(1,.5,.08),force=.22) if ON else mat('chem',(.05,.07,.18),(.13,.17,.36)) if theme=='temple' else mat('chem',(.30,.27,.33),(.58,.52,.60))
FER=mat('fer',(.05,.05,.06),(.16,.15,.17),rug=.38,metal=1,relief=.1); OR=mat('or',(.75,.42,.08),(.95,.62,.18),rug=.3,metal=1,relief=.1)
BOIS=mat('bois',(.10,.04,.018),(.24,.11,.045),ech=5); OS=mat('os',(.5,.42,.32),(.75,.68,.55),relief=.15); ROUGE=mat('rouge',(.32,.02,.02),(.55,.05,.03),rug=.4,relief=.05)
CRIS=mat('cris',*T['cris'][:2],rug=.15,em=T['cris'][2],force=.45,relief=0); OEIL=mat('oeil',(.02,.02,.02),em=T['oeil'],force=22,relief=0)
FLAM=mat('flam',(.01,.004,.0),em=T['flamme'][0],force=1.15,relief=0); COEUR=mat('coeur',(.01,.008,.0),em=T['flamme'][1],force=1.8,relief=0); NOIR=mat('noir',(.004,.003,.006),relief=0)
CORPS=mat('corps',(.15,.045,.035),(.36,.11,.07),relief=.6,ech=1.8)
LAVE=mat('lave',(.004,.004,.004),rug=.65,relief=0)
VERT=mat('vert',(.012,.075,.03),(.05,.21,.06),ech=4); VERT2=mat('vert2',(.03,.12,.03),(.10,.30,.07),ech=4); PEAU=mat('peau',(.07,.16,.04),(.20,.36,.10),relief=.4); VENTRE=mat('ventre',(.30,.36,.15),(.45,.50,.24)); MARBRE=mat('marbre',(.55,.56,.60),(.88,.85,.80),rug=.35,relief=.12); MONDE=mat('monde',(.01,.12,.45),(.10,.50,.14),rug=.3,ech=.9,relief=.2); GARG=mat('garg',(.13,.10,.20),(.34,.27,.45),relief=.6); CUIR=mat('cuir',(.20,.03,.14),(.42,.08,.26)); TISSU=mat('tissu',(.55,.03,.10),(.85,.10,.16),relief=.1); CIRE=mat('cire',(.60,.52,.42),(.8,.72,.6),relief=.1)
n=LAVE.node_tree.nodes; l=LAVE.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); ns=next(x for x in n if x.type=='TEX_NOISE'); ns.inputs['Scale'].default_value=.55; ns.inputs['Distortion'].default_value=1.6
r=n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.36; e[0].color=(*T['fluide'][0],1); e[1].position=.66; e[1].color=(*T['fluide'][2],1); k=e.new(.5); k.color=(*T['fluide'][1],1)
l.new(ns.outputs[0],r.inputs[0]); l.new(r.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=T['fluide'][3]

def mesh_bm(nom,fab,bev=0,lisse=False):
    bm=bmesh.new(); fab(bm)
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=2,affect='EDGES',profile=.6)
    me=bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free()
    if lisse: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return me
def cube(b=.08,j=0,g=0):
    def f(bm):
        bmesh.ops.create_cube(bm,size=1); q=random.Random(g)
        for v in bm.verts: v.co+=Vector((q.uniform(-j,j),q.uniform(-j,j),q.uniform(-j,j)))
    return mesh_bm('cube',f,b)
def cone(r1,r2,n=16,lisse=True): return mesh_bm('cone',lambda bm:bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r1,radius2=r2,depth=1),0,False)
def boule(sub=3): return mesh_bm('boule',lambda bm:bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1),0,True)
def roc(g):
    def f(bm):
        bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1)
        for v in bm.verts: v.co*=1+.55*noise.noise(v.co*1.3+Vector((g*7,g*3,0)))
    return mesh_bm('roc',f)
DAL=[cube(.05,.05,g) for g in range(8)]; BLOC=[cube(.07,.05,20+g) for g in range(6)]; CUBE=cube(.05); CYL=cone(1,1,28); CONE=cone(1,0,14); TRONC=cone(1,.72,18); CRI=cone(1,.0,6); BOULE=boule(); ROC=[roc(g) for g in range(5)]
def pose(me,m,loc,ech=(1,1,1),rot=(0,0,0),par=None):
    o=bpy.data.objects.new('o',me.copy() if not me.materials or me.materials[0]!=m else me)
    cle=(me.name,m.name)
    if cle in CACHE: o.data=CACHE[cle]
    else:
        d=me.copy(); d.materials.clear(); d.materials.append(m); CACHE[cle]=d; o.data=d
    o.location=loc; o.scale=ech if hasattr(ech,'__len__') else (ech,)*3; o.rotation_euler=rot; col.objects.link(o)
    if par: o.parent=par
    if m in (FLAM,COEUR): o.visible_shadow=False
    return o
CACHE={}
def groupe(x,y,s,rz=0): 
    o=bpy.data.objects.new('g',None); o.location=(*sol(x,y),0); o.scale=(s,)*3; o.rotation_euler=(0,0,rz); col.objects.link(o); return o
def lampe(loc,c,w,r=.3):
    d=bpy.data.lights.new('l','POINT'); d.energy=w; d.color=c; d.shadow_soft_size=r; o=bpy.data.objects.new('l',d); o.location=loc; col.objects.link(o)

# courbe
def cat(a,b,c,d,t): return tuple(.5*((2*b[i])+(-a[i]+c[i])*t+(2*a[i]-5*b[i]+4*c[i]-d[i])*t*t+(-a[i]+3*b[i]-3*c[i]+d[i])*t**3) for i in (0,1))
Q=[PTS[0]]+PTS+[PTS[-1]]; C=[cat(*Q[i:i+4],t/12) for i in range(20) for t in range(12)]+[PTS[-1]]
if vue=='region': C=[(18+i*1.2,118) for i in range(18)]+C
def loin(x,y): return min(math.hypot(a-x,(b-y)/math.sin(E)) for a,b in C)/10

# sol en dalles, lave dans les trous
xm,ym=sol(180,Y0-60)[1],sol(180,Y1+40)[1]; pas=1.7*S**.5
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,0,-.75)); o=bpy.context.object; o.scale=(60,HAUT/3+40,1); o.data.materials.append(LAVE)
def dalles():
    global R
    yy=ym; li=0
    while yy<xm:
        xx=-20+(li%2)*pas/2
        while xx<20:
            X=xx*10+180; Y=YC-yy*10*math.sin(E); d=loin(X,Y); v=noise.noise(Vector((xx*.17/S**.4+3,yy*.17/S**.4,1.5)))
            bord = v>T['seuil'] and d>1.9*S and Y>(20 if vue=='region' else 60)
            if bord and li%2==0 and int(xx/pas)%2==0: lampe((xx,yy,.5),T['lueur'],35*S,.8)
            if not bord:
                h=R.uniform(-.07,.07)-(.12 if v>.08 and d>1.6*S else 0)
                pose(R.choice(DAL),R.choice(DALLE),(xx,yy,-.4+h),(pas*.992,pas*.992,.8),(R.uniform(-.03,.03),R.uniform(-.03,.03),R.uniform(-.02,.02)))
            xx+=pas
        yy+=pas; li+=1
def terrain():
    pa=.4; nx=int(44/pa); ny=int((xm-ym)/pa)+1; vs=[]; fs=[]
    for b_ in range(ny+1):
        for a_ in range(nx+1):
            x=-22+a_*pa; y=ym+b_*pa; X=x*10+180; Y=YC-y*10*math.sin(E); d=loin(X,Y); v=noise.noise(Vector((x*.15/S**.4+3+T['g'],y*.15/S**.4,1.5)))
            creux=max(0,min(1,(v-T['seuil'])*9))*max(0,min(1,(d-1.6*S)/.8))*(Y>(20 if vue=='region' else 60))
            vs.append((x,y,-.06+.22*noise.noise(Vector((x*.5,y*.5,9)))*min(1,d/2)-1.15*creux)); 
            if creux>.95 and a_%7==0 and b_%7==0: lampe((x,y,.5),T['lueur'],30*S,.8)
            if creux<.05 and d>.75*S and R.random()<(.30 if theme=='foret' else .12):
                h=R.uniform(.16,.42); pose(CRI,R.choice([VERT,VERT2]) if theme=='foret' else HERBE,(x+R.uniform(-.2,.2),y+R.uniform(-.2,.2),h*.4),(.09,.09,h),(R.uniform(-.4,.4),R.uniform(-.4,.4),0))
    for b_ in range(ny):
        for a_ in range(nx): k=b_*(nx+1)+a_; fs.append((k,k+1,k+nx+2,k+nx+1))
    me=bpy.data.meshes.new('sol'); me.from_pydata(vs,[],fs); me.materials.append(HERBE); me.polygons.foreach_set('use_smooth',[True]*len(fs)); col.objects.link(bpy.data.objects.new('sol',me))
if 'herbe' in T: HERBE=mat('herbe',*T['herbe'],ech=1.3,relief=.6); terrain()
else: dalles()
# pavés du chemin
der=None; w=.92*S
for a,bb in C:
    p=Vector(sol(a,bb))
    if der is None or (p-der).length>w*.78:
        ang=0 if der is None else math.atan2(*(p-der).yx); der=p
        for c in (-1,1):
            q=p+Vector((-math.sin(ang),math.cos(ang)))*c*w*.36
            pose(R.choice(DAL),CHEM,(*q,.06),(w*.74,w*.70,.34+R.uniform(-.04,.05)),(R.uniform(-.05,.05),R.uniform(-.05,.05),ang+R.uniform(-.1,.1)))
# portes
def porte(x,y,s):
    g=groupe(x,y,s)
    for c in (-1,1):
        for k in range(3): pose(BLOC[k],PIERRE,(c*1.25,0,.42+k*.72),(.72,.95,.74),(0,0,R.uniform(-.06,.06)),g)
        pose(CUBE,PIERRE,(c*1.25,0,.08),(.95,1.2,.3),par=g)
    for k in range(7):
        t=math.pi*(k+.5)/7; pose(BLOC[k%6],PIERRE,(1.25*math.cos(t),0,2.2+1.15*math.sin(t)),(.62,.98,.66),(0,-t+math.pi/2,0),g)
    pose(BOULE,OR if ON else FER,(0,-.5,3.45),(.3,.2,.3),par=g)
    if ON:
        for c in (-1,1):
            o=pose(CUBE,BOIS,(c*.92,-.62,1.25),(.14,.95,2.3),(0,0,c*.12),g)
            pose(CUBE,OR,(c*.90,-.62,1.75),(.18,.97,.12),(0,0,c*.12),g); pose(CUBE,OR,(c*.90,-.62,.75),(.18,.97,.12),(0,0,c*.12),g)
        lampe((*(Vector(sol(x,y))+Vector((0,-.6*s))),1.6*s),T['flamme'][2],150*s*s)
    else:
        pose(CUBE,NOIR,(0,.25,1.3),(1.8,.1,2.6),par=g); pose(CYL,NOIR,(0,.25,2.2),(.88,.88,.1),(math.pi/2,0,0),g)
        for k in range(5): pose(CYL,FER,(-.68+k*.34,-.1,1.5),(.075,.075,3-.35*abs(k-2)),par=g)
        for z in (.7,1.5,2.3): pose(CUBE,FER,(0,-.12,z),(1.75,.12,.14),par=g)
        pose(CUBE,OR,(0,-.3,1.35),(.5,.2,.46),par=g); pose(CYL,FER,(0,-.3,1.68),(.2,.2,.1),(math.pi/2,0,0),g)
for i in (4,8,12,16): porte(*PTS[i],1.32 if vue=='region' else 1.75)
def haltere(g,z,lon=5.2,r=.95,y=0,rot=0):
    p=bpy.data.objects.new('h',None); p.location=(0,y,z); p.rotation_euler=(0,0,rot); p.parent=g; col.objects.link(p)
    pose(CYL,FER,(0,0,0),(.09,.09,lon),(0,math.pi/2,0),p)
    for c in (-1,1):
        for k,(ra,m) in enumerate([(r,ROUGE),(r*.86,FER),(r*.6,OR)]): pose(CYL,m,(c*(lon/2-.75+k*.22),0,0),(ra,ra,.2),(0,math.pi/2,0),p)
# gardien : un golem qui tient la barre
def golem(x,y,s):
    g=groupe(x,y,s); 
    for k in range(3): pose(CYL,SOMBRE if k%2 else PIERRE,(0,0,.1+k*.2),(3.0-k*.35,2.3-k*.3,.24),par=g)
    for c in (-1,1):
        pose(BLOC[1],CORPS,(c*.72,0,1.15),(.85,.95,1.2),(0,c*.08,0),g); pose(ROC[1],CORPS,(c*1.55,-.1,3.35),(.85,.8,.75),par=g)
        pose(BLOC[2],CORPS,(c*1.68,-.35,2.55),(.62,.68,1.2),(.25,0,0),g); pose(BLOC[3],CORPS,(c*1.6,-.8,1.75),(.72,.76,.72),par=g)
        pose(CONE,OS,(c*.78,-.15,4.75),(.24,.24,1.1),(0,c*.75,0),g); pose(CONE,OS,(c*1.16,-.15,5.3),(.14,.14,.8),(0,c*.15,0),g)
        pose(CUBE,OEIL,(c*.27,-.80,4.27),(.28,.12,.13),(0,c*.35,0),g); pose(CONE,OS,(c*.2,-.86,3.72),(.08,.08,.3),par=g)
    pose(ROC[2],CORPS,(0,0,2.75),(1.5,1.0,1.35),par=g); pose(BLOC[4],CORPS,(0,-.15,4.15),(1.25,1.15,1.15),par=g); pose(CUBE,CORPS,(0,-.74,4.5),(1.2,.3,.2),par=g)
    pose(CRI,CRIS,(0,-1.02,2.9),(.3,.2,.5),par=g); pose(CRI,CRIS,(0,-1.02,2.45),(.3,.2,.45),(math.pi,0,0),g)
    haltere(g,1.55,5.8,.95,-1.15)
    lampe((*(Vector(sol(x,y))+Vector((0,-3*s))),3.6*s),(1,.35,.12),420*s*s,.6)
def socle(g):
    for k in range(3): pose(CYL,SOMBRE if k%2 else PIERRE,(0,0,.1+k*.2),(3.0-k*.35,2.3-k*.3,.24),par=g)
def barreau(m,a,b,e,g):
    a=Vector(a); b=Vector(b); d=b-a; o=pose(CYL,m,(a+b)/2,(e,e,d.length),par=g); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return o
def yeux(g,x,y,z,e=1):
    for c in (-1,1): pose(CUBE,OEIL,(c*x,y,z),(.28*e,.12,.14*e),(0,c*.3,0),g)
def troll(g):
    socle(g)
    for c in (-1,1):
        pose(BLOC[1],PEAU,(c*1.15,-.75,1.05),(.75,.8,1.15),par=g); pose(BLOC[2],PEAU,(c*1.2,-1.05,.68),(.95,1.2,.4),par=g); pose(BLOC[3],PEAU,(c*.95,-.25,1.65),(.95,1.5,.85),(0,0,c*.3),g)
        pose(ROC[1],PEAU,(c*1.4,0,3.35),(.8,.75,.7),par=g); barreau(PEAU,(c*1.6,-.1,3.2),(c*2.05,-.35,2.85),.36,g); barreau(PEAU,(c*2.05,-.35,2.85),(c*1.75,-.15,3.95),.32,g); pose(BLOC[4],PEAU,(c*1.72,-.1,4.1),(.6,.6,.5),par=g)
        pose(CONE,PEAU,(c*.95,-.5,4.25),(.22,.16,1.0),(0,c*1.35,0),g); pose(CONE,OS,(c*.34,-1.22,3.95),(.1,.1,.5),(0,c*.15,0),g)
    pose(ROC[2],PEAU,(0,0,2.75),(1.45,1.05,1.25),par=g); pose(BOULE,VENTRE,(0,-.62,2.4),(.95,.62,.85),par=g); pose(CUBE,BOIS,(0,-1.0,1.55),(1.0,.2,.8),par=g)
    pose(BLOC[4],PEAU,(0,-.6,4.2),(1.3,1.15,1.1),par=g); pose(BOULE,VENTRE,(0,-1.28,4.15),(.24,.28,.22),par=g); pose(CUBE,PEAU,(0,-1.15,4.6),(1.25,.3,.18),par=g); yeux(g,.32,-1.22,4.42)
    for k in range(7): pose(CONE,VERT2,(-.45+k*.15,-.4,4.95),(.12,.12,.75),((k%2)*.3,(k-3)*.18,0),g)
    haltere(g,4.0,6.2,.95,.15)
def squelette(g):
    socle(g); pose(CUBE,CUIR,(0,.1,1.35),(1.25,3.6,.35),par=g)
    for y in (-1.2,1.4): pose(CUBE,FER,(0,y,.85),(1.1,.2,.9),par=g)
    for c in (-1,1):
        barreau(FER,(c*1.65,1.3,.4),(c*1.65,1.3,3.4),.12,g); pose(CUBE,OR,(c*1.65,1.15,3.4),(.3,.5,.3),par=g)
        for k in range(4): pose(CUBE,OS,(c*.42,.75-k*.36,1.78),(.75,.17,.42),(0,c*.45,0),g)
        barreau(OS,(c*.85,.85,1.75),(c*1.45,-.1,2.3),.15,g); barreau(OS,(c*1.45,-.1,2.3),(c*1.15,-.75,3.2),.13,g); pose(BOULE,OS,(c*1.45,-.1,2.3),.2,par=g); pose(BLOC[2],OS,(c*1.15,-.75,3.25),(.42,.42,.36),par=g); pose(BOULE,OS,(c*.85,.85,1.75),.26,par=g)
        barreau(OS,(c*.35,-1.1,1.7),(c*1.0,-1.9,1.75),.16,g); barreau(OS,(c*1.0,-1.9,1.75),(c*1.05,-1.9,.6),.14,g); pose(CUBE,OS,(c*1.05,-2.1,.6),(.35,.75,.22),par=g)
    barreau(OS,(0,1.0,1.65),(0,-1.1,1.65),.14,g); pose(BLOC[1],OS,(0,-1.0,1.7),(.95,.5,.4),par=g)
    p=bpy.data.objects.new('t',None); p.location=(0,1.75,2.15); p.rotation_euler=(-.75,0,0); p.parent=g; p.scale=(1.2,)*3; col.objects.link(p)
    pose(BOULE,OS,(0,0,.15),(.72,.72,.68),par=p); pose(CUBE,OS,(0,-.38,-.42),(.68,.55,.42),par=p); pose(CONE,NOIR,(0,-.72,-.08),(.09,.06,.22),par=p)
    for c in (-1,1): pose(BOULE,NOIR,(c*.27,-.58,.16),(.2,.18,.2),par=p); pose(BOULE,OEIL,(c*.27,-.72,.16),(.09,.08,.09),par=p); pose(CONE,OS,(c*.72,0,.65),(.17,.17,.9),(0,c*.6,0),p)
    haltere(g,3.25,6.0,.95,-.8)
def titan(g):
    socle(g)
    for c in (-1,1):
        barreau(MARBRE,(c*.75,-.1,.6),(c*.5,0,2.1),.42,g); pose(BLOC[1],OR,(c*.78,-.3,.7),(.72,1.0,.4),par=g); pose(CYL,OR,(c*.68,-.05,1.0),(.47,.47,.5),par=g)
        pose(BOULE,MARBRE,(c*1.15,0,3.5),(.55,.52,.5),par=g); barreau(MARBRE,(c*1.2,0,3.5),(c*1.75,-.1,4.1),.33,g); barreau(MARBRE,(c*1.75,-.1,4.1),(c*1.6,-.1,5.15),.28,g); pose(CYL,OR,(c*1.65,-.1,4.6),(.34,.34,.4),par=g); pose(BLOC[3],MARBRE,(c*1.6,-.1,5.3),(.5,.5,.42),par=g)
    pose(ROC[2],MARBRE,(0,0,3.0),(1.15,.75,.95),par=g); pose(CYL,OR,(0,0,2.2),(.78,.62,.28),par=g)
    for k in range(5): pose(CUBE,TISSU if k%2 else OR,(-.56+k*.28,-.55,1.75),(.24,.12,.8),par=g)
    pose(BOULE,MARBRE,(0,-.2,4.15),(.52,.52,.58),par=g); pose(BOULE,OR,(0,-.42,3.78),(.42,.34,.5),par=g); pose(CYL,OR,(0,-.2,4.45),(.56,.56,.14),par=g); yeux(g,.2,-.70,4.25,.7)
    pose(BOULE,MONDE,(0,-.05,5.75),(1.12,1.12,1.12),par=g); pose(CYL,OR,(0,-.05,5.75),(1.2,1.2,.09),(.35,.25,0),g); haltere(g,5.55,5.8,.8,-.05)
def forme(m,pts,g,y):
    me=bpy.data.meshes.new('f'); me.from_pydata([(a,y,b) for a,b in pts],[],[tuple(range(len(pts)))]); me.materials.append(m); o=bpy.data.objects.new('f',me); o.parent=g; mo=o.modifiers.new('s','SOLIDIFY'); mo.thickness=.12; col.objects.link(o)
def gargouille(g):
    socle(g)
    for c in (-1,1):
        barreau(PIERRE,(c*2.45,.2,.3),(c*2.45,.2,5.6),.26,g); pose(CUBE,SOMBRE,(c*2.45,.2,.6),(.9,.9,.6),par=g); pose(BOULE,OR,(c*2.45,.2,5.85),.36,par=g)
        forme(CUIR,[(c*.5,3.7),(c*1.2,4.75),(c*2.35,4.95),(c*2.15,3.9),(c*2.3,3.0),(c*1.6,3.1),(c*1.3,2.3),(c*.9,2.7)][::c],g,.55)
        barreau(GARG,(c*.5,.5,3.7),(c*1.25,.45,4.8),.1,g); barreau(GARG,(c*1.25,.45,4.8),(c*2.35,.45,4.95),.08,g)
        pose(ROC[1],GARG,(c*.98,0,3.95),(.52,.5,.48),par=g); barreau(GARG,(c*1.0,0,3.95),(c*1.55,-.15,4.5),.26,g); barreau(GARG,(c*1.55,-.15,4.5),(c*1.3,.1,5.4),.22,g); pose(BLOC[2],GARG,(c*1.3,.1,5.5),(.46,.5,.46),par=g)
        barreau(GARG,(c*.4,-.05,2.5),(c*.72,-.75,2.0),.3,g); barreau(GARG,(c*.72,-.75,2.0),(c*.6,-.1,1.3),.23,g); pose(CONE,OS,(c*.6,-.3,1.1),(.2,.3,.4),(math.pi,0,0),g)
        pose(CONE,OS,(c*.55,-.25,5.35),(.17,.17,.95),(0,c*.55,0),g); pose(CONE,GARG,(c*.75,-.3,4.75),(.16,.12,.7),(0,c*1.3,0),g)
    pose(ROC[2],GARG,(0,0,3.3),(1.0,.72,1.05),par=g); pose(BLOC[4],GARG,(0,-.35,4.65),(1.05,.95,.95),par=g); pose(CUBE,GARG,(0,-.85,4.45),(.6,.4,.4),par=g); pose(CUBE,GARG,(0,-.85,4.95),(1.0,.25,.16),par=g); yeux(g,.26,-.86,4.80)
    for c in (-1,1): pose(CONE,OS,(c*.18,-1.02,4.22),(.07,.07,.25),(math.pi,0,0),g)
    barreau(FER,(-2.5,.2,5.5),(2.5,.2,5.5),.12,g)
bx,by=PTS[20][0],PTS[20][1]+(4 if vue=='region' else 6); bs=1.1 if vue=='region' else 1.7
if theme=='donjon': golem(bx,by,bs)
else:
    if theme=='temple' and vue=='chemin': bs=1.45
    {'foret':troll,'cimetiere':squelette,'temple':titan,'tour':gargouille}[theme](groupe(bx,by,bs)); lampe((*(Vector(sol(bx,by))+Vector((0,-3.2*bs))),4.2*bs),T['boss'],480*T['force']*bs*bs,.6)
# brasero
def brasero(x,y,s):
    FEUX.append((round(x,1),round(y-13*s,1),round(s,2)))
    g=groupe(x,y,s); pose(CYL,SOMBRE,(0,0,.12),(.62,.62,.3),par=g); pose(TRONC,PIERRE,(0,0,.85),(.34,.34,1.3),par=g); pose(TRONC,FER,(0,0,1.65),(.62,.62,.42),(math.pi,0,0),g)
    if ON:
        pose(CONE,FLAM,(0,0,2.35),(.42,.42,1.3),(.06,.08,0),g); pose(BOULE,FLAM,(0,0,1.95),(.44,.44,.36),par=g); pose(CONE,COEUR,(.05,-.25,2.15),(.24,.24,.8),par=g)
        lampe((*sol(x,y),3.0*s),T['flamme'][2],700*T['force']*s*s,.35)
    else: pose(BOULE,NOIR,(0,0,1.8),(.45,.45,.2),par=g)
def rochers(x,y,s):
    g=groupe(x,y,s,R.uniform(0,6)); pose(ROC[R.randrange(5)],SOMBRE,(0,0,.5),(1,.9,1.15),par=g); pose(ROC[R.randrange(5)],PIERRE,(.95,-.3,.2),.5,par=g); pose(ROC[R.randrange(5)],SOMBRE,(-.7,.6,.2),.55,par=g)
def cristaux(x,y,s):
    g=groupe(x,y,s,R.uniform(0,6))
    for k in range(6): a=k*1.05; pose(CRI,CRIS,(.42*math.cos(a)*(k>0),.42*math.sin(a)*(k>0),.6 if k else 1),(.26,.26,1.2 if k else 2.2),(-.45*math.sin(a)*(k>0),.45*math.cos(a)*(k>0),0),g)
    pose(ROC[0],SOMBRE,(0,0,.05),(.95,.95,.4),par=g); lampe((*sol(x,y),1.6*s),T['cris'][2],90*s*s)
def crane(x,y,s):
    g=groupe(x,y,s,R.uniform(-.5,.5)); pose(BOULE,OS,(0,0,.62),(.62,.68,.58),par=g); pose(CUBE,OS,(0,-.38,.22),(.62,.5,.38),par=g)
    for c in (-1,1): pose(BOULE,NOIR,(c*.24,-.56,.60),(.17,.16,.19),par=g)
    pose(CONE,NOIR,(0,-.66,.38),(.08,.06,.2),par=g)
def disques(x,y,s):
    g=groupe(x,y,s)
    for k in range(4): pose(CYL,[FER,ROUGE,FER,OR][k],(R.uniform(-.1,.1),R.uniform(-.1,.1),.14+k*.26),(1-.1*k,1-.1*k,.23),par=g); 
    pose(CYL,NOIR,(0,0,1.05),(.14,.14,.2),par=g)
def barre(x,y,s): haltere(groupe(x,y,s),.62,4.2,.62,0,R.uniform(-.5,.5))
def colonne(x,y,s):
    g=groupe(x,y,s); pose(CUBE,PIERRE,(0,0,.2),(1.5,1.5,.5),(0,0,.1),g); casse=R.random()<.5
    for k in range(2 if casse else 4): pose(CYL,PIERRE,(R.uniform(-.04,.04),0,.85+k*.86),(.52,.52,.84),(0,R.uniform(-.03,.03),R.uniform(0,3)),g)
    if not casse: pose(CUBE,PIERRE,(0,0,4.15),(1.4,1.4,.4),par=g)
def sapin(x,y,s):
    g=groupe(x,y,s,R.uniform(0,6)); pose(TRONC,BOIS,(0,0,.4),(.26,.26,1),par=g); m=R.choice([VERT,VERT,VERT2])
    for k in range(4): pose(PIN,m,(0,0,1.25+k*.8),(1.35-k*.28,1.35-k*.28,1.45),(R.uniform(-.05,.05),R.uniform(-.05,.05),k*.4),g)
def buisson(x,y,s):
    g=groupe(x,y,s)
    for k in range(5): pose(ROC[k],R.choice([VERT,VERT2]),(R.uniform(-.7,.7),R.uniform(-.4,.4),.35),R.uniform(.4,.65),(k,k,0),g)
def champignons(x,y,s):
    g=groupe(x,y,s)
    for a,b,h in ((0,0,1),(.75,-.25,.6),(-.6,-.35,.7)): pose(TRONC,OS,(a,b,h*.5),(.17*h+.05,.17*h+.05,h),par=g); pose(BOULE,CRIS,(a,b,h),(.52*h+.1,.52*h+.1,.34*h),par=g)
    lampe((*sol(x,y),1.8*s),T['cris'][2],70*s*s)
def buche(x,y,s): 
    g=groupe(x,y,s,R.uniform(-.6,.6)); pose(CYL,BOIS,(0,0,.4),(.42,.42,2.6),(0,math.pi/2,0),g); pose(CYL,OS,(1.31,0,.4),(.34,.34,.03),(0,math.pi/2,0),g); pose(CYL,OS,(-1.31,0,.4),(.34,.34,.03),(0,math.pi/2,0),g)
def tombe(x,y,s):
    g=groupe(x,y,s,R.uniform(-.2,.2)); g.rotation_euler[1]=R.uniform(-.1,.1); pose(CUBE,SOMBRE,(0,-.9,.08),(1.3,1.9,.3),par=g); pose(CUBE,PIERRE,(0,0,.75),(1.3,.35,1.5),par=g); pose(CYL,PIERRE,(0,0,1.5),(.65,.65,.35),(math.pi/2,0,0),g)
    pose(CUBE,SOMBRE,(0,-.2,1.2),(.16,.08,.9),par=g); pose(CUBE,SOMBRE,(0,-.2,1.4),(.6,.08,.16),par=g)
def croix(x,y,s):
    g=groupe(x,y,s,R.uniform(-.3,.3)); g.rotation_euler[1]=R.uniform(-.15,.15); pose(BLOC[1],PIERRE,(0,0,1.2),(.38,.36,2.5),par=g); pose(BLOC[2],PIERRE,(0,0,1.7),(1.5,.36,.38),par=g); pose(BLOC[3],SOMBRE,(0,0,.15),(1.1,.9,.4),par=g)
def arbre(x,y,s):
    g=groupe(x,y,s,R.uniform(0,6)); 
    def br(p,d,l,e,n):
        q=p+d*l; barreau(SOMBRE,p,q,e,g)
        if n:
            for k in range(3): br(q,(d+Vector((R.uniform(-.9,.9),R.uniform(-.9,.9),R.uniform(0,.4)))).normalized(),l*.68,e*.62,n-1)
    br(Vector((0,0,0)),Vector((.1,0,1)).normalized(),1.5,.24,3)
def bougies(x,y,s):
    g=groupe(x,y,s)
    for a,b,h in ((0,0,1.1),(.5,-.2,.7),(-.45,-.25,.5)):
        pose(CYL,CIRE,(a,b,h/2),(.19,.19,h),par=g)
        if ON: pose(CONE,COEUR,(a,b,h+.25),(.12,.12,.45),par=g)
    if ON: lampe((*sol(x,y),2*s),T['flamme'][2],150*s*s)
def amphore(x,y,s):
    g=groupe(x,y,s); pose(BOULE,TERRE,(0,0,.75),(.58,.58,.75),par=g); pose(CYL,OR,(0,0,.85),(.6,.6,.12),par=g); pose(TRONC,TERRE,(0,0,1.55),(.24,.24,.5),par=g); pose(CYL,TERRE,(0,0,1.8),(.36,.36,.1),par=g)
def olivier(x,y,s):
    g=groupe(x,y,s); pose(CUBE,PIERRE,(0,0,.3),(1.2,1.2,.6),par=g); pose(TRONC,BOIS,(0,0,1.0),(.16,.16,1),par=g)
    for k in range(6): pose(ROC[k%5],VERT2,(.5*math.cos(k*1.05),.5*math.sin(k*1.05),1.9+.35*(k%2)),.52,(k,0,k),g)
def drapeau(x,y,s):
    g=groupe(x,y,s); pose(CYL,SOMBRE,(0,0,.15),(.5,.5,.3),par=g); barreau(OR,(0,0,0),(0,0,4.0),.09,g); pose(BOULE,OR,(0,0,4.05),.18,par=g); forme(TISSU,[(.05,3.85),(1.9,3.7),(1.35,3.15),(1.9,2.6),(.05,2.5)],g,0)
def tourelle(x,y,s):
    g=groupe(x,y,s); pose(CYL,PIERRE,(0,0,1.3),(.95,.95,2.6),par=g); pose(CYL,SOMBRE,(0,0,2.65),(1.15,1.15,.3),par=g)
    for k in range(8): pose(CUBE,PIERRE,(1.0*math.cos(k*math.pi/4),1.0*math.sin(k*math.pi/4),2.95),(.4,.4,.45),(0,0,k*math.pi/4),g)
    pose(CUBE,COEUR if ON else NOIR,(0,-.93,1.4),(.34,.12,.7),par=g)
PIN=cone(1,.06,9); TERRE=mat('terre',(.35,.10,.04),(.60,.22,.09),relief=.1)
# mur du fond
ymur=-62 if vue=='region' else 26; mx,my=sol(180,ymur); 
if theme=='foret':
    for r_ in range(5):
        for k in range(15): sapin(4+k*25+(r_%2)*12+R.uniform(-4,4),ymur-r_*15+R.uniform(-3,3)-4,R.uniform(.95,1.3)*S**.4)
if theme=='temple':
    for k in range(9): xx=-17+k*4.25; pose(CYL,PIERRE,(xx,my,3),(.75,.75,6),par=None); pose(CUBE,OR,(xx,my,.3),(2,2,.5)); pose(CUBE,OR,(xx,my,6),(2,2,.4))
    pose(CUBE,PIERRE,(0,my,6.8),(44,2.2,1.2)); pose(CUBE,OR,(0,my-1.15,6.8),(44,.1,.25)); pose(CUBE,SOMBRE,(0,my+2,3),(44,.4,8))
if theme=='tour':
    for k in range(14): pose(BLOC[k%6],PIERRE,(-19.5+k*3,my,6.2),(1.7,1.4,1.5))
for r_ in range({'donjon':9,'cimetiere':4,'tour':5}.get(theme,0)):
    xx=-20+(r_%2)*1.1
    while xx<20: pose(R.choice(BLOC),R.choice([SOMBRE,SOMBRE,PIERRE]),(xx,my+R.uniform(-.1,.1),.5+r_*1.02),(2.1,1.4,.98)); xx+=2.2
for x in ((70,180,290) if vue=='region' else (180,300)): brasero(x,ymur+14,1.15*S**.5)
# objets semés, sans cacher le chemin
poses=[]; lib=[p for p in PTS]; k=S
zone=[(PTS[20][0],PTS[20][1]-30*S)]
if vue!='region': zone+=[(PTS[i][0]+(d if PTS[i][0]<180 else -d),PTS[i][1]-6) for i in (4,8,12,16,20) for d in (72,112,150)]
OBJ={'donjon':[(brasero,24),(rochers,17),(crane,12),(cristaux,17),(disques,12),(brasero,24),(barre,12),(rochers,17),(colonne,30)],
 'foret':[(sapin,30),(brasero,24),(champignons,13),(sapin,30),(rochers,17),(buisson,10),(disques,12),(sapin,30),(buche,10),(brasero,24),(barre,12)],
 'cimetiere':[(tombe,16),(brasero,24),(croix,20),(bougies,12),(arbre,30),(tombe,16),(crane,12),(cristaux,17),(brasero,24),(barre,12),(tombe,16)],
 'temple':[(colonne,30),(brasero,24),(amphore,14),(olivier,20),(cristaux,17),(brasero,24),(disques,12),(colonne,30),(barre,12)],
 'tour':[(tourelle,25),(brasero,24),(drapeau,30),(cristaux,17),(tourelle,25),(disques,12),(brasero,24),(rochers,17),(barre,12)]}[theme]; i=0
for essai in range(4000):
    f,hh=OBJ[i%len(OBJ)]; hh*=k; x=R.uniform(12,348); y=R.uniform(-25 if vue=='region' else 60,Y1-6)
    if any(abs(a-x)<15*k and y-hh-9*k<b<y+11*k for a,b in C): continue
    if any(abs(a-x)<26*k and abs(b-y)<30*k for a,b in zone): continue
    if any(math.hypot(a-x,b-y)<27*k for a,b in poses): continue
    if vue=='region' and 128<y<192 and 30<x<330 and hh/k>15: continue
    poses.append((x,y)); f(x,y,k*(.85 if f in (disques,barre,crane) else 1)); i+=1
    if len(poses)>=((24 if theme in ('foret','cimetiere') else 17) if vue=='region' else 52 if theme in ('foret','cimetiere') else 40): break
print('FEUX',theme,vue,json.dumps(FEUX,separators=(',',':'))); print('objets',len(poses),len(bpy.data.objects))
# lumière générale
for c,w,rot in ((T['soleil'],(1.25 if ON else .95)*T['force'],(.75,.25,.5)),(T['contre'],(.9 if ON else .45)*T['force'],(.9,-.5,-.9))):
    d=bpy.data.lights.new('s','SUN'); d.energy=w*1.6; d.color=c; d.angle=.12; o=bpy.data.objects.new('s',d); o.rotation_euler=rot; col.objects.link(o)
wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; wb=next(x for x in wd.node_tree.nodes if x.type=='BACKGROUND'); wb.inputs[0].default_value=(*T['ciel'],1); wb.inputs[1].default_value=.75
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.sensor_fit='HORIZONTAL'; cam.ortho_scale=36; cam.clip_end=500; o=bpy.data.objects.new('c',cam); o.location=(0,-120*math.cos(E),120*math.sin(E)); o.rotation_euler=(math.pi/2-E,0,0); col.objects.link(o); sc.camera=o
sc.render.engine='CYCLES'; p=bpy.context.preferences.addons['cycles'].preferences
for ty in ('OPTIX','CUDA'):
    try:
        p.compute_device_type=ty; p.get_devices()
        for d in p.devices: d.use = d.type==ty
        if any(d.use for d in p.devices): sc.cycles.device='GPU'; print('GPU',ty); break
    except Exception as x: print(x)
cy=sc.cycles; cy.samples=ECH; cy.use_adaptive_sampling=True; cy.use_denoising=True; cy.max_bounces=5; cy.sample_clamp_indirect=4
sc.render.resolution_x=LARG; sc.render.resolution_y=round(LARG*HAUT/360); sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX'
try: sc.view_settings.look='AgX - Punchy'
except Exception as x: print(x)
sc.view_settings.exposure={'donjon':1.35,'foret':.95,'cimetiere':.5,'temple':.7,'tour':.85}[theme]-(0 if ON else {'donjon':.3,'temple':.75}.get(theme,.45)); sc.render.image_settings.file_format='PNG'; sc.render.filepath=OUT; t=time.time(); bpy.ops.render.render(write_still=True); print('rendu',round(time.time()-t),'s')
