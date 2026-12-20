"""Generate the distant Prism Run archipelago and arena inlays.

Run: blender -b -P blender/generate_environment.py
Optional preview: append -- --preview <absolute PNG path>
Coordinates below are glTF world coordinates (Y up). All meshes are baked into
material batches. No scenery extends into the playable X/Z ±22 area.
"""
import bpy
import math
import os
import random
import sys
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "models")
os.makedirs(OUT, exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
random.seed(2718)

def gltf(p):
    return (p[0], -p[2], p[1])

def material(name, color, metallic=0, rough=.55, glow=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    shader = m.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Emission Color"].default_value = (*color, 1)
    shader.inputs["Emission Strength"].default_value = glow
    return m

navy = material("Midnight enamel", (.025,.035,.105), .35)
indigo = material("Indigo ceramic", (.095,.085,.29), .2)
violet = material("Iris stone", (.26,.15,.48), .15)
slate = material("Deep basalt", (.055,.08,.19), .15)
teal = material("Lagoon enamel", (.018,.49,.48), .3)
mint = material("Seafoam light", (.12,.94,.76), .1, .3, .65)
gold = material("Amber brass", (.92,.49,.12), .55, .28)
coral = material("Coral ceramic", (.96,.21,.18), .15)
pink = material("Rose quartz", (.97,.32,.49), .15, .3, .12)
ice = material("Sky glass", (.34,.69,.92), .15, .36)
leaf = material("Jade foliage", (.025,.38,.27))
leaf2 = material("Lime foliage", (.23,.66,.35))
cloud = material("Pearl clouds", (.72,.79,1), 0, .8, .08)

# Reusable gently bevelled cube, sampled once and transformed into batches.
bpy.ops.mesh.primitive_cube_add(size=1)
template = bpy.context.object
mod = template.modifiers.new("Soft edges", "BEVEL")
mod.width = .035
mod.segments = 2
bpy.context.view_layer.objects.active = template
bpy.ops.object.modifier_apply(modifier=mod.name)
cube_vertices = [tuple(v.co) for v in template.data.vertices]
cube_faces = [tuple(p.vertices) for p in template.data.polygons]
bpy.data.objects.remove(template, do_unlink=True)

batches = {}
def mesh(vertices, faces, mat):
    verts, polys = batches.setdefault(mat.name, ([], []))
    offset = len(verts)
    verts.extend(gltf(v) for v in vertices)
    polys.extend(tuple(offset + i for i in f) for f in faces)

def cube(c, size, mat):
    mesh([(c[0]+v[0]*size[0],c[1]+v[1]*size[1],c[2]+v[2]*size[2])
          for v in cube_vertices], cube_faces, mat)

def flat_cube(c, size, mat):
    # Simple boxes keep the repeated flush inlays inexpensive to draw.
    vertices = [(c[0]+x*size[0]/2,c[1]+y*size[1]/2,c[2]+z*size[2]/2)
                for x,y,z in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),
                              (-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
    mesh(vertices, [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)], mat)

def beam(a, b, width, depth, mat):
    a, b = Vector(a), Vector(b)
    direction = (b-a).normalized()
    ref = Vector((0,0,1)) if abs(direction.z) < .9 else Vector((1,0,0))
    u = direction.cross(ref).normalized()
    v = direction.cross(u).normalized()
    c = (a+b)/2
    length = (b-a).length
    mesh([tuple(c + u*(p[0]*width) + direction*(p[1]*length) + v*(p[2]*depth))
          for p in cube_vertices], [tuple(reversed(f)) for f in cube_faces], mat)

def ring(cx, y, cz, radius, thickness, mat, n=32):
    for i in range(n):
        a, b = math.tau*i/n, math.tau*(i+1)/n
        beam((cx+radius*math.cos(a),y,cz+radius*math.sin(a)),
             (cx+radius*math.cos(b),y,cz+radius*math.sin(b)), thickness, thickness, mat)

def tier(cx, cz, levels, n, mats, angle=math.pi/8):
    # Each level is (height, radius). Cap top and bottom.
    points = [(cx+rad*math.cos(angle+math.tau*i/n), y, cz+rad*math.sin(angle+math.tau*i/n))
              for y, rad in levels for i in range(n)]
    for k in range(len(levels)-1):
        faces = [(k*n+i, k*n+(i+1)%n, (k+1)*n+(i+1)%n, (k+1)*n+i) for i in range(n)]
        mesh(points, [tuple(reversed(f)) for f in faces], mats[k % len(mats)])
    mesh(points, [tuple(range(n)), tuple(reversed(range((len(levels)-1)*n,len(levels)*n)))], mats[-1])

def gem(x, y, z, radius, height, mat):
    n = 5
    verts = [(x,y,z)]
    verts += [(x+radius*math.cos(math.tau*i/n),y+height*.48,z+radius*math.sin(math.tau*i/n)) for i in range(n)]
    verts += [(x+radius*.67*math.cos(math.tau*i/n),y+height*.75,z+radius*.67*math.sin(math.tau*i/n)) for i in range(n)]
    verts += [(x,y+height,z)]
    faces=[]
    for i in range(n):
        j=(i+1)%n
        faces += [(0,1+j,1+i),(1+i,1+j,1+n+j,1+n+i),(1+n+i,1+n+j,1+2*n)]
    mesh(verts, faces, mat)

def tree(x, y, z, s):
    tier(x,z,[(y,.15*s),(y+1.5*s,.1*s)],6,[gold])
    tier(x,z,[(y+.8*s,.8*s),(y+1.1*s,1.05*s),(y+2.25*s,.65*s),(y+2.8*s,.08*s)],
         7,[leaf,leaf2,leaf],.2)

def arch(cx, y, cz, s, accent):
    # Polygonal arch aligned to X, with a second illuminated inset.
    for i in range(10):
        a, b = math.pi*i/10, math.pi*(i+1)/10
        p = (cx+2.8*s*math.cos(a),y+2*s+3.1*s*math.sin(a),cz)
        q = (cx+2.8*s*math.cos(b),y+2*s+3.1*s*math.sin(b),cz)
        beam(p,q,.48*s,.75*s,indigo)
        beam((p[0],p[1],cz+.42*s),(q[0],q[1],cz+.42*s),.10*s,.11*s,accent)
    for side in (-1,1):
        cube((cx+side*2.8*s,y+s,cz),( .5*s,2*s,.75*s),indigo)
        cube((cx+side*2.8*s,y+.22*s,cz),(1*s,.44*s,1.2*s),gold)
    gem(cx,y+4.75*s,cz,.4*s,1.1*s,accent)

def island(cx, y, cz, radius, variant, foreground):
    r=radius
    tier(cx,cz,[(y-6,r*.18),(y-4.1,r*.48),(y-2,r*.81),(y-.7,r*.97),
                (y-.4,r*1.02),(y,r)],8,[slate,indigo,violet,gold,teal])
    ring(cx,y+.025,cz,r*.86,.06,mint,24)
    ring(cx,y+.035,cz,r*.69,.035,gold,24)
    for i in range(12):
        a=math.tau*i/12
        x,z=cx+math.cos(a)*r*.76,cz+math.sin(a)*r*.76
        cube((x,y+.08,z),(.23,.12,.23),gold)
    if not foreground:
        if variant % 3 == 0:
            tier(cx,cz,[(y,.34*r),(y+.35,.36*r),(y+.7,.3*r)],8,[navy,gold])
            arch(cx,y+.72,cz,min(1.05,r/7),mint)
        elif variant % 3 == 1:
            tier(cx,cz,[(y,.37*r),(y+.4,.38*r),(y+1,.28*r),(y+4,.16*r),
                        (y+4.3,.22*r),(y+4.6,.18*r)],8,[navy,gold,indigo,gold,teal])
            gem(cx,y+4.6,cz,.9,2.4,pink)
        else:
            tier(cx,cz,[(y,.28*r),(y+.35,.31*r),(y+.8,.22*r)],8,[navy,gold])
            gem(cx,y+.8,cz,1.15,4.7,mint)
            for dx in (-1,1):
                gem(cx+dx*1.25,y+.8,cz,.48,2.4,ice)
    for i in range(7 if not foreground else 5):
        a=math.tau*i/(7 if not foreground else 5)+.2
        x,z=cx+math.cos(a)*r*.53,cz+math.sin(a)*r*.53
        if i%2:
            tree(x,y+.05,z,.65+random.random()*.38)
        else:
            tier(x,z,[(y+.04,.46),(y+.22,.47)],8,[indigo])
            gem(x,y+.22,z,.23,.55+random.random()*.5,coral if i%3 else mint)
    # Small suspended fragments under the island.
    for i in range(3):
        a=math.tau*i/3+.4
        x,z=cx+math.cos(a)*r*.5,cz+math.sin(a)*r*.5
        gem(x,y-7.7-random.random(),z,.32,.85,violet)

def observatory(cx, y, cz):
    # A tall, recognizable landmark on the northern island.
    tier(cx,cz,[(y,.95),(y+.4,1.15),(y+.75,1.05)],8,[navy,gold])
    for dx in (-2.15,2.15):
        x=cx+dx
        tier(x,cz,[(y,.58),(y+.4,.64),(y+5.8,.34),(y+6.1,.56)],8,[gold,indigo,teal])
        for h in (1.1,2.5,4,5.4):
            tier(x,cz,[(y+h,.44),(y+h+.1,.44)],8,[mint])
        gem(x,y+6.1,cz,.48,2.2,pink)
    arch(cx,y+.35,cz,1.05,gold)
    gem(cx,y+1.1,cz,.72,5.8,mint)
    # Orbit bands around the central crystal.
    for h,rad in ((2.5,1.35),(4.1,1.03),(5.6,.7)):
        ring(cx,y+h,cz,rad,.07,gold,20)
    for dx in (-3.5,3.5):
        cube((cx+dx,y+.15,cz),(1,.3,1.3),indigo)
        gem(cx+dx,y+.3,cz,.32,1.5,ice)

# The low foreground islands leave the arena readable from the overview.
for i,(x,y,z,r,low) in enumerate([
    (-40,1,-29,8,False),(-47,-1,1,7,False),(-39,2,34,8,False),
    (0,3,-47,8,False),(35,1,-37,7,False),(47,-8,-2,7,True),
    (1,-9,48,8,True),(40,-10,39,7,True)]):
    island(x,y,z,r,i,low)
observatory(0,3.7,-47)

# Faraway mesas and flattened cloud banks give several depths to the skyline.
for i in range(18):
    a=math.tau*i/18
    x,z=78*math.cos(a),78*math.sin(a)
    y=-7+random.uniform(-4,4)
    r=random.uniform(3,6)
    tier(x,z,[(y-7,r*.2),(y-3,r*.72),(y,r),(y+.5,r*.88)],7,[slate,violet,ice])
    if i%2==0:
        gem(x,y+.5,z,.55,2.1,ice)
for i in range(14):
    a=math.tau*i/14
    x,z=68*math.cos(a),68*math.sin(a)
    y=12+random.uniform(-4,8)
    for j in range(3):
        tier(x+(j-1)*2.1,z,[(y-.3,1.6),(y,2.3),(y+.28,1.7)],7,[ice,cloud])

def export(name):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for matname,(verts,faces) in batches.items():
        data=bpy.data.meshes.new(matname)
        data.from_pydata(verts,[],faces)
        data.update()
        obj=bpy.data.objects.new(matname,data)
        bpy.context.collection.objects.link(obj)
        obj.data.materials.append(bpy.data.materials[matname])
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,name),export_format="GLB",
                             use_selection=True,export_yup=True)
    batches.clear()

