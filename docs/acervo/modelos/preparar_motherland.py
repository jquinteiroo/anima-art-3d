"""Optimize the supplied textured scan and add a restrained calling gesture.

Requires NumPy, SciPy, Pillow and fast-simplification. The source stays intact.
python docs/acervo/modelos/preparar_motherland.py path/to/the_motherland_calls.glb
"""
from pathlib import Path
import os
os.environ.setdefault('OPENBLAS_NUM_THREADS','1')
import sys,json,struct,io,math,hashlib
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

ROOT=Path(__file__).resolve().parents[3]
try:
    import fast_simplification
except ImportError:
    sys.path.insert(0,str(ROOT.parent/'liberdade-stl/deps'))
    import fast_simplification

SOURCE=Path(sys.argv[1])
OUT=ROOT/'frontend/poc-mindar/models/acervo/motherland.glb'
DURATION=10.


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

positions=[];normals=[];uvs=[];faces=[];start=0;source_triangles=0
for index,mesh in enumerate(source['meshes']):
    primitive=mesh['primitives'][0];attrs=primitive['attributes'];p=orient(read(attrs['POSITION']));n=orient(read(attrs['NORMAL']),True);uv=read(attrs['TEXCOORD_0']);f=read(primitive['indices']).reshape(-1,3)
    source_triangles+=len(f)
    positions.append(p);normals.append(n);uvs.append(uv);faces.append(f.astype(np.int32)+start);start+=len(p)
original_p=np.concatenate(positions);original_n=np.concatenate(normals);original_uv=np.concatenate(uvs);original_f=np.concatenate(faces)
print('Welding the 21 source chunks into one surface...',flush=True)
_,first,inverse=np.unique(np.round(original_p,6),axis=0,return_index=True,return_inverse=True)
welded=original_p[first];wf=inverse[original_f].astype(np.int32)
print(f'Simplifying {len(wf)} source triangles...',flush=True)
p,f=fast_simplification.simplify(welded,wf,target_count=180000,agg=6,preserve_border=True)
if len(f)>220000:p,f=fast_simplification.simplify(p,f.astype(np.int32),target_count=180000,agg=6,preserve_border=False)
print(f'Optimized geometry: {len(p)} vertices, {len(f)} triangles',flush=True)
_,nearest=cKDTree(original_p).query(p);n=original_n[nearest];uv=original_uv[nearest]
p=p.astype('<f4');f=f.astype('<u4');n=n.astype('<f4')
n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-8)
image_view=source['bufferViews'][source['images'][0]['bufferView']]
texture=Image.open(io.BytesIO(bytes(binary[image_view.get('byteOffset',0):image_view.get('byteOffset',0)+image_view['byteLength']]))).convert('RGB')
original_texture=list(texture.size);texture.thumbnail((3072,3072),Image.Resampling.LANCZOS)
# Baking the source's stone colours into vertices removes atlas seams introduced
# by decimation, and avoids an 8K texture allocation on a phone. Keep the dense
# original file intact for future full-resolution texture/rig editing.
pixels=np.asarray(texture);srgb=pixels[np.clip((uv[:,1]*(texture.height-1)).astype(int),0,texture.height-1),np.clip((uv[:,0]*(texture.width-1)).astype(int),0,texture.width-1)]/255.
linear=np.where(srgb<=.04045,srgb/12.92,((srgb+.055)/1.055)**2.4)
colors=np.rint(np.clip(linear,0,1)*65535).astype('<u2')
colors=np.c_[colors,np.full(len(colors),65535,dtype='<u2')].astype('<u2')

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
attrs={'POSITION':accessor(p,5126,'VEC3',34962,True),'NORMAL':accessor(n,5126,'VEC3',34962),'COLOR_0':accessor(colors,5123,'VEC4',34962),
       'JOINTS_0':accessor(joint_indices,5121,'VEC4',34962),'WEIGHTS_0':accessor(joint_weights,5126,'VEC4',34962)}
