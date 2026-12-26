import {
  BattleResult,
  BattleSetup,
  CampaignState,
  CardDef,
  CardRarity,
  CharacterToken,
  Difficulty,
  DiplomacyAction,
  DiplomaticRelation,
  EndOfTurnEvent,
  Era,
  FactionRuntime,
  RegionState,
  ResourceCost,
  ShipInstance,
  UnitInstance,
  VictoryMode,
  VictoryObjectiveDef,
} from '../types';
import { ALL_FACTIONS, FACTIONS, FACTION_MAP } from '../data/factions';
import { REGIONS, REGION_MAP, SEA_ZONES, SEA_ZONE_MAP } from '../data/mapData';
import {
  buildStartingDeck,
  CARD_MAP,
  CARDS,
  getBasicInfantryCardIdForEra,
  getGemCostForRarity,
  getMilitaryRosterForEra,
  getRollPoolForEra,
  getStarterMilitaryRosterForEra,
} from '../data/cards';
import { TUTORIAL_REGION_IDS } from '../data/tutorial';
import {
  adjustPapalRanking,
  createInitialReligionState,
  getPapalRankingTier,
  isCatholicFaction,
  onArmyEnteredRegionReligion,
  onBuildingConstructedReligion,
  onCatholicWarDeclared,
  onPeaceSigned,
  onPriestAssignedReligion,
  onRegionCapturedReligion,
  processReligionTurn,
} from './religion';
import {
  getFactionHistoricalInfantryCostMult,
  getFactionHistoricalTaxMult,
  getRegionalHistoricalMultipliers,
  tickHistoricalModifiers,
  triggerHistoricalEventForYear,
} from './historicalEvents';

let uidSeq = 1;
export function nextUid(prefix: string): string {
  return `${prefix}_${uidSeq++}_${Math.floor(Math.random() * 1000)}`;
}

export function getEraForYear(year: number): Era {
  if (year >= 1300) return 'late';
  if (year >= 1200) return 'mid';
  return 'early';
}

export function createUnitFromCard(
  cardId: string,
  factionId: string,
  isGeneral = false,
  commandRating = 3
): UnitInstance {
  const card = CARD_MAP[cardId] ?? CARD_MAP['feudal_levies'];
  const base = card.unitStats!;
  return {
    uid: nextUid('u'),
    cardId: card.id,
    name: card.name,
    factionId,
    stats: { ...base, traits: base.traits ? [...base.traits] : undefined },
    hp: base.maxHp,
    hasFought: false,
    isGeneral: isGeneral || card.characterRole === 'general',
    commandRating: isGeneral || card.characterRole === 'general' ? commandRating : undefined,
    loyalty: isGeneral || card.characterRole === 'general' ? Math.min(5, Math.max(2, Math.floor(Math.random() * 4) + 2)) : undefined,
    turnsRemaining: isGeneral || card.characterRole === 'general' ? 10 : undefined,
  };
}

/**
 * Complete Era Replacement: replaces every faction's military cards in deck & hand
 * with the target era's 6 starter units (3 generic + 3 faction-specific).
 * The remaining 1 generic + 2 faction-specific units for the era are unlocked via Gem Shop / Roll.
 */
function syncEraRosters(state: CampaignState, targetEra: Era): void {
  const eraRank: Record<Era, number> = { early: 0, mid: 1, late: 2 };
  const targetRank = eraRank[targetEra];

  for (const f of Object.values(state.factions)) {
    const nonMilitary = f.deck.filter((cid) => {
      const c = CARD_MAP[cid];
      return c && c.category !== 'military';
    });
    const nonMilSet = new Set(nonMilitary);
    for (const c of CARDS) {
      if (
        c.category !== 'military' &&
        c.era !== 'early' &&
        !c.upgradesCardId &&
        c.rarity !== 'epic' &&
        eraRank[c.era] <= targetRank &&
        (!c.factions || c.factions.includes(f.id)) &&
        !nonMilSet.has(c.id)
      ) {
        nonMilitary.push(c.id);
        nonMilSet.add(c.id);
      }
    }

    const currentEraStarterMilitary = getStarterMilitaryRosterForEra(targetEra, f.id).map((c) => c.id);
    f.deck = [...currentEraStarterMilitary, ...nonMilitary];

    // Strip any previous-era military cards from hand as well
    f.hand = f.hand.filter((cid) => {
      const c = CARD_MAP[cid];
      return c && (c.category !== 'military' || c.era === targetEra);
    });
  }
}

/**
 * Rolls a card rarity using the standard Gem Roll / Gem Shop drop rates:
 * 60% Common, 30% Rare, 10% Epic.
 */
export function rollCardRarity(): CardRarity {
  const roll = Math.random();
  if (roll < 0.6) return 'common';
  if (roll < 0.9) return 'rare';
  return 'epic';
}

/**
 * Generates the 4-slot Yearly Gem Shop selection for `era` and `factionId`.
 * Pool includes all eligible card types (Military — both locked units and duplicates
 * of unlocked units — Command, Development, Character, and Intrigue) and all rarities.
 * Each of the 4 slots independently rolls rarity (60% Common, 30% Rare, 10% Epic),
 * then selects a random eligible card of that rarity (falling back cleanly if empty).
 */
export function generateShop(
  era: Era,
  factionId: string,
  _deck?: string[]
): { cardId: string; gemCost: number; bought: boolean }[] {
  const pool = getRollPoolForEra(era, factionId);
  if (pool.length === 0) return [];

  const chosen: CardDef[] = [];
  const used = new Set<string>();

  for (let slot = 0; slot < 4; slot++) {
    const targetRarity = rollCardRarity();
    const rarityUnused = pool.filter((c) => c.rarity === targetRarity && !used.has(c.id));
    const rarityAll = pool.filter((c) => c.rarity === targetRarity);
    const anyUnused = pool.filter((c) => !used.has(c.id));

    const candidates =
      rarityUnused.length > 0
        ? rarityUnused
        : rarityAll.length > 0
          ? rarityAll
          : anyUnused.length > 0
            ? anyUnused
            : pool;

    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    used.add(picked.id);
    chosen.push(picked);
  }

  return chosen.map((c) => ({
    cardId: c.id,
    gemCost: getGemCostForRarity(c.rarity),
    bought: false,
  }));
}

export function createNewCampaign(
  playerFactionId: string,
  victoryMode: VictoryMode,
  religionMode = true
): CampaignState {
  const factions: Record<string, FactionRuntime> = {};
  const regions: Record<string, RegionState> = {};
  const ships: ShipInstance[] = [];

  for (const r of REGIONS) {
    regions[r.id] = {
      id: r.id,
      ownerId: null,
      publicOrder: 75,
      riotStallTurns: 0,
      productionPenaltyTurns: 0,
      peacefulThisTurn: true,
      garrison: [],
      foreignArmies: {},
      buildings: [],
      characters: [],
      everConqueredBy: {},
      spiedByPlayerTurns: 0,
    };
  }

  const activeFactions = religionMode ? ALL_FACTIONS : FACTIONS;

  for (const f of activeFactions) {
    const relations: Record<string, DiplomaticRelation> = {};
    for (const other of activeFactions) {
      if (other.id === f.id) continue;
      let score = 0;
      let status: DiplomaticRelation['status'] = 'neutral';
      if (f.id === 'papacy' || other.id === 'papacy') {
        const nonPope = f.id === 'papacy' ? other : f;
        if (nonPope.religion === 'catholic') {
          score = 25;
          status = 'friendly';
        } else if (nonPope.religion === 'sunni') {
          score = -25;
          status = 'hostile';
        }
      } else if (f.rivalFactions.includes(other.id)) {
        score = -25;
        status = 'hostile';
      } else if (
        (f.id === 'castille' && other.id === 'portugal') ||
        (f.id === 'portugal' && other.id === 'castille')
      ) {
        score = 35;
        status = 'friendly';
      }
      relations[other.id] = {
        status,
        score,
        previousAlly: false,
        previousEnemy: false,
        tradeRights: false,
        mapInfoShared: false,
        militaryAccess: false,
        vassalOf: null,
      };
    }

    const deck = buildStartingDeck(f.id, religionMode);
    const discoveredFactions: Record<string, boolean> = { [f.id]: true };
    const discoveredRegions: Record<string, boolean> = {};
    if (religionMode && f.religion === 'catholic') {
      discoveredFactions['papacy'] = true;
      discoveredRegions['rome'] = true;
    }

    factions[f.id] = {
      id: f.id,
      alive: true,
      wood: 120,
      iron: 80,
      food: 160,
      gold: 180,
      gems: 1,
      reputation: 0,
      papalRanking: f.religion === 'catholic' && f.id !== 'papacy' ? 50 : undefined,
      excommunicated: false,
      deck,
      hand: [],
      playedCardsThisTurn: 0,
      actionsRemaining: 3,
      maxActions: 3,
      discoveredFactions,
      discoveredRegions,
      relations,
      shopCards: generateShop('early', f.id, deck),
    };

    for (const rid of f.startingRegions) {
      const reg = regions[rid];
      if (!reg) continue;
      reg.ownerId = f.id;
      reg.publicOrder = f.id === 'hre' ? 68 : 82;
      reg.everConqueredBy[f.id] = true;
      // Starting garrison
      reg.garrison.push(createUnitFromCard('feudal_levies', f.id));
      reg.garrison.push(createUnitFromCard('spear_militia', f.id));
      if (rid === f.capitalId) {
        reg.garrison.push(createUnitFromCard('peasant_bowmen', f.id));
        const factionEarlyUnit = getMilitaryRosterForEra('early', f.id).find(
          (c) => c.factions && c.factions.includes(f.id) && c.unitStats?.shape !== 'siege'
        );
        reg.garrison.push(createUnitFromCard(factionEarlyUnit?.id ?? 'feudal_levies', f.id));
        // Every faction capital starts with a Stone Castle
        reg.buildings.push({
          uid: nextUid('b'),
          cardId: 'dev_castle',
          name: 'Stone Castle',
          type: 'castle',
        });
      }
    }

    // Give maritime factions a starting transport ship in an adjacent sea zone (skip passive Papacy)
    const capDef = REGION_MAP[f.capitalId];
    if (!f.unplayable && capDef && capDef.seaZones.length > 0) {
      ships.push({
        uid: nextUid('ship'),
        factionId: f.id,
        seaZoneId: capDef.seaZones[0],
        movedThisTurn: false,
        cargoUnits: [],
      });
    }
  }

  // Independent regions get a small neutral garrison so conquest requires combat
  for (const r of REGIONS) {
    const rs = regions[r.id];
    if (!rs.ownerId) {
      rs.garrison.push(createUnitFromCard('feudal_levies', 'independent'));
      if (r.gold >= 30 || r.sacred) {
        rs.garrison.push(createUnitFromCard('spear_militia', 'independent'));
      }
    }
  }

  const state: CampaignState = {
    schemaVersion: 2,
    turn: 1,
    year: 1100,
    era: 'early',
    victoryMode,
    religionMode,
    religionState: religionMode ? createInitialReligionState() : null,
    playerFactionId,
    factions,
    regions,
    ships,
    selectedRegionId: FACTION_MAP[playerFactionId]?.capitalId ?? 'wessex',
    selectedUnitUids: [],
    selectedShipUid: null,
    activeCardIndex: null,
    pendingEvent: null,
    historicalModifiers: [],
    triggeredHistoricalYears: [],
    log: [
      `Year 1100 CE — ${FACTION_MAP[playerFactionId].name} takes the crown!${religionMode ? ' (Religion Mode Active)' : ''}`,
    ],
    winnerFactionId: null,
    victoryReason: null,
  };

  recomputeFogOfWar(state);
  drawHandForFaction(state, playerFactionId);
  return state;
}

