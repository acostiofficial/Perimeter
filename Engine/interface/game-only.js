"use strict";
// THE GAME WITHOUT THE BUILDER: used by PerimeterGame.exe (and by index.html#game). The same world and rules, but only a title
// screen and the mission. Every screen is one entry in GAME.screens, so that new ones (intro, story, menu, settings, controls,
// mission choice, your character) are added here and opened with GAME.open('name')
const GAMEONLY=!!window.PERIMETER_PROJECT_GAME||!!(PROGRAM&&PROGRAM.game)||location.hash==='#game',BACK=GAMEONLY?'Main menu':'Back to editor';
const GAME={app:null,back:null,at:'',
  screens:{
    // the first screen, and the one after a mission
    title(A){const M=A.M,ob=objOf(M),exit=M.obj.find(o=>o.t==='exit');A.show(false,el('h2',{textContent:M.name}),M.brief?el('p',{textContent:M.brief}):null,
      ob.length?el('ol',{},...ob.map(o=>el('li',{textContent:OBJK.find(k=>k[0]===o.kind)[1]+(o.kind==='destroy'?' with C4: ':': ')+o.label})),exit?el('li',{textContent:exitText(exit)}):null):null,
      el('div',{cls:'row'},btn('Start the mission',()=>{$('wrap').hidden=true;A.startPlay(false);A.lock?.()},{cls:'hot grow'}),btn('Graphics',()=>GAME.open('graphics'),{cls:'grow'}),btn('Sound',()=>GAME.open('sound'),{cls:'grow'}),btn('Controller',()=>GAME.open('controller'),{cls:'grow'}),...quitBtn()))},
    controller(A){A.show(false,el('h2',{textContent:'Controller'}),PAD.panel(),el('div',{cls:'row'},btn('Back',()=>GAME.open('title'),{cls:'hot grow'})))},
    graphics(A){A.show(false,el('h2',{textContent:'Graphics'}),A.gfx(),el('div',{cls:'row'},btn('Back',()=>GAME.open('title'),{cls:'hot grow'})))}},
  open(n){this.at=n;if(this.back)this.back.hidden=false;this.screens[n](this.app)},
  // the world is loaded: from here on the player only sees the screens and the mission
  opened(A){this.app=A;document.body.classList.add('gameonly');this.back=el('div',{id:'gback'});document.body.append(this.back);
    const S=App.prototype.startPlay,E=App.prototype.stopPlay;A.startPlay=function(p){const r=S.call(this,p);if(this.play)GAME.back.hidden=true;return r};A.stopPlay=function(){const r=E.call(this);$('bar').hidden=$('dock').hidden=$('stack').hidden=$('hint').hidden=true;GAME.open('title');return r};A.key=function(e){if(this.play)this.pkey(e)};A.tap=()=>{};this.open('title')}};
if(GAMEONLY){document.title='Perimeter';const h=document.querySelector('#cover h1'),p=document.querySelector('#cover p');h.textContent='Perimeter';LOGO.dress(h,{light:1});p.textContent='Get in, do the job, get out.';$('cvGo').textContent='Play'}
