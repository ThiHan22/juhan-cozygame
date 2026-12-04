'use strict';

const BathroomUI = (() => {
  const {node,button}=HouseholdUI;
  const modes={toilet:'Use the toilet',bath:'Take a bath'};
  const labels={hunger:'Hunger',hygiene:'Hygiene',bladder:'Bladder urgency',oral:'Oral hygiene',happiness:'Happiness'};

  function needs(household,people) {
    const content=node('div','','need-cards');
    for(const person of people) {
      const card=node('section','','need-card');
      card.append(node('h3',person.name));
      const values={energy:person.energy,...person.needs};
      for(const [id,label] of Object.entries({energy:'Energy',...labels})) {
        const level=Math.round(values[id]);
        const row=node('div','','need-meter');
        const meter=node('meter');
        meter.max=100;
        meter.value=level;
        meter.setAttribute('aria-label',`${person.name}’s ${label.toLowerCase()}`);
        if(id==='bladder'||id==='hunger') {
          meter.low=30;
          meter.high=65;
          meter.optimum=0;
        } else {
          meter.low=30;
          meter.high=65;
          meter.optimum=100;
        }
        row.append(node('span',label),meter,node('strong',String(level)));
        card.append(row);
      }
      content.append(card);
    }
    household.render('needs','Personal needs','Juju and Thihan',content);
  }

  function visit(household,state,person,act) {
    const session=Bathroom.session(state);
    if(!session) return;
    const stage=Bathroom.current(session);
    const content=node('div','','bath-visit');
    const scene=node('div','','bath-visit-art');
    scene.dataset.water=String(['washing','bathing','towel'].includes(stage.id));
    scene.setAttribute('aria-hidden','true');
    scene.innerHTML='<div class="stall-lintel"></div><div class="stall-door"><i></i></div><div class="stall-buckets"><i></i><i></i></div><div class="stall-splash"><i></i><i></i><i></i></div>';
    const actions=node('div','','routine-actions');
    if(stage.seconds) {
      const bar=node('progress');
      bar.max=stage.seconds;
      bar.value=session.elapsed;
      bar.id='bathroom-progress';
      bar.setAttribute('aria-label',stage.label);
      actions.append(node('strong',stage.label),bar);
    } else actions.append(button(stage.label,()=>act(stage.id),{primary:true}));
    content.append(scene,actions);
    household.render('bathroom',modes[session.kind],`${person.name} · Privacy door closed`,content,person);
    const control=actions.querySelector('button');
    if(control) control.focus({preventScroll:true});
  }

  const brushColors={juju:'#bb6853',thithi:'#517f76'};
  const brushX={juju:316,thithi:584};

  function drawMirror(canvas,people,state,time,painted) {
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,900,388);
    const fill=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
    fill('#e0dac0',0,0,900,388);
    fill('#9eb8a6',0,197,900,114);
    ctx.strokeStyle='#d0dfc7';
    ctx.lineWidth=1.5;
    for(let y=207;y<311;y+=33) {
      ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(900,y);ctx.stroke();
      for(let x=(y%2)*40;x<900;x+=80) {
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+33);ctx.stroke();
      }
    }
    fill('#c6a17b',0,311,900,77);
    fill('#a87a58',0,308,900,6);
    function rounded(x,y,w,h,r,fill,stroke=null,width=2) {
      ctx.beginPath();ctx.roundRect(x,y,w,h,r);
      ctx.fillStyle=fill;ctx.fill();
      if(stroke) {ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke();}
    }
    rounded(172,20,556,218,28,'#bd956b','#6b503e',4);
    rounded(188,34,524,187,20,'#bcd3c0','#785d47',2);
    ctx.save();
    ctx.beginPath();ctx.roundRect(188,34,524,187,20);ctx.clip();
    ctx.fillStyle='#eaf4d638';
    for(const x of [238,377,618]) {
      ctx.beginPath();ctx.moveTo(x,35);ctx.lineTo(x+33,35);ctx.lineTo(x-52,220);ctx.lineTo(x-74,220);ctx.closePath();ctx.fill();
    }
    function figure(person,x,y,facing,mood) {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(2.35,2.35);
      PeopleArt.draw(ctx,{x:0,y:0},{...person,carried:[],plateCarry:[],heldFish:null,basketCarry:false,dampCarry:false,
        still:!time,moving:false},time,false,false,{forceRig:true,facing,pose:'idle',mood});
      ctx.restore();
    }
    for(const person of people) {
      const x=brushX[person.id],brush=state.brushes[person.id];
      const moving=!!painted[person.id]&&brush.phase==='paste';
      const mood=brush.phase==='rinse'||brush.phase==='return'?'happy':moving?'puzzled':'neutral';
      figure(person,x,210,'front',mood);
      if(brush.progress>0&&brush.phase!=='return') {
        for(let n=0;n<6;n++) {
          const angle=n*1.6;
          ctx.beginPath();ctx.arc(x+Math.cos(angle)*(8+n)+2,128+Math.sin(angle)*6,2+n%3,0,Math.PI*2);
          ctx.fillStyle=n%2?'#edf5e8':'#faf7e6';ctx.fill();
        }
      }
      if(moving) {
        const wave=Math.sin(time/70)*6;
        rounded(x-7+wave,131,29,4,2,brushColors[person.id]);
        rounded(x-10+wave,128,8,4,1,'#fff2d7');
      }
    }
    ctx.restore();
    rounded(162,237,576,38,16,'#a67d59','#72513b',3);
    rounded(199,236,502,23,10,'#c7a078');
    for(const x of [316,584]) {
      rounded(x-32,238,64,13,6,'#9ab8a9','#67867c',2);
      rounded(x-2,221,5,20,2,'#789486','#526d63',1.2);
    }
    for(const person of people) {
      const x=brushX[person.id],brush=state.brushes[person.id];
      figure(person,x,367,'back',null);
      rounded(x+35,214,18,23,5,'#cfad8a','#8b654d',1.6);
      if(brush.phase==='holder') {
        rounded(x+42,202,4,24,1,brushColors[person.id]);
        rounded(x+42,199,8,5,1,'#f5eacb','#8b7c60',.7);
      } else {
        rounded(x+33,289,25,5,2,brushColors[person.id]);
        rounded(x+52,286,7,5,2,'#f5eacb');
      }
    }
    rounded(430,242,42,8,4,'#f6ead0','#926a53',1.1);
    rounded(469,241,8,10,2,'#749786');
  }

  function brushing(household,state,people,validForBed,opened,act,done) {
    const content=node('div','','brush-activity');
    const scene=node('div','','brush-mirror');
    const canvas=node('canvas');
    canvas.width=900;
    canvas.height=388;
    canvas.setAttribute('aria-hidden','true');
    scene.append(canvas);
    const actions=node('div','','brush-controls');
    const painted={};
    const labels={picked:['Apply toothpaste','paste'],rinse:['Rinse mouth and brush','rinse'],return:['Return toothbrush','return']};
    const finished=person=>state.care[person.id].brush!==null&&state.care[person.id].brush>=opened||
      validForBed(person);
    const endings=people.every(finished);
    for(const person of people) {
      const brush=state.brushes[person.id];
      const card=node('section','','brush-control');
      const complete=brush.phase==='holder'&&finished(person);
      card.append(node('strong',person.name));
      if(complete) card.append(node('span','Finished · toothbrush in holder','brush-finished'));
      else if(brush.phase==='paste') {
        const meter=node('progress');
        meter.max=1;
        meter.value=brush.progress;
        meter.setAttribute('aria-label',`${person.name} brushing progress`);
        card.append(meter,node('small','Drag back and forth over the reflection’s mouth.'));
        const pad=node('button','','brush-pad');
        pad.type='button';
        pad.style.left=`${brushX[person.id]/9}%`;
        pad.setAttribute('aria-label',`Brush ${person.name}’s teeth`);
        pad.title=`Brush ${person.name}’s teeth`;
        const handle=node('i');
        pad.append(handle);
        let pointer=null,previous=null;
        const stroke=amount=>{
          act(person,'stroke',amount);
          meter.value=brush.progress;
        };
        pad.addEventListener('pointerdown',event=>{
          if(event.button!==0||pointer!==null) return;
          pointer=event.pointerId;
          previous=event.clientX;
          painted[person.id]=true;
          pad.setPointerCapture(pointer);
          event.preventDefault();
        });
        pad.addEventListener('pointermove',event=>{
          if(event.pointerId!==pointer) return;
          const {left,right,top,bottom,width}=pad.getBoundingClientRect();
          const distance=Math.abs(previous-event.clientX);
          previous=event.clientX;
          if(event.clientX>=left-12&&event.clientX<=right+12&&event.clientY>=top-10&&event.clientY<=bottom+10) {
            stroke(distance/Math.max(24,width)*.44);
          }
        });
        for(const eventName of ['pointerup','pointercancel','lostpointercapture']) pad.addEventListener(eventName,event=>{
          if(event.pointerId!==pointer) return;
          pointer=null;
          painted[person.id]=false;
          act(person,'checkpoint');
        });
        pad.addEventListener('click',event=>{if(event.detail===0) stroke(.11);});
        scene.append(pad);
      } else {
        const [label,action]=labels[brush.phase]??['Pick up toothbrush','pick'];
        card.append(button(`${label} · ${person.name}`,()=>act(person,action),{primary:true}));
      }
      actions.append(card);
    }
    content.append(scene,actions);
    if(endings) content.append(button('Done brushing',done,{primary:true}));
    household.render('brushing','Brush teeth together','Bathroom mirror',content);
    drawMirror(canvas,people,state,0,painted);
    return time=>drawMirror(canvas,people,state,time,painted);
  }

  function bedtime(household,plan,actions,sleep,going=false) {
    const content=node('div','','bedtime-routine');
    if(going) content.append(node('p','Both characters are getting ready for bed.'),...actions.map(({label,run})=>button(label,run)));
    else if(plan.ready) content.append(node('p','Rest until 6:00 AM. Unfinished activities can wait until tomorrow.'),button('Sleep Together',sleep,{primary:true}));
    else {
      const list=node('ul');
      for(const step of plan.steps) list.append(node('li',step.label));
      content.append(list);
      const controls=node('div','','routine-actions');
      for(const {label,run} of actions) controls.append(button(label,run));
      content.append(controls);
    }
    household.render('bedtime','Bedtime routine','Evening care',content);
  }

  return {needs,visit,brushing,bedtime};
})();
