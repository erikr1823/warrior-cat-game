// A dash belongs to the starter, even after evolution or picking up other weapons.
export const relicLevels=[4,15];
export const styles = {
  arcaneBolt: { element:"dawn", name:"Sunshot", hint:"Fire a piercing bolt", color:"#ffcc61" },
  orbitingBlade: { element:"blade", name:"Mooncut", hint:"Slash through a crowd", color:"#6effd3" },
  holyPulse: { element:"ember", name:"Firestep", hint:"Ignite your landing", color:"#ff9261" },
  lightningMark: { element:"storm", name:"Stormstep", hint:"Chain lightning to two foes", color:"#89dfff" }
};
export const dashBranches = {
  fan:"Dash fires a fan of three bolts", lance:"Dash pierces up to nine enemies",
  tide:"Dash ends in a wide crescent", guard:"Dash also cuts down nearby shots",
  echo:"Dash erupts again after landing", ward:"Dash pushes foes out and shields you",
  fork:"Dash chains to four enemies", hunt:"Dash hunts elites for double damage"
};

export const elements = {dawn:1,blade:2,ember:4,storm:8};
export const reactions = {
  3: {name:"Eclipse", color:"#ffdf88", effect:"Cut a line through the pack"},
  5: {name:"Sunburst", color:"#ff9151", effect:"Detonate a wide blast"},
  6: {name:"Wildfire", color:"#ff6269", effect:"Leave burning ground"},
  9: {name:"Starfall", color:"#c5baff", effect:"Call a second lightning strike"},
  10:{name:"Frostbite", color:"#76eeff", effect:"Slow nearby foes by 94%"},
  12:{name:"Overload", color:"#e5a7ff", effect:"Send lightning through the pack"}
};
export const relics = [
  ["echo","Phantom Boot","Your dash attack repeats from its starting point at 65% power.",6,"#97f3da","Double strike"],
  ["mirror","Mirror Shield","A perfect dash reflects nearby shots and resets Dash.",7,"#8ddcff","Perfect dodge"],
  ["comet","Comet Stone","Every third dash lands a meteor that hits twice, first with fire, then lightning.",5,"#dfabff","Elemental combo"],
  ["reaper","Reaper’s Toll","Every 12th kill sets off a blast and pulls nearby XP toward you.",1,"#ff9472","Chain kills"],
  ["rift","Rift Crown","Shatter a crystal to restore 5 HP and reset your hero skill. Crystals appear twice as often.",8,"#ffcc6b","Hunt crystals"],
  ["moon","Moon Script","Once a second, a weapon hit adds a second element to trigger a combo.",4,"#caa4ff","Elemental combo"]
].map(([id,name,description,artIndex,tint,theme])=>({
  type:"combatRelic",id,name,description,artIndex,tint,theme
}));

export function shuffledRelics() {
  const deck=relics.slice();
  for(let i=deck.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  return deck;
}
