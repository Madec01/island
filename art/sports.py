"""Original toy equipment for the ten sports and rescue. Run blender -b -P art/sports.py."""
import os,sys,json
sys.path.insert(0,os.path.dirname(__file__))
from studio import *
cream='fff5ce'; red='fb382a'; ink='171632'; orange='ff9318'; purple='8844d7'; pink='fd6580'; yellow='ffda29'; sea='36dfce'; leaf='88d820'; wood='b56432'; dark='783024'; blue='1f8bc8'; green='00a384'; glass='5feefc'; lime='b4fa4e'; cocoa='8f412b'; bark='61341f'; steel='7e94aa'
names=[]; models=[]
def start(name):
 global before
 names.append("sport"+name)
 before=set(S.objects)
def finish():
 i=len(names)-1
 items=set(S.objects)-before
 parent=bpy.data.objects.new(names[i],None)
 S.collection.objects.link(parent)
 for ob in items:ob.parent=parent
 parent.location=((i%8-3.5)*5,0,(.5-i//8)*5)
 models.append(parent)
def ball(x,y,z,r,c,t=(0,0,0)):
 return ell('Volume',(x,y,z),r if type(r)==tuple else (r,r,r),c,t,12)
def brick(x,y,z,r,c,t=(0,0,0)):
 return box('Bois',(x,y,z),r,c,t,.045)
def rod(a,b,r,c):
 return tube('Tube',a,b,r,c,9)
D=(-1,1)
def eyes(w,y,z,r):
 for d in D:
  ball(w*d,y,z,r,cream)
  ball(w*d,y-.84*r,z,.53*r,ink)
  ball(w*d-.2*r,y-1.28*r,z+.2*r,.15*r,cream)
start('Basket')
for i in range(18):
 a=i*tau/18
 rod((1.17*cos(a),.73*sin(a),-.68),(1.47*cos(a),.98*sin(a),.52),(.22,.28),wood if i%2 else orange)
for z in (-.54,.02,.54):
 ball(0,0,z,(1.54+z*.31,1.03+.2*z,.21),yellow if z>0 else cocoa)
ball(0,0,.62,(1.42,.91,.18),bark)
for d in D:ball(.4*d,-1.16,.11,.12,cream)
finish()
start('Crab')
for d in D:
 for i in range(3):
  a=(d*(1+i*.21),0,-.6+i*.24)
  rod((d*.48,0,-.13),a,.11,orange)
  rod(a,(a[0]+d*.19,0,a[2]-.32),(.12,.05),red)
 rod((.63*d,.11,.04),(1.31*d,.12,.58),.19,red)
 ball(1.27*d,.08,.73,(.45,.33,.39),red)
 for j in D:ball((1.28+.24*j)*d,.05,1.02,(.173,.24,.31),red,(0,.28*j*d,0))
ball(0,0,-.19,(1.02,.8,.68),red)
ball(0,-.38,-.42,(.74,.51,.4),orange)
eyes(.37,-.57,.39,.35)
ball(0,-.9,-.18,(.2,.07,.12),ink)
finish()
for name,col,fin in [('Fish',blue,glass),('Tropical',orange,red)]:
 start(name)
 for d in D:
  ball(1.19,0,d*.35,(.33,.19,.59),fin,(0,.45*d,0))
  ball(-.02,0,d*.64,(.53,.18,.34),fin,(0,.31*d,0))
 ball(-.14,0,0,(1.25,.65,.85),col)
 for x in [-.26,.52]:ball(x,0,0,(.17,.67-.1*x,.87-.12*x),cream)
 ball(.28,-.58,-.13,(.43,.12,.22),fin,(0,.4,0))
 ball(-.86,-.51,.16,.29,cream)
 ball(-.9,-.73,.16,.17,ink)
 ball(-.94,-.88,.22,.055,cream)
 ball(-1.34,-.1,-.17,(.2,.26,.13),fin)
 finish()
start('Ice')
for r,z,c in [(1.56,-.18,blue),(1.64,.02,glass),(1.55,.27,cream),(1.36,.32,'a3edff')]:
 tube('Glace',(0,0,z-.16),(0,0,z+.03),r,c,24)
# Face the ice disc toward the overhead camera.
for ob in set(S.objects)-before:
 ob.location.y=-ob.location.z
 ob.location.z=0
 ob.rotation_euler.x=pi/2
finish()
start('Tiki')
brick(0,0,-.13,(1.02,.66,1.37),'356065')
for z in (-1.48,1.37):
 brick(0,0,z,(1.17,.77,.18),'8bb5ac')
 for i in range(-3,4):brick(i*.31,-.79,z,(.09,.06,.09),cream,(0,.785,0))
for d in D:
 brick(.49*d,-.71,.94,(.53,.22,.14),'85a39a',(0,-d*.19,0))
 ball(.48*d,-.69,.53,.25,ink)
 ball(.48*d,-.9,.53,.1,cream)
 brick(1*d,0,.23,(.22,.26,.42),'88aa99')
brick(0,-.84,.42,(.16,.24,.42),'769687')
brick(0,-.66,-.68,(.85,.07,.62),'1f394a')
finish()
start('Board')
ball(0,0,0,(1.7,.63,.31),red)
ball(0,-.27,.081,(1.66,.57,.3),orange)
for d in D:
 ball(.83*d,-.31,.08,(.17,.53,.29),cream)
finish()
for name,c,b in [('Bamboo',leaf,green),('GoldBamboo',yellow,orange)]:
 start(name)
 rod((-1.69,0,0),(1.69,0,0),.41,c)
 for x in [-1.54,-.58,.58,1.54]:
  rod((x-.08,0,0),(x+.08,0,0),.47,b)
  rod((x-.04,0,0),(x+.04,0,0),.48,c)
 rod((-1.64,-.36,.18),(1.64,-.36,.18),.035,cream)
 finish()
start('Volcano')
ball(0,0,-.65,(1.7,1.21,.29),leaf)
rod((0,0,-.59),(0,0,.8),(1.47,.45),'5d3745')
for i in range(9):
 a=i*tau/9
 def pt(r,h):return (r*cos(a),r*sin(a),h)
 rod(pt(1.27,-.54),pt(.32,.73),(.34,.13),'382744')
 rod(pt(1.05-.29*(i%3),-.04+.32*(i%3)),pt(.44,.77),(.03,.12),red)
ball(0,0,.76,(.59,.59,.14),orange)
ball(0,0,.83,(.44,.44,.12),yellow)
finish()
start('Beacon')
for i in range(4):
 z=-1.44+i*.53
 rod((0,0,z),(0,0,z+.53),(.68-.082*i,.598-.082*i),red if i%2 else cream)
for z,r,c in [(-1.57,.81,ink),(.56,.69,blue),(1.24,.63,ink)]:rod((0,0,z),(0,0,z+.15),r,c)
rod((0,0,.71),(0,0,1.24),.46,yellow)
rod((0,0,1.39),(0,0,1.72),(.66,.09),red)
ball(0,-.41,1,.235,cream)
brick(0,-.6,-1.13,(.21,.13,.29),ink)
finish()
start('Camera')
brick(0,0,0,(1.52,.57,.94),ink)
brick(0,-.03,.16,(1.59,.58,.69),sea)
brick(0,0,.89,(.68,.39,.3),ink)
brick(0,-.41,.97,(.43,.12,.18),cream)
rod((1,0,.73),(1,0,1.05),.24,red)
for i,(r,c) in enumerate([(.87,cream),(.74,ink),(.53,blue),(.36,ink)]):
 rod((0,-.61-.15*i,-.1),(0,-.79-.15*i,-.1),r,c)
ball(-.24,-1.27,.16,.11,cream)
finish()
start('Log')
a=Vector((-1,-.4,-.48));b=-a
rod(a,b,.67,cocoa)
for i in range(4):rod(a*1.001,a*(1.05+.05*i),.58-.13*i,orange if i%2 else cream)
rod((0,0,0),(-.34,0,.96),(.29,.19),wood)
ball(-.58,0,1.07,(.43,.13,.22),leaf,(0,.36,0))
finish()
start('Rock')
for x,y,z,r,c in [(0,0,0,1.32,'505065'),(.68,-.48,-.36,.81,'393950'),(-.39,-.46,.39,.86,steel)]:
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=r,location=(x,y,z))
 bpy.context.object.data.materials.append(mat(c))
finish()
start('Fire')
for y,c,r in [(0,red,1.08),(-.46,orange,.84),(-.89,yellow,.52)]:
 ball(0,y,-.34,r,c)
 for i in [-1,0,1]:
  rod((i*.49*r,y,-.29),((i*.65+.25)*r,y,r*(1.52-.54*abs(i))),(.51*r,.018),c)
finish()
camera(41,1.42,0,1920,540)
save('sports')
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
bpy.ops.export_scene.gltf(filepath=str(OUT/'sports.glb'),export_format='GLB',export_materials='NONE',export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
