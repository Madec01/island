"""Blender 4.3. Original Exploration toys, shared GLB atlas and low-power bake."""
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
def eyes(h,y,w,size=.16):
 for d in (-1,1):
  ball(d*w,y,h,(size,size*.65,size*1.2),ink)
  ball(d*w-.03,y-size*.61,h+.035,size*.33,'ffffff')
def gem(x,y,z,c):
 rod((x,y,z-.43),(x,y,z+.08),(.03,.4),c)
 rod((x,y,z+.08),(x,y,z+.34),(.4,.24),c)
def fire(x,y,z):
 for i,c in enumerate([red,orange,yellow]):
  rod((x,y-.22*i,z),(x+.22*sin(i*7),y-.22*i,z+1.6-i*.36),(.74-i*.145,.03),c)
def bird(eagle=False):
 ball(0,0,-.4,(.92,.78,1.1),bark if eagle else blue)
 ball(0,-.12,.59,(1,.89,.92),cream if eagle else red)
 for d in (-1,1):
  ball(.49*d,-.76,.72,(.4,.29,.42),cream)
  ball(1*d,.18,-.35,(.33,.59,.89),dark if eagle else leaf,(0,-d*.4,0))
 eyes(.72,-1.01,.47)
 rod((0,-.79,.43),(0,-1.54,-.16),(.49,.04),orange)
def buddy(i):
 if i in [1,6]:bird(i==6);return
 cols=[wood,red,green,'cf7934','7fce26',red,cream,'72e512','42c1b6']
 c=cols[i];a=.47
 if i==2:
  ball(-.06,.12,-.23,(1.26,1.15,.81),'418c4c')
  for j in range(5):
   ball(cos(j*tau/5)*.83,.08+sin(j*tau/5)*.78,.1,(.49,.45,.45),green)
  ball(0,-.04,.32,(.64,.58,.34),leaf)
  ball(.04,-1.01,.04,(.7,.63,.59),leaf);eyes(.18,-1.55,.29)
  for d in (-1,1):ball(d*1.13,-.64,-.48,(.46,.77,.24),leaf,(0,0,.58*d))
  return
 if i==5:
  ball(0,0,-.15,(1.14,.87,.69),c)
  for d in (-1,1):
   rod((d*.83,0,0),(d*1.46,-.01,.4),.15,c)
   ball(d*1.43,-.24,.62,(.51,.41,.55),c)
   for j in range(3):rod((.84*d,0,-.31),((1.28+j*.19)*d,-.61+.52*j,-.91),(.14,.05),c)
   ball(.47*d,-.35,.48,.34,cream)
  eyes(.52,-.63,.47)
  return
 ball(0,0,-.59,(.77,.67,.81),c)
 ball(0,-.41,-.54,(.6,.38,.59),cream)
 ball(0,-.06,.5,(1.16,.89,.93),c)
 for d in [-1,1]:
  ball(d*.45,-.25,-1.17,(.32,.44,.25),c)
  if i==0:
   ball(d*1.05,0,.66,.46,c)
   ball(d*1.04,-.2,.66,.32,'f9a666')
   ball(d*.37,-.65,.54,(.55,.36,.62),cream)
  if i==3:ball(d*1.04,-.04,.47,(.38,.57,.84),bark,(0,-d*.25,0))
  if i in [4,7]:ball(d*.52,-.51,.99,.47,c)
  if i==8:
   rod((d*.61,0,1.05),(d*.94,.09,1.78),(.24,.03),yellow)
   mesh('Aile',[(d*.7,0,-.81),(d*1.71,.12,.38),(d*1.49,.17,-.8)],[(0,1,2)],orange)
 if i==7:
  for k in range(4):ball((k-2)*.35,0,1.21,(.21,.22,.38),orange)
 eyes(.91 if i in [4,7] else .6,-.98,a)
 ball(0,-.81,.15,(.62,.34,.31),cream)
 ball(0,-1.12,.26,(.21,.15,.12),ink)
def chest():
 brick(0,0,-.09,(1.28,.78,.83),dark)
 for z in [-.77,.13,.63]:brick(0,-.01,z,(1.31,.82,.1),orange)
 for d in [-1,1]:brick(.93*d,0,-.04,(.12,.87,.91),yellow)
 brick(0,-.87,.04,(.3,.11,.33),yellow)
 ball(0,-.97,.09,.14,ink)
