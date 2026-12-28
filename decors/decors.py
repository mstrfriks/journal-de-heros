# Décors des quêtes, calculés avec Blender (tout est construit ici, aucun modèle extérieur).
# blender -b -P decors.py -- theme(foret|desert|cimetiere|temple|lave) vue(region|chemin) etat(sombre|allume) largeur echantillons sortie
import bpy, bmesh, json, math, os, random, sys, time
import numpy as np
from mathutils import Vector, noise
theme, vue, etat, LARG, ECH, OUT = sys.argv[sys.argv.index('--')+1:][:6]; LARG=int(LARG); ECH=int(ECH); ON = etat=='allume'
TOUS = {
 'donjon': dict(g=7, dalle=[((.055,.035,.045),(.14,.09,.095)),((.045,.03,.045),(.11,.075,.09)),((.08,.045,.045),(.17,.10,.09))], pierre=((.10,.075,.09),(.24,.18,.19)), sombre=((.03,.022,.035),(.09,.06,.075)),
   fluide=((.05,.004,.001),(.62,.035,.002),(1,.30,.015),.48), lueur=(1,.22,.03), flamme=((1,.20,.008),(1,.60,.08),(1,.42,.10)), cris=((.25,.05,.005),(.35,.1,.01),(1,.16,.004)), oeil=(1,.22,.02), boss=(1,.35,.12), ciel=(.10,.07,.17), soleil=(.50,.46,1), contre=(1,.55,.35), force=1, seuil=.17),
 'foret': dict(g=11, herbe=((.012,.05,.018),(.055,.17,.04)), pierre=((.07,.10,.07),(.22,.26,.17)), sombre=((.03,.045,.035),(.09,.12,.075)),
   fluide=((.002,.03,.04),(.005,.10,.12),(.03,.30,.30),.35), lueur=(.1,.7,.7), flamme=((1,.26,.01),(1,.68,.12),(1,.55,.18)), cris=((.02,.2,.2),(.05,.4,.35),(.03,.8,.6)), oeil=(1,.75,.05), boss=(1,.75,.35), ciel=(.06,.12,.14), soleil=(.55,.75,1), contre=(1,.80,.5), force=1.45, seuil=.27),
 'cimetiere': dict(g=23, herbe=((.022,.016,.04),(.085,.055,.13)), pierre=((.11,.09,.17),(.29,.25,.38)), sombre=((.03,.022,.055),(.085,.065,.14)),
   fluide=((.003,.02,.01),(.01,.10,.03),(.07,.42,.09),.30), lueur=(.2,1,.25), flamme=((.36,.05,1),(.75,.45,1),(.62,.30,1)), cris=((.1,.02,.25),(.25,.06,.5),(.42,.06,1)), oeil=(.55,.12,1), boss=(.75,.5,1), ciel=(.09,.06,.20), soleil=(.55,.45,1), contre=(.75,.45,1), force=1.2, seuil=.25),
 'temple': dict(g=31, dalle=[((.30,.33,.42),(.56,.58,.64)),((.26,.30,.40),(.50,.53,.60)),((.36,.36,.42),(.62,.60,.60))], pierre=((.50,.50,.54),(.82,.79,.74)), sombre=((.22,.27,.38),(.42,.47,.56)),
   fluide=((.10,.28,.62),(.28,.50,.85),(.80,.90,1),.75), lueur=(.4,.7,1), flamme=((1,.26,.01),(1,.70,.12),(1,.58,.20)), cris=((.3,.17,.01),(.5,.3,.03),(1,.45,.02)), oeil=(.2,.75,1), boss=(1,.8,.5), ciel=(.13,.20,.38), soleil=(.60,.75,1), contre=(1,.8,.5), force=.62, seuil=.15),
 'tour': dict(g=41, dalle=[((.10,.06,.15),(.22,.14,.29)),((.085,.05,.14),(.18,.12,.26)),((.13,.07,.16),(.27,.16,.29))], pierre=((.17,.12,.25),(.38,.29,.46)), sombre=((.06,.035,.10),(.15,.09,.20)),
   fluide=((.16,.05,.30),(.60,.14,.38),(1,.46,.36),.5), lueur=(1,.35,.5), flamme=((1,.16,.05),(1,.55,.15),(1,.42,.22)), cris=((.3,.03,.15),(.5,.08,.25),(1,.06,.35)), oeil=(1,.15,.4), boss=(1,.5,.55), ciel=(.16,.08,.22), soleil=(.65,.5,1), contre=(1,.45,.4), force=1.05, seuil=.17),
}
TOUS['lave']=dict(TOUS['donjon'],g=9,seuil=-.02,force=1.0)
TOUS['desert']=dict(g=52, herbe=((.3,.2,.1),(.5,.35,.2)), pierre=((.4,.3,.2),(.6,.45,.3)), sombre=((.25,.18,.12),(.4,.3,.2)), fluide=((.002,.05,.06),(.01,.18,.19),(.05,.45,.42),.4), lueur=(.2,.9,.8), flamme=((1,.24,.01),(1,.65,.12),(1,.55,.2)), cris=((.02,.2,.25),(.04,.4,.4),(.03,.75,.75)), oeil=(.05,.9,1), boss=(1,.8,.5), ciel=(.16,.15,.17) if ON else (.10,.17,.46), soleil=(1,.80,.52) if ON else (.42,.55,1), contre=(1,.70,.40) if ON else (.25,.40,1), force=1.5, seuil=.27)
T=TOUS[theme]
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
# Vraies matières (textures CC0 de Poly Haven, dossier tex/), avec de la mousse sur le dessus des pierres
DOSSIER=os.path.dirname(os.path.abspath(__file__))
def fabrique(nom):
    m=bpy.data.materials.new(nom); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; return m,n,l,next(x for x in n if x.type=='BSDF_PRINCIPLED')
def tissu_image(n,l,tex,taille,lettre):
    p=n.new('ShaderNodeNewGeometry'); v=n.new('ShaderNodeVectorMath'); v.operation='SCALE'; v.inputs['Scale'].default_value=1/taille; l.new(p.outputs['Position'],v.inputs[0])
    i=n.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(f'{DOSSIER}/tex/{tex}_{lettre}.jpg',check_existing=True); i.projection='BOX'; i.projection_blend=.35; l.new(v.outputs[0],i.inputs[0])
    if lettre=='h': i.image.colorspace_settings.name='Non-Color'
    return i.outputs[0]
def melange(n,l,mode,f,a,b):
    x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type=mode
    for k,v in ((0,f),(6,a),(7,b)):
        if isinstance(v,(int,float)): x.inputs[k].default_value=v
        elif isinstance(v,tuple): x.inputs[k].default_value=(*v,1)
        else: l.new(v,x.inputs[k])
    return x.outputs[2]
