# Allège les images calculées : une grande (écrans très fins) et une de 1080 points pour les autres.
# blender -b -P convertir.py -- dossier_des_png dossier_img/quetes
import bpy,sys
d,o=sys.argv[-2:]; bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.view_settings.view_transform='Standard'; r=s.render.image_settings; r.file_format='WEBP'; r.color_mode='RGB'
for t in('foret','desert','cimetiere','temple','lave'):
    for e in('sombre','allume'):
        i=bpy.data.images.load(f'{d}/z_{t}_{e}.png'); r.quality=68; i.save_render(f'{o}/{t}-region-{e}-grand.webp',scene=s); i.scale(1080,1020); r.quality=74; i.save_render(f'{o}/{t}-region-{e}.webp',scene=s)
