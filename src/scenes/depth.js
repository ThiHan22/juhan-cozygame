'use strict';

const IsometricDepth = (() => {
  const foot=(item)=>item.draw?
    {x:item.x-.18,y:item.y-.18,w:.36,d:.36}:item;
  const fallback=(item)=>{
    const box=foot(item);
    return box.x+box.y+box.w+box.d;
  };

  function compare(first,second) {
    if(first.on && first.on===second.id) return 1;
    if(second.on && second.on===first.id) return -1;
    const a=foot(first),b=foot(second);
    // At a fixed projected x, the ray has y = x - offset. Compare the
    // occupied depth intervals along this ray, not the entire front edge.
    const left=Math.max(a.x-a.y-a.d,b.x-b.y-b.d);
    const right=Math.min(a.x+a.w-a.y,b.x+b.w-b.y);
    if(right-left<.015) return 0;
    const offset=(left+right)/2;
    const nearA=Math.min(a.x+a.w,a.y+a.d+offset);
    const nearB=Math.min(b.x+b.w,b.y+b.d+offset);
    const farA=Math.max(a.x,a.y+offset);
    const farB=Math.max(b.x,b.y+offset);
    if(nearA<=farB+.012) return -1;
    if(nearB<=farA+.012) return 1;
    return 0;
  }

  function prepare(objects) {
    const fixed=[...objects].sort((a,b)=>fallback(a)-fallback(b));
    const fixedEdges=fixed.map(()=>[]);
    for(let a=0;a<fixed.length;a++) for(let b=a+1;b<fixed.length;b++) {
      const order=compare(fixed[a],fixed[b]);
      if(order<0) fixedEdges[a].push(b);
      if(order>0) fixedEdges[b].push(a);
    }
    return function orderDrawables(actors) {
      if(!actors.length) return sort(fixed,fixedEdges);
      const drawables=[...fixed,...actors];
      const edges=[...fixedEdges.map(list=>[...list]),...actors.map(()=>[])];
      for(let a=0;a<drawables.length;a++) for(let b=Math.max(a+1,fixed.length);b<drawables.length;b++) {
        const order=compare(drawables[a],drawables[b]);
        if(order<0) edges[a].push(b);
        if(order>0) edges[b].push(a);
      }
      return sort(drawables,edges);
    };
  }

  function sort(drawables,edges) {
    const indegree=new Uint8Array(drawables.length);
    for(const list of edges) for(const next of list) indegree[next]++;
    const remaining=drawables.map((item,index)=>({index,depth:fallback(item)}))
      .sort((a,b)=>a.depth-b.depth);
    const ordered=[];
    while(remaining.length) {
      const free=remaining.findIndex(({index})=>indegree[index]===0);
      // Overlapping art can form an ambiguous cycle. Use stable floor depth there.
      const [{index}]=remaining.splice(Math.max(0,free),1);
      ordered.push(drawables[index]);
      for(const next of edges[index]) if(indegree[next]>0) indegree[next]--;
    }
    return ordered;
  }

  return {prepare};
})();
