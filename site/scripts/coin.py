# Renders the coin in 24 steps of half a turn, in the light of the place. Needs Python 3.13 and `bpy` 5.3.1.
#   python scripts/coin.py coin-day day 128 128 64      (and night)
# Then put the 24 pictures side by side, as src/assets/coin-day.webp and coin-night.webp.
import bpy,math,sys,random,time
from mathutils import Vector
a=sys.argv[1:]; out=a[0]; mode=a[1]; W=int(a[2]); H=int(a[3]); SPP=int(a[4])
random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
p=bpy.context.preferences.addons['cycles'].preferences if 'cycles' in bpy.context.preferences.addons else None
if p is None:
    bpy.ops.preferences.addon_enable(module='cycles'); p=bpy.context.preferences.addons['cycles'].preferences
p.compute_device_type='METAL';p.get_devices()
for d in p.devices:d.use=d.type=='METAL'
S.render.engine='CYCLES';S.cycles.device='GPU';S.cycles.samples=SPP;S.cycles.use_denoising=True
S.cycles.max_bounces=8;S.render.resolution_x=W;S.render.resolution_y=H
S.view_settings.view_transform='Khronos PBR Neutral'
night=mode=='night'


def plastic(name,c,rough=.42,glow=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links
    b=n['Principled BSDF'];b.inputs['Roughness'].default_value=rough;b.inputs['Base Color'].default_value=(*c,1)
    if glow:
        b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=glow;return m
    geo=n.new('ShaderNodeNewGeometry');big=n.new('ShaderNodeTexNoise');big.inputs['Scale'].default_value=.5;big.inputs['Detail'].default_value=6
    l.new(geo.outputs['Position'],big.inputs['Vector'])
    mix=n.new('ShaderNodeMix');mix.data_type='RGBA';mix.inputs['A'].default_value=(*[x*.86 for x in c],1);mix.inputs['B'].default_value=(*[min(1,x*1.1) for x in c],1)
    l.new(big.outputs['Fac'],mix.inputs['Factor']);l.new(mix.outputs['Result'],b.inputs['Base Color'])
    return m
GRASS=plastic('grass',(.12,.38,.06),.7);DIRT=plastic('dirt',(.40,.20,.085),.75);WHITE=plastic('white',(.80,.81,.82));BLUE=plastic('blue',(.025,.23,.74));SKY=plastic('sky',(.16,.50,.88))
YELLOW=plastic('yellow',(.92,.52,.025));RED=plastic('red',(.74,.045,.03));WOOD=plastic('wood',(.33,.16,.06),.7);LEAF=plastic('leaf',(.07,.30,.055),.75);DARK=plastic('dark',(.03,.035,.05));LAVA=plastic('lava',(1,.05,.02),.4,7 if night else 2.2)
def block(x,y,z,w,d,h,m,bevel=.07):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x+w/2,y+d/2,z+h/2));o=bpy.context.object;o.scale=(w,d,h)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    b=o.modifiers.new('b','BEVEL');b.width=bevel;b.segments=4
    o.data.materials.append(m);return o
def cut(o,x,y,z,w,d,h):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x+w/2,y+d/2,z+h/2));c=bpy.context.object;c.scale=(w,d,h)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    m=o.modifiers.new('c','BOOLEAN');m.object=c;m.operation='DIFFERENCE';m.solver='EXACT';c.hide_render=True;o.modifiers.move(len(o.modifiers)-1,0)
def ball(x,y,z,r,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=r,location=(x,y,z));o=bpy.context.object;bpy.ops.object.shade_smooth();o.data.materials.append(m)
def rod(x,y,z,r,h,m):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r,depth=h,location=(x,y,z+h/2));o=bpy.context.object;bpy.ops.object.shade_auto_smooth() if hasattr(bpy.ops.object,'shade_auto_smooth') else None;o.data.materials.append(m)
    b=o.modifiers.new('b','BEVEL');b.width=min(.05,h/3);b.segments=3;b.limit_method='ANGLE'
def tree(x,y,z,s=1):
    rod(x,y,z,.26*s,2.1*s,WOOD);ball(x,y,z+2.9*s,1.25*s,LEAF);ball(x+.85*s,y-.25*s,z+2.3*s,.8*s,LEAF);ball(x-.8*s,y+.1*s,z+2.45*s,.85*s,LEAF)
def island(x,y,w,d,h,top=.55):
    block(x+.18,y+.18,-.6,w-.36,d-.36,h+.6-top,DIRT,.15);block(x,y,h-top,w,d,top,GRASS,.16)
def flag(x,y,z,h,m):
    rod(x,y,z,.09,h,WHITE);block(x+.05,y-.04,z+h-1.15,1.7,.08,1.05,m,.03)
def lamp(x,y,z,e=260,c=(1,.62,.3),r=.25):
    bpy.ops.object.light_add(type='POINT',location=(x,y,z));q=bpy.context.object;q.data.energy=e;q.data.color=c;q.data.shadow_soft_size=r
SUN=(36,-118);DAY_SKY=.115;NIGHT_SKY=.5;DAY_EXP=-.5;NIGHT_EXP=.9

GOLD=plastic('gold',(.95,.50,.02),.28)
n=GOLD.node_tree.nodes['Principled BSDF'];n.inputs['Metallic'].default_value=.35
bpy.ops.object.empty_add(location=(0,0,0));P=bpy.context.object
def part(r,d,rr=.06):
    bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=r,depth=d,rotation=(math.pi/2,0,0));o=bpy.context.object;bpy.ops.object.transform_apply(rotation=True)
    b=o.modifiers.new('b','BEVEL');b.width=rr;b.segments=5;b.limit_method='ANGLE';o.data.materials.append(GOLD);o.parent=P;return o
body=part(1,.34)
for y in (-.17,.17):
    bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=.74,depth=.14,location=(0,y,0),rotation=(math.pi/2,0,0));k=bpy.context.object;k.hide_render=True;k.parent=P
    m=body.modifiers.new('c','BOOLEAN');m.object=k;m.solver='EXACT';body.modifiers.move(len(body.modifiers)-1,0)
part(.36,.3,.05)
bpy.ops.object.camera_add(location=(0,-12,.5),rotation=(math.radians(87.6),0,0));c=bpy.context.object;S.camera=c
c.data.type='ORTHO';c.data.ortho_scale=2.3
if not night: lamp(0,-6,1,420,(1,.95,.85),2)
if night: lamp(-3,-5,3,900,(1,.72,.45),1);lamp(2,-4,-2,160,(1,.3,.2),1)
S.render.film_transparent=True
# sky
wd=bpy.data.worlds.new('w');S.world=wd;wd.use_nodes=True;n=wd.node_tree.nodes;l=wd.node_tree.links
sky=n.new('ShaderNodeTexSky')
sky.sun_elevation=math.radians(-3.5 if night else SUN[0]);sky.sun_rotation=math.radians(SUN[1]);sky.sun_disc=not night
if hasattr(sky,'aerosol_density'):sky.aerosol_density=.9
bg=n['Background'];l.new(sky.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=NIGHT_SKY if night else DAY_SKY
S.view_settings.exposure=NIGHT_EXP if night else DAY_EXP

S.render.image_settings.file_format='PNG'

S.render.image_settings.color_mode='RGBA'
for f in range(24):
    P.rotation_euler=(0,0,math.pi*f/24);S.render.filepath=f'{out}-{f:02d}.png';bpy.ops.render.render(write_still=True)