def hull():
 for i in range(3):
  ball(0,0,-.88+i*.18,(1.5+i*.16,.72+i*.14,.34),[bark,wood,orange][i])
 for i in [-1,0,1]:ball(i*.74,-.87,-.76,.12,yellow)
def sail():
 rod((-.72,0,-.5),(-.72,0,1.67),.085,bark)
 for i in range(5):
  x=-.68+.33*i
  brick(x,.13*cos(i*1.3),.74,(.184,.078,.73),cream if i%2 else red)
def huts(i):
 for d in [-1,1]:rod((d*.93,-.1,-1.12),(d*.93,-.1,.65),.15,bark)
 if i==0:
  for j in range(7):brick((j-3)*.49,-.02,.37-.048*(3-j)**2,(.22,.76,.12),wood)
  return
 if i in [3,4]:
  for j in range(6):
   brick((j-2.5)*.48,-.05,-.44 if i==4 else -.79,(.21,.21,.65 if i==4 else .14),wood if j%2 else cocoa)
  if i==3:sail()
  else:brick(0,-.17,.07,(1.4,.19,.17),yellow)
  return
 if i==5:
  rock();gem(0,-1,.14,glass);return
 if i==6:
  for j in range(7):
   rod(((j-3)*.4,0,-.74),((j-3)*.4,0,.66),(.24,.02),steel)
  brick(0,-.01,-.83,(1.61,.69,.2),red)
  return
 if i==7:
  for j in range(4):rod(((j-1.5)*.66,0,-1.06),((j-1.5)*.66,0,.58),.24,cream)
  brick(0,0,-1.09,(1.45,.86,.19),yellow)
  rod((0,0,.57),(0,0,1.39),(1.78,.01),blue)
  ball(0,-1,.83,.41,yellow)
  return
 brick(0,0,-.6 if i==1 else .12,(.94,.79,.68 if i==1 else .38),wood)
 brick(0,-.81,-.65 if i==1 else .11,(.35,.055,.6 if i==1 else .22),ink)
 rod((0,0,0 if i==1 else .48),(0,0,1.3 if i==1 else 1.59),(1.6,.08),red if i==1 else leaf)
def rock():
 for i in range(7):
  a=pi*i/6
  brick(1.23*cos(a),0,-.84+1.58*sin(a),(.52,.54,.46),steel if i%2 else '535172',(0,pi/2-a,0))
 ball(0,.11,-.54,(1.14,.4,1.32),ink)
def saucer():
 ball(0,0,-.36,(1.77,1.16,.48),'5c4989')
 ball(0,0,-.17,(1.78,1.19,.26),steel)
 ball(0,0,.33,(1.04,.86,.91),glass)
 for j in range(7):ball(1.59*cos(j*pi/6),-1.14*sin(j*pi/6),-.25,.14,lime)
 eyes(.36,-.8,.43)
def shell():
 for j in range(-3,4):
  a=j*.38
  ball(sin(a)*.75,.08*abs(j),-.68+cos(a)*.87,(.42,.31,1.22),cream if j%2 else pink,(0,a,0))
 ball(0,-.35,-.76,.42,cream)
def tentacle():
 for i in range(18):
  a=i*.26
  x=.03+.93*sin(a-.92);z=-1.63+i*.197
  r=.55-.022*i
  ball(x,0,z,r,purple)
  if i%2:ball(x,-r,z,r*.42,pink)
