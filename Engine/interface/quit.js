"use strict";
// QUIT: only in the Windows program (perimeter.exe), which hands over one thing, perimeterApp.quit. In a browser nothing is shown
const PROGRAM=window.perimeterApp||null;
// in a browser Ctrl together with W would close the page, so X does the same as Ctrl there
const CTRL=PROGRAM?'Ctrl':'Ctrl or X';
const quitGame=()=>{try{const A=window.perimeter;if(A&&A.sv)A.saveNow()}catch(e){}PROGRAM?.quit()};
const quitIcon=()=>{const b=el('button',{title:'Quit',onclick:quitGame});b.className='ic';b.setAttribute('aria-label','Quit');b.innerHTML='<svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"><path d="M11 2.500v8"/><path d="M6.300 5.200a7.600 7.600 0 1 0 9.400 0"/></svg>';return b};
// for the cards Paused and Mission complete
// the finished game has it everywhere, also in a browser, and asks whether to save (interface/save-game.js)
const quitBtn=()=>GAMEONLY?[btn('Quit',()=>SAVES.leave(window.perimeter,1),{cls:'grow',id:'pquit'})]:PROGRAM?[btn('Quit',quitGame,{cls:'grow'})]:[];
if(PROGRAM){const b=quitIcon();b.id='quit';$('bar').append(b);const c=quitIcon();c.id='quit0';$('cover').append(c)}