export function createTutorialCampaign(): CampaignState {
  const factions: Record<string, FactionRuntime> = {};
  const regions: Record<string, RegionState> = {};
  const tutorialSet = new Set(TUTORIAL_REGION_IDS);

  for (const r of REGIONS) {
    regions[r.id] = {
      id: r.id,
      ownerId: null,
      publicOrder: 80,
      riotStallTurns: 0,
      productionPenaltyTurns: 0,
      peacefulThisTurn: true,
      garrison: [],
      foreignArmies: {},
      buildings: [],
      characters: [],
      everConqueredBy: {},
      spiedByPlayerTurns: 0,
    };
  }

  for (const f of FACTIONS) {
    const relations: Record<string, DiplomaticRelation> = {};
    for (const other of FACTIONS) {
      if (other.id === f.id) continue;
      const isRival =
        (f.id === 'england' && other.id === 'scotland') ||
        (f.id === 'scotland' && other.id === 'england');
      relations[other.id] = {
        status: isRival ? 'hostile' : 'neutral',
        score: isRival ? -30 : 0,
        previousAlly: false,
        previousEnemy: false,
        tradeRights: false,
        mapInfoShared: false,
        militaryAccess: false,
        vassalOf: null,
      };
    }

    const activeInTutorial = f.id === 'england' || f.id === 'scotland';
    factions[f.id] = {
      id: f.id,
      alive: activeInTutorial,
      wood: f.id === 'england' ? 180 : 100,
      iron: f.id === 'england' ? 120 : 80,
      food: f.id === 'england' ? 220 : 120,
      gold: f.id === 'england' ? 260 : 120,
      gems: 3,
      reputation: 0,
      deck: buildStartingDeck(f.id),
      hand: [],
      playedCardsThisTurn: 0,
      actionsRemaining: 3,
      maxActions: 3,
      discoveredFactions: activeInTutorial ? { england: true, scotland: true } : { [f.id]: true },
      discoveredRegions: {},
      relations,
      shopCards: generateShop('early', f.id),
    };
  }

  // Miniature 4-region Britain slice: Wessex & Mercia (Player), Wales (Independent), Northumbria (Scotland)
  const wessex = regions['wessex'];
  wessex.ownerId = 'england';
  wessex.publicOrder = 85;
  wessex.everConqueredBy['england'] = true;
  wessex.garrison.push(
    createUnitFromCard('feudal_levies', 'england'),
    createUnitFromCard('spear_militia', 'england'),
    createUnitFromCard('peasant_bowmen', 'england'),
    createUnitFromCard('welsh_archers', 'england')
  );
  wessex.buildings.push({
    uid: nextUid('b'),
    cardId: 'dev_castle',
    name: 'Stone Castle',
    type: 'castle',
  });

  const mercia = regions['mercia'];
  mercia.ownerId = 'england';
  mercia.publicOrder = 82;
  mercia.everConqueredBy['england'] = true;
  mercia.garrison.push(
    createUnitFromCard('feudal_levies', 'england'),
    createUnitFromCard('peasant_bowmen', 'england')
  );

  const wales = regions['wales'];
  wales.ownerId = null;
  wales.publicOrder = 75;
  wales.garrison.push(
    createUnitFromCard('feudal_levies', 'independent'),
    createUnitFromCard('peasant_bowmen', 'independent')
  );

  const northumbria = regions['northumbria'];
  northumbria.ownerId = 'scotland';
  northumbria.publicOrder = 78;
  northumbria.everConqueredBy['scotland'] = true;
  northumbria.garrison.push(
    createUnitFromCard('feudal_levies', 'scotland'),
    createUnitFromCard('spear_militia', 'scotland')
  );

  // Curated starting hand so player sees Common (C), Rare (R), and Epic (E) cards right away
  factions['england'].hand = [
    'dev_farms',
    'feudal_levies',
    'huscarls',
    'norman_knights',
    'royal_taxes',
  ];

  for (const rid of tutorialSet) {
    factions['england'].discoveredRegions[rid] = true;
    factions['scotland'].discoveredRegions[rid] = true;
  }

  const state: CampaignState = {
    schemaVersion: 1,
    turn: 1,
    year: 1100,
    era: 'early',
    victoryMode: 'objectives',
    playerFactionId: 'england',
    factions,
    regions,
    ships: [],
    selectedRegionId: 'wessex',
    selectedUnitUids: [],
    selectedShipUid: null,
    activeCardIndex: null,
    pendingEvent: null,
    log: ['Tutorial Campaign — Master the basics of Crowns and Cards in Britain!'],
    winnerFactionId: null,
    victoryReason: null,
    isTutorial: true,
    tutorialRegionIds: [...TUTORIAL_REGION_IDS],
  };

  return state;
}

export function recomputeFogOfWar(state: CampaignState): void {
  if (state.devRevealMap) {
    const pf = state.factions[state.playerFactionId];
    if (pf) {
      for (const r of REGIONS) pf.discoveredRegions[r.id] = true;
      for (const f of FACTIONS) pf.discoveredFactions[f.id] = true;
    }
    return;
  }
  if (state.isTutorial && state.tutorialRegionIds) {
    const pf = state.factions[state.playerFactionId];
    pf.discoveredRegions = {};
    for (const rid of state.tutorialRegionIds) {
      pf.discoveredRegions[rid] = true;
    }
    pf.discoveredFactions = { england: true, scotland: true };
    return;
  }
  for (const f of Object.values(state.factions)) {
    if (!f.alive) continue;
    for (const r of REGIONS) {
      const rs = state.regions[r.id];
      if (rs.ownerId === f.id || (rs.foreignArmies[f.id]?.length ?? 0) > 0) {
        f.discoveredRegions[r.id] = true;
        if (rs.ownerId) f.discoveredFactions[rs.ownerId] = true;
        // Direct land connections reveal neighbor regions & their owners
        for (const nid of r.neighbors) {
          f.discoveredRegions[nid] = true;
          const nOwner = state.regions[nid]?.ownerId;
          if (nOwner) f.discoveredFactions[nOwner] = true;
        }
      }
    }
    // Map info shared via diplomacy reveals partner's territories
    for (const [otherId, rel] of Object.entries(f.relations)) {
      if (rel.mapInfoShared) {
        f.discoveredFactions[otherId] = true;
        for (const r of REGIONS) {
          if (state.regions[r.id].ownerId === otherId) {
            f.discoveredRegions[r.id] = true;
          }
        }
      }
    }
  }
}

export function isSeaZoneVisibleToPlayer(state: CampaignState, seaZoneId: string): boolean {
  if (state.devRevealMap) return true;
  const pid = state.playerFactionId;
  const sz = SEA_ZONE_MAP[seaZoneId];
  if (!sz) return false;
  for (const rid of sz.adjacentRegions) {
    if (state.regions[rid]?.ownerId === pid) return true;
  }
  for (const s of state.ships) {
    if (s.factionId === pid && s.seaZoneId === seaZoneId) return true;
  }
  return false;
}

/**
 * Draws up to 5 cards for `factionId` from their deck without replacement.
 * Duplicate card IDs in `f.deck` are intentionally preserved (never deduplicated)
 * so holding multiple copies of a card increases its draw probability proportionally.
 */
export function drawHandForFaction(state: CampaignState, factionId: string): void {
  const f = state.factions[factionId];
  if (!f) return;
  const hand: string[] = [];
  const pool = [...f.deck];
  for (let i = 0; i < 5 && pool.length > 0; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    const [picked] = pool.splice(idx, 1);
    hand.push(picked);
  }
  // Grant any bonus free military card draws (e.g. Hundred Years' War)
  const bonusDraws = f.bonusMilitaryDraws ?? 0;
  if (bonusDraws > 0) {
    const milPool = pool.filter((cid) => CARD_MAP[cid]?.category === 'military');
    const fallbackRoster = getMilitaryRosterForEra(state.era, f.id).map((c) => c.id);
    for (let b = 0; b < bonusDraws; b++) {
      if (milPool.length > 0) {
        const idx = Math.floor(Math.random() * milPool.length);
        const [picked] = milPool.splice(idx, 1);
        hand.push(picked);
      } else if (fallbackRoster.length > 0) {
        hand.push(fallbackRoster[Math.floor(Math.random() * fallbackRoster.length)]);
      }
    }
    f.bonusMilitaryDraws = 0;
  }
  f.hand = hand;
  f.playedCardsThisTurn = 0;
}

export function getEffectiveCardCost(
  state: CampaignState,
  factionId: string,
  card: CardDef
): ResourceCost {
  const base = card.cost;
  if (card.category === 'military' && card.unitStats?.shape === 'infantry') {
    const mult = getFactionHistoricalInfantryCostMult(state, factionId);
    if (mult !== 0) {
      const factor = Math.max(0.2, 1 + mult);
      const scale = (v?: number) => (v && v > 0 ? Math.max(1, Math.round(v * factor)) : v);
      return {
        wood: scale(base.wood),
        iron: scale(base.iron),
        food: scale(base.food),
        gold: scale(base.gold),
      };
    }
  }
  return base;
}

export function canAfford(f: FactionRuntime, cost: ResourceCost): boolean {
  if ((cost.wood ?? 0) > f.wood) return false;
  if ((cost.iron ?? 0) > f.iron) return false;
  if ((cost.food ?? 0) > f.food) return false;
  if ((cost.gold ?? 0) > f.gold) return false;
  return true;
}

export function payCost(f: FactionRuntime, cost: ResourceCost): void {
  f.wood -= cost.wood ?? 0;
  f.iron -= cost.iron ?? 0;
  f.food -= cost.food ?? 0;
  f.gold -= cost.gold ?? 0;
}

export function computeFactionIncome(
  state: CampaignState,
  factionId: string
): { wood: number; iron: number; food: number; gold: number; upkeepFood: number; upkeepGold: number } {
  let wood = 0;
  let iron = 0;
  let food = 0;
  let gold = 0;
  let upkeepFood = 0;
  let upkeepGold = 0;

  for (const r of REGIONS) {
    const rs = state.regions[r.id];
    if (rs.ownerId === factionId) {
      const prodMult = rs.productionPenaltyTurns > 0 ? 0.7 : 1.0;
      const histMod = getRegionalHistoricalMultipliers(state, r.id, factionId);
      let rWood = r.wood;
      let rIron = r.iron;
      let rFood = r.food;
      let rGold = r.gold;

      for (const b of rs.buildings) {
        const bCard = CARD_MAP[b.cardId];
        if (bCard?.productionBonus) {
          rWood += bCard.productionBonus.wood ?? 0;
          rIron += bCard.productionBonus.iron ?? 0;
          rFood += bCard.productionBonus.food ?? 0;
          rGold += bCard.productionBonus.gold ?? 0;
        } else {
          // Graceful fallback for legacy saved buildings
          if (b.type === 'farms') rFood += 8;
          if (b.type === 'village') rGold += 8;
          if (b.type === 'timber_mill') rWood += 4;
          if (b.type === 'iron_mine') rIron += 3;
          if (b.type === 'port') rGold += 6;
          if (b.type === 'tavern') rGold += 12;
          if (b.type === 'workshop') {
            rGold += 6;
            rIron += 2;
          }
          if (b.type === 'barracks') rFood += 6;
        }
      }

      let goldMult = 1.0 + histMod.goldProdMult;
      const foodMult = Math.max(0.1, 1.0 + histMod.foodProdMult);
      for (const ch of rs.characters) {
        if (ch.factionId !== factionId) continue;
        if (ch.role === 'merchant') goldMult += 0.25;
        if (ch.role === 'governor') {
          if (ch.taxMode === 'high') goldMult += 0.25;
          if (ch.taxMode === 'low') goldMult -= 0.25;
        }
      }
      goldMult = Math.max(0.1, goldMult);

      wood += Math.round(rWood * prodMult);
      iron += Math.round(rIron * prodMult);
      food += Math.round(rFood * prodMult * foodMult);
      gold += Math.round(rGold * prodMult * goldMult);

      for (const u of rs.garrison) {
        upkeepFood += u.stats.upkeepFood;
        upkeepGold += u.stats.upkeepGold;
      }
    }

    const foreign = rs.foreignArmies[factionId];
    if (foreign) {
      for (const u of foreign) {
        upkeepFood += u.stats.upkeepFood;
        upkeepGold += u.stats.upkeepGold;
      }
    }
  }

  for (const s of state.ships) {
    if (s.factionId === factionId) {
      for (const u of s.cargoUnits) {
        upkeepFood += u.stats.upkeepFood;
        upkeepGold += u.stats.upkeepGold;
      }
    }
  }

  // Trade rights bonus (Italian States get +10% extra Gold!)
  const f = state.factions[factionId];
  if (f) {
    let tradeCount = 0;
    for (const rel of Object.values(f.relations)) {
      if (rel.tradeRights) tradeCount++;
    }
    if (tradeCount > 0) {
      const perTrade = factionId === 'italians' ? 22 : 16;
      gold += tradeCount * perTrade;
      if (factionId === 'italians') {
        gold = Math.round(gold * 1.1);
      }
    }
  }

  // Faction-wide historical tax modifiers (e.g. Magna Carta -10% Gold tax income)
  const taxMult = getFactionHistoricalTaxMult(state, factionId);
  if (taxMult !== 0) {
    gold = Math.max(0, Math.round(gold * Math.max(0.1, 1.0 + taxMult)));
  }

  return { wood, iron, food, gold, upkeepFood, upkeepGold };
}

