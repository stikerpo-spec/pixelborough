"""Original stylized arena characters. Blender 5.2, glTF Y-up, front -Z."""
import bpy
import math
from mathutils import Vector
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "public" / "models"
OUT.mkdir(parents=True, exist_ok=True)
TAU = math.tau
groups = {}
group = "body"

def linear(v):
    v /= 255
    return v / 12.92 if v <= .04045 else ((v+.055)/1.055)**2.4

def mat(name, hx, rough=.48, metal=0, emission=0):
    rgb=tuple(linear(int(hx[i:i+2],16)) for i in (0,2,4))
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgb,1)
    m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=(*rgb,1)
    p.inputs["Roughness"].default_value=rough
    p.inputs["Metallic"].default_value=metal
    p.inputs["Emission Color"].default_value=(*rgb,1)
    p.inputs["Emission Strength"].default_value=emission
    return m

def tag(obj,name,m,smooth=False):
    obj.name=name
    obj.data.materials.append(m)
    if smooth and obj.type=="MESH":
        for p in obj.data.polygons: p.use_smooth=True
    groups.setdefault(group,[]).append(obj)
    return obj

def ball(name,loc,scale,m,rot=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=14,location=loc)
    o=bpy.context.object
    o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if rot: o.rotation_euler=rot
    return tag(o,name,m,True)

def roundbox(name,loc,size,m,bevel=.04,rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    o=bpy.context.object
    o.scale=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if rot: o.rotation_euler=rot
    mod=o.modifiers.new("Rounded seams","BEVEL")
    mod.width=bevel;mod.segments=3
    mod=o.modifiers.new("Corner normals","WEIGHTED_NORMAL")
    return tag(o,name,m)

def cone(name,loc,radius1,radius2,depth,m,vertices=16):
    bpy.ops.mesh.primitive_cone_add(vertices=vertices,radius1=radius1,
        radius2=radius2,depth=depth,location=loc)
    return tag(bpy.context.object,name,m)

def mesh(name,verts,faces,m,smooth=False):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces);data.update()
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    return tag(obj,name,m,smooth)

def loft(name,sections,m,n=24,power=1):
    # Each ring is (z, center_x, center_y, radius_x, radius_y).
    v=[];f=[]
    for z,x,y,rx,ry in sections:
        for i in range(n):
            a=TAU*i/n
            c,s=math.cos(a),math.sin(a)
            v.append((x+rx*math.copysign(abs(c)**power,c),
                      y+ry*math.copysign(abs(s)**power,s),z))
    f.append(tuple(range(n-1,-1,-1)))
    for j in range(len(sections)-1):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n
            f.append((a,b,b+n,a+n))
    f.append(tuple((len(sections)-1)*n+i for i in range(n)))
    return mesh(name,v,f,m,True)

def ring(name,loc,r,t,m,scale=(1,1,1),rot=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,
        major_segments=40,minor_segments=8,location=loc)
    o=bpy.context.object;o.scale=scale
    if rot: o.rotation_euler=rot
    return tag(o,name,m,True)

def strand(name,points,width,m,flatten=.7):
    # A tapered cubic Bezier strand with elliptical cross sections.
    a,b,c,d=map(Vector,points)
    verts=[];faces=[];n=10;steps=12
    for j in range(steps+1):
        t=j/steps;u=1-t
        p=u**3*a+3*u*u*t*b+3*u*t*t*c+t**3*d
        tangent=(3*u*u*(b-a)+6*u*t*(c-b)+3*t*t*(d-c)).normalized()
        ref=Vector((0,1,0))
        if abs(tangent.dot(ref))>.94: ref=Vector((1,0,0))
        x=tangent.cross(ref).normalized();y=tangent.cross(x).normalized()
        r=width*(.12+.88*math.sin(math.pi*(.10+.89*t))**.65)
        for i in range(n):
            q=p+x*(r*math.cos(TAU*i/n))+y*(r*flatten*math.sin(TAU*i/n))
            verts.append(tuple(q))
    for j in range(steps):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
    return mesh(name,verts,faces,m,True)

