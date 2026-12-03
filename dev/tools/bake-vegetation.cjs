// Bake original, untextured vegetation meshes from the game's orthographic view.
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');

const tau=2*Math.PI;
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,n)=>a.map(v=>v*n);
const mix=(a,b,t)=>add(a,mul(sub(b,a),t));
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>mul(v,1/(Math.hypot(...v)||1));
const radial=(angle,size,z=0)=>[Math.cos(angle)*size,Math.sin(angle)*size,z];
const color=hex=>hex.match(/../g).map(n=>parseInt(n,16));
const colors={
  bark:color('90623c'), root:color('795336'), barkLight:color('a87545'),
  foliage:['687943','75854b','82904e','606f40','8f9b58','9aa35d'].map(color),
  paler:['82934a','9ca85a','8b984f','6f8344'].map(color),
  yellow:color('e4b837'), golden:color('f1ca55'), pollen:color('ae7435'),
  coral:color('d77655'), blush:color('eb9272'), cream:color('f2e0ac'),
  bamboo:color('8d9550'), node:color('b1a469'),
};
function randomGenerator(seed) {
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

function model(seed) {
  const faces=[];
  const random=randomGenerator(seed);
  const leafColor=()=>colors.foliage[Math.floor(random()*colors.foliage.length)];
  const palmColor=()=>colors.paler[Math.floor(random()*colors.paler.length)];
  const vertex=(position,normal,rgb)=>({position,normal,rgb});
  function quad(a,b,c,d) {
    faces.push([a,b,c],[a,c,d]);
  }

  function tube(points,radii,rgb,sides=9) {
    const rings=points.map((origin,index)=>{
      const axis=unit(sub(points[Math.min(points.length-1,index+1)],points[Math.max(0,index-1)]));
      const side=unit(cross(axis,Math.abs(axis[2])>.9?[1,0,0]:[0,0,1]));
      const up=cross(axis,side);
      return Array.from({length:sides},(_,i)=>{
        const angle=i*tau/sides;
        const normal=add(mul(side,Math.cos(angle)),mul(up,Math.sin(angle)));
        return vertex(add(origin,mul(normal,radii[index])),normal,rgb);
      });
    });
    for(let i=1;i<rings.length;i++) for(let j=0;j<sides;j++) {
      const k=(j+1)%sides;
      quad(rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]);
    }
    for(const i of [0,rings.length-1]) {
      const normal=unit(sub(points[i],points[i===0?1:i-1]));
      for(let j=0;j<sides;j++) faces.push([
        vertex(points[i],normal,rgb),vertex(rings[i][j].position,normal,rgb),
        vertex(rings[i][(j+1)%sides].position,normal,rgb),
      ]);
    }
  }

  function oval(origin,radii,rgb,top=rgb,angle=0,lean=0) {
    const rings=6,sides=11;
    const rotate=([x,y,z])=>[x*Math.cos(angle)-y*Math.sin(angle),x*Math.sin(angle)+y*Math.cos(angle),z];
    const point=(row,col)=>{
      const latitude=row/rings*Math.PI, longitude=col/sides*tau;
      const n=[Math.sin(latitude)*Math.cos(longitude),Math.sin(latitude)*Math.sin(longitude),Math.cos(latitude)];
      const position=rotate([n[0]*radii[0]+n[2]*lean,n[1]*radii[1],n[2]*radii[2]]);
      return vertex(add(origin,position),unit(rotate(n.map((v,i)=>v/radii[i]))),mix(rgb,top,(n[2]+1)*.5));
    };
    for(let i=0;i<rings;i++) for(let j=0;j<sides;j++) quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1));
  }

  function leaf(start,angle,length,width,lift,drop,rgb,ragged=0) {
    const along=radial(angle,1), side=radial(angle+Math.PI/2,1);
    const across=[-1,-.48,0,.48,1], steps=8;
    function position(t,v) {
      const wave=Math.sin(Math.PI*t);
      const edge=1-ragged*Math.abs(v)*Math.pow(Math.max(0,Math.sin(t*Math.PI*9)),4);
      const wide=width*.5*Math.pow(Math.max(.005,wave),.68)*edge;
      const height=lift*t+drop*t*t+(1-v*v)*width*.22*wave;
      return add(start,add(add(mul(along,length*t),mul(side,wide*v)),[0,0,height]));
    }
    const nodes=Array.from({length:steps+1},(_,row)=>across.map((v,column)=>{
      const t=row/steps, here=position(t,v);
      const tangent=sub(position(Math.min(1,t+.008),v),position(Math.max(0,t-.008),v));
      const lateral=sub(position(t,Math.min(1,v+.02)),position(t,Math.max(-1,v-.02)));
      const normal=unit(cross(tangent,lateral));
      const pigment=mul(rgb,column===2?1.10:column===0||column===4?.92:1);
      return vertex(here,normal,pigment);
    }));
    for(let i=1;i<=steps;i++) for(let j=1;j<across.length;j++) {
      quad(nodes[i-1][j-1],nodes[i][j-1],nodes[i][j],nodes[i-1][j]);
    }
  }

  function roots(trunk,radius) {
    for(let i=0;i<5;i++) {
      const angle=i*tau/5+random()*.32;
      tube([add(trunk,[0,0,.42]),add(trunk,radial(angle,radius*.57,.12)),
        add(trunk,radial(angle,radius,.046))],[.13,.10,.016],colors.root,7);
    }
  }

  function flower(anchor,r,rgb,centre,angle=0) {
    for(let i=0;i<5;i++) {
      const direction=angle+i*tau/5;
      const petal=add(anchor,radial(direction,r*.55,Math.sin(direction)*r*.18));
      oval(petal,[r*.62,r*.37,r*.23],rgb,mul(rgb,1.09),direction,r*.18);
    }
    oval(add(anchor,[0,0,r*.18]),[r*.24,r*.23,r*.18],centre);
  }

  return {faces,random,leafColor,palmColor,tube,oval,leaf,roots,flower};
}

