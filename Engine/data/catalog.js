"use strict";
// CATALOG: the order of the objects in the Build tray and in interface/thumbnails.webp.
// Add the name of a new object at the end

const CATALOG=["barracks","hq","guardhouse","hangar","warehouse","bunker","tower","mast","tank","fence","wall","sandbags","barrier","gate","lamp","container","crate","crates","barrels","truck","generator","ladder","desk","pine","oak","deadtree","bush","rock","boulder","start","guard","camera","alarm","objective","exit","medkit","ammo","longbarracks","hut","tent","messhall","armoury","cells","garage","control","radar","watertower","washroom","shed","helipad","jeep","car","pickup","van","apc","tanker","heli","forklift","bus","blocks","wire","trap","boomgate","searchlight","sign","net","bunk","lockers","table","rack","racks","dish","tyres","pallet","ammocrates","fuel","pump","toilet","skip","flag","spool","stove","cans","plants","log","weapon","vest","console","birch","youngpine","fern","flowers","tallgrass","stump","radiotower","radiomast","radome","su34","su35","su27","mi8","btr","runway","taxiway","windsock","atc","ch47","v22","nuke","nukeup","icbm","icbmup","drone","tos","arty","spruce","fir","snag","mugo","sapling"];
for(const id of CATALOG){const t=TYPES[id];if(t){delete TYPES[id];TYPES[id]=t}}
// Vehicles are one kind for the game (cat 5) but three rows in the Build tray, in this order. A new vehicle that is
// not listed here appears at the end of the military ones
// every building and tower gets level ground (2: added later, the ground of older missions is left as it is)
for(const id of['tower','mast','watertower'])if(TYPES[id])TYPES[id].flat=2;
const SHELVES={5:['jeep','truck','tanker','btr','apc','nuke','nukeup','icbm','icbmup','tos','arty'],6:['car','pickup','van','bus','forklift'],7:['heli','mi8','ch47','v22','su27','su35','su34','drone']};
for(const k in SHELVES)SHELVES[k].forEach((id,i)=>{if(TYPES[id])Object.assign(TYPES[id],{shelf:+k,place:i})});
const onShelf=i=>Object.values(TYPES).filter(t=>(t.shelf??t.cat)===i).sort((a,b)=>(a.place??99)-(b.place??99));
