'use strict';

function makeNavigation(width, depth, furniture, minX=0, minY=0) {
  const radius = .24;
  const solid=box=>box.blocks?.()??true;
  const bucketSize=4;
  const bucket=coordinate=>Math.floor(coordinate/bucketSize);
  const buckets=new Map();

  function reindexCollision() {
    buckets.clear();
    for(const box of furniture) {
      const left=bucket(box.x),top=bucket(box.y);
      const entry={box,left,top};
      for(let y=top;y<=bucket(box.y+box.d);y++) for(let x=left;x<=bucket(box.x+box.w);x++) {
        const key=x+','+y;
        if(!buckets.has(key)) buckets.set(key,[]);
        buckets.get(key).push(entry);
      }
    }
  }

  function someObstacle(minX,minY,maxX,maxY,intersects) {
    const left=bucket(minX),top=bucket(minY);
    for(let y=top;y<=bucket(maxY);y++) for(let x=left;x<=bucket(maxX);x++) {
      const entries=buckets.get(x+','+y);
      if(!entries) continue;
      for(const entry of entries) {
        // Test a box at the first bucket shared by the query and the box.
        if(x===Math.max(left,entry.left)&&y===Math.max(top,entry.top)&&intersects(entry.box)) return true;
      }
    }
    return false;
  }

  reindexCollision();
  const byId = Object.fromEntries(furniture.map(item => [item.id,item]));
  const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
  const center = item => {
    const box = byId[item.target];
    return box ? { x: box.x + box.w / 2, y: box.y + box.d / 2 } : { x: item.x, y: item.y };
  };
  const distance = (point, item) => {
    const box = byId[item.target];
    if (!box) return Math.hypot(point.x - item.x, point.y - item.y);
    return Math.hypot(
      Math.max(box.x - point.x, 0, point.x - box.x - box.w),
      Math.max(box.y - point.y, 0, point.y - box.y - box.d),
    );
  };
  const reach = item => item.reach ?? (item.target ? .93 : .92);
  const inBounds=(x,y,margin=0)=>x>=minX+margin&&y>=minY+margin&&x<=minX+width-margin&&y<=minY+depth-margin;
  function canStand(x, y, other) {
    if (!inBounds(x,y,.27)) return false;
    if (other && Math.hypot(x - other.x, y - other.y) < .54) return false;
    return !someObstacle(x-radius,y-radius,x+radius,y+radius,box => solid(box)&&Math.hypot(
      Math.max(box.x - x, 0, x - box.x - box.w),
      Math.max(box.y - y, 0, y - box.y - box.d),
    ) < radius);
  }
  function nearbyStanding(point,other,limit) {
    if(!inBounds(point.x,point.y)) return null;
    if(canStand(point.x,point.y,other)) return point;
    for(let radius=.25;radius<=limit;radius+=.25) {
      const count=Math.ceil(12+radius*8);
      for(let index=0;index<count;index++) {
        const angle=index*2*Math.PI/count;
        const x=point.x+Math.cos(angle)*radius,y=point.y+Math.sin(angle)*radius;
        if(canStand(x,y,other)) return {x,y};
      }
    }
    return null;
  }

  function segmentIsOpen(from, to, other, padding, ignored = null) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const lengthSquared = dx * dx + dy * dy;
    if (!lengthSquared) return true;

    const crossesCircle = (x, y, r) => {
      const t = Math.min(1, Math.max(0, ((x - from.x) * dx + (y - from.y) * dy) / lengthSquared));
      return (from.x + dx * t - x) ** 2 + (from.y + dy * t - y) ** 2 < r * r;
    };
    const crossesRectangle = (left, top, right, bottom) => {
      if (!dx && (from.x <= left || from.x >= right)) return false;
      if (!dy && (from.y <= top || from.y >= bottom)) return false;
      const x1 = dx ? (left - from.x) / dx : -Infinity;
      const x2 = dx ? (right - from.x) / dx : Infinity;
      const y1 = dy ? (top - from.y) / dy : -Infinity;
      const y2 = dy ? (bottom - from.y) / dy : Infinity;
      return Math.max(0, Math.min(x1,x2), Math.min(y1,y2)) <
        Math.min(1, Math.max(x1,x2), Math.max(y1,y2));
    };
    if (other && crossesCircle(other.x, other.y, .54)) return false;
    const minX = Math.min(from.x, to.x);
    const maxX = Math.max(from.x, to.x);
    const minY = Math.min(from.y, to.y);
    const maxY = Math.max(from.y, to.y);
    // Inflate the furniture by the player's radius using two strips and four corner circles.
    return !someObstacle(minX-padding,minY-padding,maxX+padding,maxY+padding,box => {
      const {id,x,y,w,d}=box;
      if(id===ignored||!solid(box)) return false;
      const right = x + w;
      const bottom = y + d;
      if (maxX <= x - padding || minX >= right + padding || maxY <= y - padding || minY >= bottom + padding) return false;
      return crossesRectangle(x - padding,y,right + padding,bottom) ||
        crossesRectangle(x,y - padding,right,bottom + padding) ||
        crossesCircle(x,y,padding) || crossesCircle(right,y,padding) ||
        crossesCircle(x,bottom,padding) || crossesCircle(right,bottom,padding);
    });
  }

  function clearSegment(from,to,other) {
    return canStand(to.x,to.y,other) && segmentIsOpen(from,to,other,radius);
  }

  function canInteract(from,item,margin=0) {
    if (distance(from,item)>reach(item)-margin) return false;
    const box=byId[item.target];
    const point=box?{x:clamp(from.x,box.x,box.x+box.w),y:clamp(from.y,box.y,box.y+box.d)}:center(item);
    return segmentIsOpen(from,point,null,.045,item.target);
  }

  // Earlier insertions win ties, as with the original ordered frontier.
  function pathFrontier() {
    const heap=[];
    const earlier=(a,b)=>a.estimate<b.estimate||a.estimate===b.estimate&&a.order<b.order;
    function push(entry) {
      let index=heap.length;
      heap.push(entry);
      while(index>0) {
        const parent=(index-1)>>1;
        if(!earlier(entry,heap[parent])) break;
        heap[index]=heap[parent];
        index=parent;
      }
      heap[index]=entry;
    }
    function pop() {
      const result=heap[0],last=heap.pop();
      if(!heap.length) return result;
      let index=0;
      while(index*2+1<heap.length) {
        let child=index*2+1;
        if(child+1<heap.length&&earlier(heap[child+1],heap[child])) child++;
        if(!earlier(heap[child],last)) break;
        heap[index]=heap[child];
        index=child;
      }
      heap[index]=last;
      return result;
    }
    return {push,pop,get size(){return heap.length;}};
  }

  const step=.32;
  const firstCol=Math.floor(minX/step);
  const cols=Math.ceil((minX+width)/step)-firstCol;
  const firstRow=Math.floor(minY/step);
  const rows=Math.ceil((minY+depth)/step)-firstRow;
  const cells=cols*rows;
  let workspace;

  function findPath(from, destination, other, interaction = null, allowedSegment) {
    const canTravel=allowedSegment??((a,b)=>clearSegment(a,b,other));
    if(!interaction&&!canStand(destination.x,destination.y,other)) return null;
    const pointAt = index => ({ x: (index % cols + firstCol + .5) * step, y: (Math.floor(index / cols) + firstRow + .5) * step });
    const nearby = point => Math.hypot(point.x - destination.x, point.y - destination.y);
    const goal = point => interaction ? canInteract(point,interaction,.045) : nearby(point) <= .25 && canTravel(point,destination);
    if (!interaction && canTravel(from,destination)) return [destination];
    if (goal(from)) return [];

    // Keep one workspace per map. Repeated clicks reuse the arrays, while
    // independent maps and direct-line routes need no additional allocations.
    workspace??={scores:new Float64Array(cells),previous:new Int32Array(cells),opened:new Int32Array(cells)};
    const {scores,previous,opened}=workspace;
    scores.fill(Infinity);
    opened.fill(0);
    const open=pathFrontier();
    let insertions=0;
    const enqueue=(index,cost,point)=>{
      if(!opened[index]) opened[index]=++insertions;
      open.push({index,cost,order:opened[index],estimate:cost+nearby(point)});
    };
    const result = [];
    const startCol = Math.floor(from.x / step)-firstCol;
    const startRow = Math.floor(from.y / step)-firstRow;
    for (let y = Math.max(0, startRow - 2); y <= Math.min(rows - 1, startRow + 2); y++) {
      for (let x = Math.max(0, startCol - 2); x <= Math.min(cols - 1, startCol + 2); x++) {
        const index = y * cols + x;
        const p = pointAt(index);
        if (!canTravel(from,p)) continue;
        previous[index]=-1;
        scores[index] = Math.hypot(p.x - from.x, p.y - from.y);
        enqueue(index,scores[index],p);
      }
    }
    while (open.size) {
      const {index:current,cost,order}=open.pop();
      if(opened[current]!==order||scores[current]!==cost) continue;
      opened[current]=0;
      const p = pointAt(current);
      if (goal(p)) {
        for (let index = current; index !== -1; index = previous[index]) result.push(pointAt(index));
        result.reverse();
        if (!interaction) result.push(destination);
        const waypoints = [];
        let start = from;
        for (let i = 0; i < result.length; i++) {
          let end = i;
          while (end + 1 < result.length && canTravel(start,result[end+1])) end++;
          start = result[end];
          waypoints.push(start);
          i = end;
        }
        return waypoints;
      }
      for (const [dx, dy] of [[1,0], [-1,0], [0,1], [0,-1], [1,1], [-1,1], [1,-1], [-1,-1]]) {
        const x = current % cols + dx;
        const y = Math.floor(current / cols) + dy;
        if (x < 0 || x >= cols || y < 0 || y >= rows) continue;
        const next = y * cols + x;
        const cost = scores[current] + step * Math.hypot(dx, dy);
        if (cost >= scores[next]) continue;
        const point=pointAt(next);
        if(!canTravel(p,point)) continue;
        scores[next] = cost;
        previous[next] = current;
        enqueue(next,cost,point);
      }
    }
    return null;
  }

  return { byId, center, distance, reach, inBounds, canStand, nearbyStanding, canInteract, clearSegment, findPath, reindexCollision };
}