export function getRegionPublicOrderDelta(state: CampaignState, regionId: string): number {
  const rs = state.regions[regionId];
  const rdef = REGION_MAP[regionId];
  if (!rs || !rs.ownerId || !rdef) return 0;
  let delta = 0;
  const uCount = rs.garrison.length;
  if (uCount === 0) delta -= 12; // unprotected penalty pressure
  else if (uCount < 3) delta -= (3 - uCount) * 3;
  else if (uCount > 3) delta += Math.min(15, (uCount - 3) * 4);

  if (rs.peacefulThisTurn && rs.riotStallTurns <= 0) {
    delta += 5;
  }

  // Religious mismatch public order penalty (applies even if Religion Mode is OFF)
  const ownerDef = FACTION_MAP[rs.ownerId];
  if (ownerDef && rdef.religion !== ownerDef.religion) {
    delta -= 5;
  }

  // Papal Ranking public order modifier (when Religion Mode is ON for Catholic factions)
  const ownerRuntime = state.factions[rs.ownerId];
  if (state.religionMode && ownerRuntime && isCatholicFaction(rs.ownerId)) {
    delta += getPapalRankingTier(ownerRuntime).poDelta;
  }

  // Active historical event regional Public Order modifiers (e.g. Great Famine, Black Death)
  const histMod = getRegionalHistoricalMultipliers(state, regionId, rs.ownerId);
  if (histMod.publicOrderPerTurn !== 0) {
    delta += histMod.publicOrderPerTurn;
  }

  for (const b of rs.buildings) {
    const bCard = CARD_MAP[b.cardId];
    if (bCard?.productionBonus?.publicOrderPerTurn) {
      delta += bCard.productionBonus.publicOrderPerTurn;
    } else {
      if (b.type === 'farms') delta += 1;
      if (b.type === 'village') delta += 2;
      if (b.type === 'castle') delta += 5;
      if (b.type === 'tavern') delta += 4;
      if (b.type === 'church') delta += 3;
      if (b.type === 'barracks') delta += 2;
    }
  }

  for (const ch of rs.characters) {
    if (ch.factionId !== rs.ownerId) continue;
    if (ch.role === 'governor') {
      if (ch.taxMode === 'low') delta += 10;
      else if (ch.taxMode === 'high') delta -= 5;
      else delta += 3;
    } else if (ch.role === 'priest') {
      delta += 2;
    }
  }

  return delta;
}

