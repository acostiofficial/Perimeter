// THE GAME: what only PerimeterGame.exe does. Runs before the game, right after Engine/window/page.js
// The mission: the newest in a folder "missions" beside the .exe, else the newest of the builder, else the one that came with the game
const best=()=>{for(const[,text]of GIVEN.missions)try{if(JSON.parse(text).format==='perimeter-mission')return text}catch(e){report(e)}return''};
window.perimeterApp=Object.freeze({game:true,quit:()=>send('quit'),mission:best});
