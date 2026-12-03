'use strict';

const LuckyUI = (() => {
  const {node,button}=HouseholdUI;
  let frame;
  function tick(time) {
    if(!frame?.canvas.isConnected) {frame=null;return;}
    LuckyArt.story(frame.canvas,frame.line,time?time-frame.start+1:0,frame.welcome);
  }

  function dialogue(household,state,advance) {
    const welcome=state.stage==='welcome';
    const lines=welcome?Lucky.welcome:Lucky.rescue;
    const [speaker,line,caption]=lines[state.line];
    const content=node('div','','lucky-dialogue');
    const picture=node('canvas','','lucky-story');
    picture.width=480;
    picture.height=220;
    picture.setAttribute('aria-hidden','true');
    frame={canvas:picture,line:state.line,welcome,start:performance.now()};
    LuckyArt.story(picture,state.line,0,welcome);
    content.append(picture);
    if(caption) content.append(node('p',caption,'lucky-caption'));
    const quote=node('blockquote',line,'market-quote');
    quote.prepend(node('strong',speaker));
    const status=node('p','','lucky-message');
    status.setAttribute('role','status');
    const final=state.line===lines.length-1;
    content.append(quote,button(final?(welcome?'Welcome home, Lucky!':'Help the little terrier'):'Continue',()=>{
      const error=advance();
      if(error) status.textContent=error;
    },{primary:true}),status);
    household.render('lucky-story',welcome?'A little family':'A bark at the gate','Day 4',content);
  }

  function menu(household,{state,food,water,ready,run},last='') {
    const adopted=state.stage==='adopted';
    const content=node('div','','lucky-panel');
    const profile=node('div','','lucky-profile');
    const icon=node('canvas');
    icon.width=110;
    icon.height=94;
    icon.setAttribute('aria-hidden','true');
    LuckyArt.portrait(icon,state);
    const details=node('div');
    details.append(node('strong',Lucky.activities[state.activity]));
    if(adopted) {
      for(const [label,value] of [['Hunger satisfaction',state.hunger],['Happiness',state.happiness]]) {
        const row=node('label',label);
        const meter=node('meter');
        meter.min=0;meter.max=100;meter.value=value;
        row.append(meter,node('span',`${Math.round(value)}/100`));
        details.append(row);
      }
      details.append(node('small',`${ready?'Doghouse':'Safe spot by the porch'} · Food bowl ${state.bowls.food?'full':'empty'} · Water bowl ${state.bowls.water?'full':'empty'}`));
      if(state.stay) details.append(node('small','Staying here'));
      if(state.follow) details.append(node('small',`Following ${state.follow==='juju'?'Juju':'Thihan'} in the farmyard`));
    } else details.append(node('p','Offer food, water, and a gentle pet so he feels safe.'));
    profile.append(icon,details);
    content.append(profile);
    const actions=node('div','','lucky-actions');
    const add=(label,action,disabled,primary=false)=>actions.append(button(label,()=>run(action),{disabled,primary}));
    if(adopted) {
      add('Pet','pet',false,true);
      const picker=node('select');
      picker.setAttribute('aria-label','Food for Lucky');
      for(const item of food) picker.append(new Option(item.label,item.id));
      const serving=node('div','','lucky-food');
      if(food.length) serving.append(picker);
      serving.append(button('Feed',()=>run('feed',picker.value),{disabled:!food.length||state.bowls.food||state.action?.kind==='eat'}));
      actions.append(serving);
      add('Give water','water',!water||state.bowls.water);
      add('Follow Me','follow',false);
      add('Stay Here','stay',false);
      add('Go Home','home',false);
      add('Play','play',false);
      if(!food.length) content.append(node('p','Fish and dog food can go in Lucky’s bowl.'));
      if(!water) content.append(node('p','Refill the watering can at the pond.'));
    } else {
      add(state.care.pet?'Comforted':'Pet','pet',state.care.pet);
      add(state.care.food?'Fed':'Offer starter food','feed',state.care.food);
      add(state.care.water?'Water given':'Give water','water',state.care.water);
      add('Lead him home','lead',!Lucky.careDone(state),true);
    }
    const status=node('p',last,'lucky-message');
    status.setAttribute('role','status');
    content.append(actions,status);
    household.render('lucky-care',adopted?'Lucky':'The little terrier','Farmyard',content);
  }
  return {dialogue,menu,tick};
})();
