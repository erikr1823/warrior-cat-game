import { baseSheet, paintPet, petPose, petProfile, petsReady, petTypes, square, defaults, activeSlot, petSlots, selectMember, wornPet } from "../assets/patrol/PetSkins.js";

const template = `
<header><h1 id="pet-title">Pet Workshop</h1><button id="pet-back">Back to Den</button></header>
<div class="body">
  <section class="controls">
    <div class="row" id="pet-slots"><button id="pet-slot1"></button><button id="pet-slot2"></button></div>
    <div class="row"><button id="pet-slot3"></button><button id="pet-slot4"></button></div>
    <div class="row"><button id="pet-odin">Dog · Guardian</button><button id="pet-bramblepaw">Cat · Ranger</button></div>
    <label>Pet name<input type="text" id="pet-name" maxlength="18" autocomplete="off" placeholder="Name your pet"></label>
    <div class="editor">
      <canvas id="pet-photo" width="360" height="360" aria-label="Photo alignment"></canvas>
      <div>
        <input id="pet-file" type="file" hidden accept="image/jpeg,image/png,image/webp,image/avif">
        <input id="pet-camera" type="file" hidden capture="environment" accept="image/*">
        <button id="pet-open">Choose photo</button>
        <button id="pet-take">Take photo</button>
        <button id="pet-align" disabled>Align eyes</button>
        <label for="pet-zoom">Zoom</label><input id="pet-zoom" type="range" min="1" max="10" value="1" step=".01" disabled>
        <label for="pet-turn">Tilt</label><input id="pet-turn" type="range" min="-45" max="45" value="0" step=".5" disabled>
      </div>
    </div>
    <small id="pet-info" role="status">Choose a well-lit photo facing the camera.</small>
    <div id="pet-colors"><small>Cloak</small></div>
  </section>
  <section class="preview">
    <canvas id="pet-preview" width="750" height="600" aria-label="Actual patrol animation"></canvas>
    <div class="row" id="pet-views">
      <button data-view="down">Front</button><button data-view="left">Left</button>
      <button data-view="up">Back</button><button data-view="right">Right</button>
      <button id="pet-walk">Walk</button>
    </div>
    <p id="pet-role"></p>
  </section>
</div>
<footer>
  <div class="row"><button id="pet-original" hidden></button><button id="pet-remove" hidden>Delete photo</button></div>
  <button id="pet-save" disabled>Save &amp; equip</button>
</footer>
<p>Odin and Bruce stay in your squad. Save up to two pets on this device. Each pet shares its role’s skills and mastery.</p>`;

const colors = {Crimson:"#bf3143",Pine:"#3e7762",Sapphire:"#437ac2",Violet:"#9056b5",Amber:"#d7964c",Ivory:"#d9caba"};
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));

