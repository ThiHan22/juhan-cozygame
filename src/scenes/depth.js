'use strict';

const IsometricDepth = (() => {
  const foot=(item)=>item.draw?
    {x:item.x-.18,y:item.y-.18,w:.36,d:.36}:
    item.depthBias?{...item,x:item.x+item.depthBias/2,y:item.y+item.depthBias/2}:item;
  const fallback=(item)=>{
    const box=foot(item);
    return box.x+box.y+box.w+box.d;
  };

  function compare(first,second) {
    if(first.on && first.on===second.id) return 1;
    if(second.on && second.on===first.id) return -1;
    const tree=first.canopyWidth&&second.draw?first:second.canopyWidth&&first.draw?second:null;
    if(tree) {
      const actor=tree===first?second:first;
      const lateral=tree.x+tree.w/2-tree.y-tree.d/2;
      if(Math.abs(actor.x-actor.y-lateral)<=tree.canopyWidth/2+.18) {
        const behind=actor.x+actor.y<tree.x+tree.y+(tree.w+tree.d)/2;
        return (behind?1:-1)*(tree===first?1:-1);
      }
    }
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

  const span=(item,index)=>{
    const box=foot(item);
    const lateral=box.x+box.w/2-box.y-box.d/2;
    const half=Math.max((box.w+box.d)/2,(item.canopyWidth??0)/2);
    return {index,left:lateral-half,right:lateral+half};
  };
  const column=offset=>Math.floor(offset/4);

  function overlapping(spans,pair) {
    const sorted=[...spans].sort((a,b)=>a.left-b.left);
    for(let i=0;i<sorted.length;i++) {
      const first=sorted[i];
      for(let j=i+1;j<sorted.length&&sorted[j].left<=first.right;j++) {
        pair(first.index,sorted[j].index);
      }
    }
  }

  function lookup(items,key) {
    const result=new Map();
    items.forEach((item,index)=>{
      if(!item[key]) return;
      const matches=result.get(item[key])??[];
      matches.push(index);
      result.set(item[key],matches);
    });
    return result;
  }

  function prepare(objects) {
    const fixed=[...objects].sort((a,b)=>fallback(a)-fallback(b));
    const fixedSpans=fixed.map(span);
    const fixedIds=lookup(fixed,'id');
    const attachments=lookup(fixed,'on');
    const columns=new Map();
    for(const entry of fixedSpans) for(let x=column(entry.left);x<=column(entry.right);x++) {
      const entries=columns.get(x)??[];
      entries.push(entry);
      columns.set(x,entries);
    }

    function connect(drawables,edges,indegree) {
      return (a,b)=>{
        if(a===b) return;
        if(a>b) [a,b]=[b,a];
        const order=compare(drawables[a],drawables[b]);
        if(!order) return;
        if(order>0) [a,b]=[b,a];
        edges[a].push(b);
        indegree[b]++;
      };
    }

    function attached(a,b) {
      return (a.on&&a.on===b.id)||(b.on&&b.on===a.id);
    }

    const fixedEdges=fixed.map(()=>[]);
    const fixedIndegree=new Uint32Array(fixed.length);
    const connectFixed=connect(fixed,fixedEdges,fixedIndegree);
    overlapping(fixedSpans,(a,b)=>{
      if(!attached(fixed[a],fixed[b])) connectFixed(a,b);
    });
    for(const [id,children] of attachments) for(const child of children) {
      for(const parent of fixedIds.get(id)??[]) {
        if(fixed[parent].on!==fixed[child].id||child<parent) connectFixed(child,parent);
      }
    }
    const fixedOrder=sort(fixed,fixedEdges,[],fixedIndegree.slice());

    return function orderDrawables(actors) {
      if(!actors.length) return fixedOrder.slice();
      const offset=fixed.length;
      const drawables=[...fixed,...actors];
      const edges=drawables.map(()=>[]);
      const indegree=new Uint32Array(drawables.length);
      indegree.set(fixedIndegree);
      const connectFrame=connect(drawables,edges,indegree);
      const spans=actors.map((item,index)=>span(item,index+offset));
      const actorIds=lookup(actors,'id');
      for(const {index,left,right} of spans) {
        const actor=drawables[index];
        for(let x=column(left);x<=column(right);x++) for(const entry of columns.get(x)??[]) {
          if(x!==Math.max(column(left),column(entry.left))||right<entry.left||entry.right<left) continue;
          if(!attached(actor,fixed[entry.index])) connectFrame(index,entry.index);
        }
        for(const parent of fixedIds.get(actor.on)??[]) connectFrame(index,parent);
        for(const child of attachments.get(actor.id)??[]) {
          if(actor.on!==fixed[child].id) connectFrame(index,child);
        }
        for(const match of actorIds.get(actor.on)??[]) {
          const parent=offset+match;
          if(drawables[parent].on!==actor.id||index<parent) connectFrame(index,parent);
        }
      }
      overlapping(spans,(a,b)=>{
        if(!attached(drawables[a],drawables[b])) connectFrame(a,b);
      });
      return sort(drawables,fixedEdges,edges,indegree);
    };
  }

  function sort(drawables,fixedEdges,edges,indegree) {
    const remaining=drawables.map((item,index)=>({index,depth:fallback(item)}))
      .sort((a,b)=>a.depth-b.depth);
    const ordered=[];
    while(remaining.length) {
      const free=remaining.findIndex(({index})=>indegree[index]===0);
      // Overlapping art can form an ambiguous cycle. Use stable floor depth there.
      const [{index}]=remaining.splice(Math.max(0,free),1);
      ordered.push(drawables[index]);
      for(const next of fixedEdges[index]??[]) if(indegree[next]>0) indegree[next]--;
      for(const next of edges[index]??[]) if(indegree[next]>0) indegree[next]--;
    }
    return ordered;
  }

  return {prepare};
})();
