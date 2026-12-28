# Allège les images de l'Accueil : une large pour PC, une recadrée au centre pour téléphone.
# blender -b -P convertir_accueil.py -- dossier_des_png dossier_img/accueil
import bpy,sys,os
import numpy as np
d,o=sys.argv[-2:]; os.makedirs(o,exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.view_settings.view_transform='Standard'; r=s.render.image_settings; r.file_format='WEBP'; r.color_mode='RGB'
for t in('foret','desert','cimetiere','temple','lave'):
    i=bpy.data.images.load(f'{d}/g_{t}.png'); w,h=i.size; p=np.array(i.pixels[:],dtype=np.float32).reshape(h,w,4)
    r.quality=74; i.save_render(f'{o}/{t}.webp',scene=s)
    l=round(h*1.2); x=round(w*.53-l/2); c=bpy.data.images.new('c',l,h); c.pixels=p[:,x:x+l].ravel(); c.filepath_raw=f'{d}/c_{t}.png'; c.file_format='PNG'; c.save(); c=bpy.data.images.load(f'{d}/c_{t}.png'); c.scale(1080,900); r.quality=76; c.save_render(f'{o}/{t}-tel.webp',scene=s)
