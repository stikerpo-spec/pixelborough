"""Large, detailed collectible pedestals and rally gates for Prism Run Arena."""
import bpy
import math
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "public" / "models"
OUT.mkdir(parents=True, exist_ok=True)

def clear():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for data in bpy.data.materials:
        bpy.data.materials.remove(data)

def mat(name, color, metal=.3, rough=.28, glow=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rough
    p.inputs["Emission Color"].default_value = (*color, 1)
    p.inputs["Emission Strength"].default_value = glow
    return m

def finish(obj, name, material, bevel=0):
    obj.name = name
    obj.data.materials.append(material)
    if obj.type == "MESH":
        if bevel:
            mod = obj.modifiers.new("Light-catching rounded edges", "BEVEL")
            mod.width = bevel
            mod.segments = 3
            obj.modifiers.new("Weighted corner normals", "WEIGHTED_NORMAL")
        for poly in obj.data.polygons:
            poly.use_smooth = True
    return obj

def cube(name, loc, size, material, bevel=.05, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.object
    obj.dimensions = size
    obj.rotation_euler.z = rot
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, name, material, bevel)

def cylinder(name, loc, radius, depth, material, vertices=12, bevel=.05):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc)
    return finish(bpy.context.object, name, material, bevel)

def torus(name, loc, major, minor, material, scale=(1, 1, 1), upright=False):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=48, minor_segments=10, location=loc)
    obj = bpy.context.object
    obj.scale = scale
    if upright:
        obj.rotation_euler.x = math.pi / 2
    return finish(obj, name, material)

def gem(name, loc, scale, material, subdivisions=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdivisions, radius=1, location=loc)
    obj = bpy.context.object
    obj.scale = scale
    return finish(obj, name, material)

def export(name):
    for obj in bpy.context.scene.objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]
    bpy.ops.export_scene.gltf(
        filepath=str(OUT / (name + ".glb")),
        export_format="GLB",
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
    )

def powerup(name, kind):
    clear()
    navy = mat("Midnight enamel", (.035, .09, .16), .72, .24)
    gold = mat("Warm gold alloy", (.96, .56, .13), .78, .2, .22)
    steel = mat("Pale titanium", (.53, .74, .82), .78, .2)
    color = (0.03, .86, .86) if kind == "sprint" else (.62, .32, 1.0)
    core = mat("Luminous core", color, .34, .17, 2.6)
    light = mat("Precision edge", (1.0, .88, .52), .3, .2, .9)
    cylinder("Floating island foundation", (0, 0, .14), 1.22, .28, navy, 16, .08)
    cylinder("Gold foundation reveal", (0, 0, .32), 1.15, .12, gold, 16, .035)
    cylinder("Layered brushed-steel deck", (0, 0, .43), 1.02, .13, steel, 16, .04)
    torus("Deck light channel", (0, 0, .51), .89, .048, core)
    for i in range(8):
        a = math.tau * i / 8
        x, y = .96 * math.cos(a), .96 * math.sin(a)
        obj = cube("Radial deck inlay", (x, y, .49), (.22, .055, .035), light, .012)
        obj.rotation_euler.z = a
        gem("Fastener", (1.08 * math.cos(a), 1.08 * math.sin(a), .34), (.055, .055, .04), light)
    for i in range(6):
        a = math.tau * i / 6
        x, y = .71 * math.cos(a), .71 * math.sin(a)
        fin = cube("Armored emitter vane", (x, y, .82), (.19, .23, .62), navy, .045, a)
        inlay = cube("Emitter vane light", (x, y - .12, .84), (.055, .032, .4), core, .014, a)
        cylinder("Vane knuckle", (x, y, .53), .13, .12, gold, 10, .02)
    cylinder("Core lift", (0, 0, 1.07), .41, .65, navy, 12, .04)
    torus("Lower containment halo", (0, 0, .78), .62, .052, gold)
    torus("Upper containment halo", (0, 0, 1.48), .76, .045, core, upright=True)
    torus("Orbit band", (0, 0, 1.46), .61, .035, light, scale=(1, .84, 1), upright=True)
    if kind == "sprint":
        gem("Oversized speed crystal", (0, 0, 1.83), (.66, .53, .85), core, 2)
        for side in (-1, 1):
            cube("Velocity fin", (side * .66, 0, 1.79), (.48, .11, .13), gold, .025, side * -.28)
            cube("Velocity light", (side * .66, -.065, 1.79), (.31, .035, .045), light, .012, side * -.28)
        for i in range(3):
            cube("Forward motion chevron", (0, -.54, 1.72 + i * .2), (.35 - i * .045, .045, .06), light, .018)
    else:
        gem("Prismatic jump core", (0, 0, 1.91), (.54, .54, .93), core, 1)
        for i in range(5):
            a = math.tau * i / 5
            gem("Orbiting shard", (.88 * math.cos(a), .88 * math.sin(a), 1.76 + .12 * math.sin(a * 2)),
                (.12, .12, .22), gold if i % 2 else light, 1)
        for i in range(4):
            a = math.tau * i / 4
            obj = cube("Launch rail", (.83 * math.cos(a), .83 * math.sin(a), 1.04), (.12, .12, .68), core, .035, a)
    torus("Upper crown light", (0, 0, 2.48), .48, .035, light)
    gem("Crown jewel", (0, 0, 2.55), (.22, .22, .23), gold, 2)
    export(name)

