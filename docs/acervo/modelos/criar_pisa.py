"""Original stylized Pisa model. Python + NumPy; produces an animated glTF 2 GLB.

Run from any directory: python docs/acervo/modelos/criar_pisa.py
Eight architectural levels, six arcaded galleries, 180 gallery columns and 12
bell-chamber columns. This is an artistic interpretation, not a measured survey.
"""
from pathlib import Path
import json
import math
import struct
import hashlib
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = ROOT / "frontend/poc-mindar/models/acervo/pisa.glb"
DURATION = 6.0
LEAN_DEGREES = -4.0
JOINT_COUNT = 16
JOINT_STEP = .5


class Mesh:
    def __init__(self):
        self.positions, self.normals, self.faces, self.materials = [], [], [], []

    def quad(self, points, material, normals=None):
        points = np.asarray(points, float)
        normal = np.cross(points[1]-points[0], points[2]-points[0])
        if np.linalg.norm(normal) < 1e-10:
            return
        if normals is None:
            normal /= np.linalg.norm(normal)
            normals = [normal]*4
        start = len(self.positions)
        self.positions.extend(points)
        self.normals.extend(normals)
        for face in [(0,1,2),(0,2,3)]:
            a,b,c = [points[i] for i in face]
            if np.linalg.norm(np.cross(b-a,c-a)) > 1e-10:
                self.faces.append(tuple(start+i for i in face))
                self.materials.append(material)

    def lathe(self, profile, material=0, segments=96, center=(0,0)):
        cx,cz = center
        for (r0,y0),(r1,y1) in zip(profile[:-1],profile[1:]):
            dr,dy = r1-r0,y1-y0
            length = math.hypot(dr,dy)
            if length < 1e-10:
                continue
            for i in range(segments):
                a,b = 2*math.pi*i/segments,2*math.pi*(i+1)/segments
                # Profile climbs on the outside. Tangent x profile gives outward normals.
                points = [(cx+r0*math.cos(a),y0,cz+r0*math.sin(a)),
                          (cx+r1*math.cos(a),y1,cz+r1*math.sin(a)),
                          (cx+r1*math.cos(b),y1,cz+r1*math.sin(b)),
                          (cx+r0*math.cos(b),y0,cz+r0*math.sin(b))]
                na = [dy/length*math.cos(a),-dr/length,dy/length*math.sin(a)]
                nb = [dy/length*math.cos(b),-dr/length,dy/length*math.sin(b)]
                self.quad(points,material,[na,na,nb,nb])

    def cylinder(self,radius,y0,y1,material=0,segments=96,center=(0,0)):
        # Nonzero inner rings avoid degenerate center quads; caps close with a fan.
        self.lathe([(radius,y0),(radius,y1)],material,segments,center)
        for y,up in [(y0,False),(y1,True)]:
            cx,cz=center
            for i in range(segments):
                a,b=2*math.pi*i/segments,2*math.pi*(i+1)/segments
                ring=[(cx+radius*math.cos(a),y,cz+radius*math.sin(a)),
                      (cx+radius*math.cos(b),y,cz+radius*math.sin(b))]
                points=[(cx,y,cz),ring[1],ring[0]] if up else [(cx,y,cz),ring[0],ring[1]]
                start=len(self.positions);self.positions.extend(points)
                self.normals.extend([(0,1 if up else -1,0)]*3)
                self.faces.append((start,start+1,start+2));self.materials.append(material)

    def arch(self,p0,p1,y,thickness=.025,depth=.05,material=0,segments=12):
        p0,p1=np.array(p0,float),np.array(p1,float)
        center=(p0+p1)/2;tangent=(p1-p0)/np.linalg.norm(p1-p0)
        outward=np.array([center[0],0,center[2]]);outward/=np.linalg.norm(outward)
        radius=np.linalg.norm(p1-p0)/2
        def point(angle,r,d):
            return center+tangent*(math.cos(angle)*r)+np.array([0,y+math.sin(angle)*r,0])+outward*d
        for i in range(segments):
            a,b=math.pi*i/segments,math.pi*(i+1)/segments
            for d,reverse in [(-depth/2,True),(depth/2,False)]:
                points=[point(a,radius,d),point(a,radius+thickness,d),point(b,radius+thickness,d),point(b,radius,d)]
                if reverse:points=points[::-1]
                # Orient front/back explicitly; winding is checked against the radial normal.
                expected=outward*(1 if d>0 else -1)
                if np.dot(np.cross(points[1]-points[0],points[2]-points[0]),expected)<0:points=points[::-1]
                self.quad(points,material)
            self.quad([point(a,radius,depth/2),point(b,radius,depth/2),point(b,radius,-depth/2),point(a,radius,-depth/2)],material)
            self.quad([point(a,radius+thickness,-depth/2),point(b,radius+thickness,-depth/2),point(b,radius+thickness,depth/2),point(a,radius+thickness,depth/2)],material)

    def column(self,x,z,y,height,material=0,r=.029):
        profile=[(r*1.5,y),(r*1.5,y+.022),(r,y+.04),(r*.88,y+.12),
                 (r*.84,y+height-.07),(r*1.05,y+height-.045),
                 (r*1.5,y+height-.035),(r*1.5,y+height)]
        self.lathe(profile,material,10,(x,z))


