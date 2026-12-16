import { frame, text, rect, ledgerHeading } from "./DenHall.js";
import { lootArt } from "./PatrolUI.js";
import { iconFor, stamp } from "../assets/patrol/PatrolArt.js";
import { getBuildEvolution, getRequirementLabel } from "../config/BuildEvolutionDefinitions.js";
import { getLegendaryRelicDefinition } from "../config/LegendaryRelicDefinitions.js";
import { getPassiveDefinition } from "../config/PassiveDefinitions.js";
import { MAX_ACTIVE_HELPERS } from "../config/RescuedCatDefinitions.js";
import { CLAN_RANKS } from "../config/ClanRankDefinitions.js";
import { CLAN_IDS } from "../config/ClanDefinitions.js";
import { drawWrappedText } from "../config/UITheme.js";

const gold="#f2c477", ivory="#fff1d3", soft="#cfbdae", green="#8ee0b0", lilac="#d3acff";
const currencyName={spiritShards:"Spirit Shards",ancientBones:"Ancient Bones",coins:"Memory Coins"};
const artId={spiritShards:5,ancientBones:0,coins:2};

function tile(ctx,box,hot=false,accent=false) {
  frame(ctx,box,hot?"#3b222e":accent?"#2a2026":"#211a26",hot?gold:accent?"#926442":"#473440",10);
}
function action(ctx,input,box,title,active,color=gold) {
  const hot=active&&input.isMouseOver(box);
  frame(ctx,box,hot?"#a13a29":active?"#721d2a":"#140e18",active?color:"#644745",8);
  text(ctx,title,box.x+box.width/2,box.y+box.height/2,23,active?ivory:soft,"center",false,box.width-24);
}
function bar(ctx,x,y,width,ratio,color){
  ctx.fillStyle="#0d0913";ctx.fillRect(x,y,width,9);
  ctx.fillStyle=color;ctx.fillRect(x,y,width*Math.max(0,Math.min(1,ratio)),9);
}
function loot(ctx,index,x,y,side){
  ctx.save();
  ctx.beginPath();ctx.roundRect(x,y,side,side,10);ctx.clip();
  lootArt(ctx,{},x,y,side,side,index);
  ctx.restore();
}
function symbol(ctx,index,x,y,side,hue=0) {
  const sprite=stamp("relics",index,128,hue);
  if(sprite)ctx.drawImage(sprite,x,y,side,side);
}

export function drawStall(den,ctx,input,game,x,y,w,offers) {
  const wallet=game.metaCurrencySystem.getAll();
  let top=ledgerHeading(ctx,x,y,w,"Exchange supplies","Trades are permanent");
  den.merchantButtons=[];
  for(const offer of offers) {
    const {currency,cost,reward}=offer;
    const short=cost-wallet[currency],canBuy=short<=0;
    const button=input.isTouchEnabled()?rect(x+w-327,top+34,293,104):rect(x+w-327,top+50,293,66);
    const color=currency==="spiritShards"?lilac:ivory;
    const unit=currency==="ancientBones"?"bone":"shards";
    tile(ctx,rect(x,top,w,172),canBuy&&input.isMouseOver(button),canBuy);
    loot(ctx,artId[reward.type],x+22,top+21,130);
    text(ctx,offer.name,x+184,top+54,33,ivory,"left",true,490);
    text(ctx,"Receive  "+reward.amount+" "+currencyName[reward.type],x+185,top+112,25,gold,"left");
    text(ctx,"In your pouch",x+740,top+55,21,soft,"left");
    text(ctx,wallet[currency].toLocaleString()+" "+(wallet[currency]===1?currencyName[currency].slice(0,-1):currencyName[currency]),x+740,top+110,26,color,"left",false,337);
    action(ctx,input,button,"Trade "+cost+" "+unit,canBuy,color);
    den.merchantButtons.push({...button,offer,canBuy});
    top+=191;
  }
  return top-y;
}

