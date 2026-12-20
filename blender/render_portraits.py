"""Render transparent studio portraits from the exported character GLBs."""
import bpy
from mathutils import Vector
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
MODELS=ROOT/"public"/"models"
OUT=ROOT/"public"/"portraits"
OUT.mkdir(parents=True,exist_ok=True)

def aim(obj, point):
    obj.rotation_euler=(Vector(point)-obj.location).to_track_quat("-Z","Y").to_euler()

def area(name,location,color,power,size,target):
    bpy.ops.object.light_add(type="AREA",location=location)
    obj=bpy.context.object
    obj.name=name
    obj.data.shape="DISK"
    obj.data.size=size
    obj.data.energy=power
    obj.data.color=color
    aim(obj,target)

rim_colors={
    "stikerpo":(.52,.52,.52),
    "elipopeli":(.25,.33,.46),
    "mossbyte":(.48,1,.26),
    "novabloom":(1,.24,.62),
    "citrusglide":(.18,.65,1),
}

for key,rim in rim_colors.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(MODELS/("skin-"+key+".glb")))
    scene=bpy.context.scene
    world=bpy.data.worlds.new("Portrait ambient")
    world.use_nodes=True
    world.node_tree.nodes["Background"].inputs["Color"].default_value=(.42,.51,.72,1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value=.32
    scene.world=world
    area("Large warm key",(1.7,3.8,4.2),(1,.81,.65),390,2.5,(0,0,1.3))
    area("Soft cool fill",(-2.2,2.2,2.0),(.48,.70,1),145,2.2,(0,0,1.3))
    area("Color rim",(-1.5,-1.7,2.8),rim,430,1.7,(0,0,1.45))
    area("Top edge",(1.4,-1.0,3.8),(.65,.84,1),280,1.5,(0,0,1.5))
    bpy.ops.object.camera_add(location=(1.65,6.0,2.0))
    camera=bpy.context.object
    aim(camera,(0,0,1.34))
    camera.data.type="ORTHO"
    camera.data.ortho_scale=1.23
    scene.camera=camera
    scene.render.engine="CYCLES"
    scene.cycles.samples=32
    scene.cycles.use_denoising=True
    scene.render.resolution_x=768
    scene.render.resolution_y=768
    scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.render.image_settings.file_format="PNG"
    scene.render.image_settings.color_mode="RGBA"
    scene.view_settings.view_transform="AgX"
    scene.render.filepath=str(OUT/(key+".png"))
    bpy.ops.render.render(write_still=True)