def make(i):
 if i<9:buddy(i)
 elif i<17:huts(i-9)
 elif i==17:rock();gem(0,-1,-.46,'b4eaff')
 elif i==18:huts(1);ball(.89,-.8,.55,.53,orange)
 elif i==19:hull();sail()
 elif i==20:chest()
 elif i==21:
  brick(0,0,-.49,(1.18,.67,.74),steel);rod((0,0,0),(.53,0,1.56),.08,ink)
  ball(.56,0,1.53,.26,glass)
  for j in [-1,0,1]:brick(.65*j,-.71,-.38,(.21,.09,.31),glass)
 elif i==22:
  rock()
  for j in [-1,1]:rod((j*.99,-.63,-1.09),(j*.99,-.63,.49),.14,glass)
  fire(0,-.76,-.99)
 elif i==23:
  huts(1)
  for j in [-1,1]:ball(j*1.08,-.02,.39,(.4,.51,.33),purple)
 elif i==24:saucer()
 elif i==25:rock();gem(-.36,-.92,-.4,glass);gem(.29,-1,-.58,'a94aff')
 elif i==26:rock()
 elif i in [27,28]:
  hull();sail() if i==27 else None
  ball(-.83,-.02,.22,.68,ink if i==27 else steel)
  ball(-.83,-.46,.18,.45,cream)
  eyes(.21,-.83,.16,.081)
  if i==28:chest()
 elif i==29:
  ball(0,0,-.69,(1.18,.99,.68),ink)
  ball(0,0,-.29,(.98,.9,.25),lime)
  rod((0,0,0),(.38,.02,1.59),(1.4,.03),purple)
 elif i==30:
  buddy(2)
  for j in range(3):brick(0,0,.77+j*.29,(.84,.53,.13),[blue,red,yellow][j])
 elif i==31:saucer()
 elif i==32:
  ball(0,0,0,(1.57,.92,1.01),blue)
  ball(0,-.41,-.34,(1.24,.77,.59),cream)
  rod((0,0,.57),(.54,0,1.62),(.48,.04),blue)
  eyes(.19,-.91,.66,.2)
  ball(0,-1.1,-.24,(.55,.11,.26),ink)
  for d in [-1,1]:rod((.31*d,-1.18,-.12),(.31*d,-1.18,-.34),(.11,.002),cream)
 elif i==33:
  ball(0,0,.52,(1.25,.97,1.12),purple);eyes(.52,-.95,.45,.22)
  for j in [-2,-1,0,1,2]:
   for k in range(6):ball(j*.46+.18*sin(k*.9),-.41+.1*k,-.28-k*.18,.293-.012*k,purple)
 elif i==34:buddy(8)
 elif i==35:saucer()
 elif i==36:
  for j in [-1,1]:rod((-j*1.32,-.1,-1.01),(j*1.32,.11,-.62),.24,bark)
  fire(0,0,-.68)
 elif i==37:shell()
 elif i==38:tentacle()
 elif i==39:chest()
 elif i==40:
  ball(0,0,0,(1.22,1.1,1.43),cream)
  for d in [-1,1]:ball(.59*d,-.94,-.19,.38,red)
 elif i==41:gem(0,0,0,glass)
 elif i==42:
  rod((0,0,-1.4),(0,0,.54),.29,dark);fire(0,0,.14)
 elif i==43:
  ball(0,0,-.2,(1.31,.86,1.24),wood)
  for j in [-1,0,1]:rod((0,0,.62),(j*.77,0,1.27),(.18,.04),green)
 elif i==44:rod((0,.17,0),(0,-.17,0),1.39,yellow);rod((0,-.24,0),(0,-.31,0),.78,orange)
 elif i==45:
  hull();ball(0,0,.15,.74,cream);rod((0,0,.29),(0,0,1.13),(.91,.03),red)
 elif i==46:
  for d in [-1,1]:rod((d*1.24,0,-1.19),(d*1.24,0,1.18),.15,yellow)
  for j in range(6):brick((j-2.5)*.47,0,.57,(.25,.94,.13),cream if j%2 else red)
  brick(0,0,-.8,(1.4,.64,.33),wood)
 elif i==47:
  ball(0,0,-.3,1.09,ink);rod((0,0,.51),(.63,0,1.33),.12,orange);ball(.63,0,1.33,.31,red)
 elif i==48:
  # Rescue cabin, fairing, tail boom and the landing skids. Both rotors
  # are drawn separately around the projected hub positions every frame.
  ball(-.67,.03,.02,(1.05,.63,.62),orange)
  ball(-.7,0,-.21,(.94,.58,.43),red)
  ball(-1.19,-.21,.11,(.52,.5,.38),ink)
  ball(-1.23,-.31,.16,(.44,.43,.29),blue)
  ball(-1.32,-.74,.25,(.16,.032,.061),glass)
  brick(-.49,-.59,.015,(.32,.07,.42),ink)
  brick(-.49,-.68,.09,(.24,.022,.24),blue)
  for rx,rz in [(.15,.04),(.04,.15)]:brick(-.49,-.709,.09,(rx,.016,rz),cream)
  rod((-.16,0,-.07),(1.56,0,.19),(.32,.09),red)
  rod((1.42,0,.19),(1.64,0,.6),(.18,.12),red)
  ball(1.5,-.09,.24,.141,steel)
  for d in [-1,1]:
   for x in [-1,-.29]:rod((x,0,-.24),(x,.41*d,-.73),.046,ink)
   rod((-1.42,.41*d,-.73),(.15,.41*d,-.73),.052,ink)
  rod((-.61,0,.34),(-.61,0,.74),.068,steel)
  ball(-.61,0,.64,(.43,.27,.074),red)
 elif i==49:
  hull()
  ball(0,0,.07,(1.18,.49,.29),cream)
  ball(.34,0,.54,(.61,.48,.46),glass)
  brick(.28,0,.89,(.57,.46,.07),orange)
  brick(-1.32,0,-.03,(.31,.28,.38),ink)
 elif i==50:
  for j in range(-2,3):
   rod((-1.53,j*.49,.05),(1.52,j*.49,.05),.255,wood)
   for d in [-1,1]:rod((d*1.09,j*.49,.05),(d*1.22,j*.49,.05),.27,cream)
  rod((0,0,.05),(0,0,1.5),.1,bark);brick(.43,0,1.2,(.43,.05,.28),red)
 elif i==51:
  ball(0,0,0,(.69,.71,1.29),cream)
  rod((0,0,.81),(0,0,1.6),(.56,.05),red)
  ball(0,-.62,.23,.38,blue);ball(-.15,-.96,.34,.082,glass)
  for d in [-1,1]:rod((d*.81,0,-1.19),(d*.46,0,-.24),(.31,.18),red)
  rod((0,0,-.91),(0,0,-1.79),(.31,.02),orange)
 elif i==52:
  brick(0,0,0,(1.16,.93,1.16),dark)
  for j in [-1,1]:
   for d in [-1,1]:
    brick(0,d*.95,j*1.08,(1.26,.11,.13),wood)
    brick(j*1.08,d*.95,0,(.13,.11,.99),wood)
   brick(0,-1,0,(.14,.12,1.34),orange,(0,j*.79,0))
 elif i==53:
  rod((0,0,-.92),(0,0,.81),1.23,red)
  for z in [-.91,.84]:rod((0,0,z-.11),(0,0,z+.11),1.29,yellow)
  rod((0,0,.93),(0,0,.98),1.16,cream)
  for d in [-1,1]:rod((d*.45,-1.31,-.42),(d*1.29,-1.3,1.09),.09,wood);ball(d*1.29,-1.3,1.09,.19,cream)
 elif i==54:
  ball(0,0,0,1.31,'cfbbff');ball(-.31,-1.11,.51,.28,cream)
 elif i==55:
  ball(0,0,-.38,(1.1,.32,.83),dark)
  for j in [-1,0,1]:ball(j*.86,0,.91-j*j*.26,(.39,.28,.56),wood,(0,j*.45,0))
props=['A%02d'%j for j in range(1,10)]+['C%02d'%j for j in range(1,9)]+['L%02d'%j for j in range(1,11)]+['M%02d'%j for j in range(1,6)]+['B%02d'%j for j in range(1,5)]+['fire','shell','tentacle','chest','egg','gem','torch','coco','coin','canoe','market','bomb','heli','speedboat','raft','rocket','crate','drum','pearl','print']
for i,name in enumerate(props):
 start(name);make(i);finish()
camera(40,1.46,0,1024,896)
cam.location.z=2.5+40*cos(1.46)
S.world.node_tree.nodes.get('Background').inputs[1].default_value=1.45
save('exploration')
with open(ROOT/'art/props.json','w') as f:json.dump(props,f)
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
bpy.ops.export_scene.gltf(filepath=str(OUT/'exploration.glb'),export_format='GLB',export_materials='NONE',export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'art/exploration.blend'))
bpy.context.scene.render.image_settings.file_format='WEBP'
bpy.context.scene.render.image_settings.quality=94
bpy.context.scene.render.filepath=str(OUT/'props.webp')
bpy.ops.render.render(write_still=True)
