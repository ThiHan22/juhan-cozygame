'use strict';

const WorldTargets = (() => {
  // Art heights in canvas units for the visible faces over navigation footprints.
  const heights={bed:41,sofa:46,table:32,radio:41,wardrobe:89,pantry:93,sink:49,stove:58,
    dining:22,'floor-seat':8,washstand:73,toilet:25,'bath-bucket':33,'privacy-door':48,chair:36,bin:28,wash:31,fold:36,chest:35,shed:84,storage:39,clothesline:51,
    doghouse:61,'broken-fence':27,cottage:166,'village-house':120,'village-building':98,production:87,tropical:90,'landscape-plant':85,'outdoor-pot':19};
  function inFootprint(point,project,{x,y,w,d,z,base=0}) {
    const outline=[project(x,y+d,z),project(x,y,z),project(x+w,y,z),
      project(x+w,y,base),project(x+w,y+d,base),project(x,y+d,base)];
    return outline.every((a,index)=>{
      const b=outline[(index+1)%outline.length];
      return (b.x-a.x)*(point.y-a.y)-(b.y-a.y)*(point.x-a.x)>=-.01;
    });
  }

  function objectAt(point,map,objects) {
    const hits=new Map();
    for(const item of objects) {
      if(item.kind==='pond') continue;
      const prop=map.byId[item.prop??item.target];
      const boxes=item.touch??(prop?[{...prop,z:heights[prop.type]??8}]:[]);
      const center=map.center(item);
      const anchor=map.project(center.x,center.y);
      const box=boxes.find(shape=>inFootprint(point,map.project,shape));
      const hitBox=item.screenHit;
      const hit=hitBox?point.x>=hitBox.x&&point.x<=hitBox.x+hitBox.width&&
        point.y>=hitBox.y&&point.y<=hitBox.y+hitBox.height:
        box||(!boxes.length&&Math.hypot(point.x-anchor.x,(point.y-anchor.y+3)*1.35)<=15);
      if(!hit) continue;
      const id=item.prop??item.target??item.id;
      if(!hits.has(id)) hits.set(id,{depth:box?map.project(box.x+box.w,box.y+box.d).y:anchor.y,items:[]});
      hits.get(id).items.push(item);
    }
    return [...hits.values()].sort((a,b)=>b.depth-a.depth)[0]?.items??[];
  }

  function characterAt(point,project,characters) {
    return characters.map(character=>{
      const feet=project(character.x,character.y);
      const dx=point.x-feet.x;
      const dy=point.y-feet.y;
      const sleeping=character.pose==='sleep';
      const seatLift=character.pose==='sit'?Math.max(0,(character.seatHeight??15)-13):0;
      const hit=sleeping?dx>=-34&&dx<=28&&dy>=-57&&dy<=-16:
        Math.abs(dx)<=17&&dy>=-62-seatLift&&dy<=4-seatLift;
      return {id:character.id,hit,depth:feet.y};
    }).filter(entry=>entry.hit).sort((a,b)=>b.depth-a.depth)[0]?.id;
  }

  function spaceMarkers(points,gap) {
    const placed=[];
    const offsets=[[0,0],[0,-1],[-1,0],[1,0],[0,1],[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8],
      [0,-2],[-1.6,-1],[1.6,-1],[-1.6,1],[1.6,1],[0,2]];
    return points.map(point=>{
      const options=offsets.map(([x,y])=>({x:point.x+x*gap,y:point.y+y*gap}));
      const position=options.find(candidate=>placed.every(other=>Math.hypot(candidate.x-other.x,candidate.y-other.y)>=gap-.01))??point;
      placed.push(position);
      return {x:position.x-point.x,y:position.y-point.y};
    });
  }

  return {objectAt,characterAt,spaceMarkers,inFootprint,heights};
})();
