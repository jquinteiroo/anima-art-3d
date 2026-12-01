import {field as legacyField,polygon,smooth} from '../estudos/fields.mjs';

export const EXPRESSIVE_PROFILE='expressive-v1';
const crest=[[0,.05],[.14,.035],[.32,.11],[.46,.225],[.59,.30],[.65,.405],[.57,.43],[.48,.36],[.395,.36],[.32,.40],[.30,.51],[.20,.60],[0,.72]];
const boat=[[.24,.78],[.34,.83],[.47,.86],[.64,.87],[.80,.845],[.78,.92],[.64,.96],[.46,.955],[.32,.89]];
const fuji=[[.50,.72],[.55,.65],[.585,.605],[.63,.67],[.68,.72]];
const nearSkirt=[[.31,.51],[.415,.50],[.47,.55],[.57,.67],[.60,.73],[.52,.80],[.42,.85],[.27,.82],[.16,.75],[.18,.64],[.25,.56]];
const middleSkirt=[[.59,.40],[.655,.405],[.70,.43],[.79,.465],[.78,.51],[.71,.55],[.63,.56],[.55,.535],[.52,.48],[.54,.44]];
const raisedArm=[[.565,.39],[.59,.37],[.56,.295],[.54,.23],[.525,.22],[.529,.28],[.54,.34]];
const tree=[[.75,.64],[.78,.42],[.8,.23],[.85,.01],[.88,.015],[.89,.27],[.95,.42],[.97,.62],[.92,.71],[.78,.73]];
const mountains=[[.15,.58],[.25,.50],[.37,.55],[.45,.48],[.57,.50],[.64,.54],[.78,.49],[.85,.56],[.94,.55],[1,.60],[1,.74],[0,.74]];

export function expressiveField(id,x,y,rgb=[0,0,0]){
  if(id==='iris')return legacyField(id,x,y,rgb);
  const edge=smooth(0,.045,x)*(1-smooth(.955,1,x))*smooth(0,.045,y)*(1-smooth(.955,1,y));
  let depth=0,a=0,b=0,c=0;
  if(id==='onda'){
    const mountain=polygon(x,y,fuji,.035),vessel=polygon(x,y,boat,.055),curl=polygon(x,y,crest,.065);
    a=curl*(1-vessel)*(1-mountain);b=smooth(.66,.82,y)*(1-vessel)*(1-mountain);c=vessel*(1-mountain);
    depth=.07*a+.10*b+.035*c;
  }else if(id==='danca'){
    const near=polygon(x,y,nearSkirt,.06),middle=polygon(x,y,middleSkirt,.045);
    // Movable cloth begins below the faces; legs/feet and the teacher stay fixed.
    a=near*smooth(.50,.61,y);b=middle*smooth(.405,.46,y);c=polygon(x,y,raisedArm,.018);
    depth=.025*smooth(.45,1,y)+.055*near+.035*middle;
  }else if(id==='campo'){
    const treeMask=polygon(x,y,tree,.045),ridge=polygon(x,y,mountains,.035);
    a=(1-smooth(.43,.56,y))*(1-treeMask)*(1-ridge);
    b=smooth(.70,.83,y)*(1-treeMask);c=treeMask*(1-smooth(.55,.73,y));
    depth=.02*smooth(.38,.6,y)+.075*treeMask+.065*b;
  }else throw new Error('Unsupported expressive painting: '+id);
  return [depth*edge,a*edge,b*edge,c*edge];
}

const shaders={
  onda:`
    float swell=sin(t*1.05);
    float curlHeight=smoothstep(.42,.92,uv.y);
    dx=aField.y*(.036*swell+.010*sin(t*2.1+uv.y*9.0))*curlHeight
      +aField.z*.018*sin(t*1.35-uv.x*12.0)+aField.w*.008*sin(t*1.05+.35);
    dy=aField.y*.026*cos(t*1.05)*curlHeight+aField.z*.009*sin(t*1.35-uv.x*12.0)
      +aField.w*.014*cos(t*1.05+.35);
    dz=aField.y*.022*swell+aField.z*.012*sin(t*1.35-uv.x*12.0);`,
  campo:`
    float heightFromRoot=smoothstep(.27,.86,uv.y)*(1.0-smoothstep(.86,1.0,uv.y));
    dx=aField.y*(.018*sin(t*.65+uv.y*7.0)+.005*sin(t*1.1+uv.x*9.0))
      +aField.z*(.020*sin(t*1.5-uv.x*15.0)+.004*sin(t*2.3-uv.x*24.0))
      +aField.w*.028*sin(t*1.05)*heightFromRoot;
    dy=aField.y*.007*cos(t*.65+uv.x*7.0)+aField.z*.005*sin(t*2.1-uv.x*19.0);
    dz=aField.z*.012*sin(t*1.5-uv.x*15.0)+aField.w*.010*cos(t*1.05)*heightFromRoot;`,
  danca:`
    float nearBeat=sin(t*1.35);
    float middleBeat=sin(t*1.1+1.2);
    dx=aField.y*(.030*nearBeat+.006*sin(t*2.7+uv.y*19.0))
      +aField.z*(.021*middleBeat+.004*sin(t*2.2+uv.y*22.0));
    dy=aField.y*.009*cos(t*1.35+uv.x*10.0)+aField.z*.006*cos(t*1.1+.8);
    dz=aField.y*.018*sin(t*1.35+uv.x*9.0)+aField.z*.012*cos(t*1.1);
    float armAngle=.085*sin(t*1.1);
    float armX=uv.x-.58;
    float armY=uv.y-.62;
    dx+=aField.w*((cos(armAngle)-1.0)*armX-sin(armAngle)*armY);
    dy+=aField.w*(sin(armAngle)*armX+(cos(armAngle)-1.0)*armY);`
};

export function getPaintingMotion(id,profile){
  // Iris deliberately keeps the exact approved legacy masks and shader.
  return profile===EXPRESSIVE_PROFILE&&shaders[id]?{id:EXPRESSIVE_PROFILE,field:expressiveField,shader:shaders[id]}:null;
}
