'use strict';

const ChapterUI = (() => {
  const {node,button}=HouseholdUI;
  const name=id=>id==='juju'?'Juju':id==='thithi'?'Thihan':id;
  let nightFrame;
  function tick(time) {
    if(!nightFrame?.canvas.isConnected) {nightFrame=null;return;}
    if(!time&&nightFrame.painted) return;
    nightFrame.painted=true;
    ChapterArt.night(nightFrame.canvas,nightFrame.model,time);
  }
  function dialogue(household,{title,kicker,lines,line,next,finalLabel='Continue',night,detail}) {
    const content=node('div','','chapter-dialogue');
    if(night) {
      const canvas=node('canvas','','chapter-night');
      canvas.width=720;canvas.height=314;
      canvas.setAttribute('aria-label',night.adopted?'Juju and Thihan sit outside the lit cottage with Lucky asleep beside them.':'Juju and Thihan sit outside the lit cottage under the moon.');
      canvas.setAttribute('role','img');
      nightFrame={canvas,model:night,painted:false};
      content.append(canvas);
    }
    const [who,text,mood='happy']=lines[line];
    const speech=node('blockquote','','chapter-quote');
    if(who==='juju'||who==='thithi') {
      const portrait=node('img');
      portrait.alt='';
      portrait.src=Feelings.portrait(who,mood);
      speech.append(portrait);
    }
    const copy=node('div');
    copy.append(node('strong',name(who)),node('p',text));
    speech.append(copy);
    if(detail) content.append(node('p',detail,'chapter-detail'));
    const status=node('p','','chapter-message');
    status.setAttribute('role','status');
    const advance=button(line===lines.length-1?finalLabel:'Next',()=>{
      const message=next();
      if(message) status.textContent=message;
    },{primary:true});
    content.append(speech,advance,status);
    household.render(night?'chapter-night':'chapter-dialogue',title,kicker,content);
    advance.focus({preventScroll:true});
  }

  function journal(household,model,selected=Math.min(model.day,7)) {
    const title=ChapterStory.days[selected-1][0];
    const content=node('div','','chapter-journal');
    if(model.ready) content.append(button('Watch the evening celebration',model.ending,{primary:true}));
    if(model.complete) content.append(button('View chapter summary',model.summary,{primary:true}));
    const nav=node('nav','','chapter-days');
    nav.setAttribute('aria-label','Chapter days');
    for(let d=1;d<=Math.min(model.day,7);d++) {
      const day=button(String(d),()=>journal(household,model,d));
      day.setAttribute('aria-label',`Day ${d} · ${ChapterStory.days[d-1][0]}`);
      day.setAttribute('aria-pressed',String(selected===d));
      nav.append(day);
    }
    content.append(nav,node('h3',`Day ${selected} · ${title}`),node('p',model.balance));
    const event=model.state.events[`day-${selected}`];
    if(event&&event.state!=='completed') content.append(button('Read today’s story',()=>model.open(`day-${selected}`)));
    const list=node('ul','','chapter-objectives');
    for(const id of ChapterStory.days[selected-1][2]) {
      const item=node('li');
      const done=model.state.goals[id];
      item.append(node('span',ChapterStory.objectives[id]),node('small',done?'Complete':'To do'));
      item.dataset.done=String(!!done);
      list.append(item);
    }
    content.append(list);
    household.render('chapter-journal','Chapter journal','A New Beginning',content);
  }

  function landlord(household,{money,day,met,pay}) {
    const cash=Economy.config.rent;
    const canPay=money>=cash;
    const content=node('div','','chapter-landlord');
    const art=node('canvas');
    art.width=art.height=100;
    art.setAttribute('aria-hidden','true');
    ChapterArt.portrait(art);
    const words=node('div');
    words.append(node('strong','Mr. Oliver'),node('p',canPay?
      'Hello, you two. The house is looking lovely. I can take next month’s rent whenever you’re ready.':
      day<Economy.config.rentDay+ChapterStory.config.graceDays?
        'Take a few extra days. You’ve been looking after the place, and there’s no need to rush.':
        'You’re welcome to stay and keep saving. I’ll still be here when you’re ready.'));
    content.append(art,words,node('p',`${money.toLocaleString()} kyat in the wallet · ${cash} kyat due`));
    if(!canPay) content.append(node('p',`${cash-money} kyat still needed. You can keep trading with Uncle Ben.`));
    const status=node('p','','chapter-message');
    status.setAttribute('role','status');
    const actions=node('div','','chapter-actions');
    if(!met) words.prepend(node('p','Good morning! I’m Mr. Oliver, your landlord.'));
    actions.append(button(`Pay Rent · ${cash} kyat`,()=>{
      const result=pay();
      if(!result.ok) status.textContent=result.message;
    },{primary:true,disabled:!canPay}),button('I’ll come back',household.close));
    content.append(actions,status);
    household.render('chapter-landlord','Meet Mr. Oliver','Farmyard porch',content);
  }

  function receipt(household,money) {
    const content=node('div','','chapter-dialogue');
    content.append(node('p','Next month’s rent has been paid!'),
      node('p',`${money.toLocaleString()} kyat remains in the household wallet.`),
      button('Back to the farmyard',household.close,{primary:true}));
    household.render('chapter-receipt','Rent paid','Mr. Oliver',content);
  }

  function complete(household,{facts,live,home}) {
    const content=node('div','','chapter-complete');
    content.append(node('p','Chapter 1 — A New Beginning','chapter-kicker'));
    const report=node('dl','','chapter-report');
    for(const [label,value] of ChapterStory.summary(facts)) {
      const pair=node('div');
      pair.append(node('dt',label),node('dd',value));
      report.append(pair);
    }
    content.append(report,node('h3','Chapter 2 — Building Our Dream'),node('p','Coming soon.'));
    const actions=node('div','','chapter-actions');
    const message=node('p','','chapter-message');
    message.setAttribute('role','status');
    actions.append(button('Continue Life',live,{primary:true}),button('Return to Main Menu',()=>{
      const error=home();
      if(error) message.textContent=error;
    }));
    content.append(actions,message);
    household.render('chapter-complete','Chapter Complete','Sweet Home',content);
  }

  function gift(household,{target,message,detail,cook}) {
    const content=node('div','','chapter-couple');
    const portrait=node('img');
    portrait.src=Feelings.portrait(target.id,'happy');
    portrait.alt=`${target.name} smiling`;
    const status=node('p',detail,'chapter-message');
    status.setAttribute('role','status');
    const list=node('div','','chapter-actions');
    if(cook) list.append(button('Cook for Us',()=>{
      const feedback=cook();
      if(feedback) status.textContent=feedback;
    },{primary:true}));
    list.append(button('Back to the world',household.close));
    content.append(portrait,node('p',message),list,status);
    household.render('chapter-couple',target.name,'A gift',content);
  }

  function couple(household,{target,actions,act,switchTo}) {
    const content=node('div','','chapter-couple');
    const portrait=node('img');
    portrait.src=Feelings.portrait(target.id,'happy');
    portrait.alt='';
    const list=node('div','','chapter-actions');
    const status=node('p','','chapter-message');
    status.setAttribute('role','status');
    for(const {id,label,blocked} of actions) list.append(button(label,()=>{
      const feedback=act(id);
      if(feedback) status.textContent=feedback;
    },{disabled:blocked,primary:id==='talk'}));
    list.append(button(`Play as ${target.name}`,switchTo));
    content.append(portrait,list,status);
    household.render('chapter-couple',`Time with ${target.name}`,'Together',content);
  }

  return {tick,dialogue,journal,landlord,receipt,complete,couple,gift};
})();
