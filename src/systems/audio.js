'use strict';

const HomeAudio = (() => {
  function create(settings) {
    let sound,channels,nextMusic=0,nextAmbient=0,nextRadio=0,bar=0,radioBeat=0;
    const chords=[[261.63,329.63,392,523.25],[220,261.63,329.63,440],
      [174.61,261.63,349.23,440],[196,293.66,392,493.88]];
    function update() {
      if(!channels) return;
      for(const [id,gain] of Object.entries(channels)) gain.gain.setTargetAtTime(settings.muted?0:settings[id],sound.currentTime,.05);
    }
    function unlock() {
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio||settings.muted) return;
      try {
        if(!sound) {
          sound=new Audio();
          channels=Object.fromEntries(['music','effects','environment'].map(id=>{
            const gain=sound.createGain();
            gain.gain.value=settings[id];
            gain.connect(sound.destination);
            return [id,gain];
          }));
        }
        if(sound.state!=='running') sound.resume().catch(()=>{});
      } catch {}
    }
    function runTone(channel,from,to,start,length,peak,type='sine') {
      const oscillator=sound.createOscillator();
      const volume=sound.createGain();
      oscillator.type=type;
      oscillator.frequency.setValueAtTime(from,start);
      oscillator.frequency.exponentialRampToValueAtTime(to,start+length);
      volume.gain.setValueAtTime(.0001,start);
      volume.gain.exponentialRampToValueAtTime(peak,start+Math.min(.035,length/3));
      volume.gain.exponentialRampToValueAtTime(.0001,start+length);
      oscillator.connect(volume).connect(channels[channel]);
      oscillator.start(start);
      oscillator.stop(start+length+.01);
    }
    const ready=()=>sound?.state==='running'&&!settings.muted;
    function chime() {
      if(!ready()) return;
      [523.25,659.25,783.99].forEach((note,index)=>runTone('effects',note,note,sound.currentTime+index*.083,.24,.09));
    }
    function cue(kind) {
      if(!ready()) return;
      if(kind==='gift') {
        [523.25,659.25,880].forEach((note,index)=>runTone('effects',note,note,sound.currentTime+index*.082,.26,.045));
        return;
      }
      const [from,to,length]={soap:[490,650,.12],scrub:[190,140,.085],water:[170,97,.30],rack:[780,530,.115],gather:[594,793,.19],bark:[380,158,.16],bite:[690,310,.21],flush:[145,62,.62]}[kind];
      runTone('effects',from,to,sound.currentTime,length,.036,['water','scrub','bark','flush'].includes(kind)?'triangle':'sine');
    }
    function tick(scene,period,radio=false) {
      if(!ready()) return;
      const time=sound.currentTime;
      if(radio&&time>=nextRadio) {
        const tune=[392,440,523.25,440,392,329.63,293.66,329.63];
        const note=tune[radioBeat++%tune.length];
        runTone('music',note,note,time,.31,.026,'triangle');
        nextRadio=time+.44;
      }
      if(!radio&&settings.music>0&&time>=nextMusic) {
        const chord=chords[bar++%chords.length];
        for(const [i,note] of chord.entries()) runTone('music',note,note,time+i*.35,2.1,.038);
        nextMusic=time+4.5;
      }
      if(settings.environment>0&&scene!=='house'&&time>=nextAmbient) {
        const night=period==='night';
        for(let i=0;i<3;i++) runTone('environment',night?3240:1520+i*250,night?3170:2210+i*110,
          time+i*.14,night ? .069 : .16,night ? .015 : .028);
        nextAmbient=time+(night?5.9:9.6);
      }
    }
    return {unlock,update,chime,cue,tick};
  }
  return {create};
})();
