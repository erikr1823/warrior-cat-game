import { huntArt } from "./WildHunt.js";
import { openingArt, ready } from "../assets/patrol/PatrolImages.js";
import { wornPet } from "../assets/patrol/PetSkins.js";
import { getPlayableCatDefinition } from "../config/PlayableCatDefinitions.js";
import { frame, rect, text } from "./DenHall.js";
import { back, button } from "./MenuPanels.js";

export const defenseButton = rect(925,951,477,104);
const normal = rect(951,519,346,113), nightmare = rect(1311,519,346,113);
const story=rect(951,228,342,118), endless=rect(1309,228,348,118);
const board=rect(951,704,706,115);
const start = rect(951,850,706,112);
const gold = "#ffd587", mint = "#94fbe9", white = "#fff2d9";

function load(url) {
  const img = new Image();
  img.src = new URL(url,import.meta.url).href;
  return img;
}

// Split the alpha atlas once. The combat renderer also uses these for death particles.
function crop(sheet,x,y,w,h) {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 320;
  const ctx = sprite.getContext("2d");
  const k = sheet.naturalWidth/1254;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(sheet,x*k,y*k,w*k,h*k,0,0,320,320);
  return {sprite,index:3};
}

export class DefenseHall {
  backBox = rect(back.x,back.y,198,112);

  open(game) {
    huntArt();
    this.assets ??= [load(openingArt("../assets/patrol/siege.webp")),load("../assets/patrol/siege-actors.webp"),
      load("../assets/patrol/fortifications.webp"),load("../assets/patrol/defense-runes.webp")];
    this.nightmare = game.warriorsDen.nightmare;
    this.endless = false;
  }

  get art() {
    const sheet = this.assets[1];
    if (!ready(sheet)) return null;
    return this.sprites ??= {
      heart:crop(sheet,5,0,600,622), lion:crop(sheet,609,0,645,621),
      fox:crop(sheet,0,627,627,627), shell:crop(sheet,618,627,636,627),
    };
  }

  heroName(game) {
    const id = game.saveData.selectedCharacter;
    return wornPet(id)?.name || getPlayableCatDefinition(id).name;
  }

  update(input,game) {
    if (input.consumeUiClick(story) || input.wasKeyJustPressed('Digit1')) this.endless=false;
    else if (input.consumeUiClick(endless) || input.wasKeyJustPressed('Digit2')) this.endless=true;
    else if (this.endless && (input.consumeUiClick(board) || input.wasKeyJustPressed('KeyL'))) game.menu.siegeBoard.open(this.nightmare);
    else if (input.consumeUiClick(normal) || input.wasKeyJustPressed("ArrowLeft")) this.nightmare = false;
    else if (input.consumeUiClick(nightmare) || input.wasKeyJustPressed("ArrowRight")) this.nightmare = true;
    else if (input.consumeUiClick(start) || input.wasActionJustPressed()) return "defend";
  }