def label(text,loc,size,m,back=False):
    curve=bpy.data.curves.new("Lettering","FONT")
    curve.body=text;curve.size=size;curve.align_x="CENTER"
    curve.extrude=.0015;curve.bevel_depth=.0006;curve.bevel_resolution=1
    o=bpy.data.objects.new("Lettering",curve)
    bpy.context.collection.objects.link(o)
    o.location=loc
    o.rotation_euler=(math.pi/2,0,0 if back else math.pi)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.convert(target="MESH")
    return tag(bpy.context.object,text,m)

def reset():
    global groups,group
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    groups={};group="body"

def face_parts(skin,lip,hair,brow,eye,iris,shine,style):
    global group
    group="head"
    loft("Face",[(1.25,0,.005,.12,.13),(1.29,0,.015,.19,.18),
        (1.38,0,.015,.245,.215),(1.52,0,0,.263,.235),
        (1.66,0,-.015,.24,.21),(1.73,0,-.015,.12,.13)],skin)
    for side in (-1,1):
        ball("Ear",(side*.257,0,1.47),(.055,.06,.085),skin)
        if style != "general":
            ball("Ear inner",(side*.286,.018,1.47),(.025,.038,.045),lip)
        if style == "general": continue
        x=side*.105
        if style == "boss":
            roundbox("Dark eye slit",(x,.213,1.505),(.075,.028,.03),hair,.012,
                rot=(0,0,-side*.13))
            continue
        ball("Eye surround",(x,.213,1.505),(.093,.048,.104),brow)
        ball("Sclera",(x,.233,1.505),(.083,.041,.09),eye)
        ball("Iris",(x,.266,1.50),(.047,.024,.069),iris)
        ball("Pupil",(x,.283,1.505),(.023,.014,.047),brow)
        ball("Catchlight",(x-.015,.296,1.537),(.014,.007,.018),shine)
        strand("Brow",[(x-side*.066,.232,1.615),(x-side*.025,.249,1.65),
            (x+side*.035,.243,1.645),(x+side*.069,.21,1.62)],.019,brow)
        ball("Cheek",(side*.183,.204,1.412),(.047,.018,.022),lip)
    if style == "general":
        # A dark balaclava and narrow pale eye slit match the masked field-uniform reference.
        roundbox("Tactical face mask",(0,.225,1.475),(.405,.06,.31),hair,.055)
        roundbox("Mask eye slit",(0,.261,1.535),(.235,.016,.035),shine,.012)
    else:
        if style != "boss": ball("Nose",(0,.242,1.439),(.041,.045,.045),skin)
        if style == "boss":
            roundbox("Grille frame",(0,.232,1.354),(.185,.05,.10),brow,.018)
            roundbox("Grille teeth",(0,.260,1.354),(.151,.012,.071),eye,.009)
            for x in (-.045,-.015,.015,.045):
                roundbox("Grille divider",(x,.269,1.354),(.008,.012,.071),brow,.003)
            for z in (1.335,1.373):
                roundbox("Grille rail",(0,.270,z),(.151,.012,.008),brow,.003)
        else:
            strand("Smile",[(-.062,.212,1.357),(-.022,.24,1.333),
                (.032,.24,1.333),(.065,.21,1.36)],.012,lip)
    if style in ("boss","moss","citrus","nova"):
        ball("Hair crown",(0,-.045,1.678),(.275,.244,.173),hair)
        ball("Hair back",(0,-.16,1.53),(.248,.12,.23),hair)
        if style=="boss":
            # Swept layered quiff and side part.
            for i in range(7):
                x=-.22+i*.064
                strand("Swept quiff",[(x,.18,1.64),(x-.10,.17,1.89),
                    (x+.03,-.12,1.91),(x+.09,-.23,1.69)],.074,hair)
            strand("Fringe",[(-.20,.18,1.70),(-.25,.25,1.68),(-.24,.22,1.53),(-.23,.20,1.48)],.06,hair)
        elif style=="moss":
            for i in range(9):
                a=TAU*i/9
                ball("Curl",(.22*math.cos(a),-.04+.18*math.sin(a),1.69+.02*math.cos(a*3)),
                    (.085,.075,.09),hair)
            for side in (-1,1):
                strand("Side lock",[(side*.22,.08,1.69),(side*.31,.07,1.6),
                    (side*.26,.08,1.46),(side*.24,.06,1.40)],.049,hair)
        elif style=="nova":
            for side in (-1,1):
                ball("Sculpted bun",(side*.27,-.11,1.68),(.145,.145,.16),hair)
                ring("Bun ribbon",(side*.27,-.10,1.61),.106,.018,shine)
                strand("Long curl",[(side*.27,-.08,1.64),(side*.40,-.12,1.51),
                    (side*.39,-.08,1.34),(side*.29,.01,1.31)],.06,hair)
            for i in range(4):
                x=-.19+i*.09
                strand("Swept fringe",[(x,.13,1.73),(x+.04,.25,1.76),
                    (x+.07,.24,1.67),(x+.10,.20,1.63)],.062,hair)
        else:
            for i in range(5):
                x=-.20+i*.1
                strand("Wind fringe",[(x,.15,1.68),(x+.07,.25,1.73),
                    (x+.09,.24,1.62),(x+.12,.20,1.59)],.065,hair)
    else:
        ball("Helmet shell",(0,-.035,1.68),(.285,.25,.19),hair)
        for side in (-1,1):
            ball("Ear pod",(side*.26,-.018,1.55),(.072,.11,.14),hair)

