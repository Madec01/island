"""Editable archipelago and animated harbour. Blender 4.3.2."""
import sys, os
sys.path.insert(0,os.path.dirname(__file__))
import studio
from studio import *
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'art/lagon.blend'))
studio.S=S=bpy.context.scene
studio.mats.clear()
red='fc422b'; cream='fff6cb'; ink='183658'; wood='954921'; yellow='ffb814'
# Reef at the north-eastern tip
x,y=9.35,5.75
for i in range(9):
 a=i*tau/9
 ell('Récif',(x+.74*cos(a),y+.65*sin(a),.04),(.58,.47,.42),['4b6076','826573','a39082'][i%3],(0,.15,a),8,False)
def ring(z,h,r,colour):
 tube('Phare',(x,y,z),(x,y,z+h),r,colour,16)
ring(0,.44,1,'636678')
for i in range(5):ring(.43+i*.48,.48,(.76-.065*i,.76-.065*(i+1)),cream if i%2==0 else red)
ring(2.82,.15,.71,ink)
ring(2.96,.14,.53,red)
ring(3.1,.56,.446,'fff562')
for i in range(6):
 a=tau*i/6
 tube('Balcon',(x+.51*cos(a),y+.51*sin(a),2.95),(x+.51*cos(a),y+.51*sin(a),3.7),.043,ink)
ring(3.65,.16,.68,ink)
ring(3.8,.46,(.69,.06),red)
ring(4.2,.23,.043,yellow)
for i in range(2):
 yy=y-.693+.134*i
 tube('Hublot',(x,yy,.81+i),(x,yy-.081,.81+i),.17,ink)
 tube('Hublot',(x,yy-.08,.81+i),(x,yy-.09,.81+i),.113,'60cbea')
parts={}
def build(name,position,fn):
 old=set(S.objects)
 fn()
 members=list(set(S.objects)-old)
 for o in members:o.location+=Vector(position)
 parts[name]=(members,position)
def skiff():
 for z,c in [(0,wood),(.12,red),(.24,cream)]:
  ell('Coque de course',(0,0,z),(.46,.93,.21),c,n=10)
 tube('Espar',(0,0,.32),(0,0,1.98),.047,wood)
 for d in (-1,1):
  for i in range(3):
   def stripe(h):
    return [(0,d*.05,h),(.14,d*(1.9-h)*.28,h),(0,d*(1.9-h)*.56,h)]
   mesh('Foc',stripe(.55+i*.43)+stripe(.55+(i+1)*.43),[(0,1,4,3),(1,2,5,4)],(red if d==1 else yellow) if i!=1 else cream)
def gull():
 ell('Corps',(0,0,0),(.14,.31,.14),cream,n=10)
 ell('Tête',(0,.22,.11),(.14,.14,.14),cream,n=10)
 tube('Bec',(0,.31,.11),(0,.51,.08),(.072,.01),yellow)
 for d in [-1,1]:
  ell('Œil',(d*.103,.294,.15),(.028,)*3,ink,n=8)
def wing():
 mesh('Plume',[(0,-.17,0),(.39,-.1,.17),(.41,.14,.14),(0,.13,0)],[(0,1,2,3)],cream)
 mesh('Bout',[(.39,-.1,.17),(.86,-.24,.03),(.41,.14,.14)],[(0,1,2)],ink)
build('Barque',(-10,-7,.16),skiff)
build('Goeland',(2,6,3),gull)
build('Aile',(2,6,3),wing)
others=[o for o in S.objects if o.type=='MESH' and not any(o in a for a,p in parts.values())]
for key,names in [('Palmiers',['Palme','Canopée','Liane','Bromélia']),('Tissu',['Voile','Fanion','Hamac']),('Cascade',['Rapide']),('Ile',[])]:
 selected=[o for o in others if not names or o.name.split('.')[0] in names]
 parts[key]=(selected,(0,0,0))
 others=list(set(others)-set(selected))
save('archipel')
for name,(objects,origin) in parts.items():
 bpy.ops.object.select_all(action='DESELECT')
 for ob in objects: ob.select_set(True)
 bpy.context.view_layer.objects.active=objects[0]
 bpy.ops.object.convert(target='MESH')
 bpy.ops.object.join()
 ob=bpy.context.object
 ob.name=name
 ob.location-=Vector(origin)
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 meshdata=ob.data
 col=meshdata.color_attributes.new(name='COLOR',type='BYTE_COLOR',domain='CORNER')
 for p in meshdata.polygons:
  rgb=meshdata.materials[p.material_index].diffuse_color
  for j in p.loop_indices:col.data[j].color=rgb
 meshdata.materials.clear()
for ob in list(S.objects):
 if ob.type!='MESH':bpy.data.objects.remove(ob,do_unlink=True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'archipel.glb'),export_format='GLB',export_materials='NONE',export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