def build():
    tower,base=Mesh(),Mesh()
    base.cylinder(1.26,0,.10,4)
    base.lathe([(1.26,.09),(1.26,.12),(1.21,.16),(1.10,.16)],1)
    ground=.14
    # Ground storey: blind arcade, entrance and inset geometric marble ornaments.
    tower.cylinder(.94,ground,ground+1.33,0)
    tower.lathe([(1.08,ground),(1.08,ground+.06),(1.01,ground+.11),(.96,ground+.16)],1)
    for i in range(16):
        a=2*math.pi*i/16;b=2*math.pi*(i+1)/16
        p0=(.96*math.cos(a),0,.96*math.sin(a));p1=(.96*math.cos(b),0,.96*math.sin(b))
        tower.column(p0[0],p0[2],ground+.13,.79,1,.041)
        tower.arch(p0,p1,ground+.92,.045,.045,1,16)
        middle=(a+b)/2;radial=np.array([math.cos(middle),0,math.sin(middle)]);tangent=np.array([-math.sin(middle),0,math.cos(middle)])
        center=radial*.947+np.array([0,ground+1.18,0])
        points=[center+np.array([0,.085,0]),center+tangent*.075,center-np.array([0,.085,0]),center-tangent*.075]
        if np.dot(np.cross(points[1]-points[0],points[2]-points[0]),radial)<0:points=points[::-1]
        tower.quad(points,3)
    # Recessed dark entrance on the front. Decorative relief does not imply an interior.
    tower.quad([(-.14,ground+.02,.943),(.14,ground+.02,.943),(.14,ground+.65,.943),(-.14,ground+.65,.943)],3)
    tower.arch((-.145,0,.95),(.145,0,.95),ground+.65,.037,.035,1,16)
    for y in [ground+.4,ground+.78,ground+1.3]:
        tower.lathe([(.941,y),(.948,y+.012),(.941,y+.025)],2)
    # Six open galleries. Grouped primitives keep the draw-call count small.
    y=ground+1.36
    for level in range(6):
        tower.lathe([(.87,y),(1.09,y),(1.12,y+.045),(1.09,y+.085),(.87,y+.085)],1)
        tower.cylinder(.855,y+.075,y+.73,0)
        for i in range(30):
            a=2*math.pi*i/30;b=2*math.pi*(i+1)/30
            p0=(1.015*math.cos(a),0,1.015*math.sin(a));p1=(1.015*math.cos(b),0,1.015*math.sin(b))
            tower.column(p0[0],p0[2],y+.085,.43,(i+level)%3,.025)
            tower.arch(p0,p1,y+.515,.027,.055,1)
        tower.lathe([(.86,y+.64),(1.055,y+.64),(1.055,y+.68),(.99,y+.705),(.99,y+.73)],1)
        tower.lathe([(.857,y+.35),(.86,y+.36),(.857,y+.375)],2)
        y+=.73
    # Bell chamber has a smaller diameter and twelve wider arches.
    tower.lathe([(.70,y),(1.07,y),(1.10,y+.055),(1.04,y+.105),(.74,y+.105)],1)
    tower.cylinder(.59,y+.10,y+.94,0)
    for i in range(12):
        a=2*math.pi*i/12;b=2*math.pi*(i+1)/12
        p0=(.79*math.cos(a),0,.79*math.sin(a));p1=(.79*math.cos(b),0,.79*math.sin(b))
        tower.column(p0[0],p0[2],y+.12,.55,1,.034)
        tower.arch(p0,p1,y+.67,.044,.07,1,16)
    tower.lathe([(.59,y+.90),(.86,y+.90),(.89,y+.955),(.86,y+1.01),(.74,y+1.045),(.74,y+1.10)],1)
    tower.cylinder(.74,y+1.045,y+1.075,0)
    # Seven bronze bell shapes are small details behind the upper gallery.
    for i in range(7):
        a=2*math.pi*i/7
        tower.lathe([(.065,y+.23),(.075,y+.25),(.045,y+.29),(.032,y+.36),(.018,y+.38)],5,16,(.65*math.cos(a),.65*math.sin(a)))
    return base,tower


