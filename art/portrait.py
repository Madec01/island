"""Second camera for the same model. Orthographic view adapted to a touchscreen."""
from pathlib import Path
import bpy
from math import acos,sin,cos
out=Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(out/'lagon.blend'))
s=bpy.context.scene
ang=acos(.89)
s.camera.data.ortho_scale=23.6
s.camera.rotation_euler=(ang,0,0)
s.camera.location=(0,-40*sin(ang),40*cos(ang)+.65)
s.cycles.samples=32
s.render.resolution_x=s.render.resolution_y=1024
s.render.image_settings.file_format='WEBP'
s.render.image_settings.quality=92
s.render.image_settings.color_mode='RGBA'
s.render.filepath=str(out/'portrait.webp')
bpy.ops.render.render(write_still=True)