def cape(base,edge,accent,short=False):
    global group
    group="cape"
    verts=[];faces=[]
    length=.54 if short else .80
    for j in range(7):
        t=j/6
        z=1.25-length*t
        for i in range(17):
            u=i/16*2-1
            width=.27+.18*t
            x=u*width
            y=-.155-.24*t-.025*math.cos(u*math.pi*4)*t
            verts.append((x,y,z+.04*abs(u)*t))
    for j in range(6):
        for i in range(16):
            a=j*17+i
            faces.append((a,a+1,a+18,a+17))
    obj=mesh("Pleated mantle",verts,faces,base,True)
    mod=obj.modifiers.new("Fabric thickness","SOLIDIFY");mod.thickness=.014
    for side in (-1,1):
        strand("Mantle piping",[(side*.27,-.16,1.25),(side*.31,-.23,1.10),
            (side*.39,-.35,.76),(side*.45,-.40,1.25-length+.04)],.017,edge)
    strand("Hem piping",[(-.44,-.40,1.25-length+.04),(-.12,-.43,1.25-length),
        (.14,-.43,1.25-length),(.44,-.40,1.25-length+.04)],.015,edge)

def badge(loc,m,accent):
    x,y,z=loc
    ball("Badge",(x,y,z),(.066,.022,.076),m)
    ball("Badge center",(x,y+.018,z),(.034,.012,.042),accent)

