import {
  CombatRoll,
  CombatRollType,
  CombatAttrs,
  UnitAttrs,
} from "ti4-ttpg-ts";
import { UnitModifierSchemaType } from "ti4-ttpg-ts";
import { Vector, Card } from "@tabletop-playground/api";

export const Vassalage: UnitModifierSchemaType = {
  name: "Vassalage",
  description:
    "+1 to fighters' COMBAT rolls",
  owner: "self", 
  priority: "adjust",
  triggers: [{ cardClass: "promissory", nsidName: "vassalage" }],
  applies: (combatRoll: CombatRoll): boolean => {
    const rollType: CombatRollType = combatRoll.getRollType();
    if (rollType === "spaceCombat") {
      const vassalageCard: Card | undefined = combatRoll.find.findCard(
        "card.promissory:discordant-stars/vassalage"
      );
      if (vassalageCard) {
        const pos: Vector = vassalageCard.getPosition();
        const owner: number = combatRoll.find.closestOwnedCardHolderOwner(pos);
        return (
          owner === combatRoll.self.playerSlot
        );
      }
    }
    return false;
  },
  apply: (combatRoll: CombatRoll): void => {
    const unitAttrs: UnitAttrs | undefined =
      combatRoll.self.unitAttrsSet.get("fighter");

    if (unitAttrs) {
      const spaceCombat: CombatAttrs | undefined = unitAttrs.getSpaceCombat();
      if (spaceCombat) {
        spaceCombat.addHit(1);
      }

      const groundCombat: CombatAttrs | undefined = unitAttrs.getGroundCombat();
      if (groundCombat) {
        groundCombat.addHit(1);
      }
    }
  },
};