export("environment-horizon.glb")

# Inlays lie flush on the floor; wall caps sit on the existing collision walls.
for side in (-1,1):
    for t in range(-20,21,2):
        flat_cube((t,.012,side*20.8),(1.2,.015,.065),mint)
        flat_cube((side*20.8,.012,t),(.065,.015,1.2),mint)
        flat_cube((t,2.42,side*22),(1.6,.06,.64),teal if t%4 else gold)
        flat_cube((side*22,2.42,t),(.64,.06,1.6),teal if t%4 else gold)
        flat_cube((t,1.25,side*21.68),(.07,1.35,.04),indigo)
        flat_cube((side*21.68,1.25,t),(.04,1.35,.07),indigo)
    flat_cube((0,.012,side*19.9),(39.8,.015,.035),gold)
    flat_cube((side*19.9,.012,0),(.035,.015,39.8),gold)
for x in (-19.6,19.6):
    for z in (-19.6,19.6):
        cube((x,.018,z),(.65,.02,.65),gold)
        cube((x,.032,z),(.33,.02,.33),teal)
export("environment-trim.glb")

if "--preview" in sys.argv:
    preview = sys.argv[sys.argv.index("--preview")+1]
    # Reimport the exports for an accurate GLB preview.
    for name in ("environment-horizon.glb","environment-trim.glb"):
        bpy.ops.import_scene.gltf(filepath=os.path.join(OUT,name))
    cube((0,-.55,0),(44,1,44),navy)
    verts,faces=batches[navy.name]
    data=bpy.data.meshes.new("Preview floor")
    data.from_pydata(verts,[],faces)
    data.update()
    floor=bpy.data.objects.new("Preview floor",data)
    bpy.context.collection.objects.link(floor)
    floor.data.materials.append(navy)
    bpy.ops.object.camera_add(location=gltf((32,32,40)))
    camera=bpy.context.object
    camera.rotation_euler=(Vector((0,0,0))-camera.location).to_track_quat("-Z","Y").to_euler()
    camera.data.type="ORTHO"
    camera.data.ortho_scale=112
    bpy.context.scene.camera=camera
    bpy.ops.object.light_add(type="AREA",location=gltf((2,34,10)))
    bpy.context.object.data.energy=9000
    bpy.context.object.data.shape="DISK"
    bpy.context.object.data.size=25
    bpy.context.object.rotation_euler=(Vector((0,0,0))-bpy.context.object.location).to_track_quat("-Z","Y").to_euler()
    scene=bpy.context.scene
    scene.render.engine="CYCLES"
    scene.cycles.samples=8
    scene.cycles.use_denoising=True
    scene.world.use_nodes=True
    background=scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value=(.32,.48,.8,1)
    background.inputs["Strength"].default_value=1.1
    bpy.ops.object.light_add(type="SUN",location=gltf((10,20,10)))
    bpy.context.object.data.energy=2.2
    bpy.context.object.rotation_euler=(.5,-.4,-.3)
    scene.render.resolution_x=1000
    scene.render.resolution_y=760
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"
    scene.render.filepath=preview
    bpy.ops.render.render(write_still=True)
