import { MIN_SURVIVAL_TIME } from "./LeaderboardSystem.js";
import { frame, text, rect } from "./DenHall.js";
import { formatTime } from "../core/MathUtils.js";

const gold="#efc27c", ivory="#fff0d2", soft="#cdb9b4";
export const back = rect(192,100,180,68);
export function button(ctx,input,box,label,active=false,size=29) {
  const hot=input.isMouseOver(box);
  frame(ctx,box,hot?"#703238":active?"#611b2a":"#201927",hot||active?gold:"#765542");
  text(ctx,label,box.x+box.width/2,box.y+box.height/2,size,active||hot?ivory:gold,"center",true,box.width-32);
}

export function pageFrame(ctx,input,title,hint,showFlourishes=true) {
  ctx.fillStyle="#090711ae";
  ctx.fillRect(0,0,1920,1080);
  const wash=ctx.createLinearGradient(0,60,0,990);
  wash.addColorStop(0,"#331926");wash.addColorStop(.32,"#1b1321");wash.addColorStop(1,"#110f1b");
  frame(ctx,rect(140,55,1640,936),wash,"#bb854b",34);
  frame(ctx,rect(150,65,1620,916),"transparent","#604036",28);
  if(showFlourishes)for(const x of [460,1460]){
    ctx.fillStyle="#855837";ctx.fillRect(x-80,132,160,2);
    ctx.save();ctx.translate(x,133);ctx.rotate(Math.PI/4);
    ctx.fillStyle=gold;ctx.fillRect(-7,-7,14,14);ctx.restore();
  }
  button(ctx,input,back,"‹  Back");
  text(ctx,title,960,131,57,ivory,"center",true);
  text(ctx,hint,960,1032,23,soft);
}

export function cycle(input, boxes, current) {
  const i=boxes.findIndex(box=>input.consumeUiClick(box));
  if(i>=0) return i;
  const delta=input.wasKeyJustPressed("ArrowRight") || input.wasKeyJustPressed("ArrowDown") ? 1 :
    input.wasKeyJustPressed("ArrowLeft") || input.wasKeyJustPressed("ArrowUp") ? -1 : 0;
  return (current + delta + boxes.length) % boxes.length;
}

const tabs = labels => labels.map((label,i)=>({
  ...rect(960-155*labels.length+i*310+6,205,298,68),label,
}));
const boards=["Normal","Nightmare","Global"].map((label,i)=>({
  ...rect(288+i*351,185,341,110),label,
}));
const credits=tabs(["The team","Music & art"]);
const siegeButton=rect(1341,185,341,110);
const refresh=rect(1490,100,236,68);

export class RecordsPage {
  constructor() {
    this.mode=0;
    this.loading=false;
    this.offline=false;
  }
  open(game) {
    this.mode=game.warriorsDen.nightmare?1:0;
    this.read(game);
  }
  read(game) {
    this.entries=game.leaderboard.localScores(this.mode===1,game.saveData.nightmareBest);
  }
  async fetch(board,force=false) {
    if(this.loading || (!force && !this.offline && board.isCacheFresh())) return;
    this.loading=true;
    const result=await board.getTopScores();
    this.loading=false;
    this.offline=!result.ok;
  }
  update(input,game) {
    if(input.consumeUiClick(siegeButton) || input.wasKeyJustPressed('KeyS')) {
      game.menu.siegeBoard.open(this.mode===1);return;
    }
    const next=cycle(input,boards,this.mode);
    if(next!==this.mode){
      this.mode=next;
      if(next===2) this.fetch(game.leaderboard);
      else this.read(game);
    }
    if(this.mode===2 && (input.consumeUiClick(refresh) || input.wasKeyJustPressed("KeyR"))) {
      this.fetch(game.leaderboard,true);
    }
  }
  draw(ctx,input,game) {
    const board=game.leaderboard, online=this.mode===2;
    const scores=online?(board.getCachedScores()||[]):this.entries;
    const hint=online?"Normal patrols only    /    Submit on the results screen after surviving " + MIN_SURVIVAL_TIME + " seconds.":
      (board.memoryOnly?"Session only. Browser storage is unavailable.":"Saved in this browser")+
      "    /    Best 10 runs by time, then kills and level";
    pageFrame(ctx,input,"Leaderboards",hint);
    button(ctx,input,siegeButton,"Endless Siege",false,35);
    boards.forEach((b,i)=>button(ctx,input,b,b.label,i===this.mode,35));
    if(online)button(ctx,input,refresh,this.loading?"Checking…":this.offline?"Retry":"Refresh");
    let caption=online?"Global   /   Normal patrols":"Personal bests   /   "+boards[this.mode].label;
    if(online && this.offline && !this.loading) caption=scores.length?"Offline   /   Showing the last global scores":"Global   /   Offline";
    text(ctx,caption,960,332,28,online && this.offline?"#ffa782":gold);
    if(!scores.length) {
      const status=online ? (this.loading?"Checking the global board…":this.offline?"Couldn’t reach the score server":"No scores submitted yet"):"Your first patrol awaits";
      const tip=online?(this.offline?"Your personal runs are still under Normal and Nightmare.":"Survive " + MIN_SURVIVAL_TIME + " seconds in Normal and submit your score.") :
        "Finish a "+boards[this.mode].label+" patrol to place your first record here.";
      // A ribbon and medal in the empty space, never placeholder scores.
      ctx.save();ctx.translate(960,524);
      for (const side of [-1,1]) {
        ctx.fillStyle="#822238";ctx.beginPath();ctx.moveTo(0,10);ctx.lineTo(48*side,67);
        ctx.lineTo(55*side,39);ctx.lineTo(82*side,36);ctx.lineTo(40*side,-17);ctx.fill();
      }
      for(const [r,c] of [[57,"#cb803f"],[52,"#41222b"],[46,"#f4cb81"],[43,"#632339"]]) {
        ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
      }
      text(ctx,"✦",0,3,58,gold);ctx.restore();
      text(ctx,status,960,670,42,ivory,"center",true);
      text(ctx,tip,960,738,28,soft);
      return;
    }
    const columns=[300,450,909,1131,1347,1557];
    ["RANK",online?"PLAYER":"HERO","TIME","KILLS","LEVEL","BOSSES"].forEach((label,i)=>
      text(ctx,label,columns[i],380,22,soft,i===1?"left":"center"));
    scores.slice(0,10).forEach((row,i)=>{
      const y=432+i*54;
      ctx.fillStyle=i===0?"#503029":i%2?"#291e2c":"#211a28";
      ctx.fillRect(207,y-25,1506,50);
      const color=["#ffd482","#e2e6f8","#efa772"][i]||soft;
      const fields=[i+1,row.player_name,formatTime(row.survival_time),row.kills,row.final_level??"—",row.bosses_defeated??"—"];
      fields.forEach((v,j)=>text(ctx,v,columns[j],y+1,28,j===0?color:j===2?gold:j===1?ivory:soft,
        j===1?"left":"center",j===1,j===1?330:180));
    });
  }
}

