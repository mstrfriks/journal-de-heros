import bpy,sys
d,o=sys.argv[-2:]; bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.view_settings.view_transform='Standard'; s.render.image_settings.file_format='WEBP'; s.render.image_settings.color_mode='RGB'; s.render.image_settings.quality=78
for t in('foret','donjon','cimetiere','temple','tour'):
  for v in('region','chemin'):
      for e in('sombre','allume'): bpy.data.images.load(f'{d}/g_{t}_{v}_{e}.png').save_render(f'{o}/{t}-{v}-{e}.webp',scene=s)
