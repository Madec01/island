"""Small toy workshop. Coordinates in metres, Z up, camera from south."""
import bpy, os, random, math
from math import *
from mathutils import Vector, Euler
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public/art'
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.render.engine='CYCLES'
S.cycles.samples=int(os.getenv("SAMPLES",12))
S.cycles.use_denoising=False
S.cycles.max_bounces=3
S.cycles.diffuse_bounces=2
S.render.film_transparent=True
S.view_settings.view_transform='Standard'
S.render.image_settings.file_format='PNG'
S.render.image_settings.color_mode='RGBA'
S.render.resolution_percentage=100
bpy.context.preferences.filepaths.save_version=0
S.world=bpy.data.worlds.new("Ciel")
S.world.color=(0.54,0.65,0.87)
S.world.use_nodes=True
S.world.node_tree.nodes.get('Background').inputs[0].default_value=(.51,.64,.92,1)
def light(name,position,energy,tone,size):
 data=bpy.data.lights.new(name,'AREA')
 data.energy=energy
 data.size=size
 data.color=tone
 ob=bpy.data.objects.new(name,data)
 S.collection.objects.link(ob)
 ob.location=position
 ob.rotation_euler=Vector(position).to_track_quat('Z','Y').to_euler()
light("Soleil",(-9,-12,21),6100,(1,.86,.61),10)
light("Reflet",(4,12,10),2800,(1,.87,.61),8)
bpy.ops.object.camera_add()
cam=S.camera=bpy.context.object
cam.data.type="ORTHO"
def camera(width,angle,z,w,h):
 cam.data.ortho_scale=width
 cam.rotation_euler=(angle,0,0)
 cam.location=(0,-40*sin(angle),40*cos(angle)+z)
 S.render.resolution_x=w
 S.render.resolution_y=h
def render(file):
 S.render.filepath=str(OUT/file)
 bpy.ops.render.render(write_still=True)
mats={}
def mat(color):
 if color not in mats:
  m=mats[color]=bpy.data.materials.new(color)
  m.use_nodes=True
  rgb=tuple((int(color[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
  m.diffuse_color=rgb
  n=m.node_tree.nodes.get('Principled BSDF')
  n.inputs['Base Color'].default_value=rgb
  n.inputs['Specular IOR Level'].default_value=.21
  n.inputs['Roughness'].default_value=.72
 return mats[color]
def mesh(name,verts,faces,col,smooth=False):
 data=bpy.data.meshes.new(name)
 data.from_pydata(verts,[],faces)
 data.materials.append(mat(col))
 if smooth:
  for p in data.polygons:p.use_smooth=True
 o=bpy.data.objects.new(name,data)
 S.collection.objects.link(o)
 return o
def lathe(name,p,rings,col,rot=(0,0,0),smooth=False):
 n=len(rings[0])
 v=[v for r in rings for v in r]
 f=[tuple(reversed(range(n))),tuple(range(len(v)-n,len(v)))]
 for j in range(len(rings)-1):
  for i in range(n):
   a=j*n+i;b=j*n+(i+1)%n
   f.append((a,b,b+n,a+n))
 o=mesh(name,v,f,col,smooth)
 o.location=p
 o.rotation_euler=rot
 return o
def ell(name,p,r,col,rot=(0,0,0),n=20,smooth=True):
 x,y,z=r
 rings=[]
 for k in range(n//2+1):
  a=(k/(n//2)-.5)*(pi-.002)
  rings.append([(x*cos(a)*cos(t*tau/n),y*cos(a)*sin(t*tau/n),z*sin(a)) for t in range(n)])
 return lathe(name,p,rings,col,rot,smooth)
def box(name,p,r,col,rot=(0,0,0),bevel=.04):
 x,y,z=r
 o=lathe(name,p,[[(-x,-y,h),(x,-y,h),(x,y,h),(-x,y,h)]for h in (-z,z)],col,rot)
 if bevel:
  b=o.modifiers.new("Arrondi","BEVEL")
  b.width=bevel
  b.segments=2
 return o
def tube(name,p,q,r,col,n=10):
 v=Vector(q)-Vector(p); a,b=r if type(r)==tuple else (r,r)
 return lathe(name,p,[[(rad*cos(i*tau/n),rad*sin(i*tau/n),z)for i in range(n)]for rad,z in [(a,0),(b,v.length)]],col,v.to_track_quat('Z','Y').to_euler())
def save(name):
 bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art'/(name+'.blend')))
def glb(name):
 bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'.glb')),export_format='GLB',export_apply=True,export_cameras=False,export_lights=False)
