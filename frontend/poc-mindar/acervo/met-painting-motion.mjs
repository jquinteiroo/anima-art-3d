import {smooth,polygon} from '../estudos/fields.mjs';

export const MET_PROFILE='met-v1';
// Image coordinates: X left-to-right, Y top-to-bottom. Protected rectangles
// are completely fixed inside their bounds, with a feather outside them.
function box(x,y,left,top,right,bottom,pad=.035){
  return smooth(left-pad,left,x)*(1-smooth(right,right+pad,x))*smooth(top-pad,top,y)*(1-smooth(bottom,bottom+pad,y));
}
const rightRocks=[[1,.435],[.93,.46],[.92,.51],[.795,.535],[.79,.63],[.74,.67],[.69,.74],[.66,.78],[.56,.785],[.55,.84],[.64,.88],[.64,.895],[.55,.91],[.49,.95],[.48,1],[1,1]];
const leftRocks=[[0,.63],[.14,.69],[.21,.75],[.23,.82],[.25,.91],[.33,.93],[.39,.97],[.47,1],[0,1]];
// Full protection up to the rock silhouette; feather only into the water.
function solidPolygon(x,y,points){return smooth(0,.5,polygon(x,y,points,.03));}
export const protectedRegions={
  gulf:{person:[.575,.375,.635,.56],boat:[.32,.48,.67,.67],horizon:[.05,.245,.73,.255]},
  cannon:{rightRocks:[.83,.60,.96,.94],leftRocks:[.025,.77,.14,.89],horizon:[.06,.28,.80,.30]}
};
export function metField(id,x,y){
  const edge=smooth(0,.04,x)*(1-smooth(.96,1,x))*smooth(0,.04,y)*(1-smooth(.96,1,y));
  let depth=0,a=0,b=0,c=0;
  if(id==='gulf'){
    const vessel=box(x,y,.285,.35,.72,.755,.04);
    a=smooth(.265,.35,y)*(1-vessel);
    c=box(x,y,.79,.05,.88,.22,.045);
    b=(1-smooth(.18,.235,y))*(1-c);
    depth=.035*a;
  }else if(id==='cannon'){
    const rocks=Math.max(solidPolygon(x,y,rightRocks),solidPolygon(x,y,leftRocks));
    a=smooth(.31,.37,y)*(1-rocks);
    b=box(x,y,.255,.325,.48,.365,.035)*smooth(.31,.325,y)*(1-rocks);
    c=1-smooth(.20,.26,y);
    depth=.04*a+.025*b;
  }else throw Error('Unsupported Met painting: '+id);
  return [depth*edge,a*edge,b*edge,c*edge];
}
const shaders={
  gulf:`
    float wave=sin(t*1.4-uv.x*14.0+uv.y*9.0);
    float foam=sin(t*2.15-uv.x*23.0+uv.y*16.0);
    dx=aField.y*(.022*wave+.006*foam)+aField.z*.014*sin(t*.42+uv.y*6.0)
      +aField.w*.014*sin(t*1.7+(uv.y-.8)*12.0);
    dy=aField.y*(.012*cos(t*1.4-uv.x*14.0+uv.y*9.0)+.003*foam)
      +aField.z*.003*cos(t*.42+uv.x*5.0)+aField.w*.005*cos(t*1.7+uv.y*9.0);
    dz=aField.y*.016*wave+aField.w*.007*sin(t*1.7);`,
  cannon:`
    float surge=sin(t*1.35-uv.y*18.0+uv.x*8.0);
    float foam=sin(t*2.0-uv.y*29.0+uv.x*12.0);
    dx=aField.y*(.018*surge+.005*foam)+aField.z*.014*sin(t*1.1)
      +aField.w*.012*sin(t*.33+uv.y*6.0);
    dy=aField.y*(.012*cos(t*1.35-uv.y*18.0+uv.x*8.0)+.003*foam)
      +aField.z*.020*cos(t*1.1+uv.x*8.0)+aField.w*.003*cos(t*.33+uv.x*5.0);
    dz=aField.y*.018*surge+aField.z*.025*sin(t*1.1);`
};
export function getMetPaintingMotion(id,profile){
  return profile===MET_PROFILE&&shaders[id]?{id:MET_PROFILE,field:metField,shader:shaders[id]}:null;
}