export function playCardFromHand(
  state: CampaignState,
  handIndex: number,
  targetRegionId?: string,
  targetFactionId?: string
): { ok: boolean; message: string; drawnCount?: number } {
  const f = state.factions[state.playerFactionId];
  if (!f) return { ok: false, message: 'No active faction.' };
  if (f.playedCardsThisTurn >= 3) {
    return { ok: false, message: 'You can play at most 3 cards per turn.' };
  }
  const cardId = f.hand[handIndex];
  const card = CARD_MAP[cardId];
  if (!card) return { ok: false, message: 'Invalid card.' };
  const effectiveCost = getEffectiveCardCost(state, f.id, card);
  if (!canAfford(f, effectiveCost)) {
    return { ok: false, message: 'Insufficient resources for this card.' };
  }

  const rid = targetRegionId ?? state.selectedRegionId ?? FACTION_MAP[f.id].capitalId;
  const rs = state.regions[rid];
  const rdef = REGION_MAP[rid];

  if (card.category === 'military') {
    if (!rs || rs.ownerId !== f.id) {
      return { ok: false, message: 'Select one of your owned regions to recruit troops.' };
    }
    payCost(f, effectiveCost);
    const unit = createUnitFromCard(card.id, f.id);
    rs.garrison.push(unit);
    f.playedCardsThisTurn++;
    f.hand.splice(handIndex, 1);
    const msg = `Recruited ${card.name} in ${rdef.name}.`;
    state.log.unshift(msg);
    return { ok: true, message: msg };
  }

  if (card.category === 'development' && card.buildingType) {
    if (!rs || rs.ownerId !== f.id) {
      return { ok: false, message: 'Select an owned region to construct buildings.' };
    }
    if (card.buildingType === 'port' && rdef.seaZones.length === 0) {
      return { ok: false, message: 'Ports can only be built in coastal regions.' };
    }
    if (card.buildingType === 'castle' && !card.upgradesCardId && rs.buildings.some((b) => b.type === 'castle')) {
      return { ok: false, message: `${rdef.name} already has a Stone Castle.` };
    }

    // 3-Tier Upgrade Replacement Logic: Level 2 & Level 3 cards replace the previous level in this region
    let replacedName: string | null = null;
    if (card.upgradesCardId) {
      const prevCard = CARD_MAP[card.upgradesCardId];
      const existingIdx = rs.buildings.findIndex(
        (b) =>
          b.cardId === card.upgradesCardId ||
          (card.buildingLevel === 2 && b.type === card.buildingType && (b.level ?? 1) === 1)
      );
      if (existingIdx < 0) {
        return {
          ok: false,
          message: `Requires ${prevCard?.name ?? 'previous level building'} in ${rdef.name} to upgrade!`,
        };
      }
      replacedName = rs.buildings[existingIdx].name;
      payCost(f, card.cost);
      rs.buildings[existingIdx] = {
        uid: rs.buildings[existingIdx].uid,
        cardId: card.id,
        name: card.name,
        type: card.buildingType,
        level: card.buildingLevel ?? 2,
      };
    } else {
      payCost(f, card.cost);
      rs.buildings.push({
        uid: nextUid('b'),
        cardId: card.id,
        name: card.name,
        type: card.buildingType,
        level: card.buildingLevel ?? 1,
      });
    }

    const poBoost = card.productionBonus?.publicOrder ?? 0;
    if (poBoost > 0) {
      rs.publicOrder = Math.min(100, rs.publicOrder + poBoost);
    }
    if (card.buildingType === 'port' && rdef.seaZones.length > 0) {
      state.ships.push({
        uid: nextUid('ship'),
        factionId: f.id,
        seaZoneId: rdef.seaZones[0],
        movedThisTurn: false,
        cargoUnits: [],
      });
    }
    if (card.temporaryRemoval) {
      const dIdx = f.deck.indexOf(card.id);
      if (dIdx >= 0) f.deck.splice(dIdx, 1);
    }
    const religionNote = onBuildingConstructedReligion(state, f.id, card) ?? '';
    f.playedCardsThisTurn++;
    f.hand.splice(handIndex, 1);
    const msg =
      (replacedName
        ? `Upgraded ${replacedName} → ${card.name} in ${rdef.name}!`
        : `Constructed ${card.name} in ${rdef.name}.`) + religionNote;
    state.log.unshift(msg);
    return { ok: true, message: msg };
  }

  if (card.category === 'command') {
    if (card.commandPayload?.targetRegion === 'owned' && (!rs || rs.ownerId !== f.id)) {
      return { ok: false, message: `Select an owned region to enact ${card.name}.` };
    }
    payCost(f, card.cost);
    let msg = `Played ${card.name}.`;
    if (card.commandEffect === 'royal_taxes') {
      f.gold += 70;
      const cap = state.regions[FACTION_MAP[f.id].capitalId];
      if (cap && cap.ownerId === f.id) cap.publicOrder = Math.max(0, cap.publicOrder - 5);
      msg = 'Royal Taxes levied: +70 Gold (-5% Public Order in capital).';
    } else if (card.commandEffect === 'forced_march') {
      f.actionsRemaining += 2;
      msg = 'Forced March enacted: +2 Actions this turn!';
    } else if (card.commandEffect === 'harvest_feast') {
      for (const r of Object.values(state.regions)) {
        if (r.ownerId === f.id) r.publicOrder = Math.min(100, r.publicOrder + 15);
      }
      msg = 'Harvest Feast celebrated: +15% Public Order across all regions.';
    } else if (card.commandEffect === 'supply_train') {
      f.wood += 45;
      f.iron += 30;
      f.food += 50;
      msg = 'Supply Train arrived: +45 Wood, +30 Iron, +50 Food.';
    } else if (card.commandEffect === 'war_levy') {
      const target = rs && rs.ownerId === f.id ? rs : state.regions[FACTION_MAP[f.id].capitalId];
      if (target && target.ownerId === f.id) {
        const levyId = getBasicInfantryCardIdForEra(state.era);
        const levyName = CARD_MAP[levyId]?.name ?? 'Infantry';
        target.garrison.push(createUnitFromCard(levyId, f.id));
        target.garrison.push(createUnitFromCard(levyId, f.id));
        msg = `Emergency Levy raised 2 ${levyName} in ${REGION_MAP[target.id].name}.`;
      }
    } else if (card.commandEffect === 'diplomatic_envoy') {
      f.reputation = Math.min(10, f.reputation + 2);
      msg = 'Royal Envoy dispatched: +2 Diplomatic Reputation.';
    } else if (card.commandEffect === 'war_chest') {
      f.gold += 150;
      f.food += 100;
      f.actionsRemaining += 1;
      msg = 'Royal War Chest opened: +150 Gold, +100 Food, +1 Action!';
    } else if (card.commandPayload) {
      const p = card.commandPayload;
      const notes: string[] = [];
      if (p.gold) {
        f.gold += p.gold;
        notes.push(`+${p.gold} Gold`);
      }
      if (p.wood) {
        f.wood += p.wood;
        notes.push(`+${p.wood} Wood`);
      }
      if (p.iron) {
        f.iron += p.iron;
        notes.push(`+${p.iron} Iron`);
      }
      if (p.food) {
        f.food += p.food;
        notes.push(`+${p.food} Food`);
      }
      if (p.gems) {
        f.gems += p.gems;
        notes.push(`+${p.gems} Gems`);
      }
      if (p.actions) {
        f.actionsRemaining += p.actions;
        notes.push(`+${p.actions} Action${p.actions > 1 ? 's' : ''}`);
      }
      if (p.reputation) {
        f.reputation = Math.max(-10, Math.min(10, f.reputation + p.reputation));
        notes.push(`+${p.reputation} Reputation`);
      }
      if (p.papalRanking && state.religionMode && isCatholicFaction(f.id)) {
        adjustPapalRanking(state, f.id, p.papalRanking, card.name);
        notes.push(`+${p.papalRanking} Papal Ranking`);
      }
      if (p.allRegionsPo) {
        for (const r of Object.values(state.regions)) {
          if (r.ownerId === f.id) {
            r.publicOrder = Math.max(0, Math.min(100, r.publicOrder + p.allRegionsPo));
          }
        }
        notes.push(`${p.allRegionsPo > 0 ? '+' : ''}${p.allRegionsPo}% Public Order realm-wide`);
      }
      if (p.capitalPo) {
        const cap = state.regions[FACTION_MAP[f.id].capitalId];
        if (cap && cap.ownerId === f.id) {
          cap.publicOrder = Math.max(0, Math.min(100, cap.publicOrder + p.capitalPo));
        }
      }
      if (p.reduceRiotPenalty) {
        for (const r of Object.values(state.regions)) {
          if (r.ownerId === f.id) {
            r.riotStallTurns = 0;
            r.productionPenaltyTurns = 0;
          }
        }
        notes.push('cleared unrest penalties');
      }
      if (p.targetRegionPo && rs && rs.ownerId === f.id) {
        rs.publicOrder = Math.max(0, Math.min(100, rs.publicOrder + p.targetRegionPo));
        notes.push(`+${p.targetRegionPo}% PO in ${rdef.name}`);
      }
      if (p.healOwnedArmiesPct) {
        const pct = p.healOwnedArmiesPct;
        const healList = (units: UnitInstance[]) => {
          for (const u of units) {
            u.hp = Math.min(u.stats.maxHp, u.hp + Math.max(1, Math.round(u.stats.maxHp * pct)));
          }
        };
        if (p.targetRegion === 'owned' && rs && rs.ownerId === f.id) {
          healList(rs.garrison);
          notes.push(`healed ${rdef.name} garrison ${Math.round(pct * 100)}%`);
        } else {
          for (const r of Object.values(state.regions)) {
            if (r.ownerId === f.id) healList(r.garrison);
          }
          notes.push(`healed all garrisons ${Math.round(pct * 100)}%`);
        }
      }
      if (p.spawnUnits) {
        const target = rs && rs.ownerId === f.id ? rs : state.regions[FACTION_MAP[f.id].capitalId];
        if (target && target.ownerId === f.id) {
          let unitCardId = getBasicInfantryCardIdForEra(state.era);
          if (p.spawnUnits.useEraFactionUnit) {
            const factionUnits = getMilitaryRosterForEra(state.era, f.id).filter(
              (c) => c.factions && c.factions.includes(f.id) && c.unitStats?.shape !== 'siege'
            );
            if (factionUnits.length > 0) {
              unitCardId = factionUnits[Math.floor(Math.random() * factionUnits.length)].id;
            }
          }
          const unitName = CARD_MAP[unitCardId]?.name ?? 'Troops';
          for (let i = 0; i < p.spawnUnits.count; i++) {
            target.garrison.push(createUnitFromCard(unitCardId, f.id));
          }
          notes.push(`mustered ${p.spawnUnits.count} ${unitName} in ${REGION_MAP[target.id].name}`);
        }
      }
      if (p.bonusMilitaryDraws) {
        f.bonusMilitaryDraws = (f.bonusMilitaryDraws ?? 0) + p.bonusMilitaryDraws;
        notes.push(`+${p.bonusMilitaryDraws} Military draw${p.bonusMilitaryDraws > 1 ? 's' : ''} next turn`);
      }
      f.playedCardsThisTurn++;
      f.hand.splice(handIndex, 1);
      let drawnCount = 0;
      if (p.drawNow && f.deck.length > 0) {
        const pool = [...f.deck];
        for (let i = 0; i < p.drawNow && pool.length > 0; i++) {
          const idx = Math.floor(Math.random() * pool.length);
          const [picked] = pool.splice(idx, 1);
          f.hand.push(picked);
          drawnCount++;
        }
        if (drawnCount > 0) notes.push(`drew ${drawnCount} card${drawnCount > 1 ? 's' : ''}`);
      }
      msg = `${card.name}: ${notes.join(', ')}.`;
      state.log.unshift(msg);
      return { ok: true, message: msg, drawnCount };
    }
    f.playedCardsThisTurn++;
    f.hand.splice(handIndex, 1);
    state.log.unshift(msg);
    return { ok: true, message: msg };
  }

  if (card.category === 'character' || card.category === 'intrigue') {
    if (card.intriguePayload) {
      const p = card.intriguePayload;
      if (p.target === 'owned_region') {
        if (!rs || rs.ownerId !== f.id) {
          return { ok: false, message: `Select one of your owned regions to play ${card.name}.` };
        }
      } else if (p.target === 'foreign_region') {
        if (!rs || rs.ownerId === f.id) {
          return { ok: false, message: `Select a foreign or independent region to target with ${card.name}.` };
        }
      } else if (!rs) {
        return { ok: false, message: `Select a target region for ${card.name}.` };
      }

      payCost(f, card.cost);
      f.playedCardsThisTurn++;
      f.hand.splice(handIndex, 1);

      const succeeded = p.chance >= 100 || Math.random() * 100 <= p.chance;
      if (!succeeded) {
        const msg = `${card.name} failed in ${rdef.name}! Agents slipped away empty-handed.`;
        state.log.unshift(msg);
        return { ok: true, message: msg };
      }

      const ownerId = rs.ownerId;
      const ownerName = ownerId ? FACTION_MAP[ownerId]?.name ?? ownerId : 'Independent';
      const notes: string[] = [];

      if (p.kind === 'scout_network') {
        const turns = p.revealTurns ?? 4;
        const toReveal = [rs.id, ...rdef.neighbors];
        for (const revId of toReveal) {
          const revState = state.regions[revId];
          if (!revState) continue;
          f.discoveredRegions[revId] = true;
          revState.spiedByPlayerTurns = Math.max(revState.spiedByPlayerTurns, turns);
          if (revState.ownerId) f.discoveredFactions[revState.ownerId] = true;
        }
        notes.push(`revealed ${toReveal.length} regions around ${rdef.name} for ${turns} turns`);
      } else if (p.kind === 'incite_unrest') {
        const delta = p.poDelta ?? -20;
        rs.publicOrder = Math.max(0, Math.min(100, rs.publicOrder + delta));
        if (p.productionPenaltyTurns) {
          rs.productionPenaltyTurns = Math.max(rs.productionPenaltyTurns, p.productionPenaltyTurns);
        }
        notes.push(`${delta}% Public Order & disrupted output in ${rdef.name}`);
      } else if (p.kind === 'diplomatic_charm') {
        if (ownerId && state.factions[ownerId]?.alive && f.relations[ownerId]) {
          f.discoveredFactions[ownerId] = true;
          const rel = f.relations[ownerId];
          const otherRel = state.factions[ownerId].relations[f.id];
          const d = p.relationDelta ?? 25;
          rel.score = Math.min(100, rel.score + d);
          if (otherRel) otherRel.score = rel.score;
          if (rel.status === 'hostile' && rel.score >= -10) {
            setFactionRelation(state, f.id, ownerId, 'neutral', rel.score);
          } else if (rel.status === 'neutral' && rel.score >= 25) {
            setFactionRelation(state, f.id, ownerId, 'friendly', rel.score);
          }
          notes.push(`+${d} relations with ${ownerName}`);
        }
        if (p.reputationDelta) {
          f.reputation = Math.min(10, f.reputation + p.reputationDelta);
          notes.push(`+${p.reputationDelta} Reputation`);
        }
      } else if (p.kind === 'sabotage_garrison') {
        const dmgPct = p.damagePct ?? 0.25;
        let damaged = 0;
        for (const u of rs.garrison) {
          const dmg = Math.max(1, Math.round(u.stats.maxHp * dmgPct));
          u.hp = Math.max(1, u.hp - dmg);
          damaged++;
        }
        if (p.poDelta) {
          rs.publicOrder = Math.max(0, Math.min(100, rs.publicOrder + p.poDelta));
        }
        if (p.stealGold) {
          const targetFac = ownerId ? state.factions[ownerId] : null;
          const stolen = targetFac ? Math.min(p.stealGold, targetFac.gold) : Math.round(p.stealGold * 0.5);
          if (targetFac) targetFac.gold = Math.max(0, targetFac.gold - stolen);
          f.gold += Math.max(20, stolen);
          notes.push(`plundered +${Math.max(20, stolen)} Gold`);
        }
        notes.push(
          damaged > 0
            ? `sabotaged ${damaged} garrison unit(s) in ${rdef.name}`
            : `disrupted defenses in ${rdef.name}`
        );
      } else if (p.kind === 'siphon_treasury') {
        const targetFac = ownerId ? state.factions[ownerId] : null;
        const maxSteal = p.stealGold ?? 80;
        const stolen = targetFac ? Math.min(maxSteal, targetFac.gold) : Math.round(maxSteal * 0.6);
        if (targetFac) targetFac.gold = Math.max(0, targetFac.gold - stolen);
        const gained = Math.max(25, stolen);
        f.gold += gained;
        if (p.poDelta) {
          rs.publicOrder = Math.max(0, Math.min(100, rs.publicOrder + p.poDelta));
        }
        if (p.revealTurns) {
          f.discoveredRegions[rs.id] = true;
          if (ownerId) f.discoveredFactions[ownerId] = true;
          rs.spiedByPlayerTurns = Math.max(rs.spiedByPlayerTurns, p.revealTurns);
        }
        notes.push(`siphoned +${gained} Gold from ${ownerName} (${rdef.name})`);
      } else if (p.kind === 'counter_espionage') {
        if (p.poDelta) {
          rs.publicOrder = Math.max(0, Math.min(100, rs.publicOrder + p.poDelta));
        }
        rs.riotStallTurns = 0;
        rs.productionPenaltyTurns = 0;
        if (p.stealGold) {
          f.gold += p.stealGold;
          notes.push(`+${p.stealGold} Gold seized`);
        }
        if (p.reputationDelta) {
          f.reputation = Math.min(10, f.reputation + p.reputationDelta);
        }
        notes.push(`secured ${rdef.name} (+${p.poDelta ?? 15}% Public Order)`);
      } else if (p.kind === 'bribe_garrison') {
        const victimIdx = rs.garrison.findIndex((u) => !u.isGeneral);
        if (victimIdx >= 0) {
          const [deserted] = rs.garrison.splice(victimIdx, 1);
          notes.push(`bribed ${deserted.name} to desert from ${rdef.name}`);
        } else {
          notes.push(`sowed treason in ${rdef.name} (no non-general troops to bribe)`);
        }
        if (p.poDelta) {
          rs.publicOrder = Math.max(0, Math.min(100, rs.publicOrder + p.poDelta));
        }
        if (p.revealTurns) {
          f.discoveredRegions[rs.id] = true;
          if (ownerId) f.discoveredFactions[ownerId] = true;
          rs.spiedByPlayerTurns = Math.max(rs.spiedByPlayerTurns, p.revealTurns);
        }
      } else if (p.kind === 'sow_discord') {
        const delta = p.poDelta ?? -22;
        rs.publicOrder = Math.max(0, Math.min(100, rs.publicOrder + delta));
        if (p.stealGold) {
          const targetFac = ownerId ? state.factions[ownerId] : null;
          const stolen = targetFac ? Math.min(p.stealGold, targetFac.gold) : Math.round(p.stealGold * 0.5);
          if (targetFac) targetFac.gold = Math.max(0, targetFac.gold - stolen);
          f.gold += Math.max(20, stolen);
          notes.push(`siphoned +${Math.max(20, stolen)} Gold`);
        }
        if (p.revealTurns) {
          f.discoveredRegions[rs.id] = true;
          if (ownerId) f.discoveredFactions[ownerId] = true;
          rs.spiedByPlayerTurns = Math.max(rs.spiedByPlayerTurns, p.revealTurns);
        }
        if (ownerId && state.factions[ownerId]) {
          const targetFac = state.factions[ownerId];
          const thirdParty = Object.keys(targetFac.relations).find(
            (otherId) => otherId !== f.id && otherId !== 'papacy' && state.factions[otherId]?.alive
          );
          if (thirdParty && targetFac.relations[thirdParty]) {
            targetFac.relations[thirdParty].score = Math.max(-100, targetFac.relations[thirdParty].score - 20);
            if (state.factions[thirdParty].relations[ownerId]) {
              state.factions[thirdParty].relations[ownerId].score = targetFac.relations[thirdParty].score;
            }
            notes.push(`strained ${ownerName}–${FACTION_MAP[thirdParty]?.name ?? thirdParty} ties`);
          }
        }
        notes.push(`${delta}% PO in ${rdef.name}`);
      }

      const msg = `${card.name} succeeded: ${notes.join(', ')}.`;
      state.log.unshift(msg);
      return { ok: true, message: msg };
    }

    if (card.characterRole === 'general') {
      if (!rs || rs.ownerId !== f.id) {
        return { ok: false, message: 'Select an owned region to commission a General.' };
      }
      payCost(f, card.cost);
      const cmd = Math.min(5, Math.max(1, Math.floor(Math.random() * 4) + 2));
      const gen = createUnitFromCard(card.id, f.id, true, cmd);
      gen.name = `General (Cmd ${cmd})`;
      rs.garrison.push(gen);
      f.playedCardsThisTurn++;
      f.hand.splice(handIndex, 1);
      const msg = `Commissioned ${gen.name} in ${rdef.name} (10 turns).`;
      state.log.unshift(msg);
      return { ok: true, message: msg };
    }

    if (
      card.characterRole === 'governor' ||
      card.characterRole === 'merchant' ||
      card.characterRole === 'priest'
    ) {
      if (!rs || rs.ownerId !== f.id) {
        return { ok: false, message: `Select an owned region to assign ${card.name}.` };
      }
      payCost(f, card.cost);
      const token: CharacterToken = {
        uid: nextUid('ch'),
        cardId: card.id,
        name: card.name,
        role: card.characterRole,
        factionId: f.id,
        regionId: rs.id,
        power: card.characterPower ?? 15,
        taxMode: card.characterRole === 'governor' ? 'normal' : undefined,
      };
      rs.characters.push(token);
      if (card.characterRole === 'governor') {
        rs.publicOrder = Math.min(100, rs.publicOrder + 15);
      } else if (card.characterRole === 'priest') {
        rs.publicOrder = Math.min(100, rs.publicOrder + 10);
      }
      const priestNote =
        card.characterRole === 'priest' ? (onPriestAssignedReligion(state, f.id, card) ?? '') : '';
      f.playedCardsThisTurn++;
      f.hand.splice(handIndex, 1);
      const msg = `Assigned ${card.name} to ${rdef.name}.${priestNote}`;
      state.log.unshift(msg);
      return { ok: true, message: msg };
    }

    if (card.characterRole === 'spy') {
      if (!rs) return { ok: false, message: 'Select any target region to infiltrate.' };
      payCost(f, card.cost);
      const chance = card.characterPower ?? 65;
      const roll = Math.random() * 100;
      f.playedCardsThisTurn++;
      f.hand.splice(handIndex, 1);
      if (roll <= chance) {
        f.discoveredRegions[rs.id] = true;
        if (rs.ownerId) f.discoveredFactions[rs.ownerId] = true;
        rs.spiedByPlayerTurns = 4;
        const ownerName = rs.ownerId ? FACTION_MAP[rs.ownerId].name : 'Independent';
        const msg = `Spy infiltrated ${rdef.name}! Owner: ${ownerName}, Garrison: ${rs.garrison.length} units, Public Order: ${Math.round(rs.publicOrder)}%.`;
        state.log.unshift(msg);
        return { ok: true, message: msg };
      } else {
        const survived = Math.random() < 0.5;
        const msg = survived
          ? `Spy failed to infiltrate ${rdef.name}, but escaped safely!`
          : `Spy was captured and executed while infiltrating ${rdef.name}!`;
        state.log.unshift(msg);
        return { ok: true, message: msg };
      }
    }

    if (card.characterRole === 'princess') {
      const targetFid =
        targetFactionId ??
        Object.keys(f.discoveredFactions).find(
          (fid) => fid !== f.id && state.factions[fid]?.alive && f.relations[fid]?.status !== 'ally'
        );
      if (!targetFid || !state.factions[targetFid]?.alive) {
        return { ok: false, message: 'No eligible discovered faction for Royal Marriage.' };
      }
      payCost(f, card.cost);
      f.playedCardsThisTurn++;
      f.hand.splice(handIndex, 1);
      const chance = card.characterPower ?? 70;
      if (Math.random() * 100 <= chance) {
        setFactionRelation(state, f.id, targetFid, 'ally', 80);
        const cap = state.regions[FACTION_MAP[f.id].capitalId];
        if (cap && cap.ownerId === f.id) {
          const prince = createUnitFromCard('char_general', f.id, true, 4);
          prince.name = `Prince of ${FACTION_MAP[targetFid].name} (Cmd 4)`;
          cap.garrison.push(prince);
        }
        const msg = `Royal Marriage succeeded with ${FACTION_MAP[targetFid].name}! Alliance forged & Prince General joined your capital!`;
        state.log.unshift(msg);
        return { ok: true, message: msg };
      } else {
        const msg = `${FACTION_MAP[targetFid].name} politely declined the Royal Marriage proposal.`;
        state.log.unshift(msg);
        return { ok: true, message: msg };
      }
    }
  }

  return { ok: false, message: 'Could not play card.' };
}