function openWorkshop(game,requested) {
  if (document.querySelector("#pet-workshop")) return;
  const panel=document.createElement("dialog");
  panel.id="pet-workshop";
  panel.setAttribute("aria-labelledby","pet-title");
  panel.innerHTML=template;
  document.body.append(panel);
  const el=id=>panel.querySelector("#pet-"+id);
  const guide=el("photo"), ctx=guide.getContext("2d");
  const preview=el("preview").getContext("2d");
  const crop=square(360), brush=crop.getContext("2d",{willReadFrequently:true});
  const zoom=el("zoom"),turn=el("turn");
  const drafts=new Map();
  let slot, id, draft, pending=0, drawTimer, animation, drag, points=null, walking=false, dir="down";
  const message=text=>{el("info").textContent=text};
  const pressed=(button,on)=>button.setAttribute("aria-pressed",String(on));

  // The dialog owns text input, Escape and touch gestures while it is open.
  panel.addEventListener("keydown",e=>e.stopPropagation());
  panel.addEventListener("keyup",e=>e.stopPropagation());
  game.input.keys.clear();
  game.input.justPressedKeys.clear();
  panel.onclose=()=>{
    pending++;
    clearTimeout(drawTimer);
    cancelAnimationFrame(animation);
    game.warriorsDen.workshop=null;
    game.input.clearClick();
    panel.remove();
  };
  el("back").onclick=()=>panel.close();
  panel.showModal();
  game.warriorsDen.workshop=panel;

  function setColor(value) {
    draft.cloak=value;
    for(const btn of el("colors").querySelectorAll("button"))pressed(btn,btn.dataset.tint===value);
  }
  for(const [label,tint] of Object.entries(colors)){
    const btn=document.createElement("button");
    btn.title=label;btn.setAttribute("aria-label",label);btn.dataset.tint=tint;
    btn.style.setProperty("--color",tint);
    btn.onclick=()=>{setColor(tint);requestPaint()};
    el("colors").append(btn);
  }
  function view(facing) {
    dir=facing;
    for(const btn of panel.querySelectorAll("[data-view]"))pressed(btn,btn.dataset.view===dir);
  }
  for(const btn of panel.querySelectorAll("[data-view]"))btn.onclick=()=>view(btn.dataset.view);
  el("walk").onclick=()=>{walking=!walking;el("walk").textContent=walking?"Stand":"Walk"};
  el("name").oninput=()=>{draft.name=el("name").value;draft.changed=true};
  el("name").onkeydown=e=>{if(e.key==="Enter")el("name").blur()};

  function switchHero(next) {
    pending++;
    id=next;
    const saved=petProfile(slot)?.preset?null:petProfile(slot);
    if(!drafts.has(slot))drafts.set(slot,{
      base:id,
      name:saved?.name??defaults[slot].name, source:saved?.crop, cloak:saved?.cloak??defaults[slot].cloak??(id==="odin"?colors.Crimson:colors.Pine),
      x:180,y:180,zoom:1,turn:0,skin:petProfile(slot)?.skin,
    });
    draft=drafts.get(slot);
    if(draft.base!==id){draft.base=id;draft.skin=null;}
    petSlots.forEach((key,i)=>{
      const btn=el("slot"+(i+1));
      btn.textContent=defaults[key].name+(petProfile(key)?.photo?" · "+petProfile(key).name:"");
      pressed(btn,slot===key);
    });
    for(const key of Object.keys(petTypes))pressed(el(key),id===key);
    el("name").value=draft.name;
    el("title").textContent="Replace "+defaults[slot].name;
    el("role").textContent=id==="odin"?"Odin’s mastery   ·   Iron Oath":"Bruce’s mastery   ·   Starfall";
    el("original").hidden=!saved?.enabled || saved.base!==id || !defaults[slot].cloak || !!petProfile(id==="odin"?"guardian":"bruce");
    el("original").textContent="Use "+petTypes[id].original;
    el("remove").hidden=!saved;
    el("remove").textContent="Restore "+defaults[slot].name;
    setColor(draft.cloak);view("down");setTools();
    message(draft.source?"Drag to position the eyes on the gold rings.":"Choose a well-lit photo facing the camera.");
    baseSheet(id).decode().then(()=>{if(panel.open && id===next)requestPaint()}).catch(()=>message("Hero artwork could not load. Reopen the workshop."));
  }

  function setTools() {
    points=null;drag=null;
    el("align").textContent="Align eyes";
    el("align").disabled=turn.disabled=zoom.disabled=el("save").disabled=!draft.source;
    zoom.value=draft.zoom;turn.value=draft.turn;
    requestPaint();
  }
  function pick(e) {
    const rect=guide.getBoundingClientRect();
    return [(e.clientX-rect.left)*360/rect.width,(e.clientY-rect.top)*360/rect.height];
  }
  function scale() {
    const img=draft.source;
    return 360/Math.min(img.width,img.height)*draft.zoom;
  }
  function renderCrop() {
    ctx.fillStyle="#120d17";ctx.fillRect(0,0,360,360);
    const img=draft.source;
    if(!img){
      ctx.textAlign="center";ctx.fillStyle="#e7be7b";ctx.font="bold 32px Georgia";
      ctx.fillText("Your pet",180,171);
      ctx.fillStyle="#cbbaa9";ctx.font="23px Arial";ctx.fillText("Front-facing photo",180,213);
      return;
    }
    const type=petTypes[id];
    if(points) {
      const fit=360/Math.max(img.width,img.height);
      ctx.drawImage(img,180-img.width*fit/2,180-img.height*fit/2,img.width*fit,img.height*fit);
    } else {
      brush.fillStyle="#21151d";brush.fillRect(0,0,360,360);
      brush.save();
      brush.translate(draft.x,draft.y);
      brush.rotate(draft.turn*Math.PI/180);
      brush.scale(scale(),scale());
      brush.drawImage(img,-img.width/2,-img.height/2);
      brush.restore();
      ctx.drawImage(crop,0,0);
      ctx.save();
      ctx.translate(180,2*type.eyeY);ctx.scale(2,2);
      const path=new Path2D(type.face);
      path.rect(-90,-type.eyeY,180,180);
      ctx.fillStyle="#10071788";ctx.fill(path,"evenodd");
      ctx.restore();
    }
    for(const [x,y] of points??[[180-2*type.eye,2*type.eyeY],[180+2*type.eye,2*type.eyeY]]){
      ctx.beginPath();ctx.arc(x,y,points?6:12,0,Math.PI*2);
      ctx.lineWidth=5;ctx.strokeStyle="#190915a6";ctx.stroke();
      ctx.lineWidth=2.5;ctx.strokeStyle="#ffe287";ctx.stroke();
    }
  }
  function bake() {
    clearTimeout(drawTimer);
    if(!draft.source || points || !baseSheet(id).complete || !baseSheet(id).naturalWidth)return;
    draft.skin=paintPet(id,crop,draft.cloak);
  }
  function requestPaint() {
    renderCrop();clearTimeout(drawTimer);
    if(draft.source && !points)drawTimer=setTimeout(bake,70);
  }
  function align() {
    const [left,right]=points.sort((a,b)=>a[0]-b[0]);
    const dx=right[0]-left[0],dy=right[1]-left[1];
    if(dx<11){points=[];message("Tap the two eyes a little farther apart.");renderCrop();return}
    const {width,height}=draft.source;
    const angle=clamp(-Math.atan2(dy,dx),-Math.PI/4,Math.PI/4);
    const fit=Math.min(width,height)/Math.max(width,height);
    draft.zoom=clamp(petTypes[id].eye*4/Math.hypot(dx,dy)*fit,1,10);
    draft.turn=angle*180/Math.PI;
    const x=(left[0]+right[0])/2-180,y=(left[1]+right[1])/2-180;
    draft.x=180-(x*Math.cos(angle)-y*Math.sin(angle))*draft.zoom/fit;
    draft.y=2*petTypes[id].eyeY-(x*Math.sin(angle)+y*Math.cos(angle))*draft.zoom/fit;
    setTools();message("Drag or zoom to fine-tune the face.");
  }
  el("align").onclick=()=>{
    if(points){setTools();message("Drag to adjust the crop.");return}
    points=[];zoom.disabled=turn.disabled=el("save").disabled=true;
    el("align").textContent="Manual crop";
    message("Tap the center of each eye in the photo.");renderCrop();
  };
  guide.onpointerdown=e=>{
    if(!draft.source)return;
    if(points) {
      points.push(pick(e));
      if(points.length===2)align();
      else {message("Now tap the other eye.");renderCrop()}
      return;
    }
    drag=pick(e);guide.setPointerCapture(e.pointerId);
  };
  guide.onlostpointercapture=()=>{drag=null};
  guide.onpointermove=e=>{
    if(!drag)return;
    const p=pick(e);
    draft.x=clamp(draft.x+p[0]-drag[0],180-draft.source.width*scale()/2,180+draft.source.width*scale()/2);
    draft.y=clamp(draft.y+p[1]-drag[1],180-draft.source.height*scale()/2,180+draft.source.height*scale()/2);
    drag=p;requestPaint();
  };
  zoom.oninput=turn.oninput=()=>{
    const ratio=Number(zoom.value)/draft.zoom;
    const angle=(Number(turn.value)-draft.turn)*Math.PI/180;
    const x=draft.x-180,y=draft.y-2*petTypes[id].eyeY;
    draft.x=180+ratio*(x*Math.cos(angle)-y*Math.sin(angle));
    draft.y=2*petTypes[id].eyeY+ratio*(x*Math.sin(angle)+y*Math.cos(angle));
    draft.zoom=Number(zoom.value);draft.turn=Number(turn.value);
    requestPaint();
  };
  el("open").onclick=()=>el("file").click();
  el("take").onclick=()=>el("camera").click();
  el("file").onchange=el("camera").onchange=async event=>{
    const file=event.target.files[0]; event.target.value="";
    if(!file)return;
    const ticket=++pending;
    el("remove").textContent="Restore "+defaults[slot].name;
    if(!/^image\/(png|jpeg|avif|webp)$/.test(file.type)||file.size>24000000){
      message("Choose a JPG, PNG, WebP or AVIF under 24 MB.");return;
    }
    const url=URL.createObjectURL(file);
    try {
      const photo=new Image();
      photo.src=url;await photo.decode();
      if(ticket!==pending)return;
      const img=document.createElement("canvas");
      const s=Math.min(1,1920/Math.max(photo.width,photo.height));
      img.width=Math.max(1,Math.round(photo.width*s));img.height=Math.max(1,Math.round(photo.height*s));
      img.getContext("2d").drawImage(photo,0,0,img.width,img.height);
      Object.assign(draft,{changed:true,source:img,skin:null,x:180,y:180,zoom:1,turn:0});
      setTools();view("down");
      el("align").click();
    }catch{
      if(ticket===pending)message("This photo could not open. Try a JPG or PNG.");
    }finally{URL.revokeObjectURL(url)}
  };
  function commit(profile) {
    const base=profile ? id : petProfile(slot)?.base??id;
    if(!selectMember(game,base,slot,profile)){
      message("Could not save. Check browser storage and try again.");
      return;
    }
    game.feedback.audio.play("xpPickup");
    panel.close();
  }
  el("original").onclick=()=>commit({...petProfile(slot),enabled:false});
  el("remove").onclick=()=>{
    if(el("remove").textContent!=="Confirm delete"){
      el("remove").textContent="Confirm delete";
      message("Remove "+petProfile(slot).name+" from your squad?");
      return;
    }
    commit(null);
  };
  el("save").onclick=()=>{
    const name=draft.name.trim();
    if(!name){message("Name your pet before equipping.");el("name").focus();return}
    if(!draft.source || points)return;
    bake();
    if(!draft.skin){message("Waiting for hero artwork. Try again shortly.");return}
    const safeCrop=square(360);
    // Discard the surrounding room and all original camera metadata. Keep the
    // face and a small margin to allow further alignment after reopening.
    const sc=safeCrop.getContext("2d");
    sc.fillStyle="#261923";sc.fillRect(0,0,360,360);
    sc.beginPath();sc.ellipse(180,2*petTypes[id].eyeY+13,136,151,0,0,Math.PI*2);sc.clip();
    sc.drawImage(crop,0,0);
    let photo=safeCrop.toDataURL("image/webp",.94);
    if(!photo.startsWith("data:image/webp;"))photo=safeCrop.toDataURL("image/jpeg",.95);
    commit({name,enabled:true,cloak:draft.cloak,photo,crop:safeCrop,skin:draft.skin});
  };

  const bg=square(750), c=bg.getContext("2d");
  const glow=c.createRadialGradient(375,260,45,375,260,435);
  glow.addColorStop(0,"#6e3c38");glow.addColorStop(.7,"#2a1723");glow.addColorStop(1,"#110d18");
  c.fillStyle=glow;c.fillRect(0,0,750,600);
  for(const r of [145,152,188]){
    c.strokeStyle="#cc8a4a55";c.lineWidth=2;c.beginPath();c.ellipse(375,511,r,r*.27,0,0,2*Math.PI);c.stroke();
  }
  function draw(t) {
    if(!panel.open)return;
    preview.drawImage(bg,0,0);
    for(let i=0;i<32;i++){
      preview.fillStyle="#edb97994";
      preview.fillRect((i*307+Math.cos(i+t/720)*14)%750,600-(i*49+t*.03)%600,3,3);
    }
    const base=baseSheet(id);
    if(base.complete&&base.naturalWidth){
      const pose=petPose(draft.skin??base,id,dir,walking?Math.floor(t*.009)%4:1);
      preview.drawImage(pose,68,43,614,472);
    }
    animation=requestAnimationFrame(draw);
  }
  function chooseSlot(key) {
    slot=key;
    switchHero(drafts.get(key)?.base??petProfile(key)?.base??defaults[key].base);
  }
  petSlots.forEach((key,i)=>{el("slot"+(i+1)).onclick=()=>chooseSlot(key);});
  for(const key of Object.keys(petTypes))el(key).onclick=()=>switchHero(key);
  chooseSlot(requested??activeSlot(game.saveData.selectedCharacter)??"guardian");
  animation=requestAnimationFrame(draw);
}

export async function showWorkshop(game,slot) {
  await petsReady;
  if(game.state==="warriorsDen")openWorkshop(game,slot);
}