  draw(ctx,input,game) {
    const [field] = this.assets;
    const art = this.art;
    const {kingdom,defense} = game.saveData;
    const record = this.nightmare ? defense.nightmare : defense.normal;
    const hero = this.heroName(game);
    ctx.fillStyle = "#090514dc";
    ctx.fillRect(0,0,1920,1080);
    const wash = ctx.createLinearGradient(0,50,0,1020);
    wash.addColorStop(0,"#182834");wash.addColorStop(1,"#160e1e");
    frame(ctx,rect(149,58,1622,964),wash,"#dbab65",31);
    ctx.save();
    frame(ctx,rect(169,78,712,924),"#171321","#90633c",20);
    ctx.clip();
    if (ready(field)) ctx.drawImage(field,field.width*.28,0,field.width*.44,field.height,169,78,712,924);
    const shade = ctx.createLinearGradient(0,80,0,1000);
    shade.addColorStop(0,"#100a20a8");shade.addColorStop(.52,"#0a0a1a22");shade.addColorStop(1,"#0c0615fc");
    ctx.fillStyle = shade;ctx.fillRect(169,78,712,924);
    if (art) {
      ctx.drawImage(art.lion.sprite,288,146,510,510);
      ctx.drawImage(art.heart.sprite,347,482,356,356);
    }
    text(ctx,"Heartstone   ·   "+(100+kingdom.restored.length*2)+" HP",525,873,44,mint,"center",true);
    text(ctx,"Each restoration adds 2 HP",525,931,32,white);
    ctx.restore();
    button(ctx,input,this.backBox,"‹  Back",false,35);

    text(ctx,"Kingdom Defense",1304,148,76,white,"center",true,726);
    button(ctx,input,story,"Three waves",!this.endless,38);
    button(ctx,input,endless,"Endless Siege",this.endless,38);
    text(ctx,this.endless?"Hold out against escalating waves.":"Build first, then tap a defense to upgrade.",1304,403,36,white,"center",false,718);
    text(ctx,this.endless?"Ashmane returns every third wave.":"Three runes can form a legendary combo.",1304,462,35,mint,"center",false,710);
    button(ctx,input,normal,"Normal",!this.nightmare,36);
    button(ctx,input,nightmare,"Nightmare",this.nightmare,36);
    if (this.endless) {
      const top=game.saveData.siege[this.nightmare?"nightmare":"normal"][0];
      text(ctx,top?"Best   ·   "+top.cleared+" cleared    /    "+top.kills+" kills":"Your rank saves after each wave",1304,672,32,gold);
      button(ctx,input,board,"Siege leaderboard    ›",false,39);
    } else {
      text(ctx,record.wins ? record.wins+" won   ·   Best integrity "+record.best+"%" :
      "Win to raise the "+(this.nightmare?"crimson":"jade")+" banners",1304,704,34,gold,"center",false,720);
      text(ctx,record.perfect ? "Perfect defense   ·   Crowns earned" : record.wins ? "Keep the Heartstone untouched to earn crowns." : "Your town is safe even if you fall.",1304,768,31,record.perfect?mint:"#dbc6bd","center",false,728);
    }
    button(ctx,input,start,(this.endless?"Endless with ":"Plan with ")+hero+"    ›",true,39);
  }
}

// Two pennants on the lintels flanking the town gate. Crimson takes precedence.
export function drawStandard(ctx,defense) {
  if (!defense.normal.wins && !defense.nightmare.wins) return;
  ctx.save();
  for (const x of [865,1055]) {
    ctx.translate(x,73);
    const cloth = ctx.createLinearGradient(-25,0,25,0);
    cloth.addColorStop(0,defense.nightmare.wins ? "#560d23" : "#073238");
    cloth.addColorStop(.4,defense.nightmare.wins ? "#cf3152" : "#178481");
    cloth.addColorStop(.77,defense.nightmare.wins ? "#68122d" : "#07424e");
    cloth.addColorStop(1,defense.nightmare.wins ? "#991d36" : "#11636e");
    ctx.fillStyle = cloth;
    ctx.strokeStyle = "#ffcc74";ctx.lineWidth = 3;
    ctx.beginPath();ctx.moveTo(-25,0);ctx.lineTo(25,0);ctx.lineTo(25,76);
    ctx.lineTo(0,97);ctx.lineTo(-25,76);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle = "#e4ae58";ctx.fillRect(-34,-4,68,7);
    ctx.fillStyle = "#fff4aa";ctx.fillRect(-33,-4,66,2);
    ctx.beginPath();ctx.moveTo(0,17);ctx.lineTo(14,43);ctx.lineTo(0,69);ctx.lineTo(-14,43);ctx.fill();
    ctx.fillStyle = "#b76f2b";ctx.beginPath();ctx.moveTo(0,22);ctx.lineTo(10,43);ctx.lineTo(0,64);ctx.fill();
    if (defense.normal.perfect || defense.nightmare.perfect) {
      const light = ctx.createLinearGradient(0,-37,0,0);
      light.addColorStop(0,"#fffac4");light.addColorStop(.42,"#ffce58");light.addColorStop(1,"#b56118");
      ctx.fillStyle=light;ctx.strokeStyle="#5f281b";ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(-27,-5);ctx.lineTo(-34,-36);ctx.lineTo(-14,-21);
      ctx.lineTo(0,-47);ctx.lineTo(14,-21);ctx.lineTo(34,-36);ctx.lineTo(27,-5);
      ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#fff5a3";ctx.fillRect(-28,-9,56,4);
      ctx.fillStyle=defense.nightmare.perfect?"#ec2963":"#0cbfae";
      ctx.beginPath();ctx.moveTo(0,-33);ctx.lineTo(7,-22);ctx.lineTo(0,-13);ctx.lineTo(-7,-22);ctx.fill();
    }
    ctx.translate(-x,-73);
  }
  ctx.restore();
}
