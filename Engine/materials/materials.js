"use strict";
// MATERIALS: the 24 surfaces, in the order of the pictures in textures/*/color.webp
// (6 across, 4 down, counted from the top left).
// size: metres one picture covers in the game. metal: how much of it is bare metal. The game reads it point by point from
// the picture: paint, rust and dirt are 0, the metal under them is 1 (metalOf in textures/texture-loader.js).
// rough: how shiny it is, from its smoothest to its roughest spots (0 = mirror, 1 = matt, never below .07). The pattern comes
// from the picture and is stretched to this range while it is loaded. Without rough the picture is used as it is (matt)

// LIGHT INSIDE a material: sss: how much of it (0 to 1), sssColor: the colour light has inside, wrap: how soft the edge between light and shade is (0 to .5),
// thick: how thick it is, in centimetres. Metal, stone, concrete, wood and dry earth have none.
// Leaves, needles and grass keep their own way for now (trans in materials/shaders.js); snow and tents get theirs in later steps
const MATERIALS=[
  {name:'painted metal',size:1.6,metal:0,rough:[.35,.75]},           // 0
  {name:'plaster',size:2.4,metal:0},                 // 1
  {name:'concrete',size:3,metal:0,rough:[.7,.95]},                // 2
  {name:'wood planks',size:1.1,metal:0,rough:[.6,.9]},             // 3
  {name:'steel',size:0.8,metal:0.92,rough:[.22,.55]},                   // 4
  {name:'corrugated iron',size:2.2,metal:0.35,rough:[.4,.9]},         // 5
  {name:'roof shingles',size:2.6,metal:0},           // 6
  {name:'rock',size:3.2,metal:0},                    // 7
  {name:'tree bark',size:1.2,metal:0},               // 8
  {name:'camouflage cloth',size:0.75,metal:0,sss:.18,sssColor:[1,.93,.8],wrap:.12,thick:2.5},        // 9
  {name:'nylon',size:0.075,metal:0,rough:[.6,.85],sss:.10,sssColor:[.9,.95,1],wrap:.10,thick:2},                   // 10
  {name:'skin',size:0.16,metal:0,rough:[.42,.65],sss:.85,sssColor:[1,.34,.18],wrap:.3,thick:1},                    // 11
  {name:'plastic',size:0.06,metal:0,rough:[.4,.65],sss:.12,sssColor:[1,1,1],wrap:.08,thick:3},                 // 12
  {name:'gun metal',size:0.16,metal:0.75,rough:[.28,.5]},               // 13
  {name:'grass ground',size:3,metal:0},            // 14
  {name:'dirt',size:3,metal:0},                    // 15
  {name:'gravel',size:3,metal:0},                  // 16
  {name:'asphalt',size:3,metal:0,rough:[.7,.92]},                 // 17
  {name:'sand',size:3,metal:0},                    // 18
  {name:'snow',size:3,metal:0,sss:.5,sssColor:[.62,.86,1],wrap:.35,thick:4},                    // 19
  {name:'leaves',size:1,metal:0,sss:.75,sssColor:[.8,1,.35],wrap:0,thick:.05},                  // 20
  {name:'pine needles',size:1,metal:0,sss:.75,sssColor:[.7,1,.4],wrap:0,thick:.1},            // 21
  {name:'grass blades',size:1,metal:0,sss:.5,sssColor:[.8,1,.35],wrap:0,thick:.03},            // 22
  {name:'sackcloth',size:0.5,metal:0,sss:.22,sssColor:[1,.9,.72],wrap:.14,thick:1.5},               // 23
];
// 33: the soft patches of the main character's uniform. 31: oiled wood of a gun with its grain, 32: blued gun steel, worn bright on the edges; both made in shaders.js
// 24: painted metal (surface 0) with large green and grey patches, made in shaders.js. 25: the same in green, sand and dark grey
// 34: canvas of tents and 35: the thin cloth of flags. Both are nylon (10) that lets light through; made in shaders.js
// short names used by the models
const MT={PAINT:0,PLASTER:1,CONCRETE:2,WOOD:3,STEEL:4,CORR:5,SHINGLE:6,ROCK:7,BARK:8,CAMO:9,NYLON:10,SKIN:11,POLY:12,GUN:13,LEAF:20,NEEDLE:21,BLADE:22,BURLAP:23,STOCK:31,BLUED:32,MULTI:33,CANVAS:34,FLAG:35,LENS:36};