export function setFactionRelation(
  state: CampaignState,
  fidA: string,
  fidB: string,
  status: DiplomaticRelation['status'],
  score?: number,
  skipPapalPenalty = false
): void {
  const a = state.factions[fidA]?.relations[fidB];
  const b = state.factions[fidB]?.relations[fidA];
  if (!a || !b) return;
  const prevStatus = a.status;
  if (a.status === 'ally' && status !== 'ally') {
    a.previousAlly = true;
    b.previousAlly = true;
  }
  if (a.status === 'war' && status !== 'war') {
    a.previousEnemy = true;
    b.previousEnemy = true;
  }
  a.status = status;
  b.status = status;
  if (score !== undefined) {
    a.score = score;
    b.score = score;
  }
  if (status === 'war') {
    a.tradeRights = false;
    b.tradeRights = false;
    a.militaryAccess = false;
    b.militaryAccess = false;
    if (prevStatus !== 'war' && !skipPapalPenalty) {
      onCatholicWarDeclared(state, fidA, fidB);
    }
  } else if (prevStatus === 'war') {
    onPeaceSigned(state, fidA, fidB);
  }
}

export function getPlayerUnitsInRegion(state: CampaignState, regionId: string): UnitInstance[] {
  const rs = state.regions[regionId];
  if (!rs) return [];
  if (rs.ownerId === state.playerFactionId) return rs.garrison;
  return rs.foreignArmies[state.playerFactionId] ?? [];
}

export function moveArmy(
  state: CampaignState,
  fromRegionId: string,
  toRegionId: string,
  unitUids: string[],
  intent: 'move' | 'attack'
): { ok: boolean; message: string; battleSetup?: BattleSetup } {
  const pid = state.playerFactionId;
  const f = state.factions[pid];
  if (f.actionsRemaining <= 0) {
    return { ok: false, message: 'No Actions remaining this turn.' };
  }
  const fromDef = REGION_MAP[fromRegionId];
  const toDef = REGION_MAP[toRegionId];
  if (!fromDef || !toDef || !fromDef.neighbors.includes(toRegionId)) {
    return { ok: false, message: 'Target region must be adjacent.' };
  }
  const fromState = state.regions[fromRegionId];
  const toState = state.regions[toRegionId];
  const sourceList = getPlayerUnitsInRegion(state, fromRegionId);
  const moving = sourceList.filter((u) => unitUids.includes(u.uid) && !u.hasFought);
  if (moving.length === 0) {
    return { ok: false, message: 'No eligible units selected (units that fought cannot move this turn).' };
  }

  // Remove moving units from source
  const remaining = sourceList.filter((u) => !moving.some((m) => m.uid === u.uid));
  if (fromState.ownerId === pid) {
    fromState.garrison = remaining;
  } else {
    fromState.foreignArmies[pid] = remaining;
  }

  f.actionsRemaining--;
  fromState.peacefulThisTurn = false;
  f.discoveredRegions[toRegionId] = true;
  if (toState.ownerId) f.discoveredFactions[toState.ownerId] = true;
  onArmyEnteredRegionReligion(state, pid, toRegionId, moving);

  // Moving into own region
  if (toState.ownerId === pid) {
    toState.garrison.push(...moving);
    recomputeFogOfWar(state);
    const msg = `Moved ${moving.length} unit(s) to ${toDef.name}.`;
    state.log.unshift(msg);
    return { ok: true, message: msg };
  }

  // Moving peacefully into foreign/uncaptured region
  const rel = toState.ownerId ? f.relations[toState.ownerId] : null;
  const forcedAttack = rel?.status === 'war';

  if (intent === 'move' && !forcedAttack) {
    if (!toState.foreignArmies[pid]) toState.foreignArmies[pid] = [];
    toState.foreignArmies[pid].push(...moving);
    recomputeFogOfWar(state);
    let reaction = `Army stationed in ${toDef.name}.`;
    if (toState.ownerId && rel) {
      if (rel.status === 'ally' || rel.status === 'friendly' || rel.militaryAccess) {
        reaction = `${FACTION_MAP[toState.ownerId].name} permits your army in ${toDef.name}.`;
      } else if (rel.status === 'neutral') {
        rel.score -= 12;
        if (rel.score < -15) rel.status = 'hostile';
        reaction = `${FACTION_MAP[toState.ownerId].name} feels threatened by your army in ${toDef.name} (relations worsened).`;
      } else if (rel.status === 'hostile') {
        rel.score -= 20;
        if (Math.random() < 0.45) {
          setFactionRelation(state, pid, toState.ownerId, 'war', -80);
          // Immediately trigger defensive battle!
          toState.foreignArmies[pid] = toState.foreignArmies[pid].filter(
            (u) => !moving.some((m) => m.uid === u.uid)
          );
          return {
            ok: true,
            message: `${FACTION_MAP[toState.ownerId].name} attacked your trespassing army in ${toDef.name}!`,
            battleSetup: {
              regionId: toRegionId,
              attackerFactionId: toState.ownerId,
              defenderFactionId: pid,
              attackerUnits: [...toState.garrison],
              defenderUnits: moving,
              hasCastle: false,
              sourceRegionId: fromRegionId,
              playerSide: 'defender',
            },
          };
        }
        reaction = `${FACTION_MAP[toState.ownerId].name} is outraged by your incursion into ${toDef.name}!`;
      }
    }
    state.log.unshift(reaction);
    return { ok: true, message: reaction };
  }

  // Attacking!
  if (toState.ownerId && rel && rel.status !== 'war') {
    if (rel.status === 'ally') {
      f.reputation = Math.max(-10, f.reputation - 3);
    } else {
      f.reputation = Math.max(-10, f.reputation - 1);
    }
    setFactionRelation(state, pid, toState.ownerId, 'war', -80);
  }

  // If no defenders, capture immediately!
  if (toState.garrison.length === 0) {
    captureRegion(state, toRegionId, pid, moving);
    const msg = `Captured undefended ${toDef.name}!`;
    state.log.unshift(msg);
    return { ok: true, message: msg };
  }

  return {
    ok: true,
    message: `Battle joined for ${toDef.name}!`,
    battleSetup: {
      regionId: toRegionId,
      attackerFactionId: pid,
      defenderFactionId: toState.ownerId,
      attackerUnits: moving,
      defenderUnits: [...toState.garrison],
      hasCastle: toState.buildings.some((b) => b.type === 'castle'),
      sourceRegionId: fromRegionId,
      playerSide: 'attacker',
    },
  };
}

export function embarkArmyToShip(
  state: CampaignState,
  regionId: string,
  unitUids: string[],
  shipUid: string
): { ok: boolean; message: string } {
  const pid = state.playerFactionId;
  const f = state.factions[pid];
  if (f.actionsRemaining <= 0) return { ok: false, message: 'No Actions remaining.' };
  const ship = state.ships.find((s) => s.uid === shipUid && s.factionId === pid);
  const rdef = REGION_MAP[regionId];
  if (!ship || !rdef || !rdef.seaZones.includes(ship.seaZoneId)) {
    return { ok: false, message: 'Ship must be in an adjacent sea zone.' };
  }
  const sourceList = getPlayerUnitsInRegion(state, regionId);
  const moving = sourceList.filter((u) => unitUids.includes(u.uid) && !u.hasFought);
  if (moving.length === 0) return { ok: false, message: 'Select units to embark.' };

  const remaining = sourceList.filter((u) => !moving.some((m) => m.uid === u.uid));
  const rs = state.regions[regionId];
  if (rs.ownerId === pid) rs.garrison = remaining;
  else rs.foreignArmies[pid] = remaining;

  ship.cargoUnits.push(...moving);
  f.actionsRemaining--;
  const msg = `Embarked ${moving.length} unit(s) onto ship in ${SEA_ZONE_MAP[ship.seaZoneId].name}.`;
  state.log.unshift(msg);
  return { ok: true, message: msg };
}

export function moveShip(
  state: CampaignState,
  shipUid: string,
  targetSeaZoneId: string
): { ok: boolean; message: string } {
  const pid = state.playerFactionId;
  const f = state.factions[pid];
  if (f.actionsRemaining <= 0) return { ok: false, message: 'No Actions remaining.' };
  const ship = state.ships.find((s) => s.uid === shipUid && s.factionId === pid);
  if (!ship) return { ok: false, message: 'Ship not found.' };
  if (ship.movedThisTurn) return { ok: false, message: 'Ships can only move 1 sea zone per turn.' };
  const curZone = SEA_ZONE_MAP[ship.seaZoneId];
  if (!curZone || !curZone.neighbors.includes(targetSeaZoneId)) {
    return { ok: false, message: 'Target sea zone must be adjacent.' };
  }
  ship.seaZoneId = targetSeaZoneId;
  ship.movedThisTurn = true;
  f.actionsRemaining--;
  const msg = `Sailed fleet to ${SEA_ZONE_MAP[targetSeaZoneId].name}.`;
  state.log.unshift(msg);
  return { ok: true, message: msg };
}

export function disembarkShipToRegion(
  state: CampaignState,
  shipUid: string,
  targetRegionId: string,
  intent: 'move' | 'attack' = 'attack'
): { ok: boolean; message: string; battleSetup?: BattleSetup } {
  const pid = state.playerFactionId;
  const f = state.factions[pid];
  if (f.actionsRemaining <= 0) return { ok: false, message: 'No Actions remaining.' };
  const ship = state.ships.find((s) => s.uid === shipUid && s.factionId === pid);
  if (!ship || ship.cargoUnits.length === 0) return { ok: false, message: 'Ship has no embarked units.' };
  const rdef = REGION_MAP[targetRegionId];
  if (!rdef || !rdef.seaZones.includes(ship.seaZoneId)) {
    return { ok: false, message: 'Target region must border the ship sea zone.' };
  }
  const units = [...ship.cargoUnits];
  ship.cargoUnits = [];
  f.actionsRemaining--;
  f.discoveredRegions[targetRegionId] = true;
  onArmyEnteredRegionReligion(state, pid, targetRegionId, units);

  const toState = state.regions[targetRegionId];
  if (toState.ownerId) {
    f.discoveredFactions[toState.ownerId] = true;
  }

  // Disembarking into own region
  if (toState.ownerId === pid) {
    toState.garrison.push(...units);
    recomputeFogOfWar(state);
    const msg = `Disembarked ${units.length} unit(s) into ${rdef.name}.`;
    state.log.unshift(msg);
    return { ok: true, message: msg };
  }

  // Peaceful disembarkation into foreign or uncaptured coastal region
  const rel = toState.ownerId ? f.relations[toState.ownerId] : null;
  const forcedAttack = rel?.status === 'war';

  if (intent === 'move' && !forcedAttack) {
    if (!toState.foreignArmies[pid]) toState.foreignArmies[pid] = [];
    toState.foreignArmies[pid].push(...units);
    recomputeFogOfWar(state);
    let reaction = `Disembarked ${units.length} unit(s) peacefully into ${rdef.name}.`;
    if (toState.ownerId && rel) {
      if (rel.status === 'ally' || rel.status === 'friendly' || rel.militaryAccess) {
        reaction = `${FACTION_MAP[toState.ownerId].name} permits your disembarked army in ${rdef.name}.`;
      } else if (rel.status === 'neutral') {
        rel.score -= 12;
        if (rel.score < -15) rel.status = 'hostile';
        reaction = `${FACTION_MAP[toState.ownerId].name} feels threatened by your landing in ${rdef.name} (relations worsened).`;
      } else if (rel.status === 'hostile') {
        rel.score -= 20;
        if (Math.random() < 0.45) {
          setFactionRelation(state, pid, toState.ownerId, 'war', -80);
          toState.foreignArmies[pid] = toState.foreignArmies[pid].filter(
            (u) => !units.some((m) => m.uid === u.uid)
          );
          return {
            ok: true,
            message: `${FACTION_MAP[toState.ownerId].name} attacked your disembarking army in ${rdef.name}!`,
            battleSetup: {
              regionId: targetRegionId,
              attackerFactionId: toState.ownerId,
              defenderFactionId: pid,
              attackerUnits: [...toState.garrison],
              defenderUnits: units,
              hasCastle: false,
              sourceRegionId: targetRegionId,
              fromShipUid: ship.uid,
              playerSide: 'defender',
            },
          };
        }
        reaction = `${FACTION_MAP[toState.ownerId].name} is outraged by your landing in ${rdef.name}!`;
      }
    }
    state.log.unshift(reaction);
    return { ok: true, message: reaction };
  }

  // Attacking!
  if (toState.ownerId && rel && rel.status !== 'war') {
    if (rel.status === 'ally') {
      f.reputation = Math.max(-10, f.reputation - 3);
    } else {
      f.reputation = Math.max(-10, f.reputation - 1);
    }
    setFactionRelation(state, pid, toState.ownerId, 'war', -80);
  }
  if (toState.garrison.length === 0) {
    captureRegion(state, targetRegionId, pid, units);
    const msg = `Amphibious landing captured ${rdef.name}!`;
    state.log.unshift(msg);
    return { ok: true, message: msg };
  }
  return {
    ok: true,
    message: `Amphibious assault on ${rdef.name}!`,
    battleSetup: {
      regionId: targetRegionId,
      attackerFactionId: pid,
      defenderFactionId: toState.ownerId,
      attackerUnits: units,
      defenderUnits: [...toState.garrison],
      hasCastle: toState.buildings.some((b) => b.type === 'castle'),
      sourceRegionId: targetRegionId,
      fromShipUid: ship.uid,
      playerSide: 'attacker',
    },
  };
}

