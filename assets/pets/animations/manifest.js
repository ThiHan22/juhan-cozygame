'use strict';

const PetSpriteManifest = {
  atlases:{
    lucky:{file:'assets/pets/lucky/sprites.png',columns:4,cell:[168,168],anchor:[84,144],scale:.39},
    stray:{file:'assets/pets/stray-dog/sprites.png',columns:4,cell:[192,176],anchor:[96,160],scale:.56},
    doghouse:{file:'assets/pets/doghouse/sprites.png',columns:2,cell:[240,208],anchor:[120,192],scale:.44},
    accessories:{file:'assets/pets/accessories/sprites.png',columns:4,cell:[168,120],anchor:[84,108],scale:.11},
  },
  lucky:{
    walkFront:{frames:[0,1,2,3],fps:7,facing:'right'},
    walkBack:{frames:[4,5,6,7],fps:7,facing:'left'},
    run:{frames:[0,1,2,3],fps:11,facing:'right'},
    idle:{frames:[8],facing:'right'},
    sit:{frames:[9],facing:'right'},
    sleep:{frames:[10],facing:'left'},
    eat:{frames:[11],facing:'left'},
    play:{frames:[12],facing:'left'},
    bark:{frames:[13],facing:'right'},
    wary:{frames:[14],facing:'left'},
    happy:{frames:[15],facing:'left'},
    drink:{frames:[16],facing:'left'},
  },
  stray:{
    run:{frames:[0,1,2,3],fps:10,facing:'right'},
    stand:{frames:[4],facing:'right'},
    bark:{frames:[5],facing:'right'},
    turn:{frames:[6],facing:'left'},
    away:{frames:[6,7],fps:7,facing:'left'},
  },
  doghouse:{damaged:0,repaired:1},
  accessories:{empty:0,food:1,water:2,ball:3},
};