def bruit(n,l,ech,de,a):
    p=n.new('ShaderNodeNewGeometry'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=ech; t.inputs['Detail'].default_value=6; l.new(p.outputs['Position'],t.inputs['Vector']); m=n.new('ShaderNodeMapRange'); m.inputs[1].default_value=de; m.inputs[2].default_value=a; l.new(t.outputs[0],m.inputs[0]); return m.outputs[0]
def matiere(nom,tex,taille,teinte,mousse=None,rug=.85,relief=.6,em=None):
    m,n,l,b=fabrique(nom); c=melange(n,l,'MULTIPLY',1.0,tissu_image(n,l,tex,taille,'c'),teinte); c=melange(n,l,'MULTIPLY',.55,c,bruit(n,l,.6,.25,.7))
    if mousse:
        g=n.new('ShaderNodeNewGeometry'); z=n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Normal'],z.inputs[0]); mr=n.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.25; mr.inputs[2].default_value=.85; l.new(z.outputs[2],mr.inputs[0])
        x=n.new('ShaderNodeMath'); x.operation='MULTIPLY'; l.new(mr.outputs[0],x.inputs[0]); l.new(bruit(n,l,1.6,.38,.56),x.inputs[1]); c=melange(n,l,'MIX',x.outputs[0],c,mousse)
    l.new(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=rug
    bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=relief; bp.inputs['Distance'].default_value=.18; l.new(tissu_image(n,l,tex,taille,'h'),bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    if em: b.inputs['Emission Color'].default_value=(*em[:3],1); b.inputs['Emission Strength'].default_value=em[3]
    return m
def couleurs(nom,rug=.7,lum=1.0): # couleur portée par chaque point du maillage
    m,n,l,b=fabrique(nom); a=n.new('ShaderNodeAttribute'); a.attribute_name='c'; l.new(a.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rug; return m
def eau(c=(.004,.028,.030),e=(.01,.10,.11),f=.35):
    m,n,l,b=fabrique('eau'); b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=.07; b.inputs['Emission Color'].default_value=(*e,1); b.inputs['Emission Strength'].default_value=f
    bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.25; bp.inputs['Distance'].default_value=.1; l.new(bruit(n,l,2.2,.2,.8),bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); return m
def maille(nom,v,f,m,c=None,lisse=False):
    me=bpy.data.meshes.new(nom); me.from_pydata(v,[],f); me.materials.append(m)
    if c is not None: a=me.color_attributes.new('c','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.hstack([np.asarray(c,dtype=np.float32),np.ones((len(v),1),dtype=np.float32)]).ravel())
    if lisse: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return me
LAVE=mat('lave',(.004,.004,.004),rug=.65,relief=0)
VERT=mat('vert',(.012,.075,.03),(.05,.21,.06),ech=4); VERT2=mat('vert2',(.03,.12,.03),(.10,.30,.07),ech=4); PEAU=mat('peau',(.07,.16,.04),(.20,.36,.10),relief=.4); VENTRE=mat('ventre',(.30,.36,.15),(.45,.50,.24)); MARBRE=mat('marbre',(.55,.56,.60),(.88,.85,.80),rug=.35,relief=.12); MONDE=mat('monde',(.01,.12,.45),(.10,.50,.14),rug=.3,ech=.9,relief=.2); GARG=mat('garg',(.13,.10,.20),(.34,.27,.45),relief=.6); CUIR=mat('cuir',(.20,.03,.14),(.42,.08,.26)); TISSU=mat('tissu',(.55,.03,.10),(.85,.10,.16),relief=.1); CIRE=mat('cire',(.60,.52,.42),(.8,.72,.6),relief=.1)
RICHE = True; NATURE = 'herbe' in T; FORET = theme=='foret'
# teintes : pierre, pierre sombre, mousse, chemin éclairé, chemin éteint, texture de la pierre, texture du sol, teintes des dalles
M={'desert':((2.5,1.85,1.05),(1.7,1.25,.75),None,(3.6,3.3,2.7),(1.5,1.75,2.7),'rock_face_03',None,None),
 'lave':((.80,.70,.80),(.45,.38,.48),None,(2.9,2.4,1.5),(2.3,2.1,2.4),'rock_face_03','rock_wall_08',[(.50,.42,.52),(.42,.36,.46),(.60,.47,.50)]),
 'foret':((1.75,1.95,1.85),(1.0,1.15,1.15),(.06,.16,.028),(2.5,2.35,1.55),(2.3,2.6,3.1),'rock_face_03',None,None),
 'donjon':((1.0,.90,1.05),(.55,.48,.62),None,(2.7,2.2,1.35),(2.2,2.05,2.4),'rock_face_03','rock_wall_08',[(.66,.54,.66),(.54,.45,.58),(.80,.60,.62)]),
 'cimetiere':((1.45,1.35,1.85),(.75,.66,1.05),(.05,.085,.06),(2.6,2.2,1.6),(2.0,1.9,2.9),'rock_face_03',None,None),
 'temple':((1.75,1.85,2.1),(1.0,1.25,1.75),None,(3.2,2.35,1.0),(.42,.62,1.35),'marble_01','marble_01',[(1.35,1.52,1.95),(1.18,1.36,1.80),(1.55,1.65,1.95)]),
 'tour':((1.65,1.35,2.0),(.85,.65,1.15),(.10,.13,.06),(2.7,2.1,1.5),(2.3,1.95,2.9),'rock_face_03','slate_floor',[(2.3,1.65,3.0),(1.9,1.4,2.6),(2.7,1.8,2.8)])}[theme]
PIERRE=matiere('pierre2',M[5],3.2,M[0],M[2]); SOMBRE=matiere('sombre2',M[5],4,M[1],M[2]); BOIS=matiere('bois2','pine_bark',2.2,(1,.85,.7),relief=.8)
CHEM=matiere('chem2','rock_face_03',2.4,M[3] if ON else M[4],rug=.75,relief=.45,em=(1,.55,.15,.05) if ON else None); FEUILLE=couleurs('feuille'); PEAU=mat('peau2',(.055,.12,.03),(.17,.29,.075),relief=.5,ech=3.2,rug=.55)
if M[6]: DALLE=[matiere('dalle%d'%k,M[6],6 if theme!='temple' else 5,t,rug=.35 if theme=='temple' else .8,relief=.25 if theme=='temple' else .7) for k,t in enumerate(M[7])]
DESERT = theme=='desert'
if FORET: LAVE=eau()
if DESERT: LAVE=eau((.004,.06,.065),(.02,.3,.3),.4); BLEU=mat('bleu',(.01,.06,.30),(.02,.16,.50),rug=.35,relief=.1); CACT=mat('cact',(.03,.11,.035),(.09,.24,.07),ech=5); CORPS=matiere('corps3','rock_face_03',2.2,(2.6,1.75,.95),relief=.6)
if theme=='cimetiere': LAVE_=eau((.012,.07,.02),(.05,.40,.08),.34)
def craquele(nom,sombre,vif,ech,force,seuil): # roche fendue d'où sort une lumière
    m,n,l,b=fabrique(nom); g=n.new('ShaderNodeNewGeometry'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=ech*.9; t.inputs['Detail'].default_value=5; l.new(g.outputs['Position'],t.inputs['Vector']); a=n.new('ShaderNodeVectorMath'); a.operation='ADD'; sc_=n.new('ShaderNodeVectorMath'); sc_.operation='SCALE'; sc_.inputs['Scale'].default_value=.8/ech; l.new(t.outputs[1],sc_.inputs[0]); l.new(g.outputs['Position'],a.inputs[0]); l.new(sc_.outputs[0],a.inputs[1])
    v=n.new('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=ech; l.new(a.outputs[0],v.inputs['Vector']); mr=n.new('ShaderNodeMapRange'); mr.inputs[1].default_value=seuil; mr.inputs[2].default_value=0; l.new(v.outputs[0],mr.inputs[0]); p=n.new('ShaderNodeMath'); p.operation='POWER'; p.inputs[1].default_value=1.6; l.new(mr.outputs[0],p.inputs[0])
    l.new(melange(n,l,'MULTIPLY',1.0,tissu_image(n,l,'rock_face_03',3,'c'),sombre),b.inputs['Base Color']); e=n.new('ShaderNodeValToRGB'); q=e.color_ramp.elements; q[0].color=(0,0,0,1); q[1].color=(*vif,1); q[1].position=1; k=q.new(.35); k.color=(vif[0]*.55,vif[1]*.12,0,1); l.new(p.outputs[0],e.inputs[0]); l.new(e.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=force; b.inputs['Roughness'].default_value=.85
    bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.8; bp.inputs['Distance'].default_value=.15; l.new(v.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); return m
if theme in ('donjon','lave'): LAVE_=craquele('lave2',(.30,.20,.20),(1,.17,.004),.55,.95,.17); CORPS=craquele('corps2',(1.15,.48,.40),(1,.22,.01),.95,.75,.022)
MARBRE=matiere('marbre2','marble_01',2.4,(2.0,2.1,2.3),rug=.3,relief=.1); GARG=matiere('garg2','rock_face_03',2.0,(1.5,1.2,2.0),rug=.7,relief=.4); OS=mat('os2',(.42,.34,.25),(.74,.66,.52),relief=.35,ech=3.5,rug=.6)
n=LAVE.node_tree.nodes; l=LAVE.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); ns=next(x for x in n if x.type=='TEX_NOISE'); ns.inputs['Scale'].default_value=.55; ns.inputs['Distortion'].default_value=1.6
r=n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.36; e[0].color=(*T['fluide'][0],1); e[1].position=.66; e[1].color=(*T['fluide'][2],1); k=e.new(.5); k.color=(*T['fluide'][1],1)
l.new(ns.outputs[0],r.inputs[0]); l.new(r.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=T['fluide'][3]

if theme in ('donjon','lave'): LAVE=LAVE_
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
def taillee(g,bev,am,n_): # pierre taillée : arêtes usées et petits éclats
    def f(bm):
        bmesh.ops.create_cube(bm,size=1); q=random.Random(g)
        for v in bm.verts: v.co+=Vector((q.uniform(-.045,.045),q.uniform(-.045,.045),q.uniform(-.03,.03)))
        bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=2,affect='EDGES',profile=.6); bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=n_,use_grid_fill=True); d=Vector((g*5.1,g*2.3,g))
        for v in bm.verts: k=max(abs(v.co.x),abs(v.co.y),abs(v.co.z)); a=noise.noise(v.co*3.1+d)+.5*noise.noise(v.co*8+d); bordure=sum(abs(c)>.40 for c in v.co)>=2; v.co*=1-am*(abs(a)*(1.9 if bordure else .25))
    return mesh_bm('taillee',f,0,True)
DAL=[taillee(g,.045,.055,2) for g in range(12)]; BLOC=[taillee(20+g,.07,.09,3) for g in range(8)]; CUBE=cube(.05); CYL=cone(1,1,28); CONE=cone(1,0,14); TRONC=cone(1,.72,18); CRI=cone(1,.0,6); BOULE=boule(); ROC=[roc(g) for g in range(5)]
def rocfin(g,a=1):
    def f(bm):
        bmesh.ops.create_icosphere(bm,subdivisions=4,radius=1)
        for v in bm.verts:
            q=v.co.copy(); d=Vector((g*7,g*3,0)); k=1+a*.5*noise.noise(q*1.2+d)+a*.22*noise.noise(q*2.7+d)+a*.08*noise.noise(q*7+d); v.co=q*k; v.co.z=max(v.co.z,-.55)
    return mesh_bm('rocfin',f,0,True)
if RICHE:
    CYL_=CYL
    for m_,f_ in ((FLAM,.62),(COEUR,1.1),(OEIL,{'donjon':7,'lave':6,'desert':2.5}.get(theme,3.5)),(CRIS,.22)): next(x for x in m_.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Emission Strength'].default_value=f_
    for m_ in (FLAM,COEUR): next(x for x in m_.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Specular IOR Level'].default_value=0
if RICHE: ROC=[rocfin(g) for g in range(5)]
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

PETIT=None
def loin_np(x,y): # distance au chemin, en unités du monde
    c=np.array([sol(a,b) for a,b in C]); o=np.full(len(x),1e9)
    for a,b in zip(c[:-1],c[1:]):
        d=b-a; q=max(d@d,1e-9); t=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1])/q,0,1); o=np.minimum(o,np.hypot(x-a[0]-t*d[0],y-a[1]-t*d[1]))
    return o
# sol en dalles, lave dans les trous
xm,ym=sol(180,Y0-60)[1],sol(180,Y1+40)[1]; pas=1.7*S**.5
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,0,-2.6 if theme in ('temple','tour') else -.75)); o=bpy.context.object; o.scale=(60,HAUT/3+40,1); o.data.materials.append(LAVE)
def dalles():
    global R
    yy=ym; li=0
    while yy<xm:
        xx=-20+(li%2)*pas/2
        while xx<20:
            X=xx*10+180; Y=YC-yy*10*math.sin(E); d=loin(X,Y); v=noise.noise(Vector((xx*.17/S**.4+3,yy*.17/S**.4,1.5)))
            bord = v>T['seuil'] and d>(1.25 if theme=='lave' else 1.9)*S and math.hypot(X-PTS[20][0],(Y-PTS[20][1])/math.sin(E))>36*S and Y>(20 if vue=='region' else 60)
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
def terrain_riche():
    pa=.2; nx=int(44/pa); ny=int((xm-ym)/pa)+1; X,Y=np.meshgrid(-22+np.arange(nx+1)*pa,ym+np.arange(ny+1)*pa); x=X.ravel(); y=Y.ravel(); d=loin_np(x,y)
    v=np.array([noise.noise(Vector((a*.15/S**.4+3+T['g'],b*.15/S**.4,1.5))) for a,b in zip(x,y)]); w=np.array([noise.noise(Vector((a*.5,b*.5,9)))+.35*noise.noise(Vector((a*1.7,b*1.7,4))) for a,b in zip(x,y)])
    ys=YC-y*10*math.sin(E); creux=np.clip((v-T['seuil'])*8,0,1)*np.clip((d-1.6*S)/.8,0,1)*(ys>20); creux=creux*creux*(3-2*creux)
    z=-.06+(.42 if DESERT else .26)*w*np.clip((d-.8)/2,.1,1)-1.25*creux-.10*np.clip(1.15-d/S,0,1); bord=np.clip(1.25-d/S*1.0+.5*w,0,1)*(d<1.7*S)+np.clip(creux*5,0,1)*1.0; bord=np.clip(bord,0,1)
    i=np.arange((nx+1)*ny).reshape(ny,nx+1)[:,:-1].ravel(); f=np.stack([i,i+1,i+nx+2,i+nx+1],1)
    m,n,l,b=fabrique('sol'); at=n.new('ShaderNodeAttribute'); at.attribute_name='c'; h=melange(n,l,'MULTIPLY',1.0,tissu_image(n,l,'sand_01' if DESERT else 'leafy_grass',5,'c'),(.42,1.0,.30) if FORET else (1.45,1.02,.58) if DESERT else (.42,.34,.78)); t=melange(n,l,'MULTIPLY',1.0,tissu_image(n,l,'brown_mud_leaves_01',4,'c'),(.75,.66,.5) if FORET else (1.25,.90,.52) if DESERT else (.50,.40,.80)); c=melange(n,l,'MIX',at.outputs[2],h,t); l.new(melange(n,l,'MULTIPLY',.5,c,bruit(n,l,.35,.3,.65)),b.inputs['Base Color']); b.inputs['Roughness'].default_value=.9
    bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.7; bp.inputs['Distance'].default_value=.2; l.new(tissu_image(n,l,'sand_01' if DESERT else 'leafy_grass',5,'h'),bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    if DESERT:
        g_=n.new('ShaderNodeNewGeometry'); wv=n.new('ShaderNodeTexWave'); wv.bands_direction='DIAGONAL'; wv.inputs['Scale'].default_value=.75; wv.inputs['Distortion'].default_value=5; wv.inputs['Detail'].default_value=2; wv.inputs['Detail Scale'].default_value=.35; l.new(g_.outputs['Position'],wv.inputs['Vector']); b2=n.new('ShaderNodeBump'); b2.inputs['Strength'].default_value=.55; b2.inputs['Distance'].default_value=.16; l.new(wv.outputs[1],b2.inputs['Height']); l.new(bp.outputs[0],b2.inputs['Normal']); l.new(b2.outputs[0],b.inputs['Normal'])
    me=maille('sol',np.stack([x,y,z],1).tolist(),f.tolist(),m,np.stack([bord]*3,1),True); col.objects.link(bpy.data.objects.new('sol',me))
    # brins d'herbe : touffes plus hautes par endroits, rien sur le chemin ni dans l'eau
    G=np.random.default_rng(3); nb=int((120000 if FORET else 60000)*S); px=G.uniform(-19,19,nb); py=G.uniform(ym,xm,nb); ix=((px+22)/pa).astype(int); iy=np.clip(((py-ym)/pa).astype(int),0,ny); k=iy*(nx+1)+ix; dens=np.clip(.55+w[k]*1.3,.12,1)*(1-np.clip(bord[k]*(1.0 if DESERT else 1.6),0,1))*((v[k]>T['seuil']-.09) if DESERT else 1); ok=(creux[k]<.04)&(d[k]>.85*S)&(G.random(nb)<dens)
    px,py,k=px[ok],py[ok],k[ok]; nb=len(px); h=(G.uniform(.16,.42,nb)+.30*np.clip(w[k],0,1))*S**.4; an=G.uniform(0,6.283,nb); pe=G.uniform(.05,.5,nb)*h; la=G.uniform(.022,.042,nb)*S**.5; ca,sa=np.cos(an),np.sin(an); zz=z[k]-.02; dx,dy=-sa*la,ca*la
    P0=np.stack([px-dx,py-dy,zz],1); P1=np.stack([px+dx,py+dy,zz],1); P2=np.stack([px+ca*pe*.4+dx*.7,py+sa*pe*.4+dy*.7,zz+h*.6],1); P3=np.stack([px+ca*pe*.4-dx*.7,py+sa*pe*.4-dy*.7,zz+h*.6],1); P4=np.stack([px+ca*pe,py+sa*pe,zz+h],1)
    q=np.arange(nb)*5; tr=np.concatenate([np.stack([q,q+1,q+2],1),np.stack([q,q+2,q+3],1),np.stack([q+3,q+2,q+4],1)]); te=G.random((nb,1))
    if FORET or DESERT: base=np.array([.020,.065,.012])*(1-te)+np.array([.055,.095,.014])*te; bout=np.array([.085,.21,.03])*(1-te)+np.array([.24,.30,.05])*te
    else: base=np.array([[.020,.018,.045]]).repeat(nb,0); bout=np.array([.13,.10,.26])*(1-te)+np.array([.20,.19,.22])*te
    me=maille('brins',np.stack([P0,P1,P2,P3,P4],1).reshape(-1,3).tolist(),tr.tolist(),FEUILLE,np.stack([base,base,(base+bout)/2,(base+bout)/2,bout],1).reshape(-1,3)); col.objects.link(bpy.data.objects.new('brins',me)); print('brins',nb)
    # fleurs, par petits groupes
    FL=[mat('fl%d'%q,c,relief=0,em=c,force=.12) for q,c in enumerate([(.85,.82,.70),(.85,.55,.05),(.42,.16,.75)] if FORET else [(.55,.30,.95),(.75,.65,.95),(.35,.12,.70)])]; pet=[]; pf=[]
    for q in range(5): a=q*1.2566; pet+=[(0,0,0),(.55*math.cos(a-.5),.55*math.sin(a-.5),.12),(math.cos(a),math.sin(a),.05),(.55*math.cos(a+.5),.55*math.sin(a+.5),.12)]; pf.append((q*4,q*4+1,q*4+2,q*4+3))
    FM=bpy.data.meshes.new('fleur'); FM.from_pydata(pet,[],pf); cand=np.flatnonzero((bord<.05)&(creux<.01)&(d>1.5*S)&(ys<Y1)&(ys>Y0+70))
    for _ in range(int((34 if FORET else 0 if DESERT else 14)*S)):
        q0=cand[G.integers(len(cand))]; mm=FL[G.integers(3)]
        for _ in range(G.integers(4,10)): a=x[q0]+G.normal(0,.5); b_=y[q0]+G.normal(0,.5); e=G.uniform(.10,.16)*S**.5; pose(FM,mm,(a,b_,z[q0]+.42*S**.4),(e,e,e),(G.uniform(-.1,.7),G.uniform(-.4,.4),G.uniform(0,6))); pose(BOULE,FL[1],(a,b_,z[q0]+.43*S**.4),e*.3)
    # nénuphars et roseaux
    fond=np.flatnonzero((creux>.95)); rive=np.flatnonzero((creux>.12)&(creux<.45)&(d>2.2*S)); NEN=bpy.data.meshes.new('nen'); NEN.from_pydata([(0,0,0)]+[(math.cos(a),math.sin(a),.0) for a in np.linspace(.3,6.0,14)],[],[(0,k_,k_+1) for k_ in range(1,14)])
    for _ in range(int((22 if FORET else 8 if DESERT else 0)*S)):
        if len(fond): q0=fond[G.integers(len(fond))]; e=G.uniform(.22,.42)*S**.5; pose(NEN,VERT2,(x[q0],y[q0],-.70),(e,e,1),(0,0,G.uniform(0,6)))
    for _ in range(int(60*S)):
        if len(rive):
            q0=rive[G.integers(len(rive))]
            for _ in range(5): h_=G.uniform(.7,1.4)*S**.4; pose(CRI,VERT if FORET or DESERT else SOMBRE,(x[q0]+G.normal(0,.2),y[q0]+G.normal(0,.2),z[q0]+h_/2),(.045,.045,h_),(G.uniform(-.2,.2),G.uniform(-.2,.2),0))
        if len(rive) and G.random()<.6: q0=rive[G.integers(len(rive))]; e=G.uniform(.18,.45); pose(ROC[G.integers(5)],SOMBRE,(x[q0],y[q0],z[q0]+.05),(e,e,e*.7),(0,0,G.uniform(0,6)))
if NATURE: terrain_riche()
elif False: HERBE=mat('herbe',*T['herbe'],ech=1.3,relief=.6); terrain()
else: dalles()
def galets():
    G=np.random.default_rng(5); c=np.array([sol(a,b) for a,b in C]); k=G.integers(0,len(c),26000); x=c[k,0]+G.uniform(-1.1,1.1,26000)*S; y=c[k,1]+G.uniform(-1.1,1.1,26000)*S; d=loin_np(x,y); ok=d<.74*S; x=x[ok]; y=y[ok]; d=d[ok]
    pris=[]; GAL=[rocfin(20+g,.38) for g in range(7)]
    for a,b,e in zip(x,y,d):
        ray=(.33 if e<.5*S else .25)*S
        if any((a-p)**2+(b-q)**2<((ray+w)*.93)**2 for p,q,w in pris): continue
        pris.append((a,b,ray)); pose(R.choice(GAL),CHEM,(a,b,.02+R.uniform(-.03,.03)),(ray*1.02,ray*.98,.17*S),(R.uniform(-.12,.12),R.uniform(-.12,.12),R.uniform(0,6)))
def paves():
    global R
    der=None; w=.92*S
    for a,bb in C:
        p=Vector(sol(a,bb))
        if der is None or (p-der).length>w*.78:
            ang=0 if der is None else math.atan2(*(p-der).yx); der=p
            for c in (-1,1):
                q=p+Vector((-math.sin(ang),math.cos(ang)))*c*w*.36
                pose(R.choice(DAL),CHEM,(*q,.06),(w*.74,w*.70,.34+R.uniform(-.04,.05)),(R.uniform(-.05,.05),R.uniform(-.05,.05),ang+R.uniform(-.1,.1)))
galets()
if not NATURE:
    G=np.random.default_rng(8); PETIT=[rocfin(40+g,.6) for g in range(5)]
    def creuse(xx,yy): X=xx*10+180; Y=YC-yy*10*math.sin(E); return noise.noise(Vector((xx*.17/S**.4+3,yy*.17/S**.4,1.5)))>T['seuil'] and Y>20
    for _ in range(330):
        a,b_=G.uniform(-18,18),G.uniform(ym,xm)
        if creuse(a,b_): continue
        e=G.uniform(.05,.17); pose(PETIT[G.integers(5)],R.choice([PIERRE,SOMBRE]),(a,b_,.02),(e,e,e*.7),(0,0,G.uniform(0,6)))
    if theme in ('temple','tour'):
        for _ in range(260): # herbes dans les joints
            a,b_=G.uniform(-18,18),G.uniform(ym,xm)
            if creuse(a,b_) or loin_np(np.array([a]),np.array([b_]))[0]<1: continue
            for _ in range(5): h=G.uniform(.15,.42); pose(CRI,VERT2,(a+G.normal(0,.09),b_+G.normal(0,.09),h/2),(.03,.03,h),(G.uniform(-.5,.5),G.uniform(-.5,.5),0))
        nu=mat('nuage',(.80,.86,.95) if theme=='temple' else (.50,.24,.42),(.95,.97,1) if theme=='temple' else (.80,.42,.48),relief=0,rug=1,em=(.7,.85,1) if theme=='temple' else (1,.42,.45),force=.10)
        for _ in range(3800): # nuages en volume dans les trous
            a,b_=G.uniform(-18,18),G.uniform(ym,xm)
            if creuse(a,b_) and noise.noise(Vector((a*.4,b_*.4,7)))>-.05: e=G.uniform(.18,.52); pose(BOULE,nu,(a,b_,-1.25-.5*e+G.uniform(-.2,.15)),(e*1.15,e,e*.75))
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
if True:
    porte0=porte
    def porte(x,y,s):
        porte0(x,y,s); g=groupe(x,y,s)
        for _ in range({'foret':15,'tour':7,'temple':6}.get(theme,0)): t=R.uniform(.1,3.04); e=R.uniform(.09,.18); pose(ROC[R.randrange(5)],R.choice([VERT,VERT2]),(1.62*math.cos(t),R.uniform(-.45,.4),2.2+1.5*math.sin(t)),(e,e,e*.7),par=g)
        for c in (-1,1):
            for k in range(9 if FORET else 3 if theme=='tour' else 0): e=R.uniform(.08,.15); pose(ROC[k%5],VERT2,(c*(1.3+R.uniform(-.25,.3)),-.5,.3+k*.27),(e,.06,e),par=g)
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
        if DESERT:
            for k in range(6): pose(BLOC[k%6],[OR,BLEU][k%2],(c*(.80+k*.035),-.42-k*.03,4.62-k*.25),(.46+k*.03,.62,.24),(0,c*.10,0),g)
        else: pose(CONE,OS,(c*.78,-.15,4.75),(.24,.24,1.1),(0,c*.75,0),g); pose(CONE,OS,(c*1.16,-.15,5.3),(.14,.14,.8),(0,c*.15,0),g)
        pose(CUBE,OEIL,(c*.29,-1.0,4.24),(.30,.2,.14),(0,c*.35,0),g); (None if DESERT else pose(CONE,OS,(c*.2,-.86,3.72),(.08,.08,.3),par=g))
    if DESERT:
        for k in range(5): pose(BOULE,[OR,BLEU][k%2],(0,-.05+k*.10,4.62+.05*k),(.92-k*.09,.62,.36),par=g)
        pose(CUBE,OR,(0,-.80,4.66),(1.34,.22,.17),par=g); pose(CONE,OR,(0,-.98,4.92),(.13,.12,.5),par=g); pose(TRONC,BLEU,(0,-1.12,3.42),(.17,.17,.62),(math.pi,0,0),g); pose(CYL,OR,(0,-.18,3.50),(1.30,1.02,.16),(.18,0,0),g); pose(CYL,BLEU,(0,-.20,3.36),(1.42,1.10,.14),(.18,0,0),g)
    pose(ROC[2],CORPS,(0,0,2.75),(1.5,1.0,1.35),par=g); pose(BLOC[4],CORPS,(0,-.15,4.15),(1.25,1.15,1.15),par=g); pose(CUBE,CORPS,(0,-.74,4.5),(1.2,.3,.2),par=g)
    pose(CRI,CRIS,(0,-1.02,2.9),(.3,.2,.5),par=g); pose(CRI,CRIS,(0,-1.02,2.45),(.3,.2,.45),(math.pi,0,0),g)
    haltere(g,1.55,5.8,.95,-1.15)
    lampe((*(Vector(sol(x,y))+Vector((0,-3*s))),3.6*s),(1,.45,.2),150*s*s,.6)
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
def fondre(parent,m,voxel,lissage): # les blocs d'une même matière deviennent une seule forme sculptée
    bpy.context.view_layer.update(); bm=bmesh.new(); vieux=[o for o in col.objects if o.parent==parent and o.type=='MESH' and o.data.materials and o.data.materials[0]==m]
    for o in vieux:
        n0=len(bm.verts); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
        for v in bm.verts[n0:]: v.co=o.matrix_world@v.co
    me=bpy.data.meshes.new('corps'); bm.to_mesh(me); bm.free(); me.materials.append(m)
    for o in vieux: bpy.data.objects.remove(o)
    o=bpy.data.objects.new('corps',me); col.objects.link(o); q=o.modifiers.new('r','REMESH'); q.mode='VOXEL'; q.voxel_size=voxel*bs; q.use_smooth_shade=True; q=o.modifiers.new('l','SMOOTH'); q.factor=.5; q.iterations=lissage
def muscles(m,l):
    for x_,y_,z_,a,b_,c_ in l:
        for c in ((-1,1) if x_ else (1,)): pose(BOULE,m,(c*x_,y_,z_),(a,b_,c_),par=gb)
if theme=='temple' and vue=='chemin': bs=1.45
if theme in ('donjon','desert'): golem(bx,by,bs); gb=[o for o in col.objects if o.name.startswith('g') and o.type=='EMPTY' and tuple(round(q_,3) for q_ in o.location[:2])==tuple(round(q_,3) for q_ in sol(bx,by))][-1]
else: gb=groupe(bx,by,bs); {'foret':troll,'cimetiere':squelette,'temple':titan,'tour':gargouille,'lave':gargouille}[theme](gb)
if theme=='foret':
    muscles(PEAU,[(1.9,-.35,3.4,.42,.40,.42),(.58,-.78,3.15,.62,.42,.42),(.95,-.95,1.75,.52,.62,.5)]+[(1.2+k*.28,-1.68,.62,.19,.26,.2) for k in (-1,0,1)]+[(1.72+k*.17,-.42,4.08,.11,.22,.2) for k in (-1,0,1)]); fondre(gb,PEAU,.055,7)
if theme in ('donjon','desert'):
    muscles(CORPS,[(.55,-.80,3.2,.62,.38,.42),(1.75,-.45,2.75,.46,.46,.55),(.72,-.35,1.5,.55,.55,.55),(0,-.95,3.85,.36,.28,.24)]+[(1.6+k*.2,-1.22,1.62,.13,.2,.24) for k in (-1,0,1)]); fondre(gb,CORPS,.055,3)
if theme=='temple':
    muscles(MARBRE,[(.40,-.55,3.38,.46,.28,.32),(.19,-.62,2.88,.19,.14,.15),(.19,-.60,2.55,.18,.13,.14),(.62,-.08,1.62,.46,.44,.55),(1.48,-.06,3.82,.40,.38,.42),(.95,.05,3.05,.38,.4,.6)]); fondre(gb,MARBRE,.04,5)
if theme in ('tour','lave'):
    muscles(GARG,[(.36,-.58,3.68,.42,.28,.32),(.17,-.62,3.2,.17,.14,.15),(.17,-.58,2.9,.16,.13,.14),(.58,-.42,2.25,.36,.42,.36),(1.28,-.08,4.25,.31,.30,.36),(.75,.1,3.5,.36,.36,.55)]); fondre(gb,GARG,.045,5)
if theme=='cimetiere':
    fondre(gb,OS,.03,3)
    for o in [o for o in col.objects if o.parent==gb and o.type=='EMPTY']:
        if any(q_.parent==o and q_.type=='MESH' and q_.data.materials[0]==OS for q_ in col.objects): fondre(o,OS,.035,6)
lampe((*(Vector(sol(bx,by))+Vector((0,-3.2*bs))),4.2*bs),T['boss'],480*T['force']*bs*bs,.6)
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
def cannele():
    def f(bm):
        n_=48; hauts=[]
        for z in (-.5,.5): hauts.append([bm.verts.new(((1-.10*(0.5+.5*math.cos(k*math.pi*2/n_*16)))*math.cos(k*math.pi*2/n_),(1-.10*(0.5+.5*math.cos(k*math.pi*2/n_*16)))*math.sin(k*math.pi*2/n_),z)) for k in range(n_)])
        for k in range(n_): bm.faces.new((hauts[0][k],hauts[0][(k+1)%n_],hauts[1][(k+1)%n_],hauts[1][k]))
        bm.faces.new(hauts[1])
    return mesh_bm('cannele',f)
CAN=cannele()
def colonne(x,y,s):
    g=groupe(x,y,s); pose(CUBE,PIERRE,(0,0,.2),(1.5,1.5,.5),(0,0,.1),g); casse=R.random()<.5
    for k in range(2 if casse else 4): pose(CAN,PIERRE,(R.uniform(-.04,.04),0,.85+k*.86),(.52,.52,.84),(0,R.uniform(-.03,.03),R.uniform(0,3)),g)
    if not casse: pose(CUBE,PIERRE,(0,0,4.15),(1.4,1.4,.4),par=g)
def sapin(x,y,s):
    g=groupe(x,y,s,R.uniform(0,6)); pose(TRONC,BOIS,(0,0,.4),(.26,.26,1),par=g); m=R.choice([VERT,VERT,VERT2])
    for k in range(4): pose(PIN,m,(0,0,1.25+k*.8),(1.35-k*.28,1.35-k*.28,1.45),(R.uniform(-.05,.05),R.uniform(-.05,.05),k*.4),g)
if RICHE:
    def conifere(g):
        q=random.Random(g); V=[]; F=[]; K=[]; et=9
        for e in range(et):
            z0=.75+e*.47; ra=1.55*(1-e/et)**.85+.10; n_=26-e; o=len(V); ph=q.uniform(0,6); V.append((0,0,z0+.85)); K.append((.02,.055,.02))
            for k in range(n_*2):
                a=ph+k*math.pi/n_; pt=k%2==0; rr=ra*(q.uniform(.88,1.1) if pt else q.uniform(.50,.62)); V.append((rr*.55*math.cos(a),rr*.55*math.sin(a),z0+.30+q.uniform(-.03,.03))); K.append((.025,.085,.028)); V.append((rr*math.cos(a),rr*math.sin(a),z0-(.16 if pt else -.08)+q.uniform(-.05,.05))); K.append((.13,.27,.07) if pt else (.03,.09,.03))
            for k in range(n_*2): a=o+1+k*2; b=o+1+((k+1)%(n_*2))*2; F+= [(o,a,b),(a,a+1,b+1,b)]
        return maille('sapin',V,F,FEUILLE,K)
    PINS=[conifere(g) for g in range(5)]
    def sapin(x,y,s):
        g=groupe(x,y,s,R.uniform(0,6)); g.rotation_euler[0]=R.uniform(-.04,.04); h=R.uniform(.9,1.15); pose(TRONC,BOIS,(0,0,.4),(.24,.24,1.4),par=g); o=bpy.data.objects.new('sapin',PINS[R.randrange(5)]); o.scale=(1,1,h); o.parent=g; col.objects.link(o)
    def fougere(g):
        q=random.Random(g); V=[]; F=[]; K=[]
        for b in range(9):
            a=b*.7+q.uniform(-.2,.2); lo=q.uniform(.8,1.15); av=None
            for k in range(8):
                t=k/7; rr=lo*t; z=.75*math.sin(t*2.3)*lo*.8; w=.26*math.sin(min(1,t*1.25+.12)*math.pi)*(1 if k%2 else .55)+.01; o=len(V); ca,sa=math.cos(a),math.sin(a); V+=[(rr*ca-w*sa,rr*sa+w*ca,z-.05),(rr*ca,rr*sa,z),(rr*ca+w*sa,rr*sa-w*ca,z-.05)]; c=(.03+.08*t,.11+.17*t,.02+.03*t); K+=[c,(.02,.08,.015),c]
                if av is not None: F+=[(av,av+1,o+1,o),(av+1,av+2,o+2,o+1)]
                av=o
        return maille('fougere',V,F,FEUILLE,K)
    FOUG=[fougere(g) for g in range(4)]
def buisson(x,y,s):
    if RICHE:
        for a,b,e in ((0,0,1.25),(9,3,.8),(-8,4,.7)): g=groupe(x+a*s,y+b*s,s*e,R.uniform(0,6)); o=bpy.data.objects.new('foug',FOUG[R.randrange(4)]); o.parent=g; col.objects.link(o)
        return
def _buisson(x,y,s):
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
palmier=cactus=carcasse=obelisque=None
if DESERT:
    def couronne(g):
        q=random.Random(g); V=[]; F=[]; K=[]
        for b in range(11):
            a=b*.571+q.uniform(-.15,.15); lo=q.uniform(1.9,2.4); av=None; ch=q.uniform(.45,.9)
            for k in range(15):
                t=k/14; rr=lo*(t-.18*t*t); z=ch*math.sin(t*2.0)*1.1-1.55*t*t*t; w=(.40 if k%2 else .20)*math.sin(min(1,t*.9+.12)*math.pi)**.6+.015; o=len(V); ca,sa=math.cos(a),math.sin(a); V+=[(rr*ca-w*sa,rr*sa+w*ca,z-.16),(rr*ca,rr*sa,z),(rr*ca+w*sa,rr*sa-w*ca,z-.16)]; c=(.05+.09*t,.15+.13*t,.03); K+=[c,(.03,.09,.02),c]
                if av is not None: F+=[(av,av+1,o+1,o),(av+1,av+2,o+2,o+1)]
                av=o
        return maille('palme',V,F,FEUILLE,K)
    PALM=[couronne(g) for g in range(4)]
    def palmier(x,y,s):
        g=groupe(x,y,s,0); d=R.choice([-1,1])*R.uniform(.4,.9); p=(0,0,-.1)
        for k in range(1,8): t=k/7; q=(d*t*t,0,3.3*t); o=barreau(BOIS,p,q,.25-.10*t,g); p=q
        o=bpy.data.objects.new('palme',PALM[R.randrange(4)]); o.location=p; o.rotation_euler=(0,0,R.uniform(0,6)); o.parent=g; col.objects.link(o)
        for k in range(3): pose(BOULE,BOIS,(p[0]+.17*math.cos(k*2.1),.17*math.sin(k*2.1),p[2]-.16),.14,par=g)
    def cactus(x,y,s):
        g=groupe(x,y,s,R.uniform(-.4,.4)); h=R.uniform(2.0,2.7); pose(CAN,CACT,(0,0,h/2),(.36,.36,h),par=g); pose(BOULE,CACT,(0,0,h),(.35,.35,.3),par=g); pose(BOULE,TISSU,(0,-.05,h+.28),(.13,.13,.10),par=g)
        for c in (-1,1):
            z=R.uniform(.8,1.3); u=R.uniform(.6,1.0); pose(CAN,CACT,(c*.45,0,z),(.2,.2,.7),(0,math.pi/2,0),g); pose(BOULE,CACT,(c*.8,0,z),.21,par=g); pose(CAN,CACT,(c*.8,0,z+u/2),(.2,.2,u),par=g); pose(BOULE,CACT,(c*.8,0,z+u),(.2,.2,.18),par=g)
    OBE=cone(1,.66,4,False)
    def obelisque(x,y,s):
        g=groupe(x,y,s,0); pose(BLOC[0],SOMBRE,(0,0,.2),(1.5,1.5,.5),par=g); pose(OBE,PIERRE,(0,0,2.1),(.62,.62,3.4),(0,0,math.pi/4),g); pose(cone(1,0,4,False),OR,(0,0,4.05),(.42,.42,.55),(0,0,math.pi/4),g)
        for k in range(4): pose(CUBE,BLEU if k%2 else OR,(0,-.46+k*.025,1.0+k*.55),(.26,.06,.3),par=g)
    def carcasse(x,y,s):
        g=groupe(x,y,s,R.uniform(-.5,.5)); barreau(OS,(-1.1,0,.25),(1.1,0,.3),.1,g)
        for k in range(5):
            for c in (-1,1): p0=(-.8+k*.4,0,.3); p1=(-.8+k*.4,c*.5,.75-.05*k); p2=(-.8+k*.4,c*.62,.1); barreau(OS,p0,p1,.055,g); barreau(OS,p1,p2,.045,g)
        pose(BOULE,OS,(-1.45,0,.35),(.4,.28,.28),par=g)
PIN=cone(1,.06,9); TERRE=mat('terre',(.35,.10,.04),(.60,.22,.09),relief=.1)
# mur du fond
ymur=-62 if vue=='region' else 26; mx,my=sol(180,ymur); 
if theme=='foret':
    for r_ in range(5):
        for k in range(15): sapin(4+k*25+(r_%2)*12+R.uniform(-4,4),ymur-r_*15+R.uniform(-3,3)-4,R.uniform(.95,1.3)*S**.4)
if DESERT:
    for cx,base,dy,niv in ((-11.5,12,6.5,11),(2.5,15,8.5,14),(14.5,9,4.5,8)):
        for k in range(niv): c_=base*(1-k/niv); pose(BLOC[k%6],PIERRE,(cx,my+dy,.3+k*.62),(c_,c_,.64))
        pose(cone(1,0,4,False),OR,(cx,my+dy,.3+niv*.62),(.75,.75,.7),(0,0,math.pi/4))
    for x_,e_ in ((22,1.15),(128,1.0),(236,1.2),(338,1.05)): palmier(x_,ymur+4,e_)
if theme=='temple':
    for k in range(9): xx=-17+k*4.25; pose(CAN,PIERRE,(xx,my,3),(.75,.75,6)); pose(CUBE,OR,(xx,my,.3),(2,2,.5)); pose(CUBE,OR,(xx,my,6),(2,2,.4))
    pose(CUBE,PIERRE,(0,my,6.8),(44,2.2,1.2)); pose(CUBE,OR,(0,my-1.15,6.8),(44,.1,.25)); pose(CUBE,SOMBRE,(0,my+2,3),(44,.4,8))
if theme in ('tour','lave'):
    for k in range(14): pose(BLOC[k%6],PIERRE,(-19.5+k*3,my,6.2 if theme=='tour' else 7.2),(1.7,1.4,1.5))
for r_ in range({'donjon':9,'cimetiere':4,'tour':5,'lave':6}.get(theme,0)):
    xx=-20+(r_%2)*1.1
    while xx<20: pose(R.choice(BLOC),R.choice([SOMBRE,SOMBRE,PIERRE]),(xx,my+R.uniform(-.1,.1),.5+r_*1.02),(2.1,1.4,.98)); xx+=2.2
for x in ((70,180,290) if vue=='region' else (180,300)): brasero(x,ymur+14,1.15*S**.5)
# objets semés, sans cacher le chemin
poses=[]; lib=[p for p in PTS]; k=S
zone=[(PTS[20][0]+d_,PTS[20][1]+e_*S) for d_ in (-14,10,30) for e_ in (-34,-8,18)]
if vue!='region': zone+=[(PTS[i][0]+(d if PTS[i][0]<180 else -d),PTS[i][1]-6) for i in (4,8,12,16,20) for d in (72,112,150)]
OBJ={'desert':[(palmier,34),(brasero,24),(cactus,22),(carcasse,12),(obelisque,34),(disques,12),(cactus,22),(brasero,24),(barre,12),(palmier,34),(amphore,14),(crane,12),(rochers,17)],
 'lave':[(tourelle,25),(brasero,24),(rochers,17),(drapeau,30),(brasero,24),(cristaux,17),(crane,12),(barre,12),(disques,12)],
 'donjon':[(brasero,24),(rochers,17),(crane,12),(cristaux,17),(disques,12),(brasero,24),(barre,12),(rochers,17),(colonne,30)],
 'foret':[(sapin,30),(brasero,24),(champignons,13),(sapin,30),(rochers,17),(buisson,10),(disques,12),(sapin,30),(buche,10),(brasero,24),(barre,12),(buisson,10),(champignons,13),(rochers,17)],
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
    if len(poses)>=((24 if theme in ('foret','cimetiere') else 20 if DESERT else 17) if vue=='region' else 52 if theme in ('foret','cimetiere') else 40): break
print('FEUX',theme,vue,json.dumps(FEUX,separators=(',',':'))); print('objets',len(poses),len(bpy.data.objects))
BR={'desert':((1,.80,.50),(.30,.40,.70),.5),'lave':((.85,.30,.10),(.45,.16,.10),.8),'foret':((.42,.62,.58),(.20,.32,.42),1),'cimetiere':((.45,.40,.85),(.25,.24,.60),1.2),'donjon':((.75,.30,.12),(.40,.16,.12),.6),'temple':((.85,.90,1),(.35,.48,.75),.8),'tour':((.95,.50,.60),(.45,.26,.55),.9)}[theme]
if RICHE: # nappes de brume
    for z,al,ecb in ((1.1,.085*BR[2],.16),(2.6,.05*BR[2],.10)):
        m,n,l,b=fabrique('brume'); out=next(x for x in n if x.type=='OUTPUT_MATERIAL'); e=n.new('ShaderNodeEmission'); e.inputs[0].default_value=(*BR[0 if ON else 1],1); e.inputs[1].default_value=.42 if ON else .22; t=n.new('ShaderNodeBsdfTransparent'); mx=n.new('ShaderNodeMixShader'); mu=n.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=al*2; l.new(bruit(n,l,ecb,.48,.80),mu.inputs[0]); l.new(mu.outputs[0],mx.inputs[0]); l.new(t.outputs[0],mx.inputs[1]); l.new(e.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],out.inputs[0])
        me=maille('brume',[(-24,ym-9,z),(24,ym-9,z),(24,xm+9,z),(-24,xm+9,z)],[(0,1,2,3)],m); o=bpy.data.objects.new('brume',me); o.visible_shadow=False; col.objects.link(o)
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
sc.view_settings.exposure={'desert':.55,'lave':1.35,'donjon':1.35,'foret':.78,'cimetiere':.5,'temple':.7,'tour':.85}[theme]-(0 if ON else {'donjon':.3,'lave':.35,'desert':.35,'temple':.75,'foret':.3,'cimetiere':.1,'tour':.12}.get(theme,.45)); sc.render.image_settings.file_format='PNG'; sc.render.filepath=OUT; t=time.time(); bpy.ops.render.render(write_still=True); print('rendu',round(time.time()-t),'s')
