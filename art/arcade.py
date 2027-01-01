"""Original arcade miniatures for the lagoon and cargo games. Blender 4.3."""
import os,sys,json
sys.path.insert(0,os.path.dirname(__file__))
from studio import *
cream='fff5ce'; red='fb382a'; ink='171632'; orange='ff9318'; purple='8844d7'; pink='fd6580'; yellow='ffda29'; sea='36dfce'; leaf='88d820'; wood='b56432'; dark='783024'; blue='1f8bc8'; green='00a384'; glass='5feefc'; lime='b4fa4e'; cocoa='8f412b'; bark='61341f'; steel='7e94aa'
names=[]; models=[]
def start(name):
 global before
 names.append(name)
 before=set(S.objects)
def finish():
 i=len(names)-1
 items=set(S.objects)-before
 parent=bpy.data.objects.new(names[i],None)
 S.collection.objects.link(parent)
 for ob in items:ob.parent=parent
 parent.location=((i%8-3.5)*5,0,(3.5-i//8)*5)
 models.append(parent)
def ball(x,y,z,r,c,t=(0,0,0)):
 return ell('Volume',(x,y,z),r if type(r)==tuple else (r,r,r),c,t,12)
def brick(x,y,z,r,c,t=(0,0,0)):
 return box('Bois',(x,y,z),r,c,t,.045)
def rod(a,b,r,c):
 return tube('Tube',a,b,r,c,9)
start('racer')
for z,w,h,c in [(-.17,.54,1.05,ink),(0,.64,1.19,red),(.12,.63,1.17,cream),(.20,.57,1.12,orange)]:
 ball(0,.1,z,(w,h,.22),c)
brick(0,-.96,.07,(.31,.24,.31),ink)
for d in (-1,1):
 rod((d*.2,-1.23,.05),(d*.2,-1.04,.05),.13,steel)
 ball(d*.56,-.39,.18,(.12,.8,.17),red)
ball(0,-.12,.4,(.46,.57,.23),ink)
ball(0,.1,.49,(.45,.38,.26),glass)
ball(0,-.41,.63,(.31,.28,.32),yellow)
brick(0,-.68,.64,(.26,.04,.055),cream)
finish()
start('mine')
ball(0,0,0,.68,ink)
ball(0,0,0,(.72,.72,.16),red)
for i in range(8):
 x,y=cos(i*pi/4),sin(i*pi/4)
 rod((x*.55,y*.55,0),(x*.95,y*.95,0),.11,ink)
 ball(x*.95,y*.95,0,.16,red)
rod((0,0,.53),(0,0,.82),.25,steel)
ball(0,0,.84,.21,red)
for d in (-1,1):
 ball(d*.24,-.56,.26,(.155,.10,.19),cream)
 ball(d*.21,-.65,.27,.078,ink)
finish()
start('star')
for i in range(5):
 a=i*tau/5
 rod((0,0,.03),(sin(a),-.4*cos(a),.92*cos(a)),(.51,.06),yellow)
ball(0,-.18,.12,(.5,.32,.49),yellow)
for d in (-1,1):ball(d*.18,-.49,.14,(.064,.06,.12),ink)
finish()
for color,name in [(orange,'mango'),(sea,'reef'),(pink,'berry')]:
 start(name)
 brick(0,0,0,(.96,.66,.45),dark)
 for i in [-1,0,1]:brick(i*.6,-.68,0,(.29,.04,.39),color)
 for d in (-1,1):
  brick(0,0,d*.42,(1,.72,.075),color)
  brick(.92*d,0,0,(.09,.73,.47),cream)
  brick(.61*d,0,0,(.046,.76,.51),wood)
 brick(0,-.76,0,(.34,.033,.22),cream)
 brick(0,-.80,0,(.13,.027,.13),color,(0,.785,0))
 finish()
start('islet')
ball(0,0,-.62,(1.55,1.1,.42),cream)
ball(0,0,-.44,(1.18,.78,.34),leaf)
rod((0,0,-.48),(.34,0,1.28),(.21,.105),wood)
for i in range(7):
 a=i*tau/7
 ball(.34+.6*cos(a),.6*sin(a),1.25,(.91,.29,.135),leaf if i%2 else green,(0,.22,a))
for d in (-1,1):ball(.32+d*.17,-.23,1,.18,dark)
finish()
start('hook')
brick(0,0,.29,(.87,.39,.2),ink)
for i in range(-2,3):brick(i*.32,-.4,.29,(.092,.035,.18),yellow,(0,.35,0))
for d in (-1,1):brick(.78*d,0,-.08,(.107,.3,.28),orange)
finish()
for i,ob in enumerate(models):ob.location=((i-3.5)*4,0,0)
camera(32,1.05,0,1536,192)
save('arcade')
S.render.image_settings.file_format='WEBP'
S.render.image_settings.quality=95
render('arcade.webp')
# Materials are written as per-vertex colors for a single draw per accessory.
for group in models:
 bpy.ops.object.select_all(action='DESELECT')
 for ob in group.children:ob.select_set(True)
 bpy.context.view_layer.objects.active=group.children[0]
 bpy.ops.object.convert(target='MESH')
 bpy.ops.object.join()
 ob=bpy.context.object
 S.cursor.location=group.location
 bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
 ob.parent=None
 ob.name='model_'+group.name
 ob.location=(0,0,0)
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 mesh=ob.data
 col=mesh.color_attributes.new(name='COLOR',type='BYTE_COLOR',domain='CORNER')
 for p in mesh.polygons:
  rgb=mesh.materials[p.material_index].diffuse_color
  for j in p.loop_indices:col.data[j].color=rgb
 mesh.materials.clear()
 ob.select_set(False)
 bpy.data.objects.remove(group,do_unlink=True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'arcade.glb'),export_format='GLB',export_materials='NONE',export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
