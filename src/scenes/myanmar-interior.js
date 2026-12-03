'use strict';

const MyanmarInteriorArt=(()=>{
  function build({p,tile,shape,poly,line,trace,ellipse,bez,shade,along,panel,strokeAlong,context}) {
    function vertical(axis,start,end,base,top,at=0) {
      return [along(axis,start,top,at),along(axis,end,top,at),along(axis,end,base,at),along(axis,start,base,at)];
    }
    function texture(axis,start,end,base,top,material,at=0,opacity=1) {
      MyanmarMaterials.face(context(),vertical(axis,start,end,base,top,at),material,
        Math.max(.13,(end-start)/1.66),Math.max(.15,(top-base)/56),opacity);
    }
    function top(x,y,w,d,z,material,opacity=1) {
      MyanmarMaterials.face(context(),tile(x,y,w,d,z),material,w*.9,d*.9,opacity);
    }
    function wall(axis,end) {
      const warm=axis==='x';
      panel(axis,0,end,0,113,warm?'#c39a63':'#a88050','#573727');
      texture(axis,0,end,5,108,'bamboo');
      if(!warm) panel(axis,0,end,5,108,'#7041262e',null);
      for(let u=.035;u<end;u+=2.26) {
        panel(axis,u,Math.min(end,u+.126),1,112,'#755036','#513226',.017);
        strokeAlong(axis,u+.026,u+.026,5,110,'#ce9864',.75,.021);
      }
      for(const [low,high] of [[1,7],[33,37],[107,113]]) {
        panel(axis,0,end,low,high,'#98603d','#60412d',.014);
        texture(axis,0,end,low,high,'teak',.021,.7);
        strokeAlong(axis,0,end,high,high,'#e2ad71',.92,.025);
      }
      const edge=[along(axis,0,113),along(axis,end,113),along(axis,end,115,-.15),along(axis,0,115,-.15)];
      shape(edge,'#b78051','#60412d',1);
      for(let u=.3;u<end;u+=.64) panel(axis,u,u+.08,102,107,'#6e4732',null,.011);
    }

    function shutter(axis,start,end,low,high) {
      panel(axis,start-.12,end+.12,low-3,high+3,'#754831','#513226',.029,1.5);
      panel(axis,start+.05,end-.05,low+1,high-1,'#829858','#604531',.033,1);
      const size=end-start;
      for(let i=0;i<18;i++) {
        const amount=MyanmarMaterials.noise(i+start*317);
        const at=start+.14+amount*(size-.27), z=low+4+MyanmarMaterials.noise(i+627)*(high-low-7);
        const q=along(axis,at,z,.037);
        ellipse(q.x,q.y,3+amount*2,1.6+amount*.7,['#b5bc77','#d6d197','#688653'][i%3],null,0,-.35);
      }
      for(const split of [.41,.61]) {
        const u=start+size*split;
        panel(axis,u,u+.044,low+1,high-1,'#8e603e','#5e422d',.04);
      }
      for(const [left,right] of [[start-.19,start+size*.24],[end-size*.23,end+.2]]) {
        panel(axis,left,right,low,high,'#a16b43','#61412c',.046,1.4);
        texture(axis,left,right,low,high,'teak',.049,.78);
        for(let z=low+3;z<high-3;z+=4) {
          strokeAlong(axis,left+.05,right-.06,z,z,'#60402e',1,.05);
          strokeAlong(axis,left+.05,right-.06,z+1,z+1,'#dcaa71',.7,.05);
        }
      }
      panel(axis,start-.24,end+.24,low-4,low,'#ba814b','#6c472b',.061,1.85);
    }

    function concrete(x,y,w,d) {
      shape(tile(x,y,w,d),'#aea79a',null);
      top(x,y,w,d,.01,'concrete',.92);
      for(const [left,back,dir] of [[.8,.9,1],[4.1,2.2,-1],[6.2,5.1,1],[3.5,6.1,-1]]) {
        const a=p(x+left,y+back,.08);
        bez(`M${a.x} ${a.y} l${dir*13} 3 ${dir*3} -2 ${dir*9} 4 ${dir*4} -1`,null,'#706a605a',.7);
      }
      const drain=p(x+w*.80,y+d*.86,.12);
      ellipse(drain.x,drain.y,7.1,4.1,'#776e61','#5a554a',.8,.15);
      ellipse(drain.x,drain.y,5.2,3.2,'#a8a296','#d1c8b6',.65,.15);
      for(const offset of [-3,0,3]) trace([[drain.x+offset-1,drain.y-1.9],[drain.x+offset+1,drain.y+1]],'#5e594e',.7);
    }

    function mat(x,y,w,d,z=0,edge='#9c5143') {
      shape(tile(x+.035,y+.06,w,d,z+.13),'#5837224c',null,0,5);
      shape(tile(x,y,w,d,z+.18),edge,'#734738',.85,4);
      top(x+.055,y+.055,w-.11,d-.11,z+.26,'mat',.99);
      for(const yy of [y+.15,y+d-.15]) {
        line([p(x+.09,yy,z+.3),p(x+w-.09,yy,z+.3)],'#a85c40',.85);
      }
    }

    function net(o) {
      const {x,y,d}=o;
      const hook=p(x+.84,y+d*.48,108);
      const left=p(x+.10,y+.16,35),right=p(x+.63,y+d-.07,36);
      const mid=p(x+.44,y+d*.56,64);
      const knot=p(x+.49,y+d-.39,47);
      ellipse(hook.x,hook.y,2.15,2.3,null,'#c3a274',1);
      bez(`M${hook.x} ${hook.y+2} Q${left.x+1} ${hook.y+29} ${left.x-5} ${left.y-3}
        Q${mid.x} ${left.y-11} ${knot.x} ${knot.y} L${right.x-4} ${right.y+5}
        Q${right.x+7} ${right.y+8} ${right.x+9} ${right.y-1}
        Q${knot.x+9} ${knot.y-11} ${hook.x} ${hook.y+2}Z`,
      shade(hook.y,'#fff1d575','#f8e4bf43',84),'#fff1d69a',.85);
      for(const shift of [.16,.36,.57,.8]) {
        const target={x:left.x+(knot.x-left.x)*shift,y:left.y+(knot.y-left.y)*shift};
        bez(`M${hook.x} ${hook.y+4} Q${target.x} ${hook.y+31} ${target.x} ${target.y}`,null,'#fff3de89',.65);
      }
      ellipse(knot.x,knot.y,3.5,2,'#e8d6b9','#b59876',.6,-.3);
    }

    function tiffin(x,y,scale=1) {
      const r=7.6*scale, h=14*scale;
      bez(`M${x-r} ${y-h} V${y} Q${x} ${y+r*.68} ${x+r} ${y} V${y-h}Z`,
        shade(y-h,'#efddbd','#928c7e',h),'#746458',.75);
      for(let i=0;i<=3;i++) ellipse(x,y-h*.31*i,r,.33*r,i===3?'#e2d7bd':null,'#8d8170',.7);
      bez(`M${x-r*.96} ${y-h*.12} V${y-h*1.10} Q${x} ${y-h*1.55} ${x+r*.96} ${y-h*1.1} V${y-h*.12}`,
        null,'#655c50',.9);
    }

    function jasmine(x,y,scale=1) {
      bez(`M${x-4*scale} ${y-8*scale} q${-7*scale} ${7*scale} 0 ${9*scale} h${8*scale}
        q${7*scale} ${-2*scale} 0 ${-9*scale}z`,shade(y-10*scale,'#d5af60','#866438',11*scale),'#745134',.68);
      for(const [dx,dy] of [[-6,-12],[0,-16],[6,-12]]) {
        trace([[x,y-6*scale],[x+dx*scale,y+dy*scale]],'#728641',1);
        for(const [ox,oy] of [[2,0],[-2,0],[0,2],[0,-2]]) ellipse(x+(dx+ox)*scale,y+(dy+oy)*scale,1.65*scale,1.24*scale,'#fbecd2',null);
        ellipse(x+dx*scale,y+dy*scale,1.11*scale,.83*scale,'#dbaa4f',null);
      }
    }

    function aluminum(x,y,r=10) {
      for(const flip of [-1,1]) ellipse(x+flip*r,y-5,3.5,2.25,null,'#6b6154',1.2);
      bez(`M${x-r} ${y-8} Q${x-r+1} ${y+5} ${x} ${y+5} Q${x+r-1} ${y+4} ${x+r} ${y-8}Z`,
        shade(y-10,'#e3dfcb','#878478',19),'#6e6355',.88);
      ellipse(x,y-8,r,4.3,'#c4bcab','#6c6255',.85);
      ellipse(x,y-9,r-1.2,3.5,'#e3dcca','#8c8070',.78);
      ellipse(x,y-12,2.6,1.4,'#594e41','#756550',.7);
      trace([[x-r+.8,y-5],[x-r+1.4,y+1],[x-2,y+3]],'#f7e8c9a0',.68);
    }

    function folkPlate(x,y,rx,ry) {
      const angles=[0,Math.PI*.52,Math.PI,Math.PI*1.5];
      for(const angle of angles) {
        const dx=Math.cos(angle)*(rx-2.5),dy=Math.sin(angle)*(ry-1.5);
        ellipse(x+dx,y+dy,.86,.49,'#ba6949',null,0,angle);
        ellipse(x+dx-.9,y+dy+.35,.66,.34,'#7e8b52',null);
      }
    }
    return {texture,top,wall,shutter,concrete,mat,net,tiffin,jasmine,aluminum,folkPlate};
  }
  return {build};
})();
