"""Generate stylized, low-poly arena props. Run with Blender in background."""
import bpy
import math
import sys
from mathutils import Vector
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "public" / "models"
OUT.mkdir(parents=True, exist_ok=True)

def reset():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)

def material(name, color, metallic=0.0, roughness=0.45, glow=0.0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Metallic"].default_value = metallic
    p.inputs["Roughness"].default_value = roughness
    p.inputs["Emission Color"].default_value = (*color, 1)
    p.inputs["Emission Strength"].default_value = glow
    return m

def palette():
    global navy, blue, teal, mint, coral, gold, white, dark, pink
    navy = material("Midnight enamel", (0.025,0.055,0.13), .18)
    blue = material("Cobalt enamel", (0.045,0.18,0.65), .18)
    teal = material("Electric turquoise", (0.015,0.65,0.68), .18, .3, .18)
    mint = material("Mint light", (0.22,0.92,0.66), .05, .3, 1.2)
    coral = material("Coral enamel", (0.95,0.15,0.10), .12)
    gold = material("Warm amber", (1.0,0.57,0.06), .32, .3, .1)
    white = material("Porcelain", (0.80,0.89,0.94), .08)
    dark = material("Visor glass", (0.015,0.035,0.075), .45, .16)
    pink = material("Magenta light", (0.83,0.06,0.38), .1, .3, .6)

def finish(obj, name, mat, bevel=0):
    obj.name = name
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new("Machined soft edges", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod = obj.modifiers.new("Weighted corner normals", "WEIGHTED_NORMAL")
        mod.keep_sharp = True
    return obj

def cube(name, loc, size, mat, bevel=.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.object
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, name, mat, bevel)

def cylinder(name, loc, radius, depth, mat, vertices=12, bevel=.025):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc)
    return finish(bpy.context.object, name, mat, bevel)

def ring(name, loc, radius, tube, mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=tube, major_segments=32, minor_segments=6, location=loc)
    return finish(bpy.context.object, name, mat)

def export(name):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=str(OUT / (name + ".glb")), export_format="GLB",
        export_apply=True, export_yup=True, export_materials="EXPORT")

def avatar():
    # Blender +Y becomes glTF -Z. Feet rest on z=0.
    for x in (-.20,.20):
        cube("Boot", (x,.09,.13), (.27,.52,.26), navy, .07)
        cube("Sole", (x,.10,.045), (.29,.54,.09), teal, .03)
        cube("Leg", (x,0,.47), (.24,.28,.48), blue, .055)
    cube("Torso", (0,0,.91), (.70,.39,.62), coral, .12)
    cube("Chest panel", (0,.205,.99), (.40,.055,.32), gold, .04)
    cube("Backpack", (0,-.28,.94), (.48,.25,.48), blue, .07)
    cube("Backpack light", (0,-.413,.96), (.25,.025,.13), mint, .02)
    for x in (-.47,.47):
        cube("Arm", (x,0,.95), (.22,.30,.48), white, .07)
        cube("Glove", (x,.01,.68), (.23,.29,.21), navy, .07)
    cube("Collar", (0,0,1.22), (.50,.39,.14), teal, .045)
    cube("Helmet", (0,0,1.52), (.70,.57,.53), white, .14)
    cube("Visor", (0,.278,1.54), (.57,.13,.28), dark, .075)
    for x in (-.16,.16):
        cube("Visor light", (x,.351,1.55), (.105,.025,.11), mint, .025)
    cube("Helmet crest", (0,-.015,1.79), (.14,.40,.08), gold, .03)
    export("avatar")

