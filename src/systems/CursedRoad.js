import { awardBanner,curses } from "./TrialBook.js";
import { banner } from "./BannerArt.js";
import { button } from "./MenuPanels.js";
import { frame,rect,text } from "./DenHall.js";
import { hurtPlayer } from "./HazardSystem.js";

const gold="#ffd282",cream="#fff3de",mint="#95ffda";
const open=rect(153,886,459,117),skip=rect(248,858,465,117),confirm=rect(1187,858,488,117);
const choices=curses.map((_,n)=>rect(149+550*n,230,522,569));
const close=rect(61,49,241,107);

export function wagerInput(g,r){
  const i=g.input,key=k=>i.wasKeyJustPressed(k);
  if(!r.choosing){
    if(r.selected<0||!i.consumeUiClick(open)&&!key("KeyX"))return false;
    r.choosing=true;r.preview=r.bound??curses.find(o=>!g.saveData.trials?.banners.includes(o.id))??curses[0];
    return true;
  }
  if(i.consumeUiClick(close)||i.wasPauseJustPressed()){r.choosing=false;return true;}
  for(const [n,b] of choices.entries())if(i.consumeUiClick(b)||key("Digit"+(n+1))){
    r.preview=curses[n];g.feedback.audio.play("xpPickup");return true;
  }
  if(i.consumeUiClick(skip)||key("Digit0")){r.bound=null;r.choosing=false;}
  else if(i.consumeUiClick(confirm)||key("Enter")){
    r.bound=r.preview;r.choosing=false;g.feedback.audio.play("oath");
  }
  return true;
}
export function drawWager(c,g,r,t){
  if(!r.choosing){
    if(r.selected>=0){
      button(c,g.input,open,(g.ui.mobile?"":"X   ")+(r.bound?"Change curse":"Add curse  +"),!!r.bound,34);
      if(r.bound){
        banner(c,r.bound,1379,882,98,t);
        text(c,r.bound.name,1439,944,34,r.bound.color,"left",true,342);
      }
    }
    if(r.earned){
      banner(c,r.earned,431,34,67,t);
      text(c,r.earned.prize+" banner earned",409,66,28,gold,"right",true,354);
    }
    return;
  }
  c.fillStyle="#0c0817";c.fillRect(0,0,1920,1080);
  button(c,g.input,close,"‹  Back",false,35);
  text(c,"Cursed adventures",960,84,67,cream,"center",true);
  text(c,"Defeat "+r.options[r.selected].chapter.boss.name+" on this road to fly a banner in Town Square.",960,165,34,gold);
  for(const [n,o] of curses.entries()){
    const box=choices[n],on=r.preview===o,x=box.x+261,got=g.saveData.trials?.banners.includes(o.id);
    frame(c,box,on?o.cloth:"#22172b",on?cream:o.color,23);
    c.save();c.clip();
    const glow=c.createRadialGradient(x,363,11,x,363,375);
    glow.addColorStop(0,o.color+"a6");glow.addColorStop(1,"#120b22ee");
    c.fillStyle=glow;c.fillRect(box.x,230,522,569);
    for(let j=0;j<25;j++){
      const phase=(j*.617+t*.13)%1;c.globalAlpha=.85*Math.sin(phase*3.14);
      c.fillStyle=o.color;c.fillRect(x-243+j*123%482,560-phase*330,4,4);
    }
    c.restore();
    if(on){frame(c,rect(box.x+8,238,506,553),"#0000",o.color,19);text(c,"✓",x+203,287,46,cream);}
    text(c,"0"+(n+1),x-202,289,32,o.color);
    banner(c,o,x,262,194,t);
    text(c,o.name,x,565,45,o.color,"center",true,469);
    text(c,o.detail,x,626,29,cream,"center",false,472);
    text(c,o.tip,x,677,29,cream,"center",false,473);
    text(c,o.prize+" banner"+(got?"  ✓":""),x,751,30,got?mint:gold,"center",true);
  }
  button(c,g.input,skip,"No curse",false,39);
  button(c,g.input,confirm,"Bind "+r.preview.name,true,38);
  text(c,"One road only",950,891,33,gold,"center",true);
  text(c,"Cosmetic rewards",950,945,28,cream);
}