export function captureRegion(
  state: CampaignState,
  regionId: string,
  newOwnerId: string,
  occupyingUnits: UnitInstance[]
): void {
  const rs = state.regions[regionId];
  const rdef = REGION_MAP[regionId];
  const oldOwnerId = rs.ownerId;
  const fDef = FACTION_MAP[newOwnerId];
  const fRuntime = state.factions[newOwnerId];

  // Gem reward for first-time conquest of a region
  if (!rs.everConqueredBy[newOwnerId] && fRuntime) {
    rs.everConqueredBy[newOwnerId] = true;
    const isCapital = oldOwnerId ? FACTION_MAP[oldOwnerId]?.capitalId === regionId : false;
    const gemGain = isCapital || rdef.sacred ? 2 : 1;
    fRuntime.gems += gemGain;
    if (newOwnerId === state.playerFactionId) {
      state.log.unshift(`Conquered ${rdef.name}! Earned +${gemGain} Gem${gemGain > 1 ? 's' : ''}.`);
    }
  }

  rs.ownerId = newOwnerId;
  rs.garrison = occupyingUnits.map((u) => ({ ...u, hasFought: true }));
  rs.peacefulThisTurn = false;
  // Remove old owner's governors/merchants
  rs.characters = rs.characters.filter((c) => c.factionId === newOwnerId);

  // Public Order conquest modifiers
  let poPenalty = 10; // same culture newly conquered
  if (rdef.subcontinent !== fDef.subcontinent) {
    poPenalty = 35;
  }
  if (rdef.religion !== fDef.religion) {
    poPenalty = Math.max(poPenalty, 50);
  }
  rs.publicOrder = Math.max(10, Math.min(85, 80 - poPenalty));

  // Check if old owner was eliminated
  if (oldOwnerId && state.factions[oldOwnerId]) {
    const stillHasRegion = Object.values(state.regions).some((r) => r.ownerId === oldOwnerId);
    if (!stillHasRegion) {
      state.factions[oldOwnerId].alive = false;
      state.log.unshift(`${FACTION_MAP[oldOwnerId].name} has been eliminated!`);
    }
  }

  onRegionCapturedReligion(state, regionId, newOwnerId);
  recomputeFogOfWar(state);
  checkVictory(state);
}

export function applyBattleResult(state: CampaignState, result: BattleResult): void {
  const rs = state.regions[result.regionId];
  const rdef = REGION_MAP[result.regionId];

  if (result.winner === 'attacker') {
    captureRegion(state, result.regionId, result.attackerFactionId, result.attackerSurvivors);
    state.log.unshift(
      `Victory at ${rdef.name}! ${FACTION_MAP[result.attackerFactionId].name} seized the region.`
    );
  } else {
    rs.garrison = result.defenderSurvivors.map((u) => ({ ...u, hasFought: true }));
    // Return surviving attackers to source region or ship
    if (result.fromShipUid) {
      const ship = state.ships.find((s) => s.uid === result.fromShipUid);
      if (ship) ship.cargoUnits.push(...result.attackerSurvivors.map((u) => ({ ...u, hasFought: true })));
    } else {
      const src = state.regions[result.sourceRegionId];
      if (src) {
        const survivors = result.attackerSurvivors.map((u) => ({ ...u, hasFought: true }));
        if (src.ownerId === result.attackerFactionId) src.garrison.push(...survivors);
        else {
          if (!src.foreignArmies[result.attackerFactionId]) src.foreignArmies[result.attackerFactionId] = [];
          src.foreignArmies[result.attackerFactionId].push(...survivors);
        }
      }
    }
    state.log.unshift(`Repulsed at ${rdef.name}! Surviving troops retreated.`);
  }
  checkVictory(state);
}

export const DIPLOMACY_ACTION_POINTS: Record<DiplomacyAction, number> = {
  trade: 4,
  map_info: 6,
  military_access: 7,
  alliance: 8,
  give_settlement: 10,
  vassal: 12,
  attack_faction: 12,
};

export const DIPLOMACY_ACTION_LABELS: Record<DiplomacyAction, string> = {
  trade: 'Trade Rights',
  map_info: 'Map Info',
  military_access: 'Army Access',
  alliance: 'Alliance',
  give_settlement: 'Give Settlement',
  vassal: 'Become Vassal',
  attack_faction: 'Attack Faction',
};

const RECIPROCAL_ACTIONS = new Set<DiplomacyAction>([
  'trade',
  'map_info',
  'military_access',
  'alliance',
]);

export function evaluateDiplomacyProposal(
  state: CampaignState,
  targetFactionId: string,
  actions: DiplomacyAction[],
  offerGold: number,
  demandGold: number,
  offerFood: number,
  demandFood: number,
  offerIron: number,
  demandIron: number,
  offerWood: number,
  demandWood: number,
  reciprocal: boolean
): { points: number; required: number; accepted: boolean; breakdown: string[] } {
  const pid = state.playerFactionId;
  const pf = state.factions[pid];
  const rel = pf.relations[targetFactionId];
  const breakdown: string[] = [];

  const uniqueActions = Array.from(new Set(actions));
  let required = 0;
  let reciprocalCredit = 0;

  for (const act of uniqueActions) {
    const cost = DIPLOMACY_ACTION_POINTS[act];
    required += cost;
    if (reciprocal && RECIPROCAL_ACTIONS.has(act)) {
      reciprocalCredit += cost;
    }
  }

  // If no diplomatic treaty actions are selected but player demands resources, require at least 1 pt
  const hasDemand = demandGold > 0 || demandFood > 0 || demandIron > 0 || demandWood > 0;
  if (uniqueActions.length === 0 && hasDemand) {
    required = 1;
  }

  let points = 0;

  if (reciprocalCredit > 0) {
    points += reciprocalCredit;
    breakdown.push(`Reciprocal mutual pacts: +${reciprocalCredit}`);
  }

  // Relation modifier
  if (rel) {
    if (rel.status === 'ally') {
      points += 2;
      breakdown.push('Current Ally: +2');
    } else if (rel.status === 'friendly') {
      points += 1;
      breakdown.push('Friendly Realm: +1');
    } else if (rel.status === 'war') {
      points -= 3;
      breakdown.push('Current Enemy: -3');
    } else if (rel.status === 'hostile') {
      points -= 2;
      breakdown.push('Hostile Rival: -2');
    } else if (rel.previousAlly) {
      points += 1;
      breakdown.push('Previous Ally: +1');
    } else if (rel.previousEnemy) {
      points -= 1;
      breakdown.push('Previous Enemy: -1');
    }
  }

  // Castille-Portugal historic bonus
  if (
    (pid === 'castille' && targetFactionId === 'portugal') ||
    (pid === 'portugal' && targetFactionId === 'castille')
  ) {
    points += 2;
    breakdown.push('Iberian Camaraderie: +2');
  }

  // Reputation
  if (pf.reputation !== 0) {
    const repPts = Math.round(pf.reputation / 2);
    points += repPts;
    breakdown.push(`Reputation: ${repPts >= 0 ? '+' : ''}${repPts}`);
  }

  // Merchant bonus (+1 diplomatic point)
  const hasMerchant = Object.values(state.regions).some((r) =>
    r.characters.some((c) => c.factionId === pid && c.role === 'merchant')
  );
  if (hasMerchant) {
    points += 1;
    breakdown.push('Master Merchant: +1');
  }

  // Papal Ranking diplomatic modifier between Catholic factions (when Religion Mode is ON)
  if (
    state.religionMode &&
    isCatholicFaction(pid) &&
    FACTION_MAP[targetFactionId]?.religion === 'catholic'
  ) {
    const tier = getPapalRankingTier(pf);
    if (tier.diploDelta !== 0) {
      points += tier.diploDelta;
      breakdown.push(`Papal Standing (${tier.label}): ${tier.diploDelta > 0 ? '+' : ''}${tier.diploDelta}`);
    }
  }

  // Gold & Food points (Gold / 25, Food / 35)
  const netGold = offerGold - demandGold;
  if (netGold !== 0) {
    const gPts = Math.trunc(netGold / 25);
    if (gPts !== 0) {
      points += gPts;
      breakdown.push(`Gold balance: ${gPts >= 0 ? '+' : ''}${gPts}`);
    }
  }
  const netFood = offerFood - demandFood;
  if (netFood !== 0) {
    const fPts = Math.trunc(netFood / 35);
    if (fPts !== 0) {
      points += fPts;
      breakdown.push(`Food balance: ${fPts >= 0 ? '+' : ''}${fPts}`);
    }
  }

  // Balanced trade valuation: 2 Gold = 1 Iron, 1 Gold = 1.25 Wood
  const extraGoldEquiv = (offerIron - demandIron) * 2 + (offerWood - demandWood) * 0.8;
  if (Math.abs(extraGoldEquiv) >= 10) {
    const tPts = Math.trunc(extraGoldEquiv / 10);
    if (tPts !== 0) {
      points += tPts;
      breakdown.push(`Iron/Wood balance: ${tPts >= 0 ? '+' : ''}${tPts}`);
    }
  }

  const hasAnyItem =
    uniqueActions.length > 0 ||
    offerGold > 0 ||
    demandGold > 0 ||
    offerFood > 0 ||
    demandFood > 0 ||
    offerIron > 0 ||
    demandIron > 0 ||
    offerWood > 0 ||
    demandWood > 0;

  return { points, required, accepted: hasAnyItem && points >= required, breakdown };
}

export function spendGemRoll(state: CampaignState): {
  ok: boolean;
  card?: CardDef;
  rarity?: CardRarity;
  message: string;
} {
  const f = state.factions[state.playerFactionId];
  if (f.gems < 1) return { ok: false, message: 'Need at least 1 Gem to roll.' };
  const pool = getRollPoolForEra(state.era, f.id);
  const targetRarity = rollCardRarity();
  const tierPool = pool.filter((c) => c.rarity === targetRarity);
  const effectivePool = tierPool.length > 0 ? tierPool : pool;
  const picked = effectivePool[Math.floor(Math.random() * effectivePool.length)];
  f.gems -= 1;
  f.deck.push(picked.id);
  const rarityLabel = picked.rarity.toUpperCase();
  const msg = `[${rarityLabel}] Gem Roll unlocked: ${picked.name} added to your deck!`;
  state.log.unshift(msg);
  return { ok: true, card: picked, rarity: picked.rarity, message: msg };
}

export function buyShopCard(state: CampaignState, shopIndex: number): { ok: boolean; message: string } {
  const f = state.factions[state.playerFactionId];
  const item = f.shopCards[shopIndex];
  if (!item || item.bought) return { ok: false, message: 'Card unavailable.' };
  if (f.gems < item.gemCost) return { ok: false, message: `Need ${item.gemCost} Gems.` };
  f.gems -= item.gemCost;
  item.bought = true;
  f.deck.push(item.cardId);
  const card = CARD_MAP[item.cardId];
  const msg = `Purchased ${card.name} for ${item.gemCost} Gems!`;
  state.log.unshift(msg);
  return { ok: true, message: msg };
}