export function drawTree(den,ctx,input,game,x,y,w){
  const save=game.saveData, board=game.metaQuestBoard.getBoardData(save);
  const count=board.completed.filter(q=>q.canClaim).length;
  const note=count ? count+" ready to claim" : board.completed.length+" / "+(board.active.length+board.completed.length)+" completed";
  let top=ledgerHeading(ctx,x,y,w,"Camp quests",note);
  const goals={
    first_patrol:[save.campStats?.totalRuns,1,6],
    boss_hunter:[save.trophyStats?.bossesDefeated,5,7],
    clan_friend:[Math.max(...CLAN_IDS.map(id=>save.clanReputation?.[id]??0)),CLAN_RANKS.find(r=>r.id==="friend").minReputation,4],
  };
  den.questButtons=[];
  // Stable order keeps another claim from moving under the pointer.
  const quests=[...board.active,...board.completed].sort((a,b)=>a.order-b.order);
  for(const q of quests){
    const [current,total,index]=goals[q.id]??[0,1,4];
    const done=q.completed || q.claimed;
    const value=done?total:Math.min(current??0,total);
    const button=input.isTouchEnabled()?rect(x+w-251,top+39,217,106):rect(x+w-251,top+63,217,59);
    const color=done?green:gold;
    tile(ctx,rect(x,top,w,184),q.canClaim&&input.isMouseOver(button),q.canClaim);
    loot(ctx,index,x+22,top+28,128);
    text(ctx,q.name,x+182,top+44,32,ivory,"left",true,606);
    text(ctx,q.description,x+183,top+92,23,soft,"left",false,620);
    bar(ctx,x+183,top+137,465,value/total,color);
    text(ctx,value+" / "+total,x+676,top+141,21,color,"left");
    text(ctx,"Reward",x+856,top+69,21,soft,"left");
    text(ctx,q.rewardPreview,x+856,top+113,24,gold,"left",false,290);
    if(q.canClaim){
      action(ctx,input,button,"Claim reward",true);
      den.questButtons.push({...button,questId:q.id,canClaim:true});
    } else text(ctx,q.claimed?"Claimed":"In progress",button.x+108,top+93,24,q.claimed?green:soft);
    top+=201;
  }
  return top-y;
}

export function drawMembers(den,ctx,input,game,x,y,w) {
  const entries=game.rescuedCatSystem.getDisplayEntries(game.saveData);
  const assigned=entries.filter(e=>e.assigned);
  const totals=game.rescuedCatSystem.getActiveHelperBonusSummary(game.saveData).totalLabels;
  const unlocked=entries.filter(e=>e.unlocked);
  const slotW=(w-(MAX_ACTIVE_HELPERS-1)*16)/MAX_ACTIVE_HELPERS;
  let top=ledgerHeading(ctx,x,y,w,"Patrol helpers",assigned.length+" / "+MAX_ACTIVE_HELPERS+" assigned");
  den.helperSlotButtons=[];
  den.catMemberButtons=[];
  for(let i=0;i<MAX_ACTIVE_HELPERS;i++){
    const b=rect(x+i*(slotW+16),top,slotW,100);
    const entry=assigned[i];
    tile(ctx,b,entry&&input.isMouseOver(b),!!entry);
    if(entry){
      text(ctx,entry.name,b.x+26,top+35,27,ivory,"left",true,slotW-178);
      text(ctx,entry.bonusLabel,b.x+26,top+72,21,green,"left",false,slotW-178);
      text(ctx,"Remove",b.x+slotW-22,top+51,21,gold,"right");
      den.helperSlotButtons.push({...b,catId:entry.id,label:entry.name});
    }else{
      text(ctx,"Open slot  "+(i+1),b.x+slotW/2,top+51,24,soft,"center",true);
    }
  }
  text(ctx,totals.length?totals.join("     /     "):"Assign a rescued cat to gain its bonus on every patrol.",x+6,top+138,22,totals.length?green:soft,"left",false,w-24);
  top=ledgerHeading(ctx,x,top+175,w,"Clan roster",unlocked.length+" / "+entries.length+" rescued");
  const width=(w-16)/2;
  const icons={apprentice:1,medicineCat:4,scout:5,warrior:6,elder:2,hunter:7};
  entries.forEach((e,i)=>{
    const box=rect(x+(i%2)*(width+16),top+Math.floor(i/2)*157,width,142);
    const active=e.canAssign||e.canUnassign,hot=active&&input.isMouseOver(box);
    tile(ctx,box,hot,e.assigned);
    ctx.save();
    ctx.globalAlpha=e.unlocked?1:.44;
    symbol(ctx,icons[e.role]??0,box.x+16,box.y+21,96);
    ctx.restore();
    const left=box.x+128;
    text(ctx,e.unlocked?e.name:e.roleLabel,left,box.y+34,28,e.unlocked?ivory:soft,"left",true,width-345);
    if(e.unlocked){
      text(ctx,e.clanName+"   /   "+e.roleLabel,left,box.y+75,20,soft,"left",false,width-335);
      text(ctx,e.bonusLabel,left,box.y+111,22,green,"left",false,width-331);
      text(ctx,e.rarity[0].toUpperCase()+e.rarity.slice(1),box.x+width-24,box.y+30,19,e.rarityColor,"right");
      const btn=rect(box.x+width-182,box.y+66,160,54);
      action(ctx,input,btn,e.assigned?"Remove":e.canAssign?"Assign":"Slots full",active);
      den.catMemberButtons.push({...box,catId:e.id,label:e.name,canAssign:e.canAssign,canUnassign:e.canUnassign,clanColor:e.clanColor});
    } else {
      text(ctx,"Rescue on patrol to unlock",left,box.y+80,22,soft,"left");
      text(ctx,"Locked",box.x+width-25,box.y+36,20,"#bba89f","right");
    }
  });
  return top+Math.ceil(entries.length/2)*157-y;
}