def crystal():
    # Faceted double pyramid, centered at origin and rising from y=0 in glTF.
    cylinder("Pedestal", (0,0,.07), .34, .14, navy)
    ring("Light rim", (0,0,.15), .26, .035, gold)
    verts=[(0,0,.15)]
    for z,rad in ((.42,.25),(.78,.20)):
        for i in range(6):
            a=math.tau*i/6
            verts.append((rad*math.cos(a),rad*math.sin(a),z))
    verts.append((0,0,1.13))
    faces=[]
    for i in range(6):
        j=(i+1)%6
        faces.extend([(0,1+j,1+i),(1+i,1+j,7+j,7+i),(7+i,7+j,13)])
    mesh=bpy.data.meshes.new("Crystal facets")
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    obj=bpy.data.objects.new("Crystal",mesh)
    bpy.context.collection.objects.link(obj)
    for mat in (teal,mint,pink):
        obj.data.materials.append(mat)
    for i,p in enumerate(mesh.polygons):
        p.material_index=(i//3)%3 if i%3==2 else (i//3)%2
    export("crystal")

def pillar():
    cylinder("Foundation", (0,0,.12), .72, .24, navy, 8)
    cylinder("Foot ring", (0,0,.28), .60, .12, gold, 8)
    cylinder("Column", (0,0,1.42), .45, 2.2, blue, 8)
    for i in range(8):
        a=math.tau*(i+.5)/8
        obj=cube("Inset luminous stripe", (.425*math.cos(a),.425*math.sin(a),1.43), (.045,.10,1.65), teal, .02)
        obj.rotation_euler.z=a
    cylinder("Capital", (0,0,2.58), .57, .19, navy, 8)
    cylinder("Cap", (0,0,2.70), .58, .09, gold, 8)
    export("pillar")

def arch():
    # Opening width 3, height 2.4; outside width 4, total height 3.2.
    for x in (-1.75,1.75):
        cube("Foot", (x,0,.13), (.77,.82,.26), navy)
        cube("Upright", (x,0,1.26), (.46,.56,2.3), blue)
        cube("Glow inlay", (x,-.29,1.25), (.14,.035,1.93), mint, .015)
    for i in range(13):
        a=math.pi*i/12
        x=1.75*math.cos(a)
        z=2.1+.92*math.sin(a)
        obj=cube("Arch segment", (x,0,z), (.48,.58,.38), coral if i%2 else blue, .055)
        obj.rotation_euler.y=math.atan2(-.92*math.cos(a), -1.75*math.sin(a))
    cube("Crown light", (0,0,3.18), (.34,.64,.19), gold)
    export("arch")

def platform():
    cube("Base", (0,0,.08), (3,3,.32), navy, .12)
    cube("Rim", (0,0,.25), (2.96,2.96,.14), teal, .07)
    cube("Deck", (0,0,.36), (2.78,2.78,.13), blue, .07)
    for x in (-1.15,1.15):
        for y in (-1.15,1.15):
            cylinder("Inset bolt", (x,y,.435), .075,.035,gold,8,.01)
    for i in range(-2,3):
        cube("Deck stripe", (i*.4,0,.43), (.06,2.0,.015), teal, .01)
    export("platform")

def beacon():
    # Central landmark. Blender Z maps to glTF Y. Bottom at zero.
    cylinder("Beacon foundation", (0,0,.14), 1.18, .28, navy, 16, .055)
    cylinder("Foundation trim", (0,0,.31), 1.09, .12, gold, 16)
    cylinder("Emitter housing", (0,0,.49), .87, .27, blue, 12)
    ring("Emitter light", (0,0,.64), .72, .065, teal)
    cylinder("Emitter lens", (0,0,.65), .50, .09, mint, 12)
    for i in range(12):
        a=math.tau*i/12
        x,y=1.00*math.cos(a),1.00*math.sin(a)
        obj=cube("Foundation inset", (x,y,.42), (.15,.19,.12), teal if i%2 else coral, .025)
        obj.rotation_euler.z=a

    # Three alternating facet materials create a luminous, asymmetric prism.
    prism_a=material("Prism turquoise", (.015,.58,.72), .25, .20, 1.3)
    prism_b=material("Prism ice", (.27,.90,.86), .16, .24, 1.8)
    prism_c=material("Prism violet", (.31,.12,.87), .22, .22, 1.1)
    verts=[(0,0,.91)]
    for z,rad,phase in ((1.65,.48,0),(3.33,.60,0),(4.13,.37,0)):
        for i in range(6):
            a=math.tau*i/6+phase
            verts.append((rad*math.cos(a),rad*math.sin(a),z))
    verts.append((0,0,4.90))
    faces=[]
    for i in range(6):
        j=(i+1)%6
        faces.extend([(0,1+j,1+i),(1+i,1+j,7+j),(1+i,7+j,7+i),
                      (7+i,7+j,13+j,13+i),(13+i,13+j,19)])
    mesh=bpy.data.meshes.new("Beacon facets")
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    obj=bpy.data.objects.new("Holographic prism",mesh)
    bpy.context.collection.objects.link(obj)
    for mat in (prism_a,prism_b,prism_c):
        mesh.materials.append(mat)
    for i,p in enumerate(mesh.polygons):
        p.material_index=((i//5)+(1 if i%5==2 else 0))%3

    for z,rad,tilt,mat in ((1.48,.78,0,gold),(2.62,.92,.19,teal),(3.68,.78,-.18,gold)):
        obj=ring("Floating orbit", (0,0,z), rad, .042, mat)
        obj.rotation_euler.y=tilt
    for i in range(6):
        a=math.tau*(i+.5)/6
        obj=cube("Orbit marker", (.93*math.cos(a),.93*math.sin(a),2.62), (.14,.14,.19), mint, .035)
        obj.rotation_euler.z=a
    export("beacon")

requested = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
for make in (avatar, crystal, pillar, arch, platform, beacon):
    if requested and make.__name__ not in requested:
        continue
    reset()
    palette()
    make()