def bone_rotation(j,time):
    if j<4 or time<=.35 or time>=DURATION-.35:
        return [0.,0.,0.,1.]
    u=(time-.35)/(DURATION-.7)
    edge=max(0.,min(1.,u/.14,(1-u)/.16));envelope=edge*edge*(3-2*edge)
    phase=2*math.pi*1.85*u;lag=.10*(j-4)
    z=.060*(.68+.32*j/(JOINT_COUNT-1))*envelope*(math.sin(phase-lag)+.18*math.sin(2*phase-lag))
    x=.014*envelope*math.sin(phase-lag+.6)
    return [math.cos(z/2)*math.sin(x/2),math.sin(z/2)*math.sin(x/2),math.sin(z/2)*math.cos(x/2),math.cos(z/2)*math.cos(x/2)]


def export(base,tower):
    blob=bytearray();views=[];accessors=[]
    lean=math.radians(LEAN_DEGREES);rotation=np.array([[math.cos(lean),-math.sin(lean),0],[math.sin(lean),math.cos(lean),0],[0,0,1]])
    def accessor(array,component,kind,target=None,bounds=False):
        while len(blob)%4:blob.append(0)
        view={'buffer':0,'byteOffset':len(blob),'byteLength':array.nbytes}
        if target:view['target']=target
        views.append(view);blob.extend(array.tobytes())
        item={'bufferView':len(views)-1,'componentType':component,'count':len(array),'type':kind}
        if bounds:item.update(min=np.min(array,axis=0).reshape(-1).tolist(),max=np.max(array,axis=0).reshape(-1).tolist())
        accessors.append(item);return len(accessors)-1
    meshes=[];exported_vertices=0
    for mesh,name in [(base,'Base_fixa'),(tower,'Arcadas_e_campanario')]:
        data=np.c_[np.array(mesh.positions,dtype='<f4'),np.array(mesh.normals,dtype='<f4')]
        _,first,inverse=np.unique(np.round(data,6),axis=0,return_index=True,return_inverse=True)
        exported_vertices+=len(first)
        positions,normals=data[first,:3],data[first,3:]
        if mesh is tower:positions=positions@rotation.T;normals=normals@rotation.T
        p=accessor(positions.astype('<f4'),5126,'VEC3',34962,True)
        n=accessor(normals.astype('<f4'),5126,'VEC3',34962)
        attributes={'POSITION':p,'NORMAL':n}
        if mesh is tower:
            f=np.clip(data[first,1]/JOINT_STEP,0,JOINT_COUNT-1);low=np.floor(f).astype(int);high=np.minimum(low+1,JOINT_COUNT-1)
            joints=np.zeros((len(first),4),dtype='u1');joints[:,0]=low;joints[:,1]=high
            weights=np.zeros((len(first),4),dtype='<u2');weights[:,0]=np.rint((1-(f-low))*65535).astype('<u2');weights[:,1]=65535-weights[:,0]
            joints[weights==0]=0
            attributes['JOINTS_0']=accessor(joints,5121,'VEC4',34962)
            attributes['WEIGHTS_0']=accessor(weights,5123,'VEC4',34962);accessors[-1]['normalized']=True
        faces=inverse[np.array(mesh.faces)];materials=np.array(mesh.materials)
        component,dtype=(5123,'<u2') if len(first)<65536 else (5125,'<u4')
        primitives=[]
        for material in sorted(set(mesh.materials)):
            index=accessor(faces[materials==material].astype(dtype).reshape(-1),component,'SCALAR',34963)
            primitives.append({'attributes':attributes,'indices':index,'material':material})
        meshes.append({'name':name,'primitives':primitives})
    times=np.linspace(0,DURATION,181).astype('<f4');ti=accessor(times,5126,'SCALAR',bounds=True)
    samplers=[];channels=[]
    for j in range(4,JOINT_COUNT):
        rotations=np.array([bone_rotation(j,float(t)) for t in times],dtype='<f4');rotations[-1]=rotations[0]
        samplers.append({'input':ti,'output':accessor(rotations,5126,'VEC4'),'interpolation':'LINEAR'})
        channels.append({'sampler':len(samplers)-1,'target':{'node':3+j,'path':'rotation'}})
    inverse=np.tile(np.eye(4),(JOINT_COUNT,1,1));inverse[:,1,3]=-np.arange(JOINT_COUNT)*JOINT_STEP
    unlean=np.eye(4);unlean[:3,:3]=rotation.T;inverse=inverse@unlean
    inverse_accessor=accessor(inverse.transpose(0,2,1).astype('<f4').reshape(-1,16),5126,'MAT4')
    lean=math.radians(LEAN_DEGREES)
    nodes=[{'name':'Pedestal_imovel','mesh':0},
           {'name':'Inclinacao_original','rotation':[0,0,math.sin(lean/2),math.cos(lean/2)],'children':[3]},
           {'name':'Torre_de_Pisa','mesh':1,'skin':0}]
    for j in range(JOINT_COUNT):
        node={'name':f'Flexao_{j:02d}','translation':[0,JOINT_STEP if j else 0,0]}
        if j<JOINT_COUNT-1:node['children']=[4+j]
        nodes.append(node)
    colors=[(.82,.78,.67,1),(.94,.89,.78,1),(.66,.65,.59,1),(.13,.17,.15,1),(.43,.46,.38,1),(.26,.18,.075,1)]
    names=['Marmore','Cornijas_claras','Pedra_cinza','Rebaixos','Pedestal','Bronze_dos_sinos']
    doc={'asset':{'version':'2.0','generator':'Anima Art 3D - procedural Pisa',
                  'extras':{'interpretation':'Stylized architecture; original 4 degree lean; playful balance animation.',
                            'galleryLevels':6,'galleryColumns':180,'bellChamberColumns':12}},
         'scene':0,'scenes':[{'name':'Pisa','nodes':[0,1,2]}],
         'nodes':nodes,'skins':[{'name':'Flexao_elastica','inverseBindMatrices':inverse_accessor,'skeleton':3,'joints':list(range(3,3+JOINT_COUNT))}],
         'meshes':meshes,'materials':[{'name':name,'pbrMetallicRoughness':{'baseColorFactor':list(color),'metallicFactor':.6 if i==5 else 0,'roughnessFactor':.58 if i==5 else .85}} for i,(name,color) in enumerate(zip(names,colors))],
         'animations':[{'name':'Balanco_Elastico_Pisa','samplers':samplers,'channels':channels}],
         'buffers':[{'byteLength':len(blob)}],'bufferViews':views,'accessors':accessors}
    metadata=json.dumps(doc,separators=(',',':'),ensure_ascii=True).encode();metadata+=b' '*((-len(metadata))%4);blob+=b'\0'*((-len(blob))%4)
    glb=struct.pack('<III',0x46546c67,2,28+len(metadata)+len(blob))+struct.pack('<II',len(metadata),0x4e4f534a)+metadata+struct.pack('<II',len(blob),0x004e4942)+blob
    OUTPUT.parent.mkdir(parents=True,exist_ok=True);OUTPUT.write_bytes(glb)
    report={'path':str(OUTPUT.relative_to(ROOT)).replace('\\','/'),'bytes':len(glb),
            'triangles':len(base.faces)+len(tower.faces),'vertices':exported_vertices,
            'sourceVertices':len(base.positions)+len(tower.positions),'sha256':hashlib.sha256(glb).hexdigest(),
            'drawCalls':sum(len(mesh['primitives']) for mesh in meshes),'animation':'Balanco_Elastico_Pisa','durationSeconds':DURATION,'joints':JOINT_COUNT,
            'galleryColumns':180,'bellChamberColumns':12,'originalLeanDegrees':LEAN_DEGREES}
    (Path(__file__).parent/'pisa-modelo.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(report,indent=2))


if __name__=='__main__':
    export(*build())
