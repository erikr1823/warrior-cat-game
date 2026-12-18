import { drawWager } from "./CursedRoad.js";
import { frame,rect,text } from "./DenHall.js";
import { enemyArt } from "../assets/patrol/PatrolArt.js";

const gold="#ffd993",pearl="#fff0d8",bronze="#c18a5c",jade="#89f8dd";
export const roadCards=[rect(169,211,752,545),rect(999,211,752,545)];
export const enterRoad=rect(650,885,620,118),blessingBox=rect(535,771,850,99);
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
function diamond(ctx,x,y,r,ink,fill){
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);
  ctx.fillStyle=fill;ctx.strokeStyle=ink;ctx.lineWidth=3;
  ctx.fillRect(-r,-r,r*2,r*2);ctx.strokeRect(-r,-r,r*2,r*2);ctx.restore();
}
function rule(c,x,y,w,color){
  const light=c.createLinearGradient(x-w,y,x+w,y);
  light.addColorStop(0,color+"00");light.addColorStop(.5,color);light.addColorStop(1,color+"00");
  c.fillStyle=light;c.fillRect(x-w,y,2*w,2);
  diamond(c,x,y,7,color,"#24152b");
}
function panorama(ctx,img,chapter,x,y,w,h,zoom){
  if(!img?.naturalWidth)return;
  const sw=zoom,sh=sw*h/w;
  const sx=Math.max(0,Math.min(img.naturalWidth-sw,chapter.x-sw/2));
  const sy=Math.max(0,Math.min(img.naturalHeight-sh,chapter.y-sh/2));
  ctx.drawImage(img,sx,sy,sw,sh,x,y,w,h);
}
function drawCard(c,g,r,i){
  const {chapter:ch,path:o}=r.options[i],b=roadCards[i];
  const active=r.selected===i,hot=g.input.isMouseOver(b),t=still?0:r.time;
  const {x,y,width:w,height:h}=b,m=x+w/2;
  const color=active?o.color:hot?gold:bronze;
  c.save();
  frame(c,b,"#100f20",color,28);
  c.save();c.clip();
  panorama(c,r.map,ch,x,y,w,332,410+Math.sin(t*.8)*6);
  const fade=c.createLinearGradient(x,y,x,y+320);
  fade.addColorStop(0,"#1010243b");fade.addColorStop(.44,"#1010241b");fade.addColorStop(1,"#100f20");
  c.fillStyle=fade;c.fillRect(x,y,w,332);
  const a=r.options[i].art??enemyArt(ch.boss.id);
  const cx=x+543,cy=y+141+Math.sin(t*1.6+i)*4;
  const glow=c.createRadialGradient(cx,cy,20,cx,cy,220);
  glow.addColorStop(0,o.color+"cb");glow.addColorStop(1,o.color+"00");
  c.fillStyle=glow;c.fillRect(cx-220,y,440,310);
  if(a)c.drawImage(a.sprite,cx-171,cy-171,342,342);
  const veil=c.createLinearGradient(x,y+180,x,y+332);
  veil.addColorStop(0,"#100f2000");veil.addColorStop(1,"#100f20");
  c.fillStyle=veil;c.fillRect(x,y+180,w,152);
  c.restore();
  frame(c,rect(x+12,y+12,w-24,h-24),"#00000000",color+"99",22);
  for(const dx of [23,w-23])for(const dy of [23,h-23])diamond(c,x+dx,y+dy,9,color,"#331c24");
  frame(c,rect(x+35,y+38,300,65),"#100f22e8",o.color,14);
  text(c,(i+1)+"   /   "+o.risk,x+185,y+71,28,o.color,"center",false,266);
  text(c,o.name,m,y+322,54,pearl,"center",true,w-64);
  text(c,ch.name+"   ·   "+ch.boss.name,m,y+375,31,o.color,"center",false,w-72);
  rule(c,m,y+407,318,color);
  text(c,o.danger,m,y+450,32,"#efdad2","center",false,w-80);
  text(c,o.reward,m,y+497,32,jade,"center",false,w-80);
  if(active){
    frame(c,rect(x+3,y+3,w-6,h-6),"#00000000",o.color,27);
    c.lineWidth=5;c.stroke();
    diamond(c,m,y,26,o.color,"#10312f");text(c,"✓",m,y,33,pearl);
  }
  c.restore();
}
export function drawRoads(c,g,r){
  c.save();c.imageSmoothingEnabled=true;
  c.fillStyle="#080d1b";c.fillRect(0,0,1920,1080);
  c.globalAlpha=.24;
  panorama(c,r.map,{x:766,y:512},0,0,1920,1080,1520);
  c.globalAlpha=1;
  const shade=c.createLinearGradient(0,0,0,1080);
  shade.addColorStop(0,"#0a0b1cbe");shade.addColorStop(.45,"#07091842");shade.addColorStop(1,"#08091af8");
  c.fillStyle=shade;c.fillRect(0,0,1920,1080);
  if(!still)for(let i=0;i<62;i++){
    const k=(i*.613+r.time*.07)%1;
    c.globalAlpha=.58*Math.sin(k*Math.PI);c.fillStyle=i%3?gold:jade;
    c.fillRect(i*389%1920+Math.sin(k*8+i)*28,1080-1080*k,4,5);
  }
  c.globalAlpha=1;
  text(c,r.pending.boss.guardian.name.toUpperCase()+"   ·   VANQUISHED",960,53,29,gold);
  text(c,"Choose your road",960,125,70,pearl,"center",true);
  rule(c,960,177,491,bronze);
  text(c,Math.ceil(g.player.health)+" / "+g.player.maxHealth+" HP",270,124,35,jade,"center",true);
  text(c,g.coins+" coins",1650,124,35,gold,"center",true);
  for(let i=0;i<2;i++)drawCard(c,g,r,i);
  const choice=r.options[r.selected];
  if(choice?.id==="haven"){
    const selected=r.offer,enabled=g.coins>=12;
    frame(c,blessingBox,selected?"#1a383b":"#151323",enabled?jade:"#69595e",17);
    text(c,(selected?"✓  ":"")+(g.ui.mobile?"":"B   ")+(enabled?"Spend 12 coins to cut dash cooldown by 24% instead":"Dash blessing requires 12 coins"),960,820,33,enabled?jade:"#b9acb1","center",false,787);
  }else{
    text(c,choice?"Next guardian   ·   "+choice.chapter.boss.name:g.ui.mobile?"Tap a road to preview your journey":"Choose a road with 1 or 2, then press Enter",960,823,32,gold);
  }
  frame(c,enterRoad,choice?"#15504b":"#161729",choice?jade:"#766353",22);
  text(c,choice?"Travel to "+choice.chapter.name+"   ›":"Select a road",960,944,40,choice?pearl:"#c0afb2","center",true,558);
  drawWager(c,g,r,still?0:r.time);
  c.restore();
}
