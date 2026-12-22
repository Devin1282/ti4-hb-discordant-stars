import {
  CombatRoll,
  CombatRollType,
  UnitType,
} from "ti4-ttpg-ts";
import { UnitModifierSchemaType } from "ti4-ttpg-ts";
import { NSID } from "ttpg-darrell";

export const NSID_CORE_TOKEN: string =
  "token.attachment.planet:discordant-stars/core-token";

/**
 * "Planets you control that contain core tokens are also treated as stations
 * except for the purposes of control; units can be committed to, produced on,
 * and placed on these planets. Stations you control have SPACE CANNON 5."
 *
 * Core tokens are exclusive to the GLEdge Union faction, so a planet with a
 * core token attachment is a planet GLEdge controls. Each such planet
 * functions exactly like a PDS station: it contributes SPACE CANNON 5 to
 * space cannon rolls. The commitment/production/placement half of the card is
 * tabletop behavior; nothing in the combat rolls needs to change for it.
 */
export const DhonrazInstallations: UnitModifierSchemaType = {
  name: "Dhonraz Installations",
  description:
    "Planets you control that contain core tokens are also treated as stations except for the purposes of control; units can be committed to, produced on, and placed on these planets. Stations you control have SPACE CANNON 5.",
  triggers: [
    {
      cardClass: "breakthrough",
      nsidName: "dhonraz-installations",
    },
  ],
  owner: "self",
  priority: "adjust",
  applies: (combatRoll: CombatRoll): boolean => {
    const rollType: CombatRollType = combatRoll.getRollType();
    return (
      rollType === "spaceCannonOffense" ||
      rollType === "spaceCannonDefense"
    );
  },
  apply: (combatRoll: CombatRoll): void => {
    // Each planet with a core token attachment functions like a PDS station:
    // it contributes SPACE CANNON 5 to the space cannon roll.
    const planets = combatRoll.system?.getPlanets() ?? [];
    for (const planet of planets) {
      const hasCoreToken = planet.getAttachments().some(
        (attachment) => NSID.get(attachment.getObj()) === NSID_CORE_TOKEN,
      );
      if (hasCoreToken) {
        const planetName = planet.getName();
        combatRoll.self.addSyntheticUnit(
          {
            name: `Dhonraz Installations (${planetName})`,
            unit: `dhonraz-installations-${planetName}` as UnitType,
            spaceCannon: { hit: 5 },
          },
          1,
        );
      }
    }
  },
};