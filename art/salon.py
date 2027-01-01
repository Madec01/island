"""Objects for the sixteen campfire games. Blender 4.3."""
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
def disk(x,y,z,r,c,h=.13):
 tube('Jeton',(x,y,z),(x,y-h,z),r,c,20)
def page():
 brick(0,0,0,(1.18,.19,1.39),wood)
 brick(0,-.2,0,(1.03,.06,1.23),cream)
def begin(i):
 if i>1:finish()
 start('salonS%02d'%i)
begin(1)
# Radio microphone
rod((0,0,-1.47),(0,0,.26),(.27,.44),ink)
rod((0,0,-.44),(0,0,-.17),.47,yellow)
ball(0,0,.71,.83,steel)
for i in [-1,0,1]:rod((0,0,.64+i*.32),(0,0,.74+i*.32),.86-abs(i)*.055,ink)
begin(2)
page()
for i in range(10):
 a=tau*i/12-2.37
 ball(.5*cos(a),-.31,.4+.5*sin(a),.16,purple)
rod((0,-.31,-.42),(0,-.31,.04),.16,purple)
ball(0,-.31,-.84,.17,purple)
begin(3)
rod((.35,0,-.25),(1.3,0,-1.47),.21,wood)
disk(-.33,.15,.38,1.01,ink,.31)
disk(-.33,-.18,.38,.83,glass)
ball(-.62,-.34,.73,(.28,.06,.12),cream,(0,-.6,0))
begin(4)
rod((0,0,-1.4),(0,0,.71),.17,wood)
rod((-1.14,0,.71),(1.14,0,.71),.54,wood)
for d in [-1,1]:rod((d*.69,0,.71),(d*.91,0,.71),.58,yellow)
begin(5)
for d in [-1,1]:
 ball(d*.49,0,.32,(.88,.41,.76),red)
 ball(d*.57,-.41,.4,(.2,.08,.23),cream)
 rod((d*.19,0,-.33),(d*1.08,0,-1.2),(.18,.37),purple)
begin(6)
disk(0,.15,0,1.4,red,.3)
brick(0,-.21,0,(1.01,.12,.29),cream)
begin(7)
page()
for i in [-1,0,1]:brick(-.32,-.32,i*.47,(.45,.04,.055),blue)
rod((.16,-.5,-.83),(1.32,-.5,1.12),.18,yellow)
rod((.02,-.5,-1.09),(.16,-.5,-.83),(.01,.18),ink)
begin(8)
for d in [-1,1]:
 ball(.67*d,0,.11,(.91,.56,.81),sea if d==1 else pink)
 ball(.69*d,-.51,.19,.16,cream)
 rod((1.22*d,0,-1.1),(.67*d,0,0),(.01,.5),sea if d==1 else pink)
begin(9)
for i in [-1,0,1]:
 brick(i*.91,0,i*.3,(.42,.24,1.02),[sea,yellow,pink][i+1])
 for j in range(i+2):disk(i*.91,-.26,i*.3+(.5*i+.5-j)*.46,.155,ink)
begin(10)
rod((-.3,0,-.62),(-.3,0,1.47),.167,purple)
ball(-.71,0,-.72,(.75,.52,.52),purple,(0,-.36,0))
rod((-.32,0,1.25),(.96,0,.49),(.25,.136),purple)
ball(.96,0,.49,.21,pink)
begin(11)
for i in range(4):rod((0,0,-1.08+i*.39),(0,0,-.76+i*.39),1.04,orange if i%2 else yellow)
disk(0,-.48,.61,.92,orange)
disk(0,-.65,.61,.73,yellow)
brick(0,-.83,.61,(.14,.08,.45),orange)
begin(12)
rod((0,0,-.98),(0,0,.61),1.12,red)
for z in [-.96,.6]:rod((0,0,z),(0,0,z+.19),1.17,yellow)
for d in [-1,1]:
 rod((d*.24,-1,-.72),(d*.86,-.8,1.22),.087,wood)
 ball(d*.86,-.8,1.22,.216,cream)
begin(13)
brick(0,0,0,(1.48,.31,1),cream)
for d in [-1,1]:rod((0,-.34,-.21),(d*1.44,-.34,.95),.066,wood)
disk(0,-.42,-.19,.33,red)
begin(14)
rod((0,0,1.04),(0,0,1.49),.25,steel)
disk(0,.13,0,1.23,blue,.31)
disk(0,-.22,0,1.04,cream)
for i in range(12):ball(.89*cos(i*tau/12),-.39,.89*sin(i*tau/12),.063,ink)
rod((0,-.44,0),(.42,-.44,.65),.083,red)
ball(0,-.46,0,.166,red)
begin(15)
page()
for d in [-1,1]:
 disk(.41*d,-.38,.2,.39,ink)
 disk(.41*d,-.53,.2,.27,glass)
brick(0,-.44,-.58,(.33,.08,.11),pink)
begin(16)
brick(0,0,0,(1.11,1.11,1.11),red)
for x,z in [(-1,-1),(1,-1),(1,1),(-1,1),(0,0)]:disk(.61*x,-1.1,.61*z,.179,cream,.08)
for d in [-1,1]:ball(.55*d,.55*d,1.11,.185,cream)
finish()
for i,ob in enumerate(models):ob.location=((i%4-1.5)*4,0,(1.5-i//4)*4)
camera(16,pi/2,0,512,512)
save('salon')
S.render.image_settings.file_format='WEBP'
S.render.image_settings.quality=93
render('salon.webp')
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
bpy.ops.export_scene.gltf(filepath=str(OUT/'salon.glb'),export_format='GLB',export_materials='NONE',export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
