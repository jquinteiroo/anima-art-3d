"""Optimize the supplied textured scan and add an expressive calling gesture.

Requires NumPy, Pillow, Node and mesh-tools (npm ci). The source stays intact.
python docs/acervo/modelos/preparar_motherland.py path/to/the_motherland_calls.glb
"""
from pathlib import Path
import os
os.environ.setdefault('OPENBLAS_NUM_THREADS','1')
import sys,json,struct,io,math,hashlib,subprocess,tempfile
import numpy as np
from PIL import Image

ROOT=Path(__file__).resolve().parents[3]
SOURCE=Path(sys.argv[1])
OUT=ROOT/'frontend/poc-mindar/models/acervo/motherland.glb'
DURATION=10.


def gesture(t,values):
    # Anticipation, broad calling pose, counter-movement and a quiet return.
    stops=[0.,.6,1.5,3.2,4.2,6.6,8.6,9.4,DURATION]
    i=min(int(np.searchsorted(stops,t,side='right'))-1,len(stops)-2)
    amount=float(np.clip((t-stops[i])/(stops[i+1]-stops[i]),0,1))
    amount=amount*amount*(3-2*amount)
    return values[i]+(values[i+1]-values[i])*amount


def smooth(a,b,x):
    v=np.clip((x-a)/(b-a),0,1);return v*v*(3-2*v)


def qxyz(x,y,z):
    sx,cx=math.sin(x/2),math.cos(x/2);sy,cy=math.sin(y/2),math.cos(y/2);sz,cz=math.sin(z/2),math.cos(z/2)
    return [sx*cy*cz-cx*sy*sz,cx*sy*cz+sx*cy*sz,cx*cy*sz-sx*sy*cz,cx*cy*cz+sx*sy*sz]


raw=SOURCE.read_bytes();jl=struct.unpack_from('<I',raw,12)[0];source=json.loads(raw[20:20+jl]);binary=memoryview(raw)[28+jl:]
def read(index):
    acc=source['accessors'][index];view=source['bufferViews'][acc['bufferView']]
    dtype={5126:'<f4',5125:'<u4',5123:'<u2'}[acc['componentType']];width={'SCALAR':1,'VEC2':2,'VEC3':3}[acc['type']]
    return np.frombuffer(binary,dtype=dtype,count=acc['count']*width,offset=view.get('byteOffset',0)+acc.get('byteOffset',0)).reshape(-1,width)

# This source's FBX root transformations flip Y/Z and use a uniform inch scale.
# Normalize the supplied scan, then turn its front (-X) to glTF's +Z view.
all_positions=np.concatenate([read(mesh['primitives'][0]['attributes']['POSITION']) for mesh in source['meshes']]).astype(float)
all_positions[:,1:]*=-1
offset=np.array([(all_positions[:,0].min()+all_positions[:,0].max())/2,all_positions[:,1].min(),(all_positions[:,2].min()+all_positions[:,2].max())/2])
scale=8/(all_positions[:,1].max()-all_positions[:,1].min())
del all_positions
def orient(values,normal=False):
    out=np.array(values,float);out[:,1:]*=-1
    if not normal:out=(out-offset)*scale
    return out[:,[2,1,0]]*np.array([1,1,-1])

