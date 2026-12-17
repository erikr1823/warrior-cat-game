// A rune belongs to one placed defense for this siege. Switching paths
// preserves its tier. New waves add a rune without resetting the layout.
export const branches = {
  tower:["chain","frost"],
  wall:["thorn","ward"],
  trap:["fire","gravity"],
};

export const runes = {
  chain: {
    name:"Chain lightning",color:"#ffcf52",art:[59,0,204,288],
    tiers:["Jump to a second foe","Hit up to three foes"],
  },
  frost: {
    name:"Frost",color:"#80edff",art:[333,0,187,288],
    tiers:["Slow the target for 1.8s","Chill and hit nearby foes"],
  },
  thorn: {
    name:"Thorns",color:"#b5ef75",art:[5,327,282,196],
    tiers:["Deal 16 per blocked hit","Burst for 30 when broken"],
  },
  ward: {
    name:"Magic shield",color:"#7cffe0",art:[291,295,275,228],
    tiers:["Absorb two hits first","Shove foes as shield breaks"],
  },
  fire: {
    name:"Wildfire",color:"#ff9758",art:[10,580,274,235],
    tiers:["Burn for 18 extra damage","Leave flames for 2s"],
  },
  gravity: {
    name:"Gravity",color:"#df9dff",art:[291,577,277,238],
    tiers:["Pull a wider group in","Blast again after 0.9s"],
  },
};

export const gravityRange = 310;
export const frostRange = 185;
export const wallRange = 230;
export const baseRange = (type,path) => path==="gravity" ? gravityRange : type==="tower" ? 458 : type==="trap" ? 210 : 0;
