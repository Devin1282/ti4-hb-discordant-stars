import {
  System,
  SystemAdjacency,
  UnitPlastic,
} from "ti4-ttpg-ts";
import {
  AbstractRightClickCard,
  Broadcast,
  Find,
  HexType,
  IGlobal,
  NSID,
} from "ttpg-darrell";
import {
  Color,
  GameObject,
  Player,
  world,
} from "@tabletop-playground/api";

export const NSID_DHONRAZ_INSTALLATIONS: string =
  "card.breakthrough:discordant-stars/dhonraz-installations";
export const NSID_CORE_TOKEN: string =
  "token.attachment.planet:discordant-stars/core-token";
export const ACTION_DHONRAZ_INSTALLATIONS: string =
  "*Invoke Dhonraz Installations";
const TOOLTIP_DHONRAZ_INSTALLATIONS: string =
  "BOMBARDMENT 5(xY) against each player's units on planets in systems adjacent " +
  "to systems containing a Core token, where Y is the number of structures you control";

/**
 * Standard TI4 structures: space docks and PDS.  Add any homebrew structure
 * unit nsids here if they are ever introduced.
 */
const STRUCTURE_UNIT_NSIDS: Set<string> = new Set([
  "unit:base/space-dock",
  "unit:base/pds",
]);

/**
 * "ACTION: Exhaust this card to resolve BOMBARDMENT 5(xY) against each player's
 * units on a planet in a system adjacent to a system that contains a Core token,
 * where Y is the number of structures you control."
 *
 * Right-clicking the breakthrough card scans the board for every system that
 * contains a Core token attachment.  For each such system, each adjacent system
 * is bombarded with BOMBARDMENT 5(xY): Y d10 dice are rolled, where Y is the
 * number of structures owned by the card owner (space docks and PDS); every die
 * result of 5 or higher counts as one hit.  The hits are split as evenly as
 * possible between the players that have units on planets there, and reported
 * in the chat log.
 */