const tracks=[
  ["Menu & Den","King’s Feast","RandomMind"],["Castle Courtyard","Hope","MintoDog"],
  ["Summer Forest","Fairy Battles","MintoDog"],["Moonlit Forest","Heartfelt Battle","request"],
  ["Ancient Crypt","Great Labyrinth","MintoDog"],["Graveyard Grounds","The Final Battle","skrjablin"],
  ["Cursed Ruins","Heavy Battle 1","MintoDog"],["Royal Archive","Funky House","Of Far Different Nature"],
  ["Plague Vault","Hard Dungeon","MintoDog"],["Frost Barrow","Bells of Winter","troubadour"],
  ["Bone Crypt","Heavy Dungeon","MintoDog"],["Boss encounters","Hard Boss Battle 1","MintoDog"],
];

export class CreditsPage {
  open(){
    this.tab=0;
    this.portraits??=[
      ["erik-rivera","Bruce",392],
      ["bruce-odin-minnie","Odin & Minnie",928],
      ["bailey","Bailey",1485],
    ].map(([file,name,x])=>{
      const image=new Image();
      image.src=new URL("../assets/credits/"+file+".png",import.meta.url).href;
      return {image,name,x};
    });
  }
  update(input){this.tab=cycle(input,credits,this.tab);}
  draw(ctx,input){
    pageFrame(ctx,input,"Credits","Warrior Pets");
    credits.forEach((b,i)=>button(ctx,input,b,b.label,i===this.tab));
    if(this.tab){
      text(ctx,"Music from OpenGameArt   /   CC0",960,329,29,gold,"center",true);
      tracks.forEach(([place,name,artist],i)=>{
        const x=i<6?220:993,y=407+(i%6)*78;
        ctx.fillStyle="#705047";ctx.fillRect(x,y-39,702,1);
        text(ctx,place,x,y-12,22,soft,"left");
        text(ctx,name,x,y+17,28,ivory,"left",true,372);
        text(ctx,artist,x+698,y+11,24,gold,"right",false,315);
      });
      text(ctx,"64x Tiny Monsters   /   JedimeisterX",960,911,26,soft);
      return;
    }
    text(ctx,"Created by Erik Rivera",960,343,40,gold,"center",true);
    for(const {image,name,x} of this.portraits){
      if(image.complete && image.naturalWidth) {
        const scale=Math.min(508/image.naturalWidth,408/image.naturalHeight);
        const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
        frame(ctx,rect(x-w/2-10,616-h/2-10,w+20,h+20),"#110b16","#c58e53",9);
        ctx.drawImage(image,x-w/2,616-h/2,w,h);
      }
      text(ctx,name,x,872,33,ivory,"center",true,485);
    }
    text(ctx,"Thank you for playing.",960,938,26,soft,"center",true);
  }
}