source_triangles=sum(source['accessors'][mesh['primitives'][0]['indices']]['count']//3 for mesh in source['meshes'])
if '--geometry-cache' in sys.argv:
    geometry_raw=Path(sys.argv[sys.argv.index('--geometry-cache')+1]).read_bytes()
else:
    with tempfile.TemporaryDirectory(prefix='anima-motherland-') as folder:
        geometry_path=Path(folder)/'geometry.glb'
        subprocess.run(['node',str(Path(__file__).parent/'mesh-tools/reduzir-motherland.mjs'),str(SOURCE),str(geometry_path)],check=True)
        geometry_raw=geometry_path.read_bytes()
geometry_length=struct.unpack_from('<I',geometry_raw,12)[0];geometry=json.loads(geometry_raw[20:20+geometry_length]);geometry_bin=memoryview(geometry_raw)[28+geometry_length:]
def geometry_array(index):
    a=geometry['accessors'][index];v=geometry['bufferViews'][a['bufferView']];dtype={5126:'<f4',5125:'<u4'}[a['componentType']];width={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
    return np.frombuffer(geometry_bin,dtype=dtype,count=a['count']*width,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,width)
primitive=geometry['meshes'][0]['primitives'][0];attributes=primitive['attributes']
p=orient(geometry_array(attributes['POSITION'])).astype('<f4');n=orient(geometry_array(attributes['NORMAL']),True).astype('<f4');uv=geometry_array(attributes['TEXCOORD_0']).astype('<f4');f=geometry_array(primitive['indices']).reshape(-1,3).astype('<u4')
n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-8)
image_view=source['bufferViews'][source['images'][0]['bufferView']]
texture=Image.open(io.BytesIO(bytes(binary[image_view.get('byteOffset',0):image_view.get('byteOffset',0)+image_view['byteLength']]))).convert('RGB')
original_texture=list(texture.size);texture.thumbnail((4096,4096),Image.Resampling.LANCZOS)
image_io=io.BytesIO();texture.save(image_io,format='JPEG',quality=95,subsampling=0,optimize=True);texture_bytes=image_io.getvalue()

# Roots and feet have no moving influence. The blade above the head receives a
# single arm transform, preserving its straight shape during the gesture.
x,y,z=p.T
support=smooth(.55,2.7,y)
head=smooth(4.52,4.82,y)*smooth(-.65,-.25,x)*(1-smooth(.50,.80,x))*(1-smooth(5.15,5.35,y))
sword=np.maximum(smooth(.25,.80,-x)*smooth(4.10,4.65,y),smooth(5.20,5.30,y))
arm=smooth(.40,.85,x)*smooth(3.85,4.15,y)*(1-smooth(4.90,5.15,y))
cloth=smooth(.65,1.3,y)*(1-smooth(3.45,3.95,y))*smooth(.25,.65,np.abs(x))*.75
limbs=np.c_[arm,sword,head,cloth];limbs/=np.maximum(1,limbs.sum(axis=1,keepdims=True))
weights=np.c_[1-support,support*(1-limbs.sum(axis=1)),limbs*support[:,None]]
joint_indices=np.argsort(-weights,axis=1)[:,:4];joint_weights=np.take_along_axis(weights,joint_indices,axis=1);joint_weights/=joint_weights.sum(axis=1,keepdims=True)
joint_weights=joint_weights.astype('<f4');joint_indices=joint_indices.astype('u1');joint_indices[joint_weights==0]=0
pivots=np.array([[0,0,0],[.1,3.2,0],[.35,4.25,.1],[-.25,4.25,.1],[.05,4.65,.15],[.1,2.3,-.1]],float)
parents=[None,0,1,1,1,1]
nodes=[{'name':'Motherland_Call','children':[2]}, {'name':'Motherland_mesh','mesh':0,'skin':0}]
for j,pivot in enumerate(pivots):
    translation=pivot if parents[j] is None else pivot-pivots[parents[j]]
    node={'name':['Base_fixa','Respiracao','Braco_aberto','Braco_espada','Cabeca','Vestido'][j],'translation':translation.tolist()}
    children=[2+k for k in range(len(pivots)) if parents[k]==j]
    if children:node['children']=children
    nodes.append(node)

blob=bytearray();views=[];accessors=[]
def add_view(data,target=None):
    while len(blob)%4:blob.append(0)
    view={'buffer':0,'byteOffset':len(blob),'byteLength':len(data)}
    if target:view['target']=target
    views.append(view);blob.extend(data);return len(views)-1
def accessor(array,component,kind,target=None,bounds=False):
    a={'bufferView':add_view(array.tobytes(),target),'componentType':component,'count':len(array),'type':kind}
    if bounds:a.update(min=array.min(axis=0).reshape(-1).tolist(),max=array.max(axis=0).reshape(-1).tolist())
    accessors.append(a);return len(accessors)-1
attrs={'POSITION':accessor(p,5126,'VEC3',34962,True),'NORMAL':accessor(n,5126,'VEC3',34962),'TEXCOORD_0':accessor(uv,5126,'VEC2',34962),
       'JOINTS_0':accessor(joint_indices,5121,'VEC4',34962),'WEIGHTS_0':accessor(joint_weights,5126,'VEC4',34962)}
indices=accessor(f.reshape(-1).astype('<u4'),5125,'SCALAR',34963)
inverse=np.tile(np.eye(4),(len(pivots),1,1));inverse[:,:3,3]=-pivots
ibm=accessor(inverse.transpose(0,2,1).astype('<f4').reshape(-1,16),5126,'MAT4')
times=np.linspace(0,DURATION,301).astype('<f4');ti=accessor(times,5126,'SCALAR',bounds=True);samplers=[];channels=[]
for j in range(1,len(pivots)):
    rotations=[];scales=[]
    for t in times:
        reach=gesture(t,[0,0,-.22,1,.86,-.52,.10,0,0])
        turn=gesture(t,[0,0,-.25,.9,1,-.65,.12,0,0])
        cloth=gesture(t,[0,0,-.1,.55,1,-.85,.3,0,0])
        angles={1:(2.5*reach,-7*turn,-2*reach),2:(-10*reach,-15*turn,32*reach),3:(6*reach,-9*turn,18*reach),4:(-4*reach,20*turn,3*reach),5:(5*cloth,0,8*cloth)}
        rotations.append(qxyz(*(math.radians(angle) for angle in angles[j])))
        scales.append([1+.006*reach,1+.003*reach,1+.008*reach])
    rotations=np.array(rotations,dtype='<f4');rotations[-1]=rotations[0]
    samplers.append({'input':ti,'output':accessor(rotations,5126,'VEC4'),'interpolation':'LINEAR'});channels.append({'sampler':len(samplers)-1,'target':{'node':j+2,'path':'rotation'}})
    if j==1:
        scales=np.array(scales,dtype='<f4');scales[-1]=scales[0]
        samplers.append({'input':ti,'output':accessor(scales,5126,'VEC3'),'interpolation':'LINEAR'});channels.append({'sampler':len(samplers)-1,'target':{'node':j+2,'path':'scale'}})
image_view=add_view(texture_bytes)
doc={'asset':{'version':'2.0','generator':'Anima Art 3D - UV-preserving optimized and animated scan','extras':source['asset'].get('extras',{})},'scene':0,'scenes':[{'name':'Motherland_Calls','nodes':[0,1]}],
     'nodes':nodes,'meshes':[{'name':'Motherland_optimized','primitives':[{'attributes':attrs,'indices':indices,'material':0}]}],
     'skins':[{'name':'Gesto_de_convocacao','inverseBindMatrices':ibm,'skeleton':2,'joints':list(range(2,2+len(pivots)))}],
     'animations':[{'name':'Gesto_de_Convocacao','samplers':samplers,'channels':channels}],
     'materials':[{'name':'Original_photographic_texture','doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':1},'extensions':{'KHR_materials_unlit':{}}}],
     'images':[{'bufferView':image_view,'mimeType':'image/jpeg'}],'textures':[{'sampler':0,'source':0}],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],
     'extensionsUsed':['KHR_materials_unlit'],'buffers':[{'byteLength':len(blob)}],'bufferViews':views,'accessors':accessors}
