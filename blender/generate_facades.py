"""Generate shallow Prism Run side panels from the simulation's collision boxes.

Run: blender -b -P blender/generate_facades.py
Optional: -- --preview <absolute PNG path>
All coordinates are glTF Y-up. Panel layers sit 0.004–0.022 m outside
the source faces, below the top surfaces, and never form gameplay obstacles.
"""
import bpy
import os
import re
import math
import sys
from mathutils import Vector

ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,"public","models","environment-facades.glb")
with open(os.path.join(ROOT,"src","simulation.ts"),encoding="utf-8") as f:
    source=f.read()
number=r"[-+]?(?:\d*\.\d+|\d+\.?\d*)"
pattern=r"box\('([^']+)',\s*("+number+r"),\s*("+number+r"),\s*("+number+r"),\s*("+number+r"),\s*("+number+r"),\s*("+number+r")\s*\)"
boxes=[(m[0],*[float(v) for v in m[1:]]) for m in re.findall(pattern,source)]
if not any(b[0]=="terrace" for b in boxes):
    raise RuntimeError("Could not read arena boxes")

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
def color(hexcode):
    vals=[int(hexcode[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in vals)
def material(name,hexcode,metal=.25,glow=0):
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=(*color(hexcode),1)
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value=mat.diffuse_color
    shader.inputs["Metallic"].default_value=metal
    shader.inputs["Roughness"].default_value=.38
    shader.inputs["Emission Color"].default_value=mat.diffuse_color
    shader.inputs["Emission Strength"].default_value=glow
    return mat
frame=material("Midnight panel frame","202347")
rim=material("Indigo bevel","55558d")
petrol=material("Petrol ceramic","146a73")
inset=material("Recessed lagoon","174b63")
gold=material("Warm brass","e8ac56",.55)
light=material("Turquoise filament","42e3d1",.1,.65)
soft=material("Amber filament","ffbd66",.1,.38)
batches={}

def gltf(p):
    return (p[0],-p[2],p[1])

def polygon(points,mat,outward):
    # Keep the front face directed out of the source box.
    a,b,c=map(Vector,points[:3])
    if (b-a).cross(c-a).dot(Vector(outward))<0:
        points=list(reversed(points))
    verts,faces=batches.setdefault(mat.name,([],[]))
    start=len(verts)
    verts.extend(gltf(p) for p in points)
    faces.append(tuple(range(start,start+len(points))))

def chamfer(u,v,w,h,c):
    c=min(c,w/3,h/3)
    return [(u+c,v),(u+w-c,v),(u+w,v+c),(u+w,v+h-c),
            (u+w-c,v+h),(u+c,v+h),(u,v+h-c),(u,v+c)]

def decorate_face(cx,cy,cz,sx,sy,sz,axis,sign,wall=False):
    # u is horizontal along the face, v is height. inset layers use tiny offsets.
    if axis=="z":
        base=cz+sign*sz/2
        span=sx
        origin=cx
        normal=(0,0,sign)
        def place(u,v,depth): return (origin+u,v,base+sign*depth)
    else:
        base=cx+sign*sx/2
        span=sz
        origin=cz
        normal=(sign,0,0)
        def place(u,v,depth): return (base+sign*depth,v,origin+u)
    def poly(uv,depth,mat):
        polygon([place(u,v,depth) for u,v in uv],mat,normal)
    bottom=cy-sy/2
    top=cy+sy/2
    # The upper cap is already present in the renderer.
    low=bottom+(.10 if wall else .07)
    high=top-(.25 if wall else .29)
    if high-low<.2 or span<.3: return
    count=max(1,round(span/(2.35 if wall else 1.65)))
    width=(span-.12)/count
    height=high-low
    for i in range(count):
        left=-span/2+.06+i*width+.025
        w=width-.05
        if w<.12: continue
        # A dark polygon, bevel rim, and recessed ceramic centre.
        poly(chamfer(left,low,w,height,.11),.004,frame)
        m=min(.035,height*.1,w*.08)
        poly(chamfer(left+m,low+m,w-2*m,height-2*m,.095),.008,rim)
        m2=m*2.15
        if height>2*m2 and w>2*m2:
            poly(chamfer(left+m2,low+m2,w-2*m2,height-2*m2,.08),.012,petrol if i%3==0 else inset)
        # Horizontal filament and short amber terminals.
        yy=low+height*.19
        poly(chamfer(left+w*.12,yy,w*.76,min(.025,height*.07),.01),.017,light)
        if height>.4:
            yy=low+height*.79
            poly(chamfer(left+w*.16,yy,w*.24,.025,.01),.018,gold)
            # Angular engraved lozenge with a luminous core.
            x=left+w*.67
            y=low+height*.52
            rx=min(w*.15,height*.17)
            ry=rx*.7
            poly([(x-rx,y),(x,y-ry),(x+rx,y),(x,y+ry)],.018,gold)
            poly([(x-rx*.63,y),(x,y-ry*.63),(x+rx*.63,y),(x,y+ry*.63)],.022,light if i%2 else soft)
        if wall and height>1:
            # Three diagonal ceramic ribs, contained in the panel.
            for j in range(3):
                x=left+w*(.15+j*.09)
                y=low+height*.34
                poly([(x,y),(x+w*.035,y),(x+w*.1,y+height*.22),(x+w*.065,y+height*.22)],.018,rim)

for name,x,y,z,sx,sy,sz in boxes:
    if name=="floor": continue
    if "wall" in name:
        # Only the inward facing side of each perimeter wall.
        if "north" in name: decorate_face(x,y,z,sx,sy,sz,"z",1,True)
        elif "south" in name: decorate_face(x,y,z,sx,sy,sz,"z",-1,True)
        elif "west" in name: decorate_face(x,y,z,sx,sy,sz,"x",1,True)
        elif "east" in name: decorate_face(x,y,z,sx,sy,sz,"x",-1,True)
    else:
        for axis in ("x","z"):
            for sign in (-1,1):
                decorate_face(x,y,z,sx,sy,sz,axis,sign)

for matname,(verts,faces) in batches.items():
    data=bpy.data.meshes.new(matname)
    data.from_pydata(verts,[],faces)
    data.update()
    obj=bpy.data.objects.new(matname,data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(bpy.data.materials[matname])
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=OUT,export_format="GLB",use_selection=True,export_yup=True)

if "--preview" in sys.argv:
    preview=sys.argv[sys.argv.index("--preview")+1]
    base=material("Preview arena base","55518b")
    for name,x,y,z,sx,sy,sz in boxes:
        bpy.ops.mesh.primitive_cube_add(size=1,location=gltf((x,y,z)))
        obj=bpy.context.object
        obj.scale=(sx,sz,sy)
        obj.data.materials.append(base)
    bpy.ops.object.camera_add(location=gltf((32,32,40)))
    camera=bpy.context.object
    camera.rotation_euler=(Vector((0,0,0))-camera.location).to_track_quat("-Z","Y").to_euler()
    camera.data.type="ORTHO"
    camera.data.ortho_scale=61
    scene=bpy.context.scene
    scene.camera=camera
    bpy.ops.object.light_add(type="SUN")
    bpy.context.object.rotation_euler=(.45,-.55,-.4)
    bpy.context.object.data.energy=3
    scene.world.use_nodes=True
    scene.world.node_tree.nodes.get("Background").inputs["Color"].default_value=(.35,.48,.8,1)
    scene.world.node_tree.nodes.get("Background").inputs["Strength"].default_value=.75
    scene.render.engine="CYCLES"
    scene.cycles.samples=6
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1000
    scene.render.resolution_y=760
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"
    scene.render.filepath=preview
    bpy.ops.render.render(write_still=True)
