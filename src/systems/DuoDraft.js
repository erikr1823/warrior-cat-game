import { drawDraft, draftLayout } from "./PatrolUI.js";
import { frame,rect,text } from "./DenHall.js";

const powers=[
  ["Storm Arc","A lightning bolt leaps between enemies every 1.8s. Each rank adds a target and damage.","#91dbff"],
  ["Star Volley","Fire an extra homing arrow every second. Higher ranks add damage and more arrows.","#ffd080"],
  ["Solar Pulse","Release a damaging wave around you every 3s. Ranks increase its radius and power.","#ff967d"],
  ["Quickstep","Dash more often and send a shockwave from your starting point.","#c6b2ff"],
  ["Wild Heart","Gain 25 maximum HP and recover 35 HP. Your partner keeps their own health.","#91ebbf"],
  ["Thunder Burst","Your Burst hits harder, reaches farther and recharges faster.","#8cdeff"],
  ["Frenzy","Increase the damage of all your attacks and shorten your pet’s skill cooldown.","#ffac87"]
];
const cards=draftLayout(1920,1080,3);
export function beginDraft(game){
  if(!game.coop?.started||!game.expedition?.partner||!game.levelUpChoices.length)return;
  const squad=game.expedition,m=squad.partner;
  const offset=game.player.level===2?0:(game.player.level*3-6)%powers.length;
  const options=[0,1,2].map(i=>(offset+i)%powers.length);
  squad.draft={id:game.coop.draftNumber=(game.coop.draftNumber||0)+1,options,
    ranks:options.map(i=>(m.talents?.[i]||0)+1),hostReady:false,pick:null};
}

function equip(m,key){
  m.talents??={};
  m.talents[key]=(m.talents[key]||0)+1;
  if(key===4){
    m.maxHealth+=25;
    if(!m.downed)m.health=Math.min(m.maxHealth,m.health+35);
  }
  if(key===6){m.power*=1.14;m.cd=Math.max(.65,m.cd*.91);}
}

// The host accepts one indexed choice per offer. Repeated packets are harmless.
export function waitingForPartner(game){
  const s=game.expedition,d=s?.draft;
  if(!d)return false;
  const request=game.coop?.input?.choice;
  if(!game.coop?.started){s.draft=null;return false;}
  if(d.pick===null){
    if(request?.id===d.id && Number.isInteger(request.index) && request.index>=0 && request.index<3)d.pick=request.index;
    else if(d.hostReady&&performance.now()>=d.deadline)d.pick=0;
    if(d.pick!==null)equip(s.partner,d.options[d.pick]);
  }
  if(d.hostReady&&d.pick!==null){s.draft=null;return false;}
  return d.hostReady;
}

export function hostReady(game){
  const d=game.expedition?.draft;
  if(!d)return false;
  d.hostReady=true;
  d.deadline=performance.now()+30000;
  return waitingForPartner(game);
}

export function hostDraftStatus(ctx,d){
  if(!d)return;
  ctx.save();
  if(d.hostReady){
    ctx.fillStyle="#0b0715cb";ctx.fillRect(0,0,1920,1080);
    frame(ctx,rect(515,466,890,148),"#191121","#d99d59");
    text(ctx,"Waiting for P2 to choose",960,518,43,"#ffe6ba","center",true);
    text(ctx,"First card equips in "+Math.max(0,Math.ceil((d.deadline-performance.now())/1000))+"s",960,575,26,"#d7cddb");
  }else text(ctx,d.pick===null?"P2 is choosing":"P2 ready",960,75,26,"#8dffdc");
  ctx.restore();
}
export function selectPower(c,index){
  const d=c.frame?.draft;
  if(!d||d.pick!==null||c.input.choice?.id===d.id||!Number.isInteger(index)||index<0||index>=3)return;
  c.input.choice={id:d.id,index};
  c.flush?.();
}
export function cardIndex(x,y){
  return cards.findIndex(b=>x>=b.x&&x<=b.x+b.width&&y>=b.y&&y<=b.y+b.height);
}
export function guestDraft(ctx,c,d){
  const selected=d.pick??(c.input.choice?.id===d.id?c.input.choice.index:null);
  const choices=d.options.map((key,i)=>{
    const [name,description,tint]=powers[key];
    return {name,description,tint,duoArt:[3,0,2,1,null,3,1][key],rank:"Rank "+d.ranks[i],requirementsText:i===selected?"Equipped":"Rank "+d.ranks[i]};
  });
  drawDraft(ctx,{width:1920,height:1080,upgradeChoiceCards:cards,levelUpAnim:1,mobile:true},choices,
    {isMouseOver:b=>cards.indexOf(b)===(selected??c.hover)},()=>"P2 · "+c.frame.partner.name,a=>a.rank,a=>a.tint,false);
  ctx.fillStyle="#100b19";ctx.fillRect(0,940,1920,140);
  const prompt=selected!==null?(d.pick===null?"Confirming choice…":"Equipped · Waiting for P1"):(c.touch?"Tap a card":"Click or press 1 / 2 / 3")+(d.hostReady?"   ·   P1 ready   ·   Auto-pick in "+Math.max(0,d.left)+"s":"   ·   P1 is choosing");
  text(ctx,prompt,960,990,32,"#ffe3af","center",true);
}

export function shockwave(s,game,m,radius,power){
  s.effect("ring",m.position,m.position,"#ffb86b",.38,radius);
  let hits=0;
  for(const e of game.enemies){
    if(e.isDead||(e.position.x-m.position.x)**2+(e.position.y-m.position.y)**2>radius*radius)continue;
    s.hit(game,m,e,m.position,power);
    if(++hits>=24)break;
  }
}
export function castTalents(s,game,m,dt){
  if(!m.talents)return;
  m.timers??=[0,0,0];
  for(let k=0;k<3;k++){
    const rank=m.talents[k];
    if(!rank||(m.timers[k]-=dt)>0)continue;
    m.timers[k]=[1.8,1,3][k];
    if(k===2){shockwave(s,game,m,Math.min(490,236+rank*32),1.3+.35*rank);continue;}
    let origin=m.position;
    const seen=[];
    for(let i=0;i<Math.min(8,k===0?rank+1:Math.ceil(rank/2));i++){
      const e=s.find(game,origin,i&&k===0?330:650,k===1,seen);
      if(!e)break;
      seen.push(e);
      s.effect(k===0?"arc":"arrow",origin,e.position,k===0?"#81ddff":"#ffcb66",.25);
      s.hit(game,m,e,origin,.75+.2*rank);
      if(k===0)origin=e.position;
    }
  }
}
