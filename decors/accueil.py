# Les grandes images de l'Accueil : le monde des quêtes vu depuis le sol.
# blender -b -P accueil.py -- foret largeur echantillons sortie
import sys, os
ici=os.path.dirname(os.path.abspath(__file__)); th,la,ec,ou=sys.argv[sys.argv.index('--')+1:][:4]
src=os.environ.get('DECORS') or os.path.join(ici,'decors.py'); __file__=src
sys.argv=['x','--',th,'region','allume',la,ec,ou]
s=open(src,encoding='utf8').read()
def ch(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
# un seul chemin, qui serpente vers une porte puis vers le boss
ch("PTS=[(40+i*14, 88+30*math.cos(i*math.pi/4)) for i in range(21)]","PTS=[(180+62*math.sin(i*.42+.3)*(1-i/24)+max(0,i-14)*9, 205-i*12) for i in range(21)]")
ch("for i in (4,8,12,16): porte(","for i in (13,): porte(")
ch("for r_ in range(5):\n        for k in range(15): sapin(","for r_ in range(0):\n        for k in range(15): sapin(")
ch("for x in ((70,180,290) if vue=='region' else (180,300)): brasero(x,ymur+14,1.15*S**.5)","for x,y in ((PTS[13][0]-32,PTS[13][1]+10),(PTS[13][0]+32,PTS[13][1]+10)): brasero(x,y,1.1)")
ch("}[theme]; i=0","}[theme]; OBJ=[o_ for o_ in OBJ if o_[0] not in (brasero,sapin,palmier,tourelle,colonne)]; i=0")
ch("if RICHE: # nappes","if False: # nappes")
i=s.index("cam=bpy.data.cameras.new('c')"); j=s.index("sc.render.engine='CYCLES'")
s=s[:i]+'''
def grandpin(x,y,s,l):
    g=bpy.data.objects.new('g',None); col.objects.link(g); g.location=(x,y,-.1); g.scale=(s,s,s); g.rotation_euler=(R.uniform(-.035,.035),R.uniform(-.035,.035),R.uniform(0,6))
    pose(TRONC,BOIS,(0,0,(l+2)/2),(.23,.23,l+2),par=g)
    for k in range(int(l*2)): a=R.uniform(0,6); z=R.uniform(.6,l); barreau(BOIS,(0,0,z),(.55*math.cos(a),.55*math.sin(a),z+R.uniform(-.1,.15)),.035,g)
    o=bpy.data.objects.new('pin',PINS[R.randrange(5)]); o.location=(0,0,l-.6); o.scale=(R.uniform(.8,1),R.uniform(.8,1),R.uniform(1.15,1.6)); o.parent=g; col.objects.link(o)
bois=[]
AIR={'foret':(.0075,(.50,.82,.74),6.5,(1,.86,.55)),'desert':(.0045,(1,.72,.45),5,(1,.62,.32)),'cimetiere':(.0035,(.50,.40,1),2.6,(.60,.55,1)),'temple':(.0016,(.8,.8,1),7.5,(1,.66,.32)),'lave':(.0022,(1,.40,.25),1.6,(1,.45,.25))}[theme]
def libre(x,y,e): return all(math.hypot(a-x,b-y)>e for a,b in bois) and min(math.hypot((a-180)/10-x,-(b-YC)/10/math.sin(E)-y) for a,b in C)>2.6
for n_,x0,x1,y0,y1,e,s0,s1 in () if theme!='foret' else ((12,5.5,17,-18,-6,3.4,1.5,1.9),(34,4,26,-6,10,2.6,1.5,2.4),(150,0,50,10,52,2.1,1.6,2.8)):
    k=0
    for _ in range(9000):
        if k>=n_: break
        x=R.choice((-1,1))*R.uniform(x0,x1); y=R.uniform(y0,y1)
        if libre(x,y,e): bois.append((x,y)); grandpin(x,y,R.uniform(s0,s1),(R.uniform(4.6,6) if y<-6 else R.uniform(1.8,3.8))); k+=1
def semer(n_,x0,x1,y0,y1,e,f,s0,s1):
    k=0
    for _ in range(4000):
        if k>=n_: break
        x=R.choice((-1,1))*R.uniform(x0,x1); y=R.uniform(y0,y1)
        if libre(x,y,e): bois.append((x,y)); f(x*10+180,YC-y*10*math.sin(E),R.uniform(s0,s1)); k+=1
if theme=='desert': semer(4,6,13,-17,-6,4,palmier,1.7,2.1); semer(8,6,24,-5,9,4,palmier,1.5,2.1); semer(3,6,14,-14,4,5,obelisque,1.3,1.6)
if theme=='cimetiere': semer(4,6,13,-17,-6,4,arbre,1.9,2.4); semer(12,5,26,-5,10,3.2,arbre,1.7,2.6); semer(16,3,14,-16,9,2,tombe,1.2,1.6); semer(8,3,16,-14,9,2.4,croix,1.3,1.8)
if theme=='temple': semer(5,6,12,-17,-5,4,colonne,1.6,1.9); semer(7,6,20,-4,8,4,colonne,1.6,2); semer(3,7,14,-10,8,4,olivier,1.3,1.6)
if theme=='lave': semer(2,9,14,-12,-5,4,tourelle,1.4,1.7); semer(6,7,20,-4,8,4,tourelle,1.5,2.1)
COUL={'foret':((.02,.05,.018),(.05,.10,.03)),'desert':((.42,.26,.12),(.62,.42,.22)),'cimetiere':((.006,.004,.012),(.012,.008,.022)),'temple':((.05,.06,.09),(.09,.09,.12)),'lave':((.004,.002,.003),(.010,.005,.006))}[theme]
LOIN=mat('loin',*COUL)
for x_ in LOIN.node_tree.nodes: # sans reflet rasant, sinon une bande pâle apparaît à l'horizon
    if x_.type=='BSDF_PRINCIPLED': x_.inputs['Specular IOR Level'].default_value=0
for lx,ly,lw,lh in ((0,xm+398,1600,800),(-421,0,800,1600),(421,0,800,1600)): pose(CUBE,LOIN,(lx,ly,-.62),(lw,lh,1))
# brume dans tout le sous-bois, éclairée de derrière
m,n,l,b=fabrique('air'); out=next(x for x in n if x.type=='OUTPUT_MATERIAL'); v=n.new('ShaderNodeVolumePrincipled'); v.inputs['Density'].default_value=AIR[0]; v.inputs['Color'].default_value=(*AIR[1],1); v.inputs['Anisotropy'].default_value=.55
for k in list(out.inputs[0].links): l.remove(k)
l.new(v.outputs[0],out.inputs['Volume']); o=pose(CUBE,m,(0,18,10),(130,84,22))
d=bpy.data.lights.new('rayon','SUN'); d.energy=AIR[2]; d.color=AIR[3]; d.angle=.02; o=bpy.data.objects.new('rayon',d); o.rotation_euler=(-1.02,.30,0); col.objects.link(o)
CIEL={'foret':None,'desert':(.42,.20,.12),'cimetiere':(.018,.012,.06),'temple':(.07,.12,.34),'lave':(.022,.008,.016)}[theme]
if CIEL: # le ciel vu par l'appareil, sans changer l'éclairage
    nt=wd.node_tree; b2=nt.nodes.new('ShaderNodeBackground'); b2.inputs[0].default_value=(*CIEL,1); lp=nt.nodes.new('ShaderNodeLightPath'); mx=nt.nodes.new('ShaderNodeMixShader'); so=next(x for x in nt.nodes if x.type=='OUTPUT_WORLD'); nt.links.new(lp.outputs['Is Camera Ray'],mx.inputs[0]); nt.links.new(wb.outputs[0],mx.inputs[1]); nt.links.new(b2.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],so.inputs[0])
if theme=='cimetiere':
    ml=bpy.data.materials.new('lune'); ml.use_nodes=True; e=ml.node_tree.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(.80,.74,1,1); e.inputs[1].default_value=3.2; so=next(x for x in ml.node_tree.nodes if x.type=='OUTPUT_MATERIAL'); ml.node_tree.links.new(e.outputs[0],so.inputs[0]); pose(boule(5),ml,(19,62,21),(5,5,5))
cam=bpy.data.cameras.new('c'); cam.sensor_width=36; cam.lens=27; cam.clip_end=400; o=bpy.data.objects.new('c',cam); HC={'lave':(9.6,-1.6),'temple':(5.4,4.6)}.get(theme,(4.6,4.2)); o.location=(1.2,-27,HC[0]); o.rotation_euler=(Vector((0,4,HC[1]))-o.location).to_track_quat('-Z','Y').to_euler(); col.objects.link(o); sc.camera=o
'''+s[j:]
ch("sc.render.resolution_y=round(LARG*HAUT/360)","sc.render.resolution_y=round(LARG*.42)")
ch("cy.max_bounces=5;","cy.max_bounces=5; cy.volume_bounces=1;")
ch("-(0 if ON else","-({'foret':.75,'desert':.7,'cimetiere':.35,'temple':1.05,'lave':.1}[theme] if ON else")
if th=='lave': ch("'lave':6}","'lave':7}"); ch('T=TOUS[theme]\n','T=TOUS[theme]; T["seuil"]=-.06\n')
exec(compile(s,src,'exec'))
