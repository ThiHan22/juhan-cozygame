'use strict';

const CharacterPackPoses = (() => {
  const directions={
    front:'front',back:'back',left:'front_left',right:'front_right',
    sw:'front_left',se:'front_right',nw:'rear_left',ne:'rear_right',
  };
  const activities={
    sweep:'sweep',mop:'mop',dishes:'dishes',wash:'laundry',till:'hoe',plant:'plant',water:'water',
    harvest:'harvest',prep:'chop',cook:'stir_pot',sit:'sit',eat:'eat_stool',sleep:'sleep_mat',talk:'talk',
  };
  const emotions={happy:'happy',thinking:'confused',angry:'angry',sad:'sad'};
  const outdoorTools=new Set(['hoe','plant','water','harvest','fill_water','fish']);
  // These scales keep the walk cels at the same standing height as the approved idle art.
  const height={Juju:57.5,Thihan:58.5};
  const walkScale={Juju:.273,Thihan:.265};
  const masks=new Map();
  const warmedScenes=new Set();
  // Foot contact in each reviewed frame, excluding tools, water and loose ground effects.
  const feet={
    Juju:{
      sweep:[[99,205],[98,203],[72,204],[78,205]],
      mop:[[122,180],[98,181],[122,178],[70,189]],
      hoe:[[67,208],[98,204],[105,193],[98,202]],
      plant:[[88,180],[91,181],[74,168],[76,192]],
      water:[[76,212],[90,215],[100,209],[78,213]],
      harvest:[[87,210],[84,205],[85,210],[76,211]],
      fill_water:[[100,252],[120,195],[113,222],[83,258]],
    },
    Thihan:{
      sweep:[[122,206],[94,202],[41,205],[54,204]],
      mop:[[127,185],[106,190],[135,184],[48,194]],
      hoe:[[47,239],[98,201],[107,190],[95,201]],
      plant:[[85,181],[95,180],[72,166],[58,193]],
      water:[[72,222],[78,224],[107,215],[68,224]],
      harvest:[[95,212],[92,206],[85,214],[57,214]],
      fill_water:[[101,249],[131,189],[100,228],[92,252]],
    },
  };
  // Keep the supplied silhouettes while the scene provides chairs, bedding and the live fishing line.
  const furniture={
    Juju:{
      sit:{anchor:[106,408],mask:'M0 0H258V162H153L166 189 168 222 164 225 159 249 153 267 155 287 150 300 124 315 121 365 124 414H0Z'},
      eat:{anchor:[103,378],mask:'M0 0H272V147H205L185 201 184 255 160 266 164 284 159 303 127 313 121 348 114 386H0Z'},
      sleep:{anchor:[232,302],head:[171,181],scale:.125,mask:'M0 0H247V135L245 161 264 170 283 177 303 160 349 160 382 177 391 214 420 224 447 245 453 263 441 287 426 304 402 297 372 287 329 295 297 291 277 272 250 271 226 277 191 269 173 256 145 239 111 234 100 214 80 203 72 189H0Z'},
    },
    Thihan:{
      sit:{anchor:[90,393],mask:'M0 0H198V164H141L156 181 161 212 157 226 150 228 154 276 154 288 124 304 116 352 119 398H0Z'},
      eat:{anchor:[94,381],mask:'M0 0H214V162H184L179 196 187 238 175 251 166 258 175 294 168 313 153 319 129 331 123 353 121 391H0Z'},
      sleep:{anchor:[243,237],head:[137,128],scale:.125,mask:'M0 0H217V78L229 106 224 118 257 105 292 106 315 116 345 105 375 112 404 145 411 157 440 166 464 179 465 202 453 221 447 241 424 243 398 227 376 239 329 240 298 229 282 216 247 222 225 230 188 222 166 211 127 205 115 189 99 175 75 156H0Z'},
    },
  };
  const rods={
    Juju:[
      {anchor:[86,224],tip:[192,37],mask:'M0 26H109L126 49 130 77 181 36H194V40L150 77 136 95V233H0Z'},
      {anchor:[84,224],tip:[177,99],mask:'M0 49L22 31H158V105L175 97H181V102L130 133V230H0Z'},
      {anchor:[84,193],tip:[168,47],mask:'M0 0H126V70L147 48 158 43H170V51L148 56 129 78V200H44V151H0Z'},
    ],
    Thihan:[
      {anchor:[52,223],tip:[151,34],mask:'M0 29H92V75L139 34 153 31V37L120 68 106 92V232H0Z'},
      {anchor:[51,199],tip:[136,53],mask:'M0 0H100V71L125 53 135 50H138V56L121 65 100 86 94 198H0Z'},
      {anchor:[50,193],tip:[140,36],mask:'M0 0H100V56L122 36 132 32H142V41L126 40 111 53 94 84V198H0Z'},
    ],
  };
  function mask(path) {
    if(!path) return undefined;
    if(!masks.has(path)) masks.set(path,new Path2D(path));
    return masks.get(path);
  }
  function still(actor,path,scale,bakedBag=true) {
    return {clip:{fps:1,loop:true,scale,frames:[{id:`character/${actor}/${path}.png`}]},bakedBag};
  }
  function select(actor,pose,facing,{outdoor=true,mood='neutral',refilling=false,crop,bite=false,sourceFrames=false}={}) {
    const direction=directions[facing]??'front';
    const left=direction.endsWith('_left');
    const rear=direction.startsWith('rear')||direction==='back';
    if(pose==='idle'&&mood!=='neutral'&&!rear&&!sourceFrames) {
      if(!emotions[mood]) return null;
      const clip=VisualPacks.clip(actor,emotions[mood]);
      return {clip,flip:!left,idleHeight:height[actor]};
    }
    if(pose==='idle') {
      if(!outdoor) {
        if(rear&&!sourceFrames) return null;
        return {...still(actor,'reference/idle_no_bag',1,false),idleHeight:height[actor]};
      }
      const clip=VisualPacks.clip(actor,`idle_${direction}`);
      if(clip) return {clip,flip:clip.flipX,bakedBag:true,idleHeight:height[actor]};
      return {...still(actor,`idle/${direction}`,1),idleHeight:height[actor]};
    }
    if(['walk','carry','ingredients'].includes(pose)) {
      if(!outdoor&&!sourceFrames) return null;
      const stepDirection=direction==='front'?'front_right':direction==='back'?'rear_right':direction;
      return {clip:VisualPacks.clip(actor,`walk_${stepDirection}`),scale:walkScale[actor],grounded:true,bakedBag:true};
    }
    const side=left?'left':'right';
    if(outdoor&&(pose==='pick'||pose==='harvest'&&crop&&crop!=='tomato'))
      return still(actor,`farm_directional/collect_${side}`,.26);
    if(outdoor&&rear&&(pose==='till'||pose==='water'&&!refilling))
      return still(actor,`farm_rear/${pose==='till'?'hoe':'water'}_${side}`,.28);
    const name=pose==='water'&&refilling?'fill_water':
      ['cast','fish','reel'].includes(pose)?'fish':activities[pose];
    const clip=VisualPacks.clip(actor,name);
    if(!clip) return null;
    const bakedBag=outdoorTools.has(name);
    if(bakedBag&&!outdoor&&!sourceFrames) return null;
    if(name==='fish'&&!sourceFrames) {
      const index=pose==='cast'?0:pose==='reel'||bite?2:1;
      return {clip:{...clip,frames:[clip.frames[index]]},...rods[actor][index],flip:left,bakedBag:true};
    }
    const cutout=sourceFrames?null:furniture[actor][pose];
    return {clip,flip:pose==='sleep'?false:!left,bakedBag,feet:sourceFrames?null:feet[actor][name],...cutout};
  }
  function show(selection,index) {
    const frame=selection.clip.frames[index];
    const art=VisualPacks.get(frame.id);
    const pivot=selection.anchor??selection.feet?.[index]??frame.anchor??art.anchor;
    const anchor=selection.grounded||selection.idleHeight?[pivot[0],art.bounds[3]]:pivot;
    const scale=selection.idleHeight?selection.idleHeight/(art.bounds[3]-art.bounds[1]):
      selection.scale??selection.clip.scale*.61;
    return {art,anchor,scale,flip:selection.flip,mask:selection.mask,head:selection.head,
      bakedBag:selection.bakedBag,
      tip:selection.tip&&{x:(selection.tip[0]-anchor[0])*scale*(selection.flip?-1:1),
        y:(selection.tip[1]-anchor[1])*scale}};
  }
  function warmScene(zone) {
    const house=zone==='house';
    if(warmedScenes.has(house)) return;
    warmedScenes.add(house);
    for(const actor of ['Juju','Thihan']) {
      if(house) {
        VisualPacks.warm(select(actor,'idle','front',{outdoor:false}).clip.frames);
        for(const name of ['sweep','mop','laundry','dishes']) VisualPacks.warm(VisualPacks.clip(actor,name).frames);
      } else {
        for(const facing of ['sw','se','nw','ne']) {
          VisualPacks.warm(select(actor,'walk',facing).clip.frames);
          VisualPacks.warm(select(actor,'idle',facing).clip.frames);
        }
      }
    }
  }
  return {select,show,mask,warmScene};
})();
