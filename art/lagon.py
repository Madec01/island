"""Generate a playable miniature volcanic archipelago."""
import os,sys,json
sys.path.insert(0,os.path.dirname(__file__))
from studio import *
random.seed(411)
u=random.uniform; pick=random.choice
angle=acos(.62); w=int(os.getenv("WIDTH",1920));camera(26,angle,.65,w,w*9//16)
sand='ffc66a';cream='fff1bb';white='ffffee';wood='ae5424';bark='713524';gold='ffb909';green='76c617';red='ff3b22';blue='148aff'
def curve(pts,n=5):
 out=[]
 for i,b in enumerate(pts):
  a,c,d=pts[i-1],pts[(i+1)%len(pts)],pts[(i+2)%len(pts)]
  for j in range(n):
   t=j/n
   out.append(tuple(.5*(2*B+(C-A)*t+(2*A-5*B+4*C-D)*t*t+(3*B-A-3*C+D)*t**3) for A,B,C,D in zip(a,b,c,d)))
 return out
coast=curve([(-11,.4),(-10,-2),(-9,-5),(-7,-6.7),(-4,-7.2),(-2,-6.6),(1,-7),(3,-6),(5,-4),(7,-4.5),(9,-3.6),(10.7,-1),(10,1.3),(9.5,4),(7,5.6),(5,7.3),(1,7.6),(-2,7.9),(-5,7.1),(-7,5),(-10,4)])
def island(name,pts,levels,color):
 lathe(name,(0,0,0),[[(x*fx,y*fy+dy,z)for x,y in pts]for fx,fy,dy,z in levels],color)
island('Sable',coast,[(1.01,1.01,0,-.08),(1,1,0,.03),(.97,.97,0,.31),(.89,.88,0,.46)],sand)
island('Rive',coast,[(.88,.75,.66,.42),(.87,.75,.66,.59),(.84,.72,.68,.67)],'d3e42d')
island('Prairie',coast,[(.844,.72,.68,.66),(.81,.69,.7,.71)],'8fd41e')
def pebble(x,y,z,s,c='8b8476'):
 ell('Galet',(x,y,z),(s*u(.84,1.12),s,s*u(.6,1.2)),c,(0,u(-.6,.6),u(0,4)),8,False)
def path(points,c='ffda70',width=.35,z=.723):
 for i,((x,y),(a,b)) in enumerate(zip(points,points[1:])):
  d=hypot(a-x,b-y)
  for j in range(ceil(d*2.7)):
   k=j/(d*2.7)
   ell('Chemin',(x+(a-x)*k,y+(b-y)*k,z),(.47,width*u(.94,1.06),.033),c,(0,0,atan2(b-y,a-x)),n=10)
path([(-5,-3),(-3,-2),(-2,0),(-2.7,1.9),(-5,1.1),(-7,.3)])
path([(-1.3,-4),(-1,-2),(-2,0),(-1,.35),(.7,-.5),(2,-1),(5,-1),(7,-.55)])
path([(4,-1),(4.9,.7),(5.15,3.8)])
path([(4,-1),(5,-2),(6.5,-2.4)])
def palm(x,y,z,s=1,lean=.55):
 for i in range(6):
  p=(x+lean*(i/6)**2,y,z+i*.42*s)
  q=(x+lean*((i+1)/6)**2,y,z+(i+1)*.42*s)
  tube('Cocotier',p,q,((.24-i*.015)*s,(.18-i*.015)*s),'9b451e' if i%2 else 'b86a31',8)
 for i in range(10):
  a=i*2.4; l=s*u(1.3,1.7)
  v=[];f=[]
  for j in range(8):
   t=j/7; r=t*l
   breadth=sin(pi*t)**.62*l*.21
   for k in (-1,0,1):
    b=breadth*k*(.47 if (j==5 and k==1)or(j==4 and k==-1)else 1)
    v.append((q[0]+r*cos(a)-b*sin(a),q[1]+r*sin(a)+b*cos(a),q[2]+l*(t*(1.15 if i<5 else 1.49)-t*t*1.52)-.44*abs(b)))
   if j:
    for m in range(2):
     o=3*(j-1)+m; f.append((o,o+3,o+4,o+1))
  mesh('Palme',v,f,pick(['008847','029e46','2ab92c','67ce23','0eb745']))
 for i in [-1,0,1]:ell('Coco',(q[0]+i*.19*s,q[1]-.12*s,q[2]-.16*s),(.17*s,)*3,'763720',n=8)
def bush(x,y,z,s):
 for i in range(6):
  a=i*2.4; l=s*u(.5,1)
  ell('Bromélia',(x+cos(a)*s*.23,y+sin(a)*s*.23,z+l*.33),(l*.21,l*.13,l*.68),pick(['007351','079d47','27b933','91d628','cedc26']),(0,u(.36,1.16),a),8)
def flora(x,y,z,s):
 for i in range(6):
  a=i*1.047
  ell('Pétale',(x+cos(a)*s*.58,y+sin(a)*s*.58,z),(.59*s,.4*s,.3*s),'ff4555',(0,0,a),8)
 ell('Pollen',(x,y,z+.05),(.4*s,)*3,gold,n=8)
for x,y in coast[::4]:
 if y<-4 and x<1:continue
 for j in range(3):pebble(x+u(-.42,.42),y+u(-.42,.42),.05,u(.14,.55),pick(['7b6169','937577','745467']))
for x,y in [(x*.77,y*.6+.68)for x,y in coast[::4]]+[(-3,-.4),(-.7,1),(4.7,-1.7),(1,-2.6),(5.6,1.6)]:
 if -2<x<1 and y<-1:continue
 bush(x,y,.69,u(.62,1))
 if u(0,1)<.47:flora(x-.33,y-.35,1.06,.24)
for x,y,z,s,lean in [(-8,-3,.43,.98,-.6),(-4,-3.25,.62,.75,.44),(6.5,4,.65,1.06,.6),(9,2,.48,.86,.54),(5.8,-2.58,.5,.75,.57),(-6,4,.7,1.1,-.42),(-9,2,.46,1.27,-.78),(-.35,4.52,.71,.83,.5),(-3.64,-.42,.7,.62,-.3),(-2.37,-4.73,.46,.82,-.5)]:
 palm(x,y,z,s,lean)
# Jungle and toucan
for x,y,s in [(-7,2.4,1.3),(-8,1.48,.78),(-5.77,2.13,.91),(-7.3,4,.79)]:
 tube('Kapok',(x,y,.6),(x,y,.6+1.68*s),(.39*s,.27*s),bark)
 for j in range(7):
  a=j*2.4;h=u(.7,1.11)*s
  ell('Canopée',(x+.74*s*cos(a),y+.74*s*sin(a),.73+s*(1.8+j*.093)),(h,h,.91*h),pick(['03883f','00a939','039755','75ce18','50bd24']),n=10)
 for j in [-1,1]:
  tube('Liane',(x+.32*j*s,y-.7*s,.95+2*s),(x+.35*j*s,y-.72*s,1.22),.048,'007342',6)
ell('Toucan',(-6.3,.42,2.32),(.28,.28,.4),'16203a')
ell('Gorge',(-6.25,.27,2.36),(.21,.21,.25),white)
ell('Bec',(-5.9,.14,2.47),(.39,.17,.17),gold)
# Caldera
vx,vy=-2.56,4.44
rims=[u(.88,1.12) for _ in range(17)]
def crater(name,levels,col):
 lathe(name,(vx,vy,0),[[(cos(i*tau/17)*r*f,sin(i*tau/17)*r*f,h+.1*sin(i*34))for i,f in enumerate(rims)]for r,h in levels],col)
crater('Pentes',[(2.92,.68),(2.47,1.41),(1.78,2.07),(1.34,3.02),(1.17,3.79)],'58394a')
crater('Roche',[(1.29,3.07),(1.31,3.48),(1.32,3.86),(1.14,3.99)],'36243d')
crater('Lave',[(1.35,3.75),(1.18,4.02),(.99,4.1)],'ff380d')
crater('Braise',[(.92,4.09),(.85,4.13)],gold)
for i in range(12):
 a=i*tau/12
 px,py=vx+cos(a)*2.52,vy+sin(a)*2.52
 pebble(px,py,.82,u(.45,.84),'683d4e')
 if i%2:bush(px,py,1,.82)
 if i%3==0:continue
 prev=None
 for r,h in [(1.23,3.96),(1.38,3.62),(1.39,3.08),(1.9,2.06),(2.58,1.39)]:
  a+=u(-.14,.14)
  p=(vx+cos(a)*r,vy+sin(a)*r,h)
  if prev:
   tube('Coulée',prev,p,.121,'ff3b00',7)
   tube('Feu',(prev[0]+.03,prev[1]-.06,prev[2]+.07),(p[0]+.03,p[1]-.06,p[2]+.07),.064,gold,6)
  prev=p
# Cascade
for i in range(11):
 x=u(-.1,2.5); y=u(3.2,5)
 box('Basalte',(x,y,1.44),(.57,.61,u(.83,1.26)),'7e7174',(0,0,u(0,.35)),.14)
for i in range(6):
 x=.42+i*.19
 tube('Chute',(x,2.55,2.56),(x,2,1.04),.17,pick(['46dcff','d1fff5','16bdef']))
ell('Lac',(1.4,1.32,.746),(1.83,1.34,.09),'58ffe3')
ell('Lagon',(1.4,1.32,.76),(1.58,1.16,.11),'0bb7e9')
for i in range(15):ell('Écume',(u(.12,1.89),u(1.5,2.1),.93),(.27,.29,u(.2,.44)),white,n=8)
path([(1.9,1.2),(2.69,-1),(2.8,-2.6),(3.1,-3.5),(3.5,-4.75)],'19bade',.57,.79)
for i in range(8):
 box('Passerelle',(1.66+.295*i,-1,.86+.22*sin(pi*i/7)),(.135,.62,.079),wood)
# Temple
tx,ty=4.26,3.62
for j in range(4):
 box('Sanctuaire',(tx,ty,.87+.38*j),(1.82-.24*j,1.44-.22*j,.2),['916735','ffb739','c68030','f6b735'][j])
for i in (-1,1):
 box('Pilier',(tx+i*.84,ty,2.55),(.24,.35,.72),'965030')
 box('Linteau',(tx+i*.84,ty,3.23),(.36,.43,.16),gold)
 bush(tx+i*1.47,ty-.99,.73,.77)
for i in range(9):box('Escalier',(tx,ty-1.78+i*.165,.83+i*.15),(.56,.12,.095),'f6b73a')
for i in range(12):
 a=i*tau/12
 tube('Rayon',(tx+cos(a)*.58,ty,2.94+sin(a)*.58),(tx+cos(a),ty,2.94+sin(a)),(.16,.02),gold,5)
tube('Disque solaire',(tx,ty+.1,2.94),(tx,ty-.15,2.94),.67,'fa9217',24)
tube('Soleil',(tx,ty-.15,2.94),(tx,ty-.18,2.94),.54,'ffe01b',24)
for i in (-1,1):box('Œil',(tx+i*.22,ty-.2,2.95),(.08,.032,.17),bark)
# Cave and sapphire
gx,gy=7.65,.11
ell('Grotte',(gx,gy,1.22),(1.72,1.23,1.52),'473d66',n=12, smooth=False)
ell('Ombre',(gx,gy-.43,1.1),(1.21,.93,1.38),'160f32',n=12)
for i in range(7):
 a=i*pi/6
 box('Arche',(gx+1.43*cos(a),gy-1.11,1.06+1.44*sin(a)),(.51,.54,.42),pick(['816e81','69647c','837496']),(0,pi/2-a,0),.13)
for i in [-1,1]:
 for j in range(4):
  p=(gx+i*1.04+u(-.42,.42),gy-1.85+u(-.24,.24),.61)
  q=(p[0]+u(-.32,.32),p[1],u(1.11,1.64))
  tube('Cristal',p,q,(.19,.16),'008cff',5)
  tube('Éclat',q,(q[0]+.04,q[1],q[2]+.32),(.16,.01),'43f4ff',5)
# Camp
for i in range(10):
 x=-7.65+.35*i
 box('Hamac',(x,-3.0,.95+.033*(i-4.5)**2),(.19,.42,.056),red if i%2 else cream,(0,-.17*(i-4.5),0))
for i in range(7):
 a=i*tau/7
 pebble(-5+.54*cos(a),-4.4+.55*sin(a),.53,.22)
 tube('Feu',(-5+.25*cos(a),-4.4+.25*sin(a),.55),(-5,-4.4,1.38),(.21,.02),red if i%2 else gold)
for i in range(10):
 a=i*tau/10;b=(i+1)*tau/10
 tube('Canot',(-7+1.26*cos(a),-5.3+.66*sin(a),.45),(-7+1.26*cos(b),-5.3+.66*sin(b),.45),.23,gold if i%3 else red)
# parasol and jetty
tube('Pied',(0,-4.15,.42),(0,-4.15,2.38),.06,cream)
for i in range(12):
 a=i*tau/12;b=(i+1)*tau/12
 mesh('Parasol',[(r*cos(v),r*sin(v)-4.15,h)for r,h in [(0,2.41),(.84,2.22),(1.3,1.85),(1.28,1.67)]for v in [a,b]],[(0,2,3,1),(2,4,5,3),(4,6,7,5)],red if i%2 else white)
for i in range(7):box('Ponton',(1.45,-5.27-.47*i,.45),(.85,.21,.091),wood if i%2 else 'd8893f')
for x in [.68,2.23]:
 for y in [-5.48,-7.95]:tube('Pieu',(x,y,-.1),(x,y,.84),.108,bark)
# wreck
bx,by=8.33,-6.27
for i in range(4):
 w=1.5+i*.23
 lathe('Coque',(bx,by,.12+i*.26),[[(w*cos(j*tau/14),(.76+i*.12)*sin(j*tau/14),z+.34*cos(j*tau/14)**2)for j in range(14)]for z in [0,.24]],wood if i%2 else bark,(0,.24,.21))
for i in [-1,0,1]:
 tube('Hublot',(bx+i*.68,by-.9,.79),(bx+i*.68,by-1.23,.79),.19,gold)
 tube('Hublot',(bx+i*.68,by-1.23,.79),(bx+i*.68,by-1.26,.79),.13,'1f2039')
tube('Mât',(bx,by,.79),(bx-.86,by,4.41),(.15,.081),bark)
tube('Vergue',(bx-2.1,by,3.54),(bx+.93,by,3.87),.065,wood)
for j in range(8):
 x=bx-1.92+j*.32
 v=[(x+k*.32+i*.06,by-.36*sin(pi*i/6),3.57+j*.03-.27*i+(.26 if j==3 and k==0 and i==6 else 0))for i in range(7)for k in [0,1]]
 mesh('Voile',v,[(i,i+2,i+3,i+1)for i in range(0,12,2)],cream if j%2 else 'ff5835')
mesh('Fanion',[(bx-.86,by,4.4),(bx-.72,by,3.91),(bx+.28,by,4.16)],[(0,1,2)],red)
anchors=dict(volcan=(vx,vy,4.1),camp=(-5.8,-3.48,1),plage=(.1,-4.15,2.42),jungle=(-7.14,2.5,3.85),temple=(tx,ty,3.6),grotte=(gx,gy,2.88),epave=(bx,by,3.98),sable=(-10,-6,0),pirate=(10,5,0))
for key,(x,y,z) in anchors.items():
 for label,point in {'groupe':(x,y-1.75,.71),'arrivee':(x,y-2.11,.7),'camera':(x,y-7,7),'panneau':(x,y,z+.45),'effets':(x,y,z),'trajet':(x*.5,y*.5-2,.77)}.items():
  ob=bpy.data.objects.new(key+'_'+label,None); S.collection.objects.link(ob);ob.location=point
def proj(x,y,z):
 return [round(640+x*1280/26),round(360-(.62*y+(z-.65)*sin(angle))*1280/26)]
with open(ROOT/'art/anchors.json','w') as f:json.dump({'coast':[proj(x,y,0)for x,y in coast],'points':{k:proj(*p)for k,p in anchors.items()}},f)
for j in range(6):
 x=3.56+j*.061; y=-4.85-j*.139; z=.73-j*.121
 ell("Rapide",(x,y,z),(.47,.22,.123),"14bfec",n=10)
 for i in [-1,1]:pebble(x+.51*i,y,z-.09,.21)
save("lagon")
render('lagon.png')
if not os.getenv("SKIP"):
 # Batch renderable geometry into three sets by their wind displacement.
 bpy.ops.object.select_all(action='DESELECT')
 for group,names in [('Feuilles',['Palme','Canopée','Liane','Bromélia']),('Tissu',['Voile','Fanion','Hamac']),('Relief',[])]:
  members=[o for o in S.objects if o.type=='MESH' and o.name not in ('Feuilles','Tissu') and (not names or o.name.split('.')[0] in names)]
  for o in members:o.select_set(True)
  bpy.context.view_layer.objects.active=members[0]
  bpy.ops.object.convert(target='MESH')
  bpy.ops.object.join()
  bpy.context.object.name=group
  bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
  bpy.ops.object.select_all(action='DESELECT')
 glb('lagon')
 for ob in S.objects:
  if ob.type=='MESH':ob.data.materials.clear()
 bpy.ops.export_scene.gltf(filepath=str(OUT/'relief.glb'),export_format='GLB',export_normals=False,export_texcoords=False,export_materials='NONE',export_cameras=False,export_lights=False)