def rally_gate():
    clear()
    navy = mat("Deep-blue structural alloy", (.035, .075, .14), .72, .24)
    teal = mat("Skyglass", (.12, .74, .75), .43, .2, .9)
    gold = mat("Brushed gold", (.95, .63, .21), .76, .2, .2)
    ice = mat("Opal glass", (.67, .91, 1.0), .22, .16, 1.6)
    violet = mat("Violet edge glass", (.4, .22, .91), .44, .18, .8)
    for side in (-1, 1):
        x = side * 1.54
        cylinder("Wide stepped portal foot", (x, 0, .15), .54, .3, navy, 8, .055)
        cylinder("Gold foot reveal", (x, 0, .32), .47, .08, gold, 8, .025)
        cube("Monumental portal pier", (x, 0, 1.55), (.45, .68, 2.5), navy, .07)
        cube("Illuminated pier channel", (x, -.35, 1.58), (.12, .055, 2.03), teal, .028)
        cube("Gold pier seam", (x, -.39, 1.58), (.035, .024, 1.81), gold, .01)
        for z in (.62, 1.05, 2.06, 2.48):
            cube("Pier armour collar", (x, 0, z), (.57, .81, .105), gold, .027)
        gem("Pier crystal", (x, -.02, 2.79), (.2, .2, .3), ice, 2)
    # A segmented crown gives the gate a recognisable skyline silhouette.
    for i in range(17):
        a = math.pi * i / 16
        x, z = 1.54 * math.cos(a), 2.65 + .84 * math.sin(a)
        segment = cube("Faceted crown stone", (x, 0, z), (.35, .72, .36), gold if i in (0, 8, 16) else navy, .035)
        segment.rotation_euler.y = a - math.pi / 2
        cube("Crown light cut", (x, -.38, z), (.12, .035, .18), ice if i % 2 == 0 else teal, .014, a - math.pi / 2)
    torus("Tall continuous energy loop", (0, 0, 1.76), 1.44, .045, teal, upright=True)
    torus("Inner gold circuit", (0, 0, 1.76), 1.27, .019, gold, upright=True)
    cube("Crown keystone", (0, 0, 3.5), (.7, .82, .28), gold, .055)
    gem("Crown heart", (0, -.45, 3.52), (.22, .12, .24), ice, 2)
    for side in (-1, 1):
        for i in range(3):
            gem("Floating route shard", (side * (2.05 + .15 * i), .06, 1.35 + i * .48),
                (.095, .1, .15), violet if i % 2 else ice, 1)
    export("rally-gate")

powerup("powerup-sprint", "sprint")
powerup("powerup-jump", "jump")
rally_gate()