function broadTree(seed,padauk) {
  const m=model(seed);
  m.roots([0,0,0],.68);
  const spine=[[0,0,.025],[.01,.03,.54],[.16,.02,1.01],[.07,-.05,1.46],[-.13,-.09,1.75]];
  m.tube(spine,[.30,.224,.168,.103,.025],colors.bark,12);
  for(let i=0;i<9;i++) {
    const angle=i*tau/8+m.random()*.42+(i===8?.27:0);
    const ring=i===8?.15:.65+m.random()*.27;
    const tip=radial(angle,ring,1.69+m.random()*.35+(i===8?.28:0));
    const start=[.09,.02,.90+(i%3)*.16];
    m.tube([start,mix(start,tip,.63),tip],[.114,.080,.024],i%2?colors.bark:colors.barkLight);
    const bushHeight=padauk?.25:.31;
    m.oval(add(tip,[0,0,.22]),[.54,.45,bushHeight],color(padauk?'677943':'607142'),color('899650'),angle);
    for(let j=0;j<11;j++) {
      const a=j*2.4+angle;
      const height=.09+(j%3)*.13;
      const anchor=add(tip,radial(a,j%3===0?.17:.30,height));
      m.leaf(anchor,a,.49+m.random()*.24,padauk?.23:.30,.12,-.25-m.random()*.09,m.leafColor());
    }
  }
  return m.faces;
}

function banana() {
  const m=model(778);
  m.roots([0,0,0],.40);
  m.tube([[0,0,.01],[.045,0,.46],[.12,.04,.93],[.07,.04,1.51]],
    [.22,.17,.123,.053],colors.barkLight,11);
  for(let i=0;i<8;i++) {
    const a=i*tau/8+.51;
    const start=radial(a,.06,1.01+(i%3)*.19);
    const shoot=add(start,radial(a,.25,.31+(i%2)*.13));
    m.tube([start,shoot],[.044,.025],m.palmColor(),7);
    m.leaf(shoot,a,.83+m.random()*.33,.46+m.random()*.15,.66+(i%2)*.24,-.68,m.palmColor(),.40);
    if(i%2===0) m.leaf(radial(a,.11,.33),a,.61,.18,.59,-.22,m.leafColor());
  }
  return m.faces;
}