export function endPlayerTurn(state: CampaignState, difficulty: Difficulty): EndOfTurnEvent {
  // 1. Collect income & pay military upkeep for all alive factions
  let playerFoodShortfall = false;
  let playerGoldShortfall = false;
  let playerUpkeepFood = 0;
  let playerUpkeepGold = 0;

  for (const f of Object.values(state.factions)) {
    if (!f.alive) continue;
    const inc = computeFactionIncome(state, f.id);
    const rawFood = f.food + inc.food - inc.upkeepFood;
    const rawGold = f.gold + inc.gold - inc.upkeepGold;
    if (f.id === state.playerFactionId) {
      playerUpkeepFood = inc.upkeepFood;
      playerUpkeepGold = inc.upkeepGold;
      playerFoodShortfall = rawFood < 0;
      playerGoldShortfall = rawGold < 0;
    }
    f.wood = Math.max(0, f.wood + inc.wood);
    f.iron = Math.max(0, f.iron + inc.iron);
    f.food = Math.max(0, rawFood);
    f.gold = Math.max(0, rawGold);
  }

  // Apply upkeep shortage consequences cleanly for the player if Food or Gold ran dry
  const hasShortfall = !state.isTutorial && (playerFoodShortfall || playerGoldShortfall);
  if (hasShortfall) {
    const pid = state.playerFactionId;
    for (const rs of Object.values(state.regions)) {
      if (rs.ownerId === pid) {
        rs.publicOrder = Math.max(0, rs.publicOrder - 4);
        for (const u of rs.garrison) {
          u.hp = Math.max(1, Math.round(u.hp * 0.9));
        }
      }
      const foreign = rs.foreignArmies[pid];
      if (foreign) {
        for (const u of foreign) {
          u.hp = Math.max(1, Math.round(u.hp * 0.9));
        }
      }
    }
    const lacking =
      playerFoodShortfall && playerGoldShortfall
        ? 'Food and Gold'
        : playerFoodShortfall
          ? 'Food'
          : 'Gold';
    state.log.unshift(
      `Upkeep Shortage! Treasury ran out of ${lacking} (Army Upkeep: ${playerUpkeepFood} Food, ${playerUpkeepGold} Gold). Troops suffered attrition and Public Order fell by -4%.`
    );
  }

  // 2. Discovered AI factions take priority-based turns (skipped in tutorial for predictable pacing)
  const player = state.factions[state.playerFactionId];
  if (!state.isTutorial) {
    const moveRange: Record<Difficulty, [number, number]> = {
      easy: [1, 2],
      medium: [1, 3],
      hard: [2, 4],
    };
    const [minM, maxM] = moveRange[difficulty];

    for (const f of Object.values(state.factions)) {
      if (!f.alive || f.id === state.playerFactionId) continue;
      if (player.discoveredFactions[f.id]) {
        const moves = minM + Math.floor(Math.random() * (maxM - minM + 1));
        runDiscoveredAITurn(state, f.id, moves, difficulty);
      }
    }

    // 3. Undiscovered AI factions: draw hidden World Action Cards
    runUndiscoveredWorldActions(state);
  }

  // 4. Advance year, era, refresh shop, reset unit flags & generals
  state.turn++;
  state.year++;
  const prevEra = state.era;
  const newEra = getEraForYear(state.year);
  if (newEra !== prevEra) {
    state.era = newEra;
    state.log.unshift(
      `A new age dawns: the ${newEra.toUpperCase()} ERA (${state.year} CE)! Military deck replaced with 6 ${newEra.toUpperCase()} Era units (unlock 3 more in the Gem Shop).`
    );
    syncEraRosters(state, newEra);
    if (newEra === 'mid' || newEra === 'late') {
      state.pendingEraTransition = {
        fromEra: prevEra,
        toEra: newEra,
        year: state.year,
      };
    }
  }

  // Refresh yearly shop
  player.shopCards = generateShop(state.era, player.id, player.deck);

  // Update regions: Public Order, timers, unit hasFought reset, general duration
  for (const rs of Object.values(state.regions)) {
    if (rs.ownerId) {
      const delta = getRegionPublicOrderDelta(state, rs.id);
      rs.publicOrder = Math.max(0, Math.min(100, rs.publicOrder + delta));
    }
    if (rs.riotStallTurns > 0) rs.riotStallTurns--;
    if (rs.productionPenaltyTurns > 0) rs.productionPenaltyTurns--;
    if (rs.spiedByPlayerTurns > 0) rs.spiedByPlayerTurns--;
    rs.peacefulThisTurn = true;

    rs.garrison = rs.garrison.filter((u) => {
      u.hasFought = false;
      if (u.turnsRemaining !== undefined) {
        u.turnsRemaining--;
        return u.turnsRemaining > 0;
      }
      return true;
    });
    for (const fid of Object.keys(rs.foreignArmies)) {
      rs.foreignArmies[fid] = rs.foreignArmies[fid].filter((u) => {
        u.hasFought = false;
        if (u.turnsRemaining !== undefined) {
          u.turnsRemaining--;
          return u.turnsRemaining > 0;
        }
        return true;
      });
    }
  }

  for (const s of state.ships) {
    s.movedThisTurn = false;
  }

  // Tick down active multi-turn historical modifiers (after applying this turn's income/PO)
  tickHistoricalModifiers(state);

  // 5. End-of-Turn Events (Historical Events replace random events on historical years)
  let event: EndOfTurnEvent;
  if (state.isTutorial) {
    player.food += 25;
    player.gold += 25;
    event = {
      id: 'tut_harvest',
      title: 'Royal Harvest Festival',
      tone: 'good',
      description:
        'Your provinces collected yearly Wood, Iron, Food, and Gold income, and your Actions & Hand have refreshed! A bountiful harvest also grants +25 Food and +25 Gold.',
    };
  } else {
    const religionEvent = processReligionTurn(state);
    const historicalEvent = triggerHistoricalEventForYear(state);
    event = historicalEvent ?? religionEvent ?? triggerEndOfTurnEvent(state);
    if (hasShortfall) {
      const lacking =
        playerFoodShortfall && playerGoldShortfall
          ? 'Food and Gold'
          : playerFoodShortfall
            ? 'Food'
            : 'Gold';
      const shortageNote = `Army Upkeep Shortage (${playerUpkeepFood} Food, ${playerUpkeepGold} Gold/yr): Your realm ran out of ${lacking}, causing -10% troop attrition and -4% Public Order across owned regions.`;
      if (event.id !== 'rebellion' && event.id !== 'riot' && !religionEvent && !historicalEvent) {
        event = {
          id: 'upkeep_shortage',
          title: 'Army Upkeep Shortage!',
          tone: 'bad',
          description: shortageNote,
        };
      } else {
        event = {
          ...event,
          description: `${event.description} Additionally, ${shortageNote}`,
        };
      }
    }
  }
  state.pendingEvent = event;

  // 6. Reset player actions & draw 5 new cards (plus any bonus military draws)
  player.actionsRemaining = player.maxActions;
  drawHandForFaction(state, player.id);
  recomputeFogOfWar(state);
  if (!state.isTutorial) {
    checkVictory(state);
  }

  return event;
}

function pickAIMilitaryCard(state: CampaignState, f: FactionRuntime, era: Era): CardDef {
  const affordable = f.deck
    .map((cid) => CARD_MAP[cid])
    .filter(
      (c): c is CardDef =>
        Boolean(c) &&
        c.category === 'military' &&
        c.era === era &&
        Boolean(c.unitStats) &&
        c.unitStats!.shape !== 'siege' &&
        canAfford(f, getEffectiveCardCost(state, f.id, c))
    );
  if (affordable.length === 0) return CARD_MAP[getBasicInfantryCardIdForEra(era)];
  // Prefer faction-unique troops from the current era
  const weighted = affordable.filter((c) => c.factions && c.factions.includes(f.id));
  const pool = weighted.length > 0 && Math.random() < 0.7 ? weighted : affordable;
  return pool[Math.floor(Math.random() * pool.length)];
}

function runDiscoveredAITurn(
  state: CampaignState,
  factionId: string,
  moves: number,
  difficulty: Difficulty
): void {
  const f = state.factions[factionId];
  const fDef = FACTION_MAP[factionId];
  const owned = REGIONS.filter((r) => state.regions[r.id].ownerId === factionId);
  if (owned.length === 0) {
    f.alive = false;
    return;
  }

  // The Papacy is defensive in Rome and does not aggressively expand
  if (factionId === 'papacy') {
    const rome = state.regions['rome'];
    if (rome && rome.ownerId === 'papacy' && rome.garrison.length < 4) {
      const recruitCard = pickAIMilitaryCard(state, f, state.era);
      const effCost = getEffectiveCardCost(state, f.id, recruitCard);
      if (canAfford(f, effCost)) {
        payCost(f, effCost);
        rome.garrison.push(createUnitFromCard(recruitCard.id, 'papacy'));
      }
    }
    return;
  }

  for (let m = 0; m < moves; m++) {
    // Priority 1: Recruit if treasury allows and garrisons are small
    const weakReg = owned.find((r) => state.regions[r.id].garrison.length < (difficulty === 'hard' ? 4 : 3));
    if (weakReg) {
      const recruitCard = pickAIMilitaryCard(state, f, state.era);
      const effCost = getEffectiveCardCost(state, f.id, recruitCard);
      if (canAfford(f, effCost)) {
        payCost(f, effCost);
        state.regions[weakReg.id].garrison.push(createUnitFromCard(recruitCard.id, factionId));
        continue;
      }
    }

    // Priority 2: Expand into independent or rival adjacent region if strong enough
    let expanded = false;
    for (const r of owned) {
      const rs = state.regions[r.id];
      if (rs.garrison.length < 3) continue;
      // Prefer targetRegions from faction goals
      const candidates = r.neighbors
        .filter((nid) => {
          const nOwner = state.regions[nid].ownerId;
          if (nOwner === factionId) return false;
          if (nOwner === 'papacy' && fDef.religion === 'catholic') return false;
          if (nOwner === state.playerFactionId) {
            return f.relations[state.playerFactionId]?.status === 'war';
          }
          return nOwner === null || fDef.rivalFactions.includes(nOwner);
        })
        .sort((a, b) => {
          const aTarget = fDef.targetRegions.includes(a) ? 1 : 0;
          const bTarget = fDef.targetRegions.includes(b) ? 1 : 0;
          return bTarget - aTarget;
        });

      if (candidates.length > 0) {
        const targetId = candidates[0];
        const targetState = state.regions[targetId];
        if (rs.garrison.length > targetState.garrison.length) {
          const attackers = rs.garrison.splice(0, rs.garrison.length - 1);
          if (
            targetState.ownerId === state.playerFactionId &&
            targetState.garrison.length > 0 &&
            !state.pendingDefensiveBattle
          ) {
            // Queue a 2D tactical defensive battle where the AI is the attacker and the player defends!
            state.pendingDefensiveBattle = {
              regionId: targetId,
              attackerFactionId: factionId,
              defenderFactionId: state.playerFactionId,
              attackerUnits: attackers,
              defenderUnits: [...targetState.garrison],
              hasCastle: targetState.buildings.some((b) => b.type === 'castle'),
              sourceRegionId: r.id,
              playerSide: 'defender',
            };
            state.log.unshift(`${FACTION_MAP[factionId].name} is attacking ${REGION_MAP[targetId].name}!`);
            expanded = true;
            break;
          }
          // Simple auto-resolve for AI vs AI / Independent (or undefended player region)
          if (attackers.length > 1 && Math.random() < 0.35) attackers.pop();
          captureRegion(state, targetId, factionId, attackers);
          expanded = true;
          break;
        }
      }
    }
    if (expanded) continue;

    // Priority 3: Build economic infrastructure (matches rebalanced Market Village cost)
    if (f.wood >= 85 && f.gold >= 90) {
      const target = owned[Math.floor(Math.random() * owned.length)];
      f.wood -= 85;
      f.gold -= 90;
      state.regions[target.id].buildings.push({
        uid: nextUid('b'),
        cardId: 'dev_village',
        name: 'Market Village',
        type: 'village',
      });
    }
  }
}

function runUndiscoveredWorldActions(state: CampaignState): void {
  const player = state.factions[state.playerFactionId];
  const undiscovered = Object.values(state.factions).filter(
    (f) => f.alive && f.id !== state.playerFactionId && f.id !== 'papacy' && !player.discoveredFactions[f.id]
  );
  if (undiscovered.length === 0) return;

  // Draw 2 hidden World Action Cards
  for (let i = 0; i < 2; i++) {
    const f = undiscovered[Math.floor(Math.random() * undiscovered.length)];
    const roll = Math.random();
    const owned = REGIONS.filter((r) => state.regions[r.id].ownerId === f.id);
    if (owned.length === 0) continue;

    if (roll < 0.35) {
      // Border Expansion
      for (const r of owned) {
        const emptyNeighbor = r.neighbors.find((nid) => state.regions[nid].ownerId === null);
        if (emptyNeighbor) {
          const unitCard = pickAIMilitaryCard(state, f, state.era);
          captureRegion(state, emptyNeighbor, f.id, [createUnitFromCard(unitCard.id, f.id)]);
          break;
        }
      }
    } else if (roll < 0.7) {
      // Military Recruitment
      const cap = state.regions[owned[0].id];
      if (cap.garrison.length < 5) {
        const unitCard = pickAIMilitaryCard(state, f, state.era);
        cap.garrison.push(createUnitFromCard(unitCard.id, f.id));
      }
    } else {
      // Economic Development
      f.gold += 35;
      f.food += 30;
    }
  }
}

