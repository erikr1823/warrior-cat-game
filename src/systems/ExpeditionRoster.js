import { roles, bondRank } from "../config/ExpeditionRoles.js";
import { baseSheet, petProfile, activeSlot, petsReady } from "../assets/patrol/PetSkins.js";
import { residentsSheet } from "../assets/patrol/Residents.js";

let ready=false;
petsReady.then(()=>{ready=true;});
export function rosterReady(){return ready;}

export function squadRoster(save) {
  const selected=save.selectedCharacter;
  const active=activeSlot(selected);
  return roles.map(role=>{
    const pet=role.slot && petProfile(role.slot);
    const id=pet?.base??role.id??role.guest;
    const xp=save.bonds[role.key];
    return {
      ...role, id, pet, name:pet?.name??role.name, loan:false,
      leader:selected===id && active===role.slot, xp, rank:bondRank(xp),
    };
  });
}

export function squadArt(save) {
  const images=[baseSheet("odin"),baseSheet("bramblepaw")];
  if (squadRoster(save).some(p=>p.loan))images.push(residentsSheet());
  return images;
}
