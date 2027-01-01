"""Generate key poses for the entire crew via shared semantic part names."""
import bpy
from pathlib import Path
from mathutils import Matrix,Vector,Euler
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'art/equipage.blend'))
bpy.context.preferences.filepaths.save_version=0
s=bpy.context.scene
s.cycles.samples=18
s.render.resolution_x=s.render.resolution_y=144
s.camera.data.ortho_scale=3.85
crew=sorted([o for o in s.objects if o.type=='EMPTY'],key=lambda o:o.location.x)
# tilt head, turn, raise left/right paw, stride, eyes and mouth
poses=[
 ('Attente',0,0,.57,.57,0,1,1),
 ('Regard',0,.66,.48,.42,0,1,1),
 ('Course',-.16,.23,1.1,.24,1,1,1),
 ('Dispute',.05,.52,.06,1.81,0,.48,1.28),
 ('Surprise',-.18,0,1.8,1.8,0,1.28,1.34),
 ('Chute',-.1,0,2.4,2.4,.69,.36,1.38),
 ('Nage',-.13,0,1.51,.85,.77,1,.65),
 ('Trempé',.28,-.04,.21,.23,0,.58,.21),
 ('Victoire',-.2,0,2.03,2.18,0,.34,1.24),
 ('Défaite',.35,-.3,.28,.22,0,.11,.58),
 ('Salut',.01,.22,.52,2.2,0,1,1)
]
s.frame_start=1;s.frame_end=1+6*(len(poses)-1)
for k,(name,*_) in enumerate(poses):s.timeline_markers.new(name,frame=1+k*6)
for i,p in enumerate(crew):
 for o in p.children:
  base=o.matrix_local.copy()
  x,y,z=base.to_translation()
  side=-1 if x<0 else 1
  part=o.name.split('.')[0]
  for k,(_,tilt,turn,left,right,step,eye,mouth) in enumerate(poses):
   o.matrix_local=base
   if part=='Bras':
    a=left if side<0 else right
    o.rotation_euler.y=side*a
    o.location.x=side*(.74+.48*min(1,a))
    o.location.z=.86+max(0,a-.8)*.46
    o.location.y=-.2-step*side*.4
   elif part=='Pied':
    o.location.x+=side*step*.18
    o.location.y+=side*step*.49
    o.location.z+=.28*step if side==1 else 0
    o.rotation_euler.x=-side*step
   elif part not in ['Ventre','Plastron','Foulard','Noeud']:
    axis=Vector((0,0,1.76))
    o.matrix_local=Matrix.Translation(axis) @ Euler((tilt,0,turn)).to_matrix().to_4x4() @ Matrix.Translation(-axis) @ base
    if part in ['Pupille','Étincelle']:o.scale.z*=eye
    if part in ['Sourire','Langue']:o.scale.z*=mouth
    if part=='Bec' and z<1.88:o.location.z-=max(0,mouth-1)*.35
   for path in ('location','scale','rotation_euler'):
    o.keyframe_insert(data_path=path,frame=1+k*6)
s.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/poses.blend'))
for i,p in enumerate(crew):
 old=p.location.x;p.location.x=0
 for k in range(len(poses)):
  s.frame_set(1+k*6)
  s.render.filepath=str(ROOT/'art/frames'/('%02d_%d.png'%(k,i)))
  bpy.ops.render.render(write_still=True)
 p.location.x=old
