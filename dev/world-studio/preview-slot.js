'use strict';

// The local preview seeds a separate real save slot for each area.
if((globalThis.SweetHomeDraftPlaytest||globalThis.SweetHomeRepositoryPlaytest)&&!LocalGame.list().some(slot=>slot.occupied)) {
  const area=globalThis.SweetHomeDraftArea??'road';
  const spawn=globalThis.SweetHomeDraftSpawn;
  const zone=spawn?.[0]?.zone??AreaLayout.zone(area),map=WorldScenes.maps[zone];
  const room=AreaLayout.bounds(area);
  const point=room?{x:room[0]+room[2]/2,y:room[1]+room[3]/2}:null;
  const arrival=zone==='road'?'farmGate':zone==='garden'?'porch':'entry';
  const juju=spawn?.[0]??(point&&map.nearbyStanding(point,null,2))??WorldScenes.arrival(zone,arrival);
  const thithi=spawn?.[1]??(juju&&((point&&map.nearbyStanding(point,juju,2))??WorldScenes.arrival(zone,arrival,juju)));
  if(juju&&thithi) LocalGame.importSlot(0,{
    version:LocalGame.version,people:{juju:{...juju,zone},thithi:{...thithi,zone}},active:'juju',
    farm:{...Farm.initial(),money:Economy.config.startingMoney},done:[],story:{introSeen:true},tutorial:{skipped:true},
    time:{lastOvernight:1,minutes:GameTime.phaseOf('afternoon').at,phase:'afternoon'},
  });
}
