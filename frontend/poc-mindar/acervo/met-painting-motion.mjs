import {smooth} from '../estudos/fields.mjs';

export const MET_PROFILE='met-v1';
// Image coordinates: X left-to-right, Y top-to-bottom. Protected rectangles
// are completely fixed inside their bounds, with a feather outside them.
function box(x,y,left,top,right,bottom,pad=.035){
  return smooth(left-pad,left,x)*(1-smooth(right,right+pad,x))*smooth(top-pad,top,y)*(1-smooth(bottom,bottom+pad,y));
}
export const protectedRegions={
  gulf:{person:[.575,.375,.635,.56],boat:[.32,.48,.67,.67],horizon:[.05,.245,.73,.255]},
  lake:{mountain:[.58,.38,.72,.61],island:[.145,.60,.27,.71],rocks:[.52,.84,.90,.94]}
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
  }else if(id==='lake'){
    const rocks=box(x,y,.44,.775,1.05,1.05,.045),grass=box(x,y,.20,.88,.49,1.05,.03);
    a=smooth(.73,.78,y)*(1-rocks)*(1-grass);
    b=1-smooth(.27,.34,y);
    depth=.025*a;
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
  lake:`
    float ripple=sin(uv.y*65.0-t*1.45+uv.x*6.0);
    float broad=sin(uv.y*26.0-t*.85);
    dx=aField.y*(.018*ripple+.006*broad)+aField.z*.018*sin(t*.38+uv.y*7.0);
    dy=aField.y*.005*cos(uv.y*45.0-t*1.2+uv.x*5.0)+aField.z*.003*cos(t*.38+uv.x*4.0);
    dz=aField.y*(.014*ripple+.005*broad);`
};
export function getMetPaintingMotion(id,profile){
  return profile===MET_PROFILE&&shaders[id]?{id:MET_PROFILE,field:metField,shader:shaders[id]}:null;
}