const emblems={
  firePaw:[0,0], criticalClaws:[1,0], frostFang:[0,174], lightningClaw:[1,33],
  chainChance:[3,0], poisonRelic:[0,86], shadowRelic:[6,208], lifeSteal:[4,0],
  infernoClaws:[1,199], blizzardFang:[0,167], thunderstorm:[3,0], venomTrail:[5,257],
  shadowForm:[6,207], spiritPack:[7,194], starclanBlessing:[2,0], nineLives:[4,29],
  ancientFang:[1,189], moonfireCrown:[2,227], stormheart:[3,0], spiritBond:[6,133], bloodOath:[4,0],
};

const shelves=[
  ["buildRelics","Build relics","Choose passive relics on patrol. The shrine remembers your highest rank for each one.",5],
  ["evolutions","Evolutions","Combine relics in one patrol. Reach the ranks shown here to unlock an evolution.",8],
  ["legendaryRelics","Legendary relics","Defeat guardians and take their legendary rewards to fill this shelf.",0],
];

function relicInfo(kind,item){
  if(kind==="evolutions"){
    const evolution=getBuildEvolution(item.id);
    return evolution.requirements.map(r=>getRequirementLabel(r)+" "+(r.minRank??1)).join("   +   ");
  }
  const def=kind==="buildRelics"?getPassiveDefinition(item.id):getLegendaryRelicDefinition(item.id);
  return def?.description?.replace(/^Rank 1: /,"").replace(/^./,s=>s.toUpperCase())??"";
}

export function drawShrine(den,ctx,input,game,x,y,w){
  const groups=game.relicCollectionSystem.getRelicShrineData(game.saveData);
  den.shelfButtons=[];
  const width=(w-32)/3;
  const counts=items=>items.filter(i=>i.discovered).length;
  for(const [i,[kind,title]] of shelves.entries()){
    const b=rect(x+i*(width+16),y+12,width,80);
    const active=den.shelf===i,hot=input.isMouseOver(b);
    frame(ctx,b,active?"#562229":hot?"#352332":"#211a26",active?gold:hot?ivory:"#5d4740");
    text(ctx,title,b.x+24,b.y+40,27,active?gold:ivory,"left",true,width-152);
    text(ctx,counts(groups[kind])+" / "+groups[kind].length,b.x+width-22,b.y+40,22,soft,"right");
    den.shelfButtons.push({...b,index:i});
  }
  const [kind,title,help,art]=shelves[den.shelf];
  const items=groups[kind];
  const found=items.filter(i=>i.discovered);
  let top=y+118;
  const showAll=kind==="evolutions";
  if(!found.length&&!showAll){
    tile(ctx,rect(x,top,w,206));
    loot(ctx,art,x+25,top+23,160);
    text(ctx,"No "+title.toLowerCase()+" found yet",x+219,top+74,32,ivory,"left",true);
    text(ctx,help,x+219,top+132,24,soft,"left",false,w-267);
    top+=247;
    top=ledgerHeading(ctx,x,top,w,"Collection progress",Object.values(groups).reduce((s,a)=>s+counts(a),0)+" discoveries");
    for(const [group,name] of shelves){
      const total=groups[group].length,n=counts(groups[group]);
      text(ctx,name,x+10,top+37,25,ivory,"left",true);
      bar(ctx,x+338,top+32,w-501,n/total,gold);
      text(ctx,n+" / "+total,x+w-20,top+36,23,gold,"right");
      top+=78;
    }
    return top-y;
  }
  text(ctx,help,x+5,top+20,22,soft,"left",false,w-10);
  top+=64;
  const visible=showAll?items:found,cardW=(w-16)/2;
  visible.forEach((entry,i)=>{
    const b=rect(x+i%2*(cardW+16),top+Math.floor(i/2)*143,cardW,129);
    tile(ctx,b,false,entry.discovered);
    const [cell,hue]=emblems[entry.id]??[iconFor(entry),0];
    symbol(ctx,cell,b.x+11,b.y+17,95,hue);
    const rank=entry.rank?"Best rank "+entry.rank:entry.discovered?"Unlocked":"Recipe";
    text(ctx,entry.name,b.x+121,b.y+33,27,ivory,"left",true,cardW-300);
    text(ctx,rank,b.x+cardW-20,b.y+34,20,entry.discovered?green:gold,"right");
    ctx.save();
    ctx.font="21px Arial";ctx.fillStyle=soft;ctx.textBaseline="top";ctx.textAlign="left";
    drawWrappedText(ctx,relicInfo(kind,entry),b.x+121,b.y+62,cardW-144,24,2);
    ctx.restore();
  });
  return top+Math.ceil(visible.length/2)*143-y;
}