const House = (() => {
  const width = 16;
  const depth = 14;
  const view = {width:1000,height:650,x:462,y:143,tileX:27.2,tileY:13.5,
    frame:{x:493,y:311,width:864,height:560}};
  const rooms=[
    {id:'living',name:'Living room',x:0,y:7,w:8,d:7},
    {id:'bedroom',name:'Bedroom',x:0,y:0,w:8,d:7},
    {id:'kitchen',name:'Kitchen',x:8,y:0,w:8,d:7},
    {id:'laundry',name:'Restroom & laundry',x:8,y:7,w:8,d:7},
  ];
  const project = (x, y, z = 0) => ({
    x: view.x + (x - y) * view.tileX,
    y: view.y + (x + y) * view.tileY - z,
  });
  const unproject = (x, y) => ({
    x: ((x - view.x) / view.tileX + (y - view.y) / view.tileY) / 2,
    y: ((y - view.y) / view.tileY - (x - view.x) / view.tileX) / 2,
  });
  let privacyClosed=false;
  const furniture = [
    { id:'bed',type:'bed',x:.56,y:.58,w:4.06,d:2.86 },
    { id:'bedside',type:'bedside',x:4.9,y:.58,w:1.12,d:1.16 },
    { id:'wardrobe',type:'wardrobe',x:.44,y:4.02,w:1.17,d:1.58 },
    { id:'bedroom-divider',type:'divider',x:.10,y:6.86,w:2.80,d:.24 },
    { id:'hall-divider',type:'divider',x:7.86,y:.07,w:.24,d:2.35 },
    { id:'utility-divider',type:'divider',x:14.12,y:6.86,w:1.72,d:.24 },
    { id:'sofa',type:'sofa',x:.52,y:7.58,w:1.63,d:3.54 },
    { id:'tea-table',type:'table',x:2.66,y:8.34,w:1.06,d:1.90 },
    { id:'radio',type:'radio',x:.48,y:11.46,w:1.12,d:.85 },
    { id:'living-plant',type:'plant',x:2.14,y:11.66,w:.64,d:.61,color:'terracotta' },
    { id:'pantry',type:'pantry',x:8.31,y:.42,w:1.17,d:1.30 },
    { id:'sink',type:'sink',x:9.60,y:.42,w:2.40,d:1.30 },
    { id:'stove',type:'stove',x:12.13,y:.42,w:2.61,d:1.30 },
    { id:'dining-table',type:'dining',x:11.36,y:3.83,w:2.15,d:1.50 },
    { id:'dining-stool',type:'floor-seat',x:10.36,y:4.20,w:.73,d:.76,facing:'se' },
    { id:'dining-chair-east',type:'floor-seat',x:13.78,y:4.20,w:.73,d:.76,facing:'nw' },
    { id:'trash-bin',type:'bin',x:14.70,y:2.71,w:.66,d:.61 },
    { id:'wash-tub',type:'wash',x:10.48,y:7.67,w:1.57,d:1.38 },
    { id:'fold-table',type:'fold',x:13.12,y:7.74,w:1.48,d:1.46 },
    { id:'house-storage',type:'chest',x:9.05,y:12.42,w:1.55,d:.94 },
    { id:'washstand',type:'washstand',x:10.52,y:12.47,w:1.62,d:.96 },
    { id:'laundry-plant',type:'plant',x:11.82,y:13.21,w:.51,d:.51,color:'blue' },
    { id:'laundry-basket',type:'hamper',x:9.59,y:11.25,w:.67,d:.64 },
    { id:'bathroom-partition',type:'bath-screen',x:12.55,y:11.30,w:.15,d:2.70 },
    { id:'bathroom-entry-left',type:'bath-screen',x:12.70,y:11.30,w:.49,d:.16 },
    { id:'bathroom-entry-right',type:'bath-screen',x:14.59,y:11.30,w:1.41,d:.16 },
    { id:'bathroom-door',type:'privacy-door',x:13.19,y:11.30,w:1.40,d:.16,blocks:()=>privacyClosed },
    { id:'bathroom-toilet',type:'toilet',x:14.96,y:11.78,w:.70,d:.93 },
    { id:'bath-bucket',type:'bath-bucket',x:13.04,y:12.68,w:.72,d:.72 },
    { id:'bath-towels',type:'towels',x:15.72,y:12.94,w:.28,d:.79 },
  ];
  const chores = [
    { id: 'dust', category:'dust', label: 'Sweep the dust', room: 'Living room', x: 4.44, y: 8.53, tool: 'broom', pose: 'sweep', ms: 1200, energy: CharacterEnergy.costs.house.dust, bubble: 21, line: 'That floor feels lovely underfoot.' },
    { id: 'spill', category:'stain', label: 'Mop the spill', room: 'Kitchen', x: 9.38, y: 3.28, tool: 'mop', pose: 'mop', ms: 1400, energy: CharacterEnergy.costs.house.spill, bubble: 22, line: 'All dry. We can walk through now.' },
    { id: 'rubbish', category:'trash', label: 'Pick up the wrappers', room: 'Bedroom', x: 4.87, y: 4.26, tool: 'hands', pose: 'pick', ms: 900, energy: CharacterEnergy.costs.house.rubbish, bubble: 24, line: 'A little less clutter.' },
    { id: 'dishes', label: 'Wash the dishes', room: 'Kitchen', target: 'sink', tool: 'sponge', pose: 'dishes', ms: 1550, energy: CharacterEnergy.costs.house.dishes, bubble: 80, line: 'Clean dishes, ready for dinner.' },
    { id: 'laundry', label: 'Wash the clothes', room: 'Restroom & laundry', target: 'wash-tub', tool: 'soap', pose: 'wash', ms: 1600, energy: CharacterEnergy.costs.house.laundry, bubble: 56, line: 'The clean clothes are in the basket. Let’s take them to the folding table.' },
    { id: 'fold', label: 'Fold the laundry', room: 'Restroom & laundry', target: 'fold-table', tool: 'hands', pose: 'fold', ms: 1400, energy: CharacterEnergy.costs.house.fold, bubble: 61, line: 'Everything’s folded and ready to put away.' },
    { id: 'bedmake', category:'organize', label: 'Make the bed', room: 'Bedroom', target: 'bed', tool: 'hands', pose: 'fold', ms: 1050, energy: CharacterEnergy.costs.house.bedmake, bubble: 55, line: 'The bed is ready for tonight.' },
    { id: 'wipe', category:'furniture', label: 'Wipe the table', room: 'Living room', target: 'tea-table', tool: 'cloth', pose: 'wipe', ms: 1050, energy: CharacterEnergy.costs.house.wipe, bubble: 53, line: 'Now we can set out the tea.' },
    { id: 'organize', category:'organize', label: 'Put away the books', room: 'Living room', target: 'radio', tool: 'hands', pose: 'pick', ms: 1050, energy: CharacterEnergy.costs.house.organize, bubble: 52, line: 'Everything back in its place.' },
    { id: 'cook', label: 'Cook a meal', room: 'Kitchen', target: 'stove', tool: 'hands', pose: 'cook', ms: 1650, energy: CharacterEnergy.costs.house.cook, bubble: 91, line: 'The curry smells like home.' },
  ];
  const rests = [
    {id:'sit',kind:'rest',label:'Rest on the daybed',target:'sofa',pose:'sit',seat:[.69,.77],marker:[0,.84,44]},
    {id:'chair',kind:'rest',label:'Sit on the dining mat',target:'dining-stool',pose:'sit',seat:[.55,.55],marker:[0,.15,22]},
    {id:'sleep',kind:'rest',label:'Nap on the bed',target:'bed',pose:'sleep',seat:[.60,.52],marker:[-.43,.52,67]},
  ];
  const tools = [
    { id: 'hands', label: 'Hands', key: '1' },
    { id: 'broom', label: 'Broom', key: '2' },
    { id: 'mop', label: 'Mop', key: '3' },
    { id: 'sponge', label: 'Sponge', key: '4' },
    { id: 'soap', label: 'Laundry soap', key: '5' },
    { id: 'cloth', label: 'Cleaning cloth', key: '6' },
  ];
  const areaEditor=typeof AreaLayout==='undefined'?null:AreaLayout;
  areaEditor?.capture('house',furniture);
  areaEditor?.captureRooms(rooms,width,depth,furniture.find(item=>item.id==='bathroom-partition'));
  function replaceFurniture(documents) {
    if(!areaEditor) return;
    furniture.splice(0,furniture.length,...areaEditor.compile('house',documents));
  }
  replaceFurniture(areaEditor?.initial());
  let navigation = makeNavigation(width, depth, furniture);
  const stove=navigation.byId.stove;
  const cookStand={id:'cook-at-burners',x:stove.x+stove.w*.66,y:stove.y+stove.d+.52,reach:.28};
  const diningSeats={
    juju:{id:'seat-juju',target:'dining-stool'},
    thithi:{id:'seat-thithi',target:'dining-chair-east'},
  };
  const sleepPlaces={
    juju:{id:'bed-juju',x:3.95,y:3.77,reach:.24},
    thithi:{id:'bed-thithi',x:2.42,y:3.77,reach:.24},
  };
  const relaxSeats={
    juju:{id:'sofa-juju',x:2.46,y:8.02,reach:.22,seat:[.69,.25]},
    thithi:{id:'sofa-thithi',x:2.46,y:10.51,reach:.22,seat:[.69,.77]},
  };
  const sharedRests={
    juju:{...rests.find(item=>item.id==='chair'),id:'share-juju',seat:[.55,.55]},
    thithi:{id:'share-thithi',target:diningSeats.thithi.target,pose:'sit',seat:[.55,.55]},
  };
  function roomFrame(room) {
    const low=project(room.x,room.y,room.x===0||room.y===0?114:18).y;
    const high=project(room.x+room.w,room.y+room.d).y+16;
    const center=project(room.x+room.w/2,room.y+room.d/2);
    return {x:center.x,y:(low+high)/2,width:(room.w+room.d)*view.tileX+52,height:high-low};
  }
  function roomAt(point) {
    return rooms.find(room=>point.x>=room.x&&point.x<room.x+room.w&&
      point.y>=room.y&&point.y<room.y+room.d);
  }
  const home={setPrivacy:closed=>{privacyClosed=closed;},view,width,depth,rooms,roomFrame,roomAt,cookStand,diningSeats,sleepPlaces,relaxSeats,sharedRests,furniture,chores,rests,tools,project,unproject,...navigation};
  function alignStops() {
    const bed=navigation.byId.bed,sofa=navigation.byId.sofa;
    Object.assign(sleepPlaces.juju,{x:bed.x+3.39,y:bed.y+3.19});
    Object.assign(sleepPlaces.thithi,{x:bed.x+1.86,y:bed.y+3.19});
    Object.assign(relaxSeats.juju,{x:sofa.x+1.94,y:sofa.y+.44});
    Object.assign(relaxSeats.thithi,{x:sofa.x+1.94,y:sofa.y+2.93});
  }
  alignStops();
  home.applyStudio=documents=>{
    replaceFurniture(documents);
    navigation=makeNavigation(width,depth,furniture);
    Object.assign(home,navigation);
    alignStops();
  };
  return home;
})();