accessors[attrs['COLOR_0']]['normalized']=True
indices=accessor(f.reshape(-1).astype('<u4'),5125,'SCALAR',34963)
inverse=np.tile(np.eye(4),(len(pivots),1,1));inverse[:,:3,3]=-pivots
ibm=accessor(inverse.transpose(0,2,1).astype('<f4').reshape(-1,16),5126,'MAT4')
times=np.linspace(0,DURATION,301).astype('<f4');ti=accessor(times,5126,'SCALAR',bounds=True);samplers=[];channels=[]
for j in range(1,len(pivots)):
    rotations=[];scales=[]
    for t in times:
        u=float(np.clip((t-.6)/(DURATION-1.2),0,1));edge=min(1,u/.15,(1-u)/.15);envelope=edge*edge*(3-2*edge);phase=2*math.pi*u
        wave=math.sin(phase)*envelope
        angles={1:(0,.012*wave,0),2:(.025*wave,-.05*wave,.15*wave),3:(.02*wave,.035*wave,-.065*wave),4:(0,.12*wave,0),5:(.035*math.sin(phase*2)*envelope,0,.06*math.sin(phase*2+.4)*envelope)}
        rotations.append(qxyz(*angles[j]));scales.append([1+.008*wave,1+.003*wave,1+.012*wave])
    rotations=np.array(rotations,dtype='<f4');rotations[-1]=rotations[0]
    samplers.append({'input':ti,'output':accessor(rotations,5126,'VEC4'),'interpolation':'LINEAR'});channels.append({'sampler':len(samplers)-1,'target':{'node':j+2,'path':'rotation'}})
    if j==1:
        scales=np.array(scales,dtype='<f4');scales[-1]=scales[0]
        samplers.append({'input':ti,'output':accessor(scales,5126,'VEC3'),'interpolation':'LINEAR'});channels.append({'sampler':len(samplers)-1,'target':{'node':j+2,'path':'scale'}})
doc={'asset':{'version':'2.0','generator':'Anima Art 3D - optimized and animated supplied scan','extras':source['asset'].get('extras',{})},'scene':0,'scenes':[{'name':'Motherland_Calls','nodes':[0,1]}],
     'nodes':nodes,'meshes':[{'name':'Motherland_optimized','primitives':[{'attributes':attrs,'indices':indices,'material':0}]}],
     'skins':[{'name':'Gesto_de_convocacao','inverseBindMatrices':ibm,'skeleton':2,'joints':list(range(2,2+len(pivots)))}],
     'animations':[{'name':'Gesto_de_Convocacao','samplers':samplers,'channels':channels}],
     'materials':[{'name':'Source_stone_colours','doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':0,'roughnessFactor':1},'extensions':{'KHR_materials_unlit':{}}}],
     'extensionsUsed':['KHR_materials_unlit'],'buffers':[{'byteLength':len(blob)}],'bufferViews':views,'accessors':accessors}
metadata=json.dumps(doc,separators=(',',':')).encode();metadata+=b' '*((-len(metadata))%4);blob+=b'\0'*((-len(blob))%4)
glb=struct.pack('<III',0x46546c67,2,28+len(metadata)+len(blob))+struct.pack('<II',len(metadata),0x4e4f534a)+metadata+struct.pack('<II',len(blob),0x004e4942)+blob
OUT.write_bytes(glb)
report={'sourceFile':SOURCE.name,'sourceBytes':len(raw),'sourceSha256':hashlib.sha256(raw).hexdigest(),'sourceTriangles':source_triangles,'sourceAttribution':source['asset'].get('extras',{}),
        'path':str(OUT.relative_to(ROOT)).replace('\\','/'),'bytes':len(glb),'sha256':hashlib.sha256(glb).hexdigest(),'triangles':len(f),'vertices':len(p),'drawCalls':1,'originalTexture':original_texture,'colourMode':'source photograph sampled into linear vertex colours; dense source kept intact',
        'animation':'Gesto_de_Convocacao','durationSeconds':DURATION,'fixedFeet':True,'movingJoints':5}
(Path(__file__).parent/'motherland-modelo.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print(json.dumps(report,indent=2),flush=True)
