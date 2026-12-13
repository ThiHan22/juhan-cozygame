'use strict';

const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {inflateSync}=require('node:zlib');
const PNG=Buffer.from('89504e470d0a1a0a','hex');
const width=384,height=512;
const fileName=/^[a-f0-9]{64}\.png$/;

function validatePng(bytes) {
  if(bytes.length<45||bytes.length>850000||!bytes.subarray(0,8).equals(PNG)) throw Error('Choose a PNG under 850 KB.');
  const chunks=[];
  let ended=false;
  for(let offset=8;offset+12<=bytes.length;) {
    const length=bytes.readUInt32BE(offset),type=bytes.toString('ascii',offset+4,offset+8);
    const start=offset+8,next=start+length+4;
    if(next>bytes.length) throw Error('The PNG is truncated.');
    if(offset===8) {
      if(type!=='IHDR'||length!==13||bytes.readUInt32BE(start)!==width||bytes.readUInt32BE(start+4)!==height||
         !bytes.subarray(start+8,start+13).equals(Buffer.from([8,6,0,0,0]))) {
        throw Error('Use a 384 × 512 non-interlaced 8-bit RGBA PNG.');
      }
    }
    if(type==='IDAT') chunks.push(bytes.subarray(start,start+length));
    if(type==='IEND') {ended=length===0&&next===bytes.length;break;}
    offset=next;
  }
  if(!ended||!chunks.length) throw Error('The PNG is incomplete.');
  const stride=width*4,rowBytes=1+stride;
  const rows=inflateSync(Buffer.concat(chunks),{maxOutputLength:height*rowBytes});
  if(rows.length!==height*rowBytes) throw Error('The PNG pixel rows are incomplete.');
  let transparent=false,visible=false;
  for(let y=0;y<height;y++) {
    const row=y*rowBytes,filter=rows[row];
    if(filter>4) throw Error('Invalid PNG filter.');
    for(let x=0;x<stride;x++) {
      const i=row+x+1,a=x>=4?rows[i-4]:0,b=y?rows[i-rowBytes]:0,c=y&&x>=4?rows[i-rowBytes-4]:0;
      let predictor=0;
      if(filter===1) predictor=a;
      if(filter===2) predictor=b;
      if(filter===3) predictor=(a+b)>>1;
      if(filter===4) {
        const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);
        predictor=pa<=pb&&pa<=pc?a:pb<=pc?b:c;
      }
      rows[i]+=predictor;
      if(x%4===3) {
        const alpha=rows[i];
        if(alpha&&(y===0||y===height-1||x===3||x===stride-1)) throw Error('Leave a transparent border around the sprite.');
        transparent||=alpha===0;
        visible||=alpha>0;
      }
    }
  }
  if(!transparent||!visible) throw Error('The PNG needs visible artwork and transparent background pixels.');
}

function npcFrames(directory) {
  const folder=path.join(directory,'npc-frames');
  const location=name=>fileName.test(name)?path.join(folder,name):null;
  return {
    folder,
    has(id) {
      const file=location(id+'.png');
      return !!file&&fs.existsSync(file);
    },
    actions:{
      upload(body) {
        if(typeof body.png!=='string'||body.png.length>1133336||!/^[-+/a-z0-9=]+$/i.test(body.png)) throw Error('Choose a valid PNG.');
        const bytes=Buffer.from(body.png,'base64');
        validatePng(bytes);
        const id=createHash('sha256').update(bytes).digest('hex');
        fs.mkdirSync(folder,{recursive:true,mode:0o700});
        try {fs.writeFileSync(location(id+'.png'),bytes,{flag:'wx',mode:0o600});}
        catch(error) {if(error.code!=='EEXIST') throw error;}
        return [200,{id}];
      },
    },
  };
}
module.exports={npcFrames,validatePng};