def character(key,palette):
    global group
    skin=mat("Skin",palette["skin"],.56)
    lip=mat("Warm lips",palette["lip"],.52)
    hair=mat("Hair or helmet",palette["hair"],.38,.05)
    ink=mat("Deep outline",palette["ink"],.40,.08)
    primary=mat("Main fabric",palette["primary"],.63)
    secondary=mat("Layer fabric",palette["secondary"],.54)
    accent=mat("Trim",palette["accent"],.34,.32)
    glow=mat("Luminous embroidery",palette["glow"],.34,.12,.55)
    white=mat("Eye white","F8EDE3",.32)
    iris=mat("Iris",palette["iris"],.23,.12)
    shine=mat("Highlight","FFFFFF",.25,0,.4)
    style=palette["style"]
    group="body"
    ball("Neck",(0,0,1.26),(.115,.12,.13),skin)
    loft("Undersuit",[(.72,0,0,.20,.125),(.82,0,0,.22,.14),
        (1.02,0,0,.26,.155),(1.19,0,0,.29,.145),(1.25,0,0,.20,.12)],ink,power=.72)
    loft("Tailored jacket",[(.78,0,0,.225,.151),(.86,0,0,.235,.159),
        (1.03,0,0,.276,.171),(1.18,0,0,.304,.158),(1.235,0,0,.20,.132)],primary,power=.72)
    loft("Jacket hem",[(.775,0,0,.226,.155),(.812,0,0,.235,.159)],secondary,power=.72)
    loft("Utility belt",[(.78,0,0,.231,.16),(.835,0,0,.239,.163)],ink,power=.72)
    roundbox("Buckle",(0,.166,.81),(.125,.042,.083),accent,.018)
    roundbox("Buckle inset",(0,.191,.81),(.07,.016,.045),glow,.01)
    for side in (-1,1):
        roundbox("Belt pouch",(side*.215,.04,.79),(.095,.12,.14),secondary,.028)
        if style != "general":
            # Lapels are layered cloth panels, with a bright edge seam.
            mesh("Lapel",[(side*.075,.167,1.23),(side*.22,.15,1.18),
                (side*.12,.177,.97),(side*.045,.178,1.12)],[(0,1,2,3)],secondary)
            strand("Lapel seam",[(side*.075,.174,1.23),(side*.10,.185,1.15),
                (side*.12,.185,1.07),(side*.12,.183,.97)],.012,accent)
    loft("Collar",[(1.20,0,0,.17,.13),(1.28,0,0,.155,.13)],secondary,power=.8)
    if key in ("stikerpo","elipopeli"):
        roundbox("Name patch",(0,.184,1.10),(.36,.034,.105),ink,.018)
        label("STIKERPO" if key=="stikerpo" else "ELIPOPELI256",
              (0,.204,1.072),.049 if key=="stikerpo" else .036,accent)
    else:
        badge((0,.18,1.11),accent,glow)
    for i in range(3):
        ball("Fastener",(0,.176,.92+i*.05),(.018,.012,.018),accent)
    if style=="nova":
        cape(secondary,accent,glow,short=True)
    for side in (-1,1):
        group="arm_l" if side<0 else "arm_r"
        x=side*.305
        ball("Shoulder joint",(x,0,1.15),(.105,.125,.12),ink)
        ball("Sleeve",(side*.345,0,1.045),(.10,.125,.195),primary,
             (0,side*-.12,0))
        ball("Elbow",(side*.37,0,.913),(.08,.095,.105),ink)
        ball("Forearm sleeve",(side*.38,.015,.855),(.087,.105,.15),secondary)
        loft("Cuff",[(.765,side*.38,.015,.086,.10),
                     (.814,side*.38,.015,.09,.105)],accent)
        ball("Glove",(side*.385,.024,.72),(.081,.095,.105),ink)
        ball("Thumb",(side*.325,.085,.735),(.037,.045,.065),secondary)
        if style in ("boss","general"):
            ball("Shoulder mantle",(side*.32,0,1.19),(.15,.16,.085),secondary)
            ring("Shoulder trim",(side*.32,0,1.18),.108,.014,accent,scale=(1,1.2,1))
        else:
            ball("Shoulder patch",(side*.40,.01,1.15),(.055,.105,.085),accent)
        group="leg_l" if side<0 else "leg_r"
        x=side*.133
        pants=secondary if style=="boss" else primary
        footwear=primary if style=="boss" else secondary
        toe=ink if style=="boss" else accent
        loft("Trouser leg",[(.35,x,0,.096,.105),(.48,x,0,.11,.115),
            (.68,x,0,.115,.132),(.78,x,0,.108,.125)],pants,power=.85)
        ball("Knee reinforcement",(x,.074,.43),(.098,.072,.113),secondary)
        ball("Knee inset",(x,.13,.43),(.059,.026,.067),accent)
        loft("Boot shaft",[(.12,x,0,.096,.112),(.24,x,0,.105,.112),
            (.36,x,0,.105,.112)],ink,power=.8)
        loft("Boot cuff",[(.335,x,0,.109,.116),(.369,x,0,.109,.116)],accent,power=.8)
        roundbox("Sneaker sole",(x,.065,.052),(.229,.445,.104),ink,.045)
        ball("Sneaker upper",(x,.065,.131),(.113,.216,.102),footwear)
        ball("Toe cap",(x,.213,.13),(.104,.095,.072),toe)
        for j in range(3):
            strand("Laces",[(x-.065,.08+j*.04,.207-j*.006),
                (x-.025,.08+j*.04,.217-j*.006),(x+.025,.08+j*.04,.217-j*.006),
                (x+.065,.08+j*.04,.207-j*.006)],.009,glow)
    face_parts(skin,lip,hair,ink,white,iris,shine,style)
    group="head"
    if style=="boss":
        # Tall pale cone, dark band, and forked antlers define Stikerpo's silhouette.
        bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.30,depth=.055,
            location=(0,-.012,1.89))
        tag(bpy.context.object,"Cone hat brim",ink)
        cone("White cone hat",(0,-.012,2.145),.265,.018,.50,shine,20)
        ring("Cone hat band",(0,-.012,1.965),.242,.027,ink)
        # Swept black fringe remains visible below the brim.
        strand("Side sweep",[(-.24,.15,1.66),(-.32,.08,1.77),
            (-.31,-.13,1.73),(-.25,-.21,1.55)],.075,hair)
        for side in (-1,1):
            strand("Antler main",[(side*.18,-.105,1.69),(side*.29,-.11,1.82),
                (side*.43,-.11,2.08),(side*.48,-.10,2.17)],.044,ink)
            strand("Antler fork inner",[(side*.32,-.11,1.91),(side*.37,-.11,1.98),
                (side*.37,-.10,2.08),(side*.36,-.10,2.16)],.030,ink)
            strand("Antler fork outer",[(side*.40,-.11,2.015),(side*.47,-.11,2.05),
                (side*.53,-.10,2.11),(side*.56,-.10,2.19)],.029,ink)
    if style=="general":
        # Flat black cap and short bill over the dark mask.
        ball("Cap crown",(0,-.035,1.775),(.265,.235,.13),hair)
        roundbox("Cap bill",(0,.17,1.705),(.48,.27,.055),ink,.022)
        roundbox("Cap badge",(0,.309,1.775),(.12,.018,.055),accent,.014)
    if style=="nova":
        for i in range(5):
            a=TAU*i/5
            ball("Flower petal",(.20+math.cos(a)*.045,.115,1.73+math.sin(a)*.045),
                (.032,.028,.034),accent)
        ball("Flower center",(.20,.14,1.73),(.027,.025,.027),glow)
    if style=="moss":
        # Leaf-shaped ornaments on the hairline.
        for side in (-1,1):
            strand("Leaf pin",[(side*.21,.13,1.67),(side*.25,.16,1.71),
                (side*.27,.15,1.76),(side*.29,.14,1.77)],.026,accent)
        # A soft hood surrounds the back of the face.
        ball("Hood",(0,-.17,1.53),(.315,.18,.295),primary)
        ring("Hood seam",(0,-.13,1.55),.255,.022,accent,
             scale=(1.03,1.10,1),rot=(math.pi/2,0,0))
        for side in (-1,1):
            strand("Sprout",[(side*.015,-.09,1.80),(side*.03,-.08,1.87),
                (side*.11,-.06,1.89),(side*.17,-.05,1.86)],.042,glow)
    if style=="citrus":
        ring("Headband",(0,-.04,1.68),.24,.025,accent,scale=(1.08,.93,1))
        for side in (-1,1):
            ball("Headphone",(side*.27,0,1.51),(.065,.11,.11),secondary)
            ball("Headphone light",(side*.32,0,1.51),(.025,.075,.075),glow)
        # Raised tinted goggles, distinct from the face.
        for side in (-1,1):
            ball("Goggle frame",(side*.113,.187,1.75),(.105,.058,.068),accent)
            ball("Goggle glass",(side*.113,.226,1.753),(.081,.036,.048),ink)
            ball("Goggle reflection",(side*.113-.023,.257,1.768),(.018,.007,.014),glow)

    group="body"
    if style=="boss":
        loft("Raised dark collar",[(1.18,0,-.025,.23,.17),
            (1.29,0,-.045,.27,.15)],secondary,power=.75)
        strand("Collar edge",[(-.25,.04,1.29),(-.14,.11,1.28),
            (.14,.11,1.28),(.25,.04,1.29)],.012,accent)
        mesh("Diagonal coat seam",[(-.25,.158,1.18),(-.17,.179,1.21),
            (.21,.172,.86),(.14,.175,.84)],[(0,1,2,3)],accent)
    if style=="general":
        # Small raised baffles give the jacket the padded grid from the reference.
        for z in (.89,.99,1.09):
            for x in (-.17,0,.17):
                depth=.171 if z<1.04 else .164
                width=.276 if z<1.04 else .294
                front=depth*math.sqrt(max(.05,1-(x/width)**2))+.012
                roundbox("Puffer baffle",(x,front,z),(.079,.028,.048),secondary,.018)
    if style=="moss":
        # Overlapping leaf mantle, asymmetrical like a climbing canopy.
        for side in (-1,1):
            for j in range(3):
                strand("Leaf mantle",[(side*.04,.12,1.25),(side*.17,.18,1.26),
                    (side*(.28+j*.03),.12,1.18-j*.035),
                    (side*(.34+j*.035),.08,1.12-j*.05)],.042,glow if j==0 else secondary)
        loft("Flared hem",[(.72,0,0,.27,.17),(.81,0,0,.23,.16)],secondary,power=.85)
    if style=="nova":
        loft("Petal overskirt",[(.64,0,0,.32,.20),
            (.72,0,0,.28,.18),(.82,0,0,.23,.16)],secondary,power=.9)
        for i in range(12):
            a=TAU*i/12
            ball("Petal hem",(.28*math.cos(a),.175*math.sin(a),.665),
                (.075,.065,.09),primary)
        for side in (-1,1):
            ball("Star shoulder",(side*.31,0,1.18),(.15,.16,.11),accent)
            ball("Shoulder jewel",(side*.35,.105,1.20),(.053,.038,.06),glow)
    if style=="citrus":
        loft("Sport collar",[(1.20,0,0,.18,.15),(1.30,0,0,.17,.14)],accent)
        mesh("Diagonal jersey stripe",[(-.24,.165,1.15),(-.19,.176,1.20),
            (.24,.16,.91),(.20,.17,.86)],[(0,1,2,3)],secondary)
        roundbox("Backpack",(0,-.19,1.02),(.38,.19,.39),secondary,.09)
        roundbox("Pack panel",(0,-.29,1.02),(.28,.055,.23),accent,.05)

