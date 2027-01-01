import os,sys
sys.path.insert(0,os.path.dirname(__file__))
from studio import *
camera(3.55,1.37,1.55,256,256)
D='16203a'; W='fff8dd'; K='19122b'; Y='ff9c14'; B='ff8784'; F='ffc987'
def toy(i):
 primary=['213462','7dce28','968180','aa5033',W,'ff9294','ffce18','5291dc'][i]
 light=[W,'dbfa7a',W,F,W,'ffbfad','fff395',W][i]
 foot=[Y,'57a12d',D,F,D,'a34055',Y,'4486c9'][i]
 arm=D if i in (2,4) else primary
 # torso, chest, sailor's scarf
 ell('Ventre',(0,0,.83),(.78,.68,.77),D if i==4 else primary)
 ell('Plastron',(0,-.17,.77),(.68,.58,.67),light)
 ell('Foulard',(0,0,1.24),(.89,.78,.26),'ff3925' if i!=5 else '0faac3')
 ell('Noeud',(-.57,-.55,1.12),(.18,.15,.4),'ff521b' if i!=5 else '0faac3',(0,.8,0))
 ell('Tête',(0,0,2.01),(1.21,.97,.99),primary,n=32)
 for j in (-1,1):
  ell('Pied',(j*.4,-.23,.25),(.36,.44,.22),foot)
  ell('Bras',(j*.81,0,.89),(.23,.29,.48),arm,(0,j*.57,0))
  if i in [2,3,4,5]:
   x,y,z={2:(.81,0,2.7),3:(1.07,0,2.1),4:(.87,0,2.66),5:(.82,0,2.64)}[i]
   ell('Oreille',(j*x,y,z),(.39,.25,.44),D if i==4 else primary,(0,j*.45,0))
   ell('Pavillon',(j*x,y-.1,z),(.28,.2,.29),D if i==4 else ('d94965' if i==5 else F))
  if i in [0,3]:
   ell('Masque',(j*.37,-.69,2.01),(.55,.34,.67),light,(0,j*.22,0))
  if i in [4,2]:
   ell('Masque',(j*.54,-.74,2.08),(.44,.27,.49 if i==4 else .3),D,(0,j*.45 if i==4 else j*.25,0))
  if i==1:
   ell('Arcade',(j*.59,-.34,2.69),(.46,.51,.51),primary)
   ell('Blanc',(j*.59,-.53,2.69),(.35,.38,.38),W)
  if i==2:
   tube('Oreille pointue',(j*.82,0,2.7),(j*1.12,.1,3.21),(.39,.04),D)
  if i==6:
   ell('Houppe',(j*.1,0,2.97),(.14,.16,.29),primary,(0,j*.52,0))
  if i==7 and j==1:
   tube('Aileron',(0,.16,2.7),(.24,.2,3.32),(.44,.03),primary)
  x=.59 if i==1 else (.54 if i in [2,4] else .46)
  y=-.88 if i in [1,5,6,7] else -1
  z=2.69 if i==1 else 2.17
  ell('Pupille',(j*x,y,z),(.15,.13,.2),K)
  ell('Étincelle',(j*x-.032,y-.114,z+.064),(.058,.04,.063),'ffffff',n=12)
  ell('Joue',(j*.78,-.75,1.82),(.16,.085,.092),B,(0,0,j*.39))
 if i in [6,0]:
  ell('Bec',(0,-1.04,1.91),(.44 if i==6 else .26,.33,.15),Y)
  ell('Bec',(0,-1.04,1.83),(.36 if i==6 else .2,.28,.13),'f45e12')
 else:
  if i in [2,3,4,7,1]:ell('Museau',(0,-.8,1.74),(.63 if i!=7 else .96,.32,.38),light)
  if i in [2,4]:ell('Truffe',(0,-1.13,1.92),(.21,.14,.12),K)
  if i==5:
   ell('Groin',(0,-.97,1.88),(.44,.25,.29),'ff637b')
   for j in (-1,1):ell('Narine',(j*.16,-1.21,1.91),(.066,.04,.104),'a4274c')
  else:
   ell('Sourire',(0,-1.11,1.74),(.23,.051,.133),K)
   ell('Langue',(0,-1.15,1.7),(.126,.032,.066),'ff5e65')
   if i==7 and j==1:
    for j in (-1,1):tube('Dent',(j*.13,-1.17,1.84),(j*.13,-1.17,1.75),(.055,.007),W)
for i,n in enumerate(['Pingouin','Grenouille','Raton','Singe','Panda','Cochon','Canard','Requin']):
 before=set(S.objects)
 toy(i)
 render(str(i)+'.png')
 parent=bpy.data.objects.new(n,None)
 S.collection.objects.link(parent)
 for o in set(S.objects)-before-{parent}:o.parent=parent
 parent.location.x=(i+1)*4
save('equipage')
glb('equipage')
