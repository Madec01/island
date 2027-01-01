"""Atelier des défis collectifs. Blender 4.3, Z vertical, regard vers -Y."""
import sys,os
sys.path.insert(0,os.path.dirname(__file__))
from studio import *

ink='172142'; night='303a61'; red='fa4238'; gold='ffc02c'; lemon='ffea4b'
cream='fff7da'; pink='ff699d'; grape='7332bd'; lilac='ae62ff'
green='03915b'; leaf='94dc39'; sea='03cdc0'; sky='66ecff'; blue='007bcf'
rust='ac4822'; wood='dc7637'; sand='ffb95e'; bark='663131'; steel='7890b1'
models=[]
def start(name):
 global group,before
 group=bpy.data.objects.new('team'+name,None)
 S.collection.objects.link(group)
 models.append(group)
 before=set(S.objects)
def end():
 i=len(models)-1
 for ob in set(S.objects)-before:ob.parent=group
 group.location=((i%6-2.5)*4.4,0,(2-i//6)*4.4)
def b(x,y,z,r,c,t=(0,0,0)):
 return ell('Galbe',(x,y,z),r if type(r)==tuple else (r,r,r),c,t,12)
def slab(x,y,z,r,c,t=(0,0,0)):
 return box('Traverse',(x,y,z),r,c,t,.044)
def rod(a,d,r,c,n=10):
 return tube('Tige',a,d,r,c,n)
def disc(x,y,z,r,c,h=.10):
 return rod((x,y+h,z),(x,y-h,z),r,c,20)
def hoop(x,y,z,R,r,colors):
 for i in range(24):
  a=i*tau/24;d=a+tau/24
  rod((x+R*cos(a),y,z+R*sin(a)),(x+R*cos(d),y,z+R*sin(d)),r,colors[(i//3)%len(colors)],8)
def leaves(x,y,z,n=5):
 for i in range(n):
  a=tau*i/n
  b(x+.28*cos(a),y+.28*sin(a),z,(.48,.16,.10),leaf if i%2 else green,(0,-.32,a))
def skull(x,y,z):
 b(x,y,z,(.61,.19,.54),cream)
 slab(x,y,z-.46,(.35,.13,.19),cream)
 for d in [-1,1]:
  b(x+.235*d,y-.18,z,(.145,.055,.20),ink,(0,-.15*d,0))
  slab(x+.115*d,y-.14,z-.55,(.035,.02,.09),ink)
 b(x,y-.19,z-.27,.066,ink)

start('Canoe')
for y,r,c in [(.25,(1.68,.38,.67),bark),(.06,(1.70,.36,.64),gold),(-.13,(1.63,.32,.58),red),(-.21,(1.47,.33,.49),sand),(-.31,(1.34,.28,.40),bark)]:b(0,y,0,r,c)
for i in [-1,1]:
 slab(.57*i,-.57,0,(.16,.05,.42),wood)
 for z in [-.4,.4]:b(.57*i,-.63,z,.053,cream)
 b(1.43*i,-.28,0,(.105,.13,.35),cream)
end()
start('Rock')
for x,y,z,s,c in [(0,.08,.14,1.15,night),(-.9,-.2,-.52,.69,steel),(.92,-.26,-.48,.65,steel)]:
 o=b(x,y,z,(s,s*.74,s*1.12),c,(.17,.26,.25))
 for p in o.data.polygons:p.use_smooth=False
b(-.17,-.19,1.08,(.75,.43,.31),leaf)
leaves(-.32,-.27,1.28,4)
end()
start('Dish')
for y,c,r in [(.29,blue,1.56),(.15,cream,1.65),(.02,sea,1.49),(-.07,cream,1.39),(-.1,'ffd48b',1.23)]:
 disc(0,y,0,r,c)
for i in range(16):
 a=tau*i/16
 b(1.43*cos(a),-.19,1.43*sin(a),.046,blue)
end()
start('Carrot')
rod((.29,0,.72),(-.56,0,-1.61),(.71,.07),'ff7912',14)
b(.29,0,.72,(.71,.71,.3),'ff7912')
for i in [-1,0,1]:b(.34+i*.37,0,1.25,(.22,.18,.5),leaf if i else green,(0,i*.65,0))
for i in range(3):slab(.08-i*.13,-.63+i*.13,.4-i*.39,(.23-i*.035,.03,.044),rust,(0,.38,0))
end()
start('Mushroom')
b(0,0,-.49,(.69,.66,.96),cream)
b(0,0,.49,(1.45,1.22,1.07),red)
for x,y,z in [(0,-1.12,.81),(.91,-.93,.51),(-.91,-.93,.51),(.52,-.39,1.39),(-.52,-.39,1.39)]:b(x,y,z,.275,cream)
end()
start('Corn')
b(0,0,0,(.71,.62,1.54),gold)
for i in range(7):
 for j in range(4):
  a=(j-1.5)*.68
  b(.56*sin(a),-.5*cos(a),.4*(i-3),(.20,.22,.19),lemon if (i+j)%2 else gold)
for d in [-1,1]:b(.63*d,-.43,-.68,(.33,.3,1.05),green if d<0 else leaf,(0,d*.53,0))
end()
start('Tomato')
b(0,0,-.12,(1.5,1.26,1.32),red)
leaves(0,0,1.16,7)
rod((0,0,1.19),(.17,0,1.63),.1,green)
b(-.76,-.97,.46,(.24,.09,.31),cream,(0,.55,0))
end()
start('Avocado')
for y,c,f in [(0,green,1),(-.3,leaf,.89),(-.52,'ffe570',.77)]:
 b(0,y,-.48,(1.13*f,.57*f,1.11*f),c)
 b(0,y,.44,(.79*f,.54*f,1.15*f),c)
b(0,-.89,-.48,.655,rust)
b(-.24,-1.48,-.27,.107,sand)
end()
start('Cheese')
slab(0,0,-.16,(1.43,.61,.97),gold)
slab(0,0,.84,(1.46,.65,.12),lemon)
for x,z,r in [(-.92,.33,.27),(-.63,-.61,.32),(.07,.03,.21),(.76,-.46,.38),(.87,.42,.16)]:
 disc(x,-.63,z,r,wood,.045)
end()
start('Bomb')
b(-.06,0,-.16,1.39,ink)
b(-.61,-1.05,.43,(.38,.16,.22),steel,(0,-.5,0))
rod((.51,0,.75),(.83,0,1.25),.38,night)
rod((.8,0,1.23),(1.24,0,1.47),.11,sand)
rod((1.24,0,1.47),(1.49,0,1.22),.11,rust)
disc(-.05,-1.28,-.21,.91,red)
disc(-.05,-1.37,-.21,.78,ink)
end()
start('Banana')
for i in range(10):
 a=pi*(1.07+.086*i)
 b(1.41*cos(a),0,1.47*sin(a)+.54,(.35,.34,.44),gold,(0,-a,0))
 b(1.33*cos(a),-.12,1.32*sin(a)+.54,(.31,.28,.43),lemon,(0,-a,0))
rod((1.24,0,.13),(1.52,0,.88),(.32,.17),gold)
rod((1.51,0,.85),(1.56,0,1.09),.19,bark)
b(-1.47,0,.41,.20,bark)
end()
start('Target')
for i in range(5):disc(0,-i*.1,0,1.52-.32*i,red if i%2==0 else cream)
end()
start('Cargo')
slab(0,0,0,(1.28,.89,1.24),rust)
for d in [-1,1]:
 slab(d*1.15,0,0,(.15,1,1.30),sand)
 slab(0,0,d*1.14,(1.29,1,.16),sand)
 slab(0,-1.04,0,(.127,.068,1.39),gold,(0,d*.785,0))
 for k in [-1,1]:disc(d*1.12,-1,k*1.1,.104,ink,.05)
slab(0,-1.14,0,(.32,.072,.32),sea,(0,pi/4,0))
end()
start('Buoy')
hoop(0,0,0,1.15,.46,[red,cream])
end()
start('Kraken')
b(0,.1,0,(1.37,1.03,1.04),grape)
b(0,-.16,.16,(1.28,.99,1.01),lilac)
for d in [-1,1]:
 for i in range(3):b(d*(.38+.46*i),-.11,-.76,(.39,.52,.51),grape,(0,-d*.65,0))
 b(d*.52,-1.06,.28,(.36,.17,.33),gold)
 b(d*.52,-1.22,.27,(.126,.06,.24),ink)
 b(d*.48,-1.29,.39,.055,cream)
 slab(d*.57,-1.15,.57,(.48,.14,.085),ink,(0,-d*.39,0))
 b(d*.94,-.84,-.21,(.19,.083,.085),pink)
b(0,-1.07,-.35,(.23,.22,.24),pink)
disc(0,-1.29,-.35,.125,ink,.03)
end()
start('Temple')
slab(0,.16,-.2,(1.21,.49,1.03),ink)
for i in range(2):slab(0,0,-1.19+i*.25,(1.69-.14*i,.98-.17*i,.14),wood if not i else gold)
for d in [-1,1]:
 for i in range(4):slab(1.04*d,-.38,-.61+i*.35,(.32,.43,.159),sand if i%2 else gold)
 slab(.65*d,0,1.04,(.99,.8,.19),gold,(0,d*.41,0))
slab(0,0,.69,(1.57,.74,.15),rust)
disc(0,-.87,1,.41,sea)
slab(0,-1,1,(.19,.05,.19),cream,(0,pi/4,0))
end()
start('Bush')
for i in range(7):
 a=(i-3)*.43
 b(1.02*sin(a),.19*cos(i),1.11*cos(a)-.68,(.61,.58,.67),leaf if i%2 else green)
for i in range(5):
 x=(i-2)*.56
 b(x,-.49,-.35,(.51,.34,.47),green if i%2 else leaf)
 b(x,-.84,-.27,.103,gold)
end()
for name,col in [('Leak',blue),('Seal',bark)]:
 start(name)
 disc(0,0,0,1.61,ink)
 disc(0,-.1,0,1.55,sand)
 disc(0,-.2,0,1.17,col)
 for i in range(8):
  a=i*pi/4
  disc(1.35*cos(a),-.24,1.35*sin(a),.101,rust,.05)
 if name=='Leak':
  for i in [-1,0,1]:b(.44*i,-.34,-.89,(.26,.19,.42),sky)
 end()
start('Plank')
slab(0,0,0,(1.45,.44,1.19),bark)
slab(0,-.14,.14,(1.39,.46,1.06),wood)
for d in [-1,1]:
 slab(0,-.62,.39*d,(1.18,.042,.028),rust)
 disc(0,-.62,.76*d,.15,ink,.08)
end()
start('Rocket')
b(0,0,.13,(.71,.7,1.42),cream)
rod((0,0,.85),(0,0,1.71),(.65,.07),red,16)
for d in [-1,1]:
 b(d*.78,0,-.81,(.31,.36,.85),red,(0,-d*.43,0))
 b(d*.78,-.06,-.82,(.32,.37,.16),gold)
disc(0,-.63,.16,.49,ink)
disc(0,-.72,.16,.38,sky)
b(-.17,-.84,.3,.103,cream)
rod((0,0,-1.49),(0,0,-1.06),(.55,.44),night)
b(0,0,-1.5,(.38,.35,.23),gold)
end()
start('Lock')
hoop(0,.12,.53,.76,.20,[cream])
slab(0,0,-.49,(1.18,.61,.94),gold)
slab(0,-.6,-.49,(1.05,.08,.79),sand)
disc(0,-.78,-.27,.29,ink)
slab(0,-.78,-.66,(.13,.07,.32),ink)
end()
start('Flag')
rod((-1.31,0,-1.59),(-1.31,0,1.44),.115,sand)
b(-1.31,0,1.44,.21,gold)
for i in range(8):
 slab(-1.10+i*.36,.14*sin(i),.36+.11*sin(i),(.2,.14,1.04),ink)
skull(.16,-.34,.59)
for d in [-1,1]:slab(.16,-.42,-.26,(.83,.086,.06),cream,(0,d*.27,0))
end()

start('Shark')
b(.27,0,0,(1.32,.81,.79),blue)
b(.41,-.18,-.21,(1.14,.69,.55),cream)
for d in [-1,1]:
 b(-1.28,0,.27*d,(.2,.15,.61),blue,(0,-.59*d,0))
b(-.29,0,.79,(.27,.19,.58),blue,(0,-.51,0))
b(.83,-.7,.15,(.27,.13,.3),cream)
b(.91,-.83,.15,(.132,.075,.17),ink)
slab(.78,-.84,.39,(.31,.05,.05),ink,(0,.32,0))
b(.97,-.78,-.27,(.48,.085,.19),bark)
for i in range(3):
 x=.72+.23*i
 rod((x,-.88,-.17),(x,-.89,-.34),(.109,.005),cream)
b(-.18,-.79,-.18,(.55,.145,.18),blue,(0,-.52,0))
end()
start('Saucer')
b(0,0,.25,(.93,.86,.95),sky)
b(0,-.56,.35,(.58,.44,.57),leaf)
for d in [-1,1]:b(.24*d,-.99,.39,(.104,.06,.18),ink)
b(0,0,-.36,(1.70,1.46,.46),grape)
b(0,0,-.18,(1.64,1.46,.28),lilac)
for i in range(9):
 a=i*tau/9
 b(1.57*cos(a),1.37*sin(a),-.33,.15,gold if i%2 else sea)
b(0,0,-.72,(.73,.71,.28),sky)
end()
start('Gem')
for i in range(8):
 a=tau*i/8;d=tau*(i+1)/8
 u=(1.45*cos(a),1.45*sin(a),.47);v=(1.45*cos(d),1.45*sin(d),.47)
 mesh('Facette',[(0,0,-1.42),v,u],[(0,1,2)],[blue,sea,sky,blue][i%4])
 mesh('Couronne',[u,v,(v[0]*.63,v[1]*.63,1.12),(u[0]*.63,u[1]*.63,1.12)],[(0,1,2,3)],sky if i%2 else cream)
rod((0,0,1.07),(0,0,1.12),.91,sky,8)
end()
start('Mic')
rod((0,0,-1.49),(0,0,-.46),.12,gold)
rod((0,0,-1.53),(0,0,-1.37),.69,ink)
b(0,0,.47,(.74,.54,1.1),gold)
for i in range(4):slab(0,-.528,.13+i*.27,(.42,.05,.066),ink)
for d in [-1,1]:
 rod((d*.99,0,-.65),(d*.99,0,.47),.1,steel)
 rod((d*.99,0,-.65),(0,0,-.91),.11,steel)
 disc(d*.99,-.14,.32,.19,red)
end()
start('Loot')
b(0,0,-.35,(1.23,.84,1.08),sand)
b(0,0,.89,(.63,.49,.52),wood)
for d in [-1,1]:b(.39*d,0,1.08,(.34,.35,.54),sand,(0,.58*d,0))
b(0,0,.66,(.73,.72,.2),red)
disc(0,-.81,-.37,.63,wood)
disc(0,-.90,-.37,.53,lemon)
slab(0,-1.02,-.37,(.24,.043,.24),gold,(0,.785,0))
end()
camera(27,1.39,0,1620,1350)
save('team')
# Preserve editable pieces in the source. Bake one colored mesh per toy for WebGL.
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
 m=ob.data
 col=m.color_attributes.new(name='COLOR',type='BYTE_COLOR',domain='CORNER')
 for p in m.polygons:
  rgb=m.materials[p.material_index].diffuse_color
  for j in p.loop_indices:col.data[j].color=rgb
 m.materials.clear()
 ob.select_set(False)
 bpy.data.objects.remove(group,do_unlink=True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'team.glb'),export_format='GLB',export_materials='NONE',export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