function triggerEndOfTurnEvent(state: CampaignState): EndOfTurnEvent {
  const pid = state.playerFactionId;
  const pf = state.factions[pid];
  const owned = REGIONS.filter((r) => state.regions[r.id].ownerId === pid);

  // Check for Rebellion (<25% Public Order)
  for (const r of owned) {
    const rs = state.regions[r.id];
    if (rs.publicOrder < 25 && Math.random() < 0.45) {
      rs.ownerId = null;
      rs.publicOrder = 60;
      rs.garrison.forEach((u) => (u.factionId = 'independent'));
      const ev: EndOfTurnEvent = {
        id: 'rebellion',
        title: `Rebellion in ${r.name}!`,
        tone: 'disastrous',
        description: `Public order collapsed below 25%. ${r.name} and its garrison have declared independence!`,
        affectedRegionName: r.name,
      };
      state.log.unshift(ev.title);
      return ev;
    }
  }

  // Check for Riot (<45% Public Order)
  for (const r of owned) {
    const rs = state.regions[r.id];
    if (rs.publicOrder < 45 && Math.random() < 0.5) {
      rs.riotStallTurns = 2;
      rs.productionPenaltyTurns = 2;
      if (rs.garrison.length > 0) {
        rs.garrison[0].hp = Math.max(1, rs.garrison[0].hp - 3);
      }
      const ev: EndOfTurnEvent = {
        id: 'riot',
        title: `Riots Erupt in ${r.name}`,
        tone: 'bad',
        description: `Unrest stalls Public Order recovery for 2 turns, cuts production by 30%, and injures garrison troops.`,
        affectedRegionName: r.name,
      };
      state.log.unshift(ev.title);
      return ev;
    }
  }

  // General End-of-Turn Event deck
  const roll = Math.random();
  const sampleReg = owned.length > 0 ? owned[Math.floor(Math.random() * owned.length)] : null;

  if (roll < 0.28) {
    pf.gold += 45;
    return {
      id: 'bountiful_trade',
      title: 'Bountiful Trade Fair',
      tone: 'good',
      description: 'Merchants flock to your realm. Your treasury gains +45 Gold.',
    };
  } else if (roll < 0.50) {
    pf.food += 55;
    return {
      id: 'abundant_harvest',
      title: 'Abundant Harvest',
      tone: 'good',
      description: 'Warm rains bless the countryside. Your granaries gain +55 Food.',
    };
  } else if (roll < 0.70) {
    return {
      id: 'calm_year',
      title: 'Quiet Year Across Europe',
      tone: 'neutral',
      description: 'The seasons pass without calamity. Peasants tend their fields in peace.',
    };
  } else if (roll < 0.88) {
    pf.food = Math.max(0, pf.food - 35);
    return {
      id: 'poor_rainfall',
      title: 'Poor Rainfall',
      tone: 'bad',
      description: 'Dry winds wither crops across the realm. Treasury loses 35 Food.',
    };
  } else {
    if (sampleReg) {
      const rs = state.regions[sampleReg.id];
      rs.publicOrder = Math.max(0, rs.publicOrder - 12);
      rs.productionPenaltyTurns = 1;
    }
    return {
      id: 'deadly_storm',
      title: 'Deadly Storm',
      tone: 'disastrous',
      description: sampleReg
        ? `A fierce tempest batters ${sampleReg.name}: -12% Public Order and reduced output next year.`
        : 'A fierce tempest batters coastal shipping lanes.',
      affectedRegionName: sampleReg?.name,
    };
  }
}

export function evaluateObjective(
  state: CampaignState,
  factionId: string,
  obj: VictoryObjectiveDef
): { completed: boolean; progressText: string } {
  const f = state.factions[factionId];
  const ownedIds = REGIONS.filter((r) => state.regions[r.id].ownerId === factionId).map((r) => r.id);
  const ownedSet = new Set(ownedIds);

  let ok = true;
  const parts: string[] = [];

  if (obj.requiredRegions) {
    const have = obj.requiredRegions.filter((rid) => ownedSet.has(rid)).length;
    if (have < obj.requiredRegions.length) ok = false;
    parts.push(`Key regions: ${have}/${obj.requiredRegions.length}`);
  }
  if (obj.minTotalRegions) {
    if (ownedIds.length < obj.minTotalRegions) ok = false;
    parts.push(`Regions: ${ownedIds.length}/${obj.minTotalRegions}`);
  }
  if (obj.minGold) {
    if (f.gold < obj.minGold) ok = false;
    parts.push(`Gold: ${f.gold}/${obj.minGold}`);
  }
  if (obj.eliminateFaction) {
    const alive = state.factions[obj.eliminateFaction]?.alive ?? false;
    if (alive) ok = false;
    parts.push(`Eliminate ${FACTION_MAP[obj.eliminateFaction].name}: ${alive ? 'No' : 'Yes'}`);
  }
  if (obj.minSubcontinentRegions) {
    const count = ownedIds.filter((rid) =>
      obj.minSubcontinentRegions!.subcontinents.includes(REGION_MAP[rid].subcontinent)
    ).length;
    if (count < obj.minSubcontinentRegions.count) ok = false;
    parts.push(`Regional control: ${count}/${obj.minSubcontinentRegions.count}`);
  }
  if (obj.minExtraCoastalRegions) {
    const reqSet = new Set(obj.requiredRegions ?? []);
    const extraCoastal = ownedIds.filter(
      (rid) => !reqSet.has(rid) && REGION_MAP[rid].seaZones.length > 0
    ).length;
    if (extraCoastal < obj.minExtraCoastalRegions) ok = false;
    parts.push(`Extra coastal: ${extraCoastal}/${obj.minExtraCoastalRegions}`);
  }
  if (obj.extraRegionCountInSubcontinent) {
    const reqSet = new Set(obj.requiredRegions ?? []);
    const extra = ownedIds.filter(
      (rid) =>
        !reqSet.has(rid) &&
        obj.extraRegionCountInSubcontinent!.subcontinents.includes(REGION_MAP[rid].subcontinent)
    ).length;
    if (extra < obj.extraRegionCountInSubcontinent.extraCount) ok = false;
    parts.push(`Additional regions: ${extra}/${obj.extraRegionCountInSubcontinent.extraCount}`);
  }
  if (obj.minPublicOrderAll) {
    const minPo =
      ownedIds.length > 0
        ? Math.min(...ownedIds.map((rid) => state.regions[rid].publicOrder))
        : 0;
    if (minPo < obj.minPublicOrderAll) ok = false;
    parts.push(`Min Public Order: ${Math.round(minPo)}/${obj.minPublicOrderAll}%`);
  }
  if (obj.minPublicOrderSubcontinent) {
    const subOwned = ownedIds.filter(
      (rid) => REGION_MAP[rid].subcontinent === obj.minPublicOrderSubcontinent!.subcontinent
    );
    const minPo =
      subOwned.length > 0
        ? Math.min(...subOwned.map((rid) => state.regions[rid].publicOrder))
        : 0;
    if (subOwned.length === 0 || minPo < obj.minPublicOrderSubcontinent.minOrder) ok = false;
    parts.push(`Min Regional Order: ${Math.round(minPo)}/${obj.minPublicOrderSubcontinent.minOrder}%`);
  }

  return { completed: ok, progressText: parts.join(' • ') };
}

export function checkVictory(state: CampaignState): void {
  if (state.winnerFactionId) return;
  const pid = state.playerFactionId;
  const ownedCount = REGIONS.filter((r) => state.regions[r.id].ownerId === pid).length;
  if (ownedCount === 0) {
    state.winnerFactionId = 'defeat';
    state.victoryReason = 'All of your territories have fallen. Your dynasty has ended.';
    return;
  }

  // If the player already won and chose "Continue Campaign", don't re-trigger victory screen
  if (state.continuedAfterVictory) return;

  const conquestGoal = Math.ceil(REGIONS.length * 0.8);
  if (ownedCount >= conquestGoal) {
    state.winnerFactionId = pid;
    state.victoryReason = `Conquered ${ownedCount}/${REGIONS.length} regions (80%+ of Medieval Europe)!`;
    return;
  }

  if (state.victoryMode === 'objectives') {
    const fDef = FACTION_MAP[pid];
    if (fDef.objectives.length > 0 && fDef.objectives.every((obj) => evaluateObjective(state, pid, obj).completed)) {
      state.winnerFactionId = pid;
      state.victoryReason = `All ${fDef.objectives.length} Faction Victory Objectives Completed!`;
      return;
    }
  }
}

// ================= DEV MODE HELPERS =================

export function devTravelToTurn(state: CampaignState, targetTurn: number): string {
  const clamped = Math.max(1, Math.min(500, Math.floor(targetTurn)));
  state.turn = clamped;
  state.year = 1099 + clamped;
  if (state.triggeredHistoricalYears) {
    state.triggeredHistoricalYears = state.triggeredHistoricalYears.filter((y) => y < state.year);
  }
  const prevEra = state.era;
  const newEra = getEraForYear(state.year);
  state.era = newEra;
  syncEraRosters(state, newEra);
  const pf = state.factions[state.playerFactionId];
  if (pf) {
    pf.shopCards = generateShop(state.era, pf.id, pf.deck);
    pf.actionsRemaining = pf.maxActions;
    pf.playedCardsThisTurn = 0;
    if (newEra !== prevEra) {
      drawHandForFaction(state, pf.id);
    }
  }
  if (newEra !== prevEra && (newEra === 'mid' || newEra === 'late')) {
    state.pendingEraTransition = {
      fromEra: prevEra,
      toEra: newEra,
      year: state.year,
    };
  } else if (newEra === 'early') {
    state.pendingEraTransition = null;
  }
  const msg = `[DEV] Traveled to Turn ${state.turn} (${state.year} CE • ${newEra.toUpperCase()} Era).`;
  state.log.unshift(msg);
  return msg;
}

export function devSwitchFaction(state: CampaignState, factionId: string): string {
  const target = state.factions[factionId];
  const fDef = FACTION_MAP[factionId];
  if (!target || !fDef) return 'Invalid faction.';
  state.playerFactionId = factionId;
  target.alive = true;
  if (target.hand.length === 0) {
    drawHandForFaction(state, factionId);
  }
  const owned = REGIONS.find((r) => state.regions[r.id].ownerId === factionId);
  state.selectedRegionId = owned ? owned.id : fDef.capitalId;
  state.selectedUnitUids = [];
  state.selectedShipUid = null;
  recomputeFogOfWar(state);
  const msg = `[DEV] Switched control to ${fDef.name}.`;
  state.log.unshift(msg);
  return msg;
}

export function devToggleRevealMap(state: CampaignState): string {
  state.devRevealMap = !state.devRevealMap;
  if (!state.devRevealMap) {
    // Reset discoveredRegions for player and recompute normal Fog of War
    const pf = state.factions[state.playerFactionId];
    if (pf) {
      pf.discoveredRegions = {};
      pf.discoveredFactions = { [pf.id]: true };
    }
  }
  recomputeFogOfWar(state);
  const msg = state.devRevealMap
    ? '[DEV] Full Map Revealed (Fog of War disabled).'
    : '[DEV] Fog of War restored.';
  state.log.unshift(msg);
  return msg;
}

export function devGrantResources(
  state: CampaignState,
  opts: { gold?: number; wood?: number; iron?: number; food?: number; gems?: number }
): string {
  const pf = state.factions[state.playerFactionId];
  if (!pf) return 'No active faction.';
  pf.gold += opts.gold ?? 0;
  pf.wood += opts.wood ?? 0;
  pf.iron += opts.iron ?? 0;
  pf.food += opts.food ?? 0;
  pf.gems += opts.gems ?? 0;
  return '[DEV] Granted resources to treasury.';
}

export function devResetActions(state: CampaignState): string {
  const pf = state.factions[state.playerFactionId];
  if (!pf) return 'No active faction.';
  pf.actionsRemaining = Math.max(pf.maxActions, 5);
  pf.playedCardsThisTurn = 0;
  return '[DEV] Reset Actions (5) & Card Plays (0/3).';
}

export function devAddCard(state: CampaignState, cardId: string, toHand: boolean): string {
  const pf = state.factions[state.playerFactionId];
  const card = CARD_MAP[cardId];
  if (!pf || !card) return 'Invalid card.';
  if (toHand) {
    pf.hand.push(cardId);
    return `[DEV] Added ${card.name} to hand.`;
  } else {
    pf.deck.push(cardId);
    return `[DEV] Added ${card.name} to deck.`;
  }
}