export class RightClickDhonrazInstallations
  extends AbstractRightClickCard
  implements IGlobal
{
  constructor() {
    const customActionHandler = (
      object: GameObject,
      player: Player,
      identifier: string,
    ): void => {
      if (identifier === ACTION_DHONRAZ_INSTALLATIONS) {
        this._doDhonrazInstallations(object, player.getSlot());
      }
    };
    super(
      NSID_DHONRAZ_INSTALLATIONS,
      ACTION_DHONRAZ_INSTALLATIONS,
      customActionHandler,
    );
    this.setTooltip(
      ACTION_DHONRAZ_INSTALLATIONS,
      TOOLTIP_DHONRAZ_INSTALLATIONS,
    );
  }

  init(): void {
    super.init();
  }

  _doDhonrazInstallations(
    dhonrazInstallationsCard: GameObject,
    clickingPlayerSlot: number,
  ): void {
    const find: Find = new Find();
    const cardPos = dhonrazInstallationsCard.getPosition();
    let cardOwnerSlot: number = find.closestOwnedCardHolderOwner(cardPos);
    if (cardOwnerSlot < 0) {
      cardOwnerSlot = clickingPlayerSlot;
    }
    const color: Color = world.getSlotColor(cardOwnerSlot);
    const clickingPlayerName: string =
      TI4.playerName.getBySlot(cardOwnerSlot);

    const coreTokenHexes: Set<HexType> = this._getCoreTokenHexes();
    if (coreTokenHexes.size === 0) {
      Broadcast.chatAll(
        `${clickingPlayerName} invokes Dhonraz Installations, no systems with a Core token`,
        color,
      );
      return;
    }

    const structureCount: number = this._countStructures(cardOwnerSlot);

    const systemAdjacency: SystemAdjacency = new SystemAdjacency();
    const hexToSystem: Map<HexType, System> =
      SystemAdjacency.getHexToSystem();

    const lines: Array<string> = [];
    for (const coreTokenHex of Array.from(coreTokenHexes).sort()) {
      const adjHexes: Set<HexType> = systemAdjacency.getAdjHexes(
        coreTokenHex,
        undefined,
      );
      for (const adjHex of Array.from(adjHexes).sort()) {
        const adjSystem: System | undefined = hexToSystem.get(adjHex);
        if (adjSystem === undefined) {
          continue; // No system tile there, nothing to bombard.
        }
        const playerSlots: Array<number> =
          this._getPlayerSlotsWithUnitsOnPlanets(adjSystem);
        // BOMBARDMENT 5(xY): roll Y d10 dice, each die of 5+ is one hit.
        // Only roll when there is at least one player to assign hits to.
        const diceResults: Array<number> =
          playerSlots.length > 0 ? this._rollDice(structureCount) : [];
        const hits: number = diceResults.filter(
          (dieResult: number): boolean => dieResult >= 5,
        ).length;
        const hitsBySlot: Map<number, number> = this._distributeHits(
          playerSlots,
          hits,
        );
        const totalHits: number = playerSlots.reduce(
          (sum: number, slot: number): number =>
            sum + (hitsBySlot.get(slot) ?? 0),
          0,
        );
        const breakdown: string = playerSlots
          .map(
            (slot: number): string =>
              `${TI4.playerName.getBySlot(slot)}: ${hitsBySlot.get(slot) ?? 0}`,
          )
          .join(", ");
        const dice: string =
          diceResults.length > 0 ? ` (dice: ${diceResults.join(", ")})` : "";
        lines.push(
          `> system ${adjSystem.getSystemTileNumber()} ${adjHex}: ${totalHits} hits${dice}${
            playerSlots.length > 0 ? ` (${breakdown})` : ""
          }`,
        );
      }
    }

    Broadcast.chatAll(
      `${clickingPlayerName} invokes Dhonraz Installations (Y=${structureCount} structures):\n${lines.join(
        "\n",
      )}`,
      color,
    );
  }

  /**
   * Roll count d10 dice (values 1-10), like covert-strike-teams does.
   */
  _rollDice(count: number): Array<number> {
    const diceResults: Array<number> = [];
    for (let i = 0; i < count; i++) {
      diceResults.push(Math.floor(Math.random() * 10) + 1);
    }
    return diceResults;
  }

  /**
   * Hexes of every system that contains a Core token attachment.
   */
  _getCoreTokenHexes(): Set<HexType> {
    const hexes: Set<HexType> = new Set();
    const skipContained: boolean = true;
    for (const obj of world.getAllObjects(skipContained)) {
      if (NSID.get(obj) === NSID_CORE_TOKEN) {
        hexes.add(TI4.hex.fromPosition(obj.getPosition()));
      }
    }
    return hexes;
  }

  /**
   * Count the structures (space docks and PDS) owned by a player, anywhere on
   * the board.
   */
  _countStructures(playerSlot: number): number {
    let count: number = 0;
    const skipContained: boolean = true;
    for (const obj of world.getAllObjects(skipContained)) {
      if (
        STRUCTURE_UNIT_NSIDS.has(NSID.get(obj)) &&
        obj.getOwningPlayerSlot() === playerSlot
      ) {
        count++;
      }
    }
    return count;
  }

  /**
   * Sorted list of player slots that have units on planets in a system.
   */
  _getPlayerSlotsWithUnitsOnPlanets(system: System): Array<number> {
    const systemHex: HexType = TI4.hex.fromPosition(
      system.getObj().getPosition(),
    );
    const playerSlots: Set<number> = new Set();
    const plastics: Array<UnitPlastic> = UnitPlastic.getAll();
    UnitPlastic.assignPlanets(plastics);
    for (const plastic of plastics) {
      const slot: number = plastic.getOwningPlayerSlot();
      if (slot < 0) {
        continue;
      }
      if (plastic.getHex() !== systemHex) {
        continue;
      }
      if (plastic.getPlanetExact() === undefined) {
        continue; // Units in space are not bombarded.
      }
      playerSlots.add(slot);
    }
    return Array.from(playerSlots).sort((a: number, b: number): number => a - b);
  }

  /**
   * Distribute totalHits as evenly as possible between playerSlots (sorted
   * ascending); the lowest slots absorb any remainder.
   */
  _distributeHits(
    playerSlots: Array<number>,
    totalHits: number,
  ): Map<number, number> {
    const hitsBySlot: Map<number, number> = new Map();
    if (playerSlots.length === 0 || totalHits <= 0) {
      return hitsBySlot;
    }
    const base: number = Math.floor(totalHits / playerSlots.length);
    const remainder: number = totalHits % playerSlots.length;
    playerSlots.forEach((slot: number, index: number): void => {
      hitsBySlot.set(slot, base + (index < remainder ? 1 : 0));
    });
    return hitsBySlot;
  }
}