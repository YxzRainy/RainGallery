export const FLIGHT_BOUNDS={x:[-290,290],y:[-125,180],z:[-290,290]};

export const DESTINATIONS=[
  {id:'city',key:'1',label:'灯火之城',short:'灯城',position:[-2,23,0],yaw:0,description:'暖金灯火，梦境的起点。'},
  {id:'temple',key:'2',label:'星环圣殿',short:'星环',position:[-63,49,-35],yaw:-1.02,description:'向前游去，穿过缓慢旋转的星环。'},
  {id:'flower',key:'3',label:'云上花冠',short:'花冠',position:[35,38,-30],yaw:-2.09,description:'沿花瓣绕行，光的根系垂入云海。'},
  {id:'falls',key:'4',label:'倒流瀑布',short:'瀑布',position:[-22,-37,91],yaw:-.68,description:'水从深处升起，汇入悬浮的月蓝水球。'},
];

export function nearestDestination(position){
  let nearest=DESTINATIONS[0],distance=Infinity;
  for(const destination of DESTINATIONS){
    const p=destination.position,d=Math.hypot(position.x-p[0],position.y-p[1],position.z-p[2]);
    if(d<distance){distance=d;nearest=destination;}
  }
  return distance>150?null:nearest;
}