metadata=json.dumps(doc,separators=(',',':')).encode();metadata+=b' '*((-len(metadata))%4);blob+=b'\0'*((-len(blob))%4)
glb=struct.pack('<III',0x46546c67,2,28+len(metadata)+len(blob))+struct.pack('<II',len(metadata),0x4e4f534a)+metadata+struct.pack('<II',len(blob),0x004e4942)+blob
OUT.write_bytes(glb)
report={'sourceFile':SOURCE.name,'sourceBytes':len(raw),'sourceSha256':hashlib.sha256(raw).hexdigest(),'sourceTriangles':source_triangles,'sourceAttribution':source['asset'].get('extras',{}),
        'path':str(OUT.relative_to(ROOT)).replace('\\','/'),'bytes':len(glb),'sha256':hashlib.sha256(glb).hexdigest(),'triangles':len(f),'vertices':len(p),'drawCalls':1,'originalTexture':original_texture,
        'colourMode':'original photographic texture with original UV charts','textureSize':list(texture.size),'textureBytes':len(texture_bytes),'textureSha256':hashlib.sha256(texture_bytes).hexdigest(),'simplification':geometry['asset']['extras'],
        'animation':'Gesto_de_Convocacao','durationSeconds':DURATION,'fixedFeet':True,'movingJoints':5,
        'motionProfile':'expressive calling pose with anticipation, counter-movement and delayed cloth',
        'peakJointDegrees':{'torsoYaw':7,'freeArmLift':32,'swordArmSweep':18,'headTurn':20,'clothSway':8}}
(Path(__file__).parent/'motherland-modelo.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print(json.dumps(report,indent=2),flush=True)