function palm() {
  const m=model(319);
  m.roots([0,0,0],.34);
  const trunkAt=t=>[.52*t*t,-.22*t,.03+t*2.23];
  const trunk=Array.from({length:12},(_,i)=>trunkAt(i/11));
  m.tube(trunk,trunk.map((_,i)=>.143-i*.007),colors.barkLight,12);
  for(let i=1;i<16;i++) {
    const t=i/17,a=trunkAt(t),b=add(a,[0,0,.026]),r=.143-t*.078;
    m.tube([a,b],[r+.009,r+.006],colors.bark,12);
  }
  const centre=trunk.at(-1);
  for(let i=0;i<8;i++) {
    const a=i*tau/8+.2;
    const span=.98+m.random()*.32, lift=.54+m.random()*.44;
    const at=t=>add(centre,radial(a,t*span,lift*Math.sin(t*Math.PI*.89)-t*t*.40));
    m.tube([at(0),at(.28),at(.58),at(.83),at(1)],[.034,.027,.018,.010,.003],colors.bamboo,6);
    for(let j=1;j<8;j++) for(const side of [-1,1]) {
      const t=j/9;
      m.leaf(at(t),a+side*(.63+(1-t)*.55),.28+Math.sin(t*Math.PI)*.33,
        .159+(1-t)*.085,.128,-.33,m.palmColor());
    }
  }
  return m.faces;
}

function bamboo() {
  const m=model(992);
  for(let i=0;i<7;i++) {
    const a=i*tau/7+.49, outer=.30+m.random()*.14, height=1.32+m.random()*.50, r=.055+m.random()*.017;
    const at=t=>radial(a,outer*.42+outer*t*t,.02+height*t);
    const path=[at(0),at(.3),at(.61),at(1)];
    m.tube(path,[r,r*.93,r*.82,r*.53],i%3?colors.bamboo:colors.paler[3],10);
    for(const t of [.15,.32,.48,.66,.83]) {
      const size=r*(1-t*.43);
      m.tube([at(t),at(t+.016)],[size+.012,size+.008],colors.node,10);
    }
    for(const [t,angle] of [[.63,a+.46],[.80,a-.46],[1,a+.10]]) {
      const start=at(t);
      const tip=add(start,radial(angle,.34,.16));
      m.tube([start,tip],[.019,.007],colors.bamboo,6);
      for(let j=0;j<5;j++) {
        const spread=-1.04+j*.53;
        m.leaf(tip,angle+spread,.38+m.random()*.19,.105,.15,-.18,m.palmColor());
      }
    }
  }
  return m.faces;
}

function shrub(seed) {
  const m=model(seed);
  m.roots([0,0,0],.36);
  for(let i=0;i<8;i++) {
    const angle=i*tau/8+.26;
    const height=.37+m.random()*.40;
    const tip=radial(angle,.26+m.random()*.14,height);
    m.tube([[0,0,.015],mul(tip,.62),tip],[.064,.042,.012],colors.bark,8);
    m.oval(tip,[.27,.24,.22],colors.foliage[0],colors.foliage[2],angle);
    for(let j=0;j<6;j++) {
      const a=angle+j*.96;
      m.leaf(add(tip,radial(a,.095,.05+(j%3)*.075)),a,.29+m.random()*.16,.158,.10,-.15,m.leafColor());
    }
  }
  return m.faces;
}

function wildflowers() {
  const m=model(125);
  for(let i=0;i<5;i++) {
    const angle=i*tau/5+.10;
    const end=radial(angle,.18,.30+m.random()*.20);
    const middle=mul(end,.51);
    m.tube([[0,0,.005],middle,end],[.016,.013,.008],colors.paler[3],7);
    m.leaf(middle,angle+.64,.18,.07,.10,-.14,m.leafColor());
    m.leaf(middle,angle-.65,.19,.08,.10,-.11,m.leafColor());
    m.flower(end,.073,i%3===0?colors.coral:colors.cream,colors.golden,angle);
  }
  return m.faces;
}

