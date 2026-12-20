import bpy, sys
from pathlib import Path
path = Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(path))
bpy.context.view_layer.update()
points=[]
for o in bpy.context.scene.objects:
 if o.type == 'MESH':
  points.extend([o.matrix_world @ __import__('mathutils').Vector(c) for c in o.bound_box])
if points:
 xs=[p.x for p in points]; ys=[p.y for p in points]; zs=[p.z for p in points]
 print('BOUNDS',path.name, 'x',min(xs),max(xs),'y',min(ys),max(ys),'z',min(zs),max(zs),'dims',max(xs)-min(xs),max(ys)-min(ys),max(zs)-min(zs))