export class CursedRoad{
  constructor(o){this.info=o;this.next=2;this.count=0;}
  clear(g){
    g.hazardSystem.hazards=g.hazardSystem.hazards.filter(h=>!h.curse);
  }
  finish(g){
    this.clear(g);
    if(!awardBanner(g,this.info))return;
    g.feedback.audio.play("sanctuaryBell");
    g.combat.notice(g,g.player.position,this.info.prize+" banner!",this.info.color);
    return this.info;
  }
  mark(g,p,r,delay){
    const hazards=g.hazardSystem.hazards,n=hazards.length;
    g.hazardSystem.spawnExplosion(p.x,p.y,{radius:r,damage:g.nightmare?25:17,warnTime:delay,color:this.info.color});
    if(hazards.length>n)hazards[n].curse=this.info;
  }
  update(g,dt,from){
    if(g.player.isDead||g.entrance)return;
    const p=g.player.position,id=this.info.id;
    this.next-=dt;
    if(id==="moon"&&this.ghost){
      const q=this.ghost,dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy);
      const x=from?p.x-from.x:0,y=from?p.y-from.y:0;
      const k=Math.max(0,Math.min(1,(dx*x+dy*y)/(x*x+y*y||1)));
      if(from&&Math.hypot(dx-x*k,dy-y*k)<94){
        g.combat.fx("finish",q,this.info.color,155,.5);
        g.combat.notice(g,p,"Banished",this.info.color);
        this.ghost=null;this.next=5;return;
      }
      if(d<53){
        hurtPlayer(g,g.nightmare?24:16,q,"shade");
        g.feedback.spawnBurst(q.x,q.y,this.info.color,10);
        this.ghost=null;this.next=2;return;
      }
      const step=Math.min(d,dt*(g.nightmare?260:207));
      q.x+=step*dx/d;q.y+=step*dy/d;
      return;
    }
    if(this.next>0)return;
    if(id==="moon"){
      this.ghost={x:p.x+(++this.count%2?490:-490),y:p.y-158};
    }else if(id==="ash"){
      this.mark(g,p,122,1.07);
      this.next=++this.count%2?.52:g.nightmare?3.6:4.9;
    }else{
      // A staggered outer and inner ring always leaves the diagonal lanes open.
      for(let i=0;i<4;i++)for(const d of [232,103]){
        const a=i*Math.PI/2;
        this.mark(g,{x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d},d===232?105:49,d===232?.94:1.43);
      }
      this.mark(g,p,50,1.55);this.next=g.nightmare?5:6.3;
    }
  }
  draw(c,g){
    const t=g.survivalTime;
    c.save();
    c.scale(g.camera.zoom,g.camera.zoom);c.translate(-g.camera.position.x,-g.camera.position.y);
    for(const h of g.hazardSystem.hazards){
      if(!h.curse||h.exploded)continue;
      const k=h.warnTime/h.warnMax;
      c.save();c.translate(h.x,h.y);
      if(this.info.id==="ash"){
        const y=-255*k;
        const tail=c.createLinearGradient(0,y-91,0,y);
        tail.addColorStop(0,"#ff481200");tail.addColorStop(1,"#ffbb4b");
        c.fillStyle=tail;c.beginPath();c.moveTo(60,y-95);c.lineTo(-19,y);c.lineTo(19,y);c.fill();
        c.fillStyle="#fff2a5";c.beginPath();c.arc(0,y,14,0,7);c.fill();
      }else{
        c.rotate(t*.4);c.fillStyle="#8cf6bccc";c.strokeStyle="#2b1731";c.lineWidth=3;
        for(let j=0;j<6;j++){
          c.rotate(Math.PI/3);c.beginPath();c.moveTo(-9,h.radius);c.lineTo(0,h.radius*(.46+.38*k));c.lineTo(9,h.radius);
          c.closePath();c.fill();c.stroke();
        }
      }
      c.restore();
    }
    if(this.ghost){
      const {x,y}=this.ghost;c.translate(x,y);
      const light=c.createRadialGradient(0,0,10,0,0,95);
      light.addColorStop(0,"#110722");light.addColorStop(.55,"#7229aeaf");light.addColorStop(1,"#9400ff00");
      c.fillStyle=light;c.fillRect(-96,-96,192,192);
      c.lineWidth=5;c.strokeStyle="#d9bcff";c.beginPath();c.arc(0,0,53,0,7);c.stroke();
      c.translate(0,-10+Math.sin(t*4)*7);
      c.fillStyle="#190f27";c.beginPath();c.moveTo(-37,-46);c.lineTo(-8,-26);c.lineTo(8,-26);c.lineTo(37,-46);c.lineTo(32,7);
      c.quadraticCurveTo(0,42,-32,7);c.fill();
      for(const s of [-1,1]){
        c.fillStyle="#ffd27a";c.beginPath();c.ellipse(16*s,-4,11,5,-s*.5,0,7);c.fill();
      }
    }
    c.restore();
  }
  arrival(g){
    const left=4.6-(g.survivalTime-g.combat.roads.arrived);
    if(left>0&&!g.bossActive)return {title:this.info.name.toUpperCase(),subtitle:this.info.tip,
      text:this.info.tip,alpha:Math.min(1,left*2),progress:left/4.6};
  }
  hud(c,g){
    c.save();
    frame(c,rect(25,300,300,48),"#170f23ee",this.info.color,12);
    banner(c,this.info,62,293,52);
    text(c,this.info.name,202,324,26,this.info.color,"center",true,196);
    c.restore();
  }
}
