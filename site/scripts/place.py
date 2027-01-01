# Renders the place behind the opening, by day and by night. Needs Python 3.13 and `bpy` 5.3.1.
#   python scripts/place.py day.png day 2880 2880 128
#   python scripts/place.py night.png night 2880 2880 180
# Then save each as src/assets/day.webp and night.webp. The horizon is 55.55% down.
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
# ---- where it starts
island(-27,15,17.4,11,2.5)
island(-10.0,16.4,4.2,6,1.35)
t=block(-18.4,20,2.5,5.0,5,7.6,WHITE);cut(t,-16.9,19,2.5,1.9,3,3.5);cut(t,-16.55,19,7.3,1.2,3,1.3)
block(-18.7,19.7,9.9,5.6,5.6,.6,BLUE)
for i in range(3): block(-18.7+i*2.15,19.7,10.5,1.3,1.1,.85,BLUE)
for i in range(4): block(-13.4+i*.95,21.2,2.5,.96,2.6,3.4-i*.85,[WHITE,BLUE][i%2],.04)
tree(-20.9,18.2,2.5,1.25);tree(-13.2,25.6,2.5,.95)
rod(-13.0,17.2,2.5,1.2,.16,BLUE);flag(-9.3,20.6,1.35,2.9,YELLOW)
# ---- across
block(-6.0,31.5,0,2.6,2.6,1.7,WHITE);block(-.9,32.4,0,2.6,2.6,1.3,YELLOW);block(4.3,31,0,2.6,2.6,1.9,BLUE)
block(-3.0,32.6,.05,1.7,2.0,.34,LAVA,.05);block(2.05,32.2,.05,1.9,2.0,.34,LAVA,.05)
# A small sign between two of the coins. Its front is flat to the camera, so the page can write on it.
BOARD=plastic('board',(.012,.055,.20),.5)
block(3.0,35.3,-.4,.5,.3,2.4,WHITE,.04)
block(1.42,35.0,1.5,3.66,.3,2.44,WHITE,.09);block(1.57,34.95,1.65,3.36,.2,2.14,BOARD,.04)
# ---- where it ends
for i in range(5): block(7.3+i*1.0,20.5,0,1.02,3.4,.75+i*.55,[BLUE,WHITE][i%2],.04)
island(12.2,17,15,11,3.3)
for x in (13.1,16.7):
    for j in range(6): block(x,21.5,3.3+j*1.0,1.1,1.25,1.0,[RED,WHITE][j%2],.05)
block(12.7,21.3,9.3,5.5,1.65,1.45,WHITE,.08)
for i in range(10):
    for j in range(2):
        if (i+j)%2: block(12.95+i*.5,21.24,9.53+j*.5,.5,.12,.5,DARK,.008)
flag(13.1,22.1,10.75,2.0,RED)
tree(20.6,20.4,3.3,1.3);tree(14.9,26.4,3.3,1.05)
block(21.5,30,9.0,3,3,.7,YELLOW);block(18.5,37,11.6,3,3,.7,BLUE);block(24.5,42,15,3,3,.7,WHITE)
# ---- far off
for x,y,w,h,s in ((-105,150,34,6,5),(-64,175,16,4,4.4),(58,170,26,6,5),(96,160,30,9,6)):
    block(x,y,-1,w,16,h+1,GRASS,.5);tree(x+w*.3,y+6,h,s);tree(x+w*.7,y+4,h,s*.8)
if night:
    lamp(-15.9,22.0,4.4,420,r=.3);lamp(-15.9,22.0,8.2,300,r=.3);lamp(-13.0,17.4,4.2,110,r=.3);lamp(15.4,20.4,8.4,380,r=.5);lamp(15.4,24.5,6.4,260,r=.5);lamp(9.6,19.0,4.0,90,r=.3);lamp(-7.4,18,3.4,60,r=.3);lamp(3.2,31.5,6.5,260,r=.4);q=bpy.context.object;q.visible_glossy=False
bpy.ops.object.camera_add(location=(0,-9,3.6),rotation=(math.radians(90),0,0));c=bpy.context.object;S.camera=c
c.data.lens=28;c.data.shift_y=.0555;c.data.clip_end=5000

# water
bpy.ops.mesh.primitive_plane_add(size=4000,location=(0,1500,0));w=bpy.context.object
m=bpy.data.materials.new('water');m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF']
b.inputs['Base Color'].default_value=(.004,.075,.12,1);b.inputs['Roughness'].default_value=.04;b.inputs['IOR'].default_value=1.33
g=n.new('ShaderNodeNewGeometry');mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.5,1.5,1);l.new(g.outputs['Position'],mp.inputs['Vector'])
t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=1.1;t.inputs['Detail'].default_value=4;l.new(mp.outputs[0],t.inputs['Vector'])
bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.13;bp.inputs['Distance'].default_value=.12;l.new(t.outputs['Fac'],bp.inputs['Height']);l.new(bp.outputs[0],b.inputs['Normal'])
w.data.materials.append(m)
# sky
wd=bpy.data.worlds.new('w');S.world=wd;wd.use_nodes=True;n=wd.node_tree.nodes;l=wd.node_tree.links
sky=n.new('ShaderNodeTexSky')
sky.sun_elevation=math.radians(-3.5 if night else SUN[0]);sky.sun_rotation=math.radians(SUN[1]);sky.sun_disc=not night
if hasattr(sky,'aerosol_density'):sky.aerosol_density=.9
bg=n['Background'];l.new(sky.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=NIGHT_SKY if night else DAY_SKY
S.view_settings.exposure=NIGHT_EXP if night else DAY_EXP

S.render.image_settings.file_format='PNG'
S.render.filepath=out
t=time.time();bpy.ops.render.render(write_still=True);print('took',round(time.time()-t,1))