def finalize(key):
    # Consolidate each movable section into one multi-material mesh.
    pivots={"body":(0,0,.78),"head":(0,0,1.28),"cape":(0,-.14,1.23),
        "arm_l":(-.30,0,1.16),"arm_r":(.30,0,1.16),
        "leg_l":(-.13,0,.76),"leg_r":(.13,0,.76)}
    root=bpy.data.objects.new(key,None)
    bpy.context.collection.objects.link(root)
    for name,objects in groups.items():
        if not objects: continue
        for obj in objects:
            bpy.ops.object.select_all(action="DESELECT")
            obj.select_set(True);bpy.context.view_layer.objects.active=obj
            for mod in list(obj.modifiers):
                bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.ops.object.select_all(action="DESELECT")
        for obj in objects: obj.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        bpy.ops.object.join()
        joined=bpy.context.object
        joined.name=name+"_mesh"
        pivot=bpy.data.objects.new(name,None)
        bpy.context.collection.objects.link(pivot)
        pivot.location=pivots[name]
        pivot.parent=root
        bpy.context.view_layer.update()
        world=joined.matrix_world.copy()
        joined.parent=pivot
        joined.matrix_world=world
    bpy.context.view_layer.update()
    meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    height=max((o.matrix_world @ Vector(c)).z for o in meshes for c in o.bound_box)
    root.scale=(1.8/height,)*3
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    root.select_set(True);bpy.context.view_layer.objects.active=root
    bpy.ops.export_scene.gltf(filepath=str(OUT/("skin-"+key+".glb")),
        export_format="GLB",export_yup=True,export_apply=True,export_animations=False)

palettes={
    "stikerpo":dict(style="boss",skin="D8D8D8",lip="777777",hair="171717",
        ink="171717",primary="222222",secondary="555555",accent="AEB2B7",glow="737980",iris="292929"),
    "elipopeli":dict(style="general",skin="282B30",lip="17191D",hair="08090C",
        ink="101115",primary="17191D",secondary="2B2F35",accent="7C838D",glow="8D98A6",iris="15171B"),
    "mossbyte":dict(style="moss",skin="865436",lip="8E5042",hair="293B27",
        ink="173B30",primary="23684A",secondary="598849",accent="C57A45",glow="B7E85B",iris="7CA841"),
    "novabloom":dict(style="nova",skin="E0A685",lip="B85F65",hair="572C72",
        ink="3D2855",primary="85479D",secondary="572C72",accent="F26DB0",glow="C1A5FF",iris="B460B9"),
    "citrusglide":dict(style="citrus",skin="D3976D",lip="A65D51",hair="AE512B",
        ink="4B3540",primary="F58C2F",secondary="FFE5A6",accent="62C9FA",glow="FFCB54",iris="3488AC"),
}
for key,palette in palettes.items():
    reset()
    character(key,palette)
    finalize(key)