const displaySize=256;
const samples=2;
const side=displaySize*samples;
const key=unit([-.67,-.22,.80]);
const fill=unit([.44,.31,.73]);
const origin=[.50,.90];
function project([x,y,z]) {
  // Same x/y and vertical ratios as WorldScenes.project.
  return [(.89*(x-y)),.441*(x+y)-z,.50*(x+y)+.44*z];
}
function bake(faces) {
  const vertices=new Map();
  let left=0,right=0,top=0,bottom=0;
  for(const triangle of faces) for(const {position,normal,rgb} of triangle) {
    if(vertices.has(position)) continue;
    const [x,y,z]=project(position);
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    const shade=.59+.40*Math.max(0,dot(normal,key))+.12*Math.max(0,dot(normal,fill));
    const pigment=rgb.map((v,i)=>v*shade+(i===0?9:4)*Math.max(0,dot(normal,key)));
    vertices.set(position,{x,y,z,pigment});
  }
  const margin=.035;
  const scale=side*Math.min((origin[0]-margin)/-left,(1-origin[0]-margin)/right,
    (origin[1]-margin)/-top,(1-origin[1]-margin)/bottom);
  for(const vertex of vertices.values()) {
    vertex.x=vertex.x*scale+side*origin[0];
    vertex.y=vertex.y*scale+side*origin[1];
  }
  const depth=new Float32Array(side*side).fill(-Infinity);
  const data=new Uint8ClampedArray(side*side*4);
  for(const triangle of faces) {
    const [a,b,c]=triangle.map(vertex=>vertices.get(vertex.position));
    const slope=(x,y)=>((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y));
    const intercept=(x,y)=>((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y));
    const denominator=slope(a.x,a.y);
    if(Math.abs(denominator)<.0001) continue;
    const lowX=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x)));
    const highX=Math.min(side-1,Math.ceil(Math.max(a.x,b.x,c.x)));
    const lowY=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y)));
    const highY=Math.min(side-1,Math.ceil(Math.max(a.y,b.y,c.y)));
    for(let y=lowY;y<=highY;y++) for(let x=lowX;x<=highX;x++) {
      const u=slope(x+.5,y+.5)/denominator,v=intercept(x+.5,y+.5)/denominator,w=1-u-v;
      if(u<0||v<0||w<0) continue;
      const distance=u*a.z+v*b.z+w*c.z;
      const index=y*side+x;
      if(distance<=depth[index]) continue;
      depth[index]=distance;
      for(let i=0;i<3;i++) data[index*4+i]=u*a.pigment[i]+v*b.pigment[i]+w*c.pigment[i];
      data[index*4+3]=255;
    }
  }
  return data;
}

function atlas(models) {
  const columns=4, width=columns*displaySize, height=2*displaySize;
  const data=Buffer.alloc(height*(width*4+1));
  for(const [slot,mesh] of models.entries()) {
    const sprite=bake(mesh);
    const dx=slot%columns*displaySize,dy=Math.floor(slot/columns)*displaySize;
    for(let y=0;y<displaySize;y++) for(let x=0;x<displaySize;x++) {
      const at=(y+dy)*(width*4+1)+(x+dx)*4+1;
      const sum=[0,0,0];
      let coverage=0;
      for(let j=0;j<samples;j++) for(let i=0;i<samples;i++) {
        const pixel=((y*samples+j)*side+x*samples+i)*4;
        if(!sprite[pixel+3]) continue;
        coverage++;
        for(let channel=0;channel<3;channel++) sum[channel]+=sprite[pixel+channel];
      }
      if(!coverage) continue;
      for(let channel=0;channel<3;channel++) data[at+channel]=Math.round(sum[channel]/coverage);
      data[at+3]=Math.round(255*coverage/(samples*samples));
    }
  }
  return {width,height,data};
}

function chunk(name,data) {
  const body=Buffer.concat([Buffer.from(name),data]);
  let crc=-1;
  for(const octet of body) {
    crc^=octet;
    for(let bit=0;bit<8;bit++) crc=(crc>>>1)^(crc&1?0xedb88320:0);
  }
  const head=Buffer.alloc(4), tail=Buffer.alloc(4);
  head.writeUInt32BE(data.length);
  tail.writeUInt32BE((crc^-1)>>>0);
  return Buffer.concat([head,body,tail]);
}

const {width,height,data}=atlas([
  banana(),palm(),broadTree(213,false),bamboo(),
  broadTree(514,true),shrub(739),shrub(947),wildflowers(),
]);
const header=Buffer.alloc(13);
header.writeUInt32BE(width,0);
header.writeUInt32BE(height,4);
header[8]=8;
header[9]=6;
const png=Buffer.concat([
  Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),
  chunk('IDAT',zlib.deflateSync(data,{level:9})),chunk('IEND',Buffer.alloc(0)),
]);
const output=path.resolve(__dirname,'../../assets/environment/stylized-tropical-atlas.png');
fs.writeFileSync(output,png);
console.log(`Baked ${width} × ${height} mesh atlas · ${png.length} bytes`);
