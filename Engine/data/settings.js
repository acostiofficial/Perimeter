"use strict";
// SETTINGS: graphics levels, resolutions and texture sizes

// graphics levels
const QUAL=[{name:'Low',c:1,px:1.35e6,cap:1.25,sh:1024,far:1024,ao:0,bloom:0,sky:512},{name:'Medium',c:1.9,px:2.3e6,cap:1.6,sh:1536,far:1536,ao:1,bloom:1,sky:768},{name:'High',c:2.7,px:4e6,cap:2,sh:2048,far:2048,ao:1,bloom:1,sky:1024}];
// how many pixels are drawn. Auto follows the graphics card; the others are fixed
const RESOLUTIONS=[['Auto',0],['960 × 540',540],['1280 × 720',720],['1366 × 768',768],['1600 × 900',900],['1920 × 1080',1080],['2560 × 1440',1440],['3840 × 2160',2160]];
const resSize=h=>h===768?[1366,768]:[Math.round(h*16/9),h],resName=h=>resSize(h).join(' × ');
const pixelsOf=h=>Math.round(h*h*16/9);
// folders in textures/, with the width of one surface in pixels. The game opens with the first, then changes to the chosen one
const TEXTURES=[['Small','small',128],['Medium','medium',256],['Large','large',512]].filter(t=>!STANDALONE||window.FILES[`textures/${t[1]}/color.webp`]);
// the ground: length of a side in metres, size of one square, squares in one drawn piece
// SZ: size of the detailed middle in metres. RS, RN: the land around it, squares of RS metres, RN of them across
const SZ=1000,CELL=2,GN=SZ/CELL,G1=GN+1,CH=25,HALF=SZ/2,RS=20,RN=160;
// LIM: how far the world goes from its middle, in metres. TS: side of a small tile of fine ground outside the square, TN squares across
const HLOW=-1500,HTOP=1800;// how low and how high the ground of the middle square may be, counted from the middle of the mission
const LIM=9600,TS=40,TN=TS/CELL,T1=TN+1,TKN=512,TKH=256;
// The stored height grid and scenic world are unchanged by this per-mission boundary.
const MAP_KM_MIN=.5,MAP_KM_MAX=2*LIM/1000;
const mapKmClean=v=>typeof v==='number'&&Number.isFinite(v)?Math.round(clamp(v,MAP_KM_MIN,MAP_KM_MAX)*10)/10:MAP_KM_MAX;
const missionHalf=M=>mapKmClean(M?.playKm)*500;
const compactMap=M=>missionHalf(M)<LIM;
const detailAllowed=(M,x,z)=>!compactMap(M)||Math.max(Math.abs(x),Math.abs(z))<missionHalf(M);
const detailChunk=(M,a,b,s)=>!compactMap(M)||a*s<missionHalf(M)&&(a+1)*s> -missionHalf(M)&&b*s<missionHalf(M)&&(b+1)*s> -missionHalf(M);
// the forest goes on beyond the edge of the playable map, so that it does not end in a square
const TREEOUT=1500,treeHalf=M=>Math.min(LIM,missionHalf(M)+TREEOUT),treeAllowed=(M,x,z)=>Math.max(Math.abs(x),Math.abs(z))<treeHalf(M),treeChunk=(M,a,b,s)=>{const h=treeHalf(M);return h>=LIM||a*s<h&&(a+1)*s>-h&&b*s<h&&(b+1)*s>-h};
// how many things one mission may hold
const MAXOBJ=5000;
// how much grows by itself outside the base: trees and small plants per 100 x 100 metres of forest
// trees, bushes and rocks set by hand are part of the land and are not counted as objects; MAXNAT is only there to keep it fast
// the ground round a building is level for at least this many metres
const FLATR=8;
// how many seconds footprints, wheel marks and tracks stay
const MARKS=20;
const MAXNAT=8000,MAXCLR=4000;
const GROWTH=[['None',0,0],['Normal',62,170],['Dense',110,260]];
