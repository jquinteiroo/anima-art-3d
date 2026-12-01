const smooth=(a,b,value)=>{const x=Math.max(0,Math.min(1,(value-a)/(b-a)));return x*x*(3-2*x);};
export function monumentEnvelope(time,duration=12){return smooth(0,1,Math.max(0,Math.min(1,(time-1)/2,(duration-1-time)/2)));}
export function thinkerPose(time){
  const envelope=monumentEnvelope(time);
  return {yaw:.23*Math.sin((time-1)*Math.PI/5)*envelope,nod:.075*Math.sin((time-1)*Math.PI/5)*envelope,breath:.006*(1-Math.cos(time*Math.PI/2))*envelope};
}
export function thinkerPoint(x,y,z,pose,out=[0,0,0]){
  const head=smooth(.70,.88,y),chest=smooth(.39,.62,y)*(1-smooth(.78,.95,y));
  const yaw=pose.yaw*head,nod=pose.nod*head,px=x+.10,py=y-.80,pz=z;
  const sinY=Math.sin(yaw),cosY=Math.cos(yaw),sinX=Math.sin(nod),cosX=Math.cos(nod);
  const nx=px*cosY+pz*sinY,nz=pz*cosY-px*sinY;
  out[0]=nx-.10+x*pose.breath*chest;
  out[1]=py*cosX-nz*sinX+.80+pose.breath*chest*.4;
  out[2]=py*sinX+nz*cosX+pose.breath*chest;
  return out;
}

export function babelPeopleLayout(){
  const people=[];
  for(let group=0;group<8;group++)for(let member=0;member<3;member++){
    const angle=group*Math.PI/4+.13*(member-1),radius=.245+(group%3)*.038+(member===1?.015:0);
    people.push({x:Math.sin(angle)*radius,z:Math.cos(angle)*radius,height:.0175*(.93+.06*member),angle:angle+Math.PI,walking:member===2,phase:group*.6,color:group%4});
  }
  return people;
}
