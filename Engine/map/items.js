"use strict";
// MISSION ITEMS: start, guards, cameras, alarm, objectives, pickups

def('start','Player start',4,k=>{k.m.cone(0,0,.05,.9,.12,.9,18,0x2f8f6b);k.b(-.16,.12,-.6,.16,.16,.35,WHT,{f:0});k.m.quad([-.45,.17,.3],[.45,.17,.3],[0,.17,.85],[0,.17,.85],WHT,[0,-9,0]);k.col(-.8,0,-.8,.8,1.7,.8,0)},{one:1,kind:'start'});
def('guard','Guard',4,k=>k.col(-.35,0,-.35,.35,1.85,.35,0),{kind:'guard'});
def('alarm','Alarm box',4,k=>{k.b(-.05,-1,-.05,.05,1.2,.05,STEEL,{f:0});k.b(-.22,1.1,-.1,.22,1.7,.12,0xc4321c,{f:4});k.b(-.09,1.3,.12,.09,1.48,.16,WHT,{f:0});k.m.cone(0,0,1.7,.1,1.85,.07,8,0xff5a36,{lit:0})},{kind:'alarm'});
def('objective','Objective',4,k=>k.col(-.6,0,-.45,.6,1.3,.45,0),{kind:'obj'});
def('exit','Extraction point',4,k=>{k.m.cone(0,0,.02,.35,.1,.3,8,0xd8431f);k.col(-1,0,-1,1,1,1,0)},{one:1,kind:'exit'});
def('medkit','Medkit',4,k=>{k.b(-.3,0,-.2,.3,.36,.2,WHT,{f:0});k.b(-.05,.1,-.21,.05,.3,.21,0xc4321c,{f:0});k.b(-.13,.16,-.215,.13,.24,.215,0xc4321c,{f:0});k.b(-.05,.36,-.12,.05,.37,.12,0xc4321c,{f:0});k.b(-.13,.36,-.04,.13,.37,.04,0xc4321c,{f:0});k.col(-.4,0,-.3,.4,.6,.3,0)},{kind:'med'});
def('ammo','Ammo box',4,k=>{k.b(-.35,0,-.2,.35,.34,.2,GRN,{f:0});k.b(-.37,.3,-.22,.37,.38,.22,shade(GRN,.8),{f:0});k.b(-.18,.12,.2,.18,.24,.21,0xe2c13a,{f:0});k.col(-.4,0,-.3,.4,.6,.3,0)},{kind:'ammo'});
def('weapon','Weapon',4,k=>k.col(-.3,0,-.45,.3,.3,.45,0),{kind:'weapon'});
def('vest','Body armour',4,k=>{k.m.tube([[0,.02,0],[0,.16,0]],[[.24,.3],[.22,.27]],16,0x4b4a38,{mt:10,sq:.5,cap:.5});for(const s of[-1,1])k.m.tube([[s*.12,.1,-.22],[s*.12,.15,-.36],[s*.1,.08,-.42]],[.05,.025],8,0x5c5a43,{mt:10,sq:.5});for(let i=0;i<3;i++)k.b(-.17+i*.12,.17,.02,-.07+i*.12,.24,.2,0x5c5a43,{f:0});k.b(-.13,.18,-.16,.13,.2,-.04,0x3b5a6a,{f:0});k.col(-.4,0,-.4,.4,.6,.4,0)},{kind:'vest'});
def('console','Security computer',4,k=>{k.b(-.9,.7,-.42,.9,.76,.42,0x4a5458);for(const s of[-1,1])k.b(s*.82-.07,0,-.4,s*.82+.07,.7,.4,0x3a4246,{f:0});for(const x of[-.6,0,.6])deskPC(k,x,.76,-.16);k.col(-.9,0,-.42,.9,.76,.42,5)},{kind:'pc'});
// where the computers stand inside buildings
for(const[id,p]of Object.entries({hq:[[-4.5,.15,-2.9],[1.05,3.35,4]],guardhouse:[[-1,.15,-1.4]],radar:[[1.9,.15,-2.5]],control:[[-.4,6.62,-1.7]],cells:[[4.35,.15,2]],desk:[[.15,0,0]],console:[[0,0,0]]}))TYPES[id].pc=p;
