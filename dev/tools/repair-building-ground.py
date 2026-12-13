from PIL import Image
import numpy as np
from pathlib import Path
src=Path('assets/packs/village-final/buildings')
dst=src.parent/'buildings-grounded'
# Upper contour of the removable ground, in source-image percentages.
contours={
'house_grey':[(0,69),(14,72),(24,76),(40,80),(56,83),(71,77),(96,64),(100,64)],
'house_grey_lean_to':[(0,70),(15,74),(28,77),(45,80),(54,84),(72,77),(100,70)],
'house_red_banana':[(0,70),(18,75),(30,81),(45,82),(57,85),(65,90),(96,73),(100,70)],
'house_red_garden':[(0,70),(16,75),(31,80),(48,83),(58,82),(68,92),(100,75)],
'house_teal_flowers':[(0,79),(17,85),(35,82),(47,82),(61,88),(72,86),(100,73)],
'house_teal_garden':[(0,82),(19,87),(35,85),(51,86),(64,86),(78,80),(100,72)],
'carpenter_workshop':[(0,77),(24,80),(39,79),(57,80),(70,85),(82,81),(100,74)]}
# Foundation tops are light grey in the source, so explicitly exclude them.
feet={
 'house_grey':[(8,77),(57,91),(72,82),(88,74)],
 'house_grey_lean_to':[(10,77),(52,91),(64,84)],
 'house_red_banana':[(10,78),(48,91)],
 'house_red_garden':[(9,77),(47,90)],
 'house_teal_flowers':[(66,91),(79,83),(91,76)],
 'house_teal_garden':[(64,90),(79,84),(91,77)],
 'carpenter_workshop':[(74,94),(96,77)],
}
for n,edge in contours.items():
 im=Image.open(src/(n+'.png')).convert('RGBA'); a=np.asarray(im).copy()
 h,w=a.shape[:2]; yy,xx=np.ogrid[:h,:w]; yy=yy*100/h; xx=xx*100/w
 r,g,b=[a[:,:,i].astype(float) for i in range(3)]
 def smooth(v): return np.clip(v,0,1)
 # Neutral ground and its pale matte fringe. Warm timber and dark stone stay opaque.
 score=smooth((31-(r-g))/13)*smooth((g-103)/39)*smooth((b-76)/32)
 zone=yy>=np.interp(xx,*np.array(edge).T)
 mask=smooth((score-.20)/.51)*zone
 for fx,fy in feet[n]:
  protection=smooth(1.8-np.sqrt(((xx-fx)/2.2)**2+((yy-fy)/1.25)**2))
  mask*=1-protection
 a[:,:,3]=np.round(a[:,:,3]*(1-mask)).astype('uint8')
 Image.fromarray(a).save(dst/(n+'.png'), optimize=True)
