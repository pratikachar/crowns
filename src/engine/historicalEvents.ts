import {
  ActiveHistoricalModifier,
  CampaignState,
  EndOfTurnEvent,
  Era,
  RelationStatus,
  Subcontinent,
} from '../types';
import { FACTIONS, FACTION_MAP } from '../data/factions';
import { REGIONS, REGION_MAP } from '../data/mapData';
import { adjustPapalRanking, isCatholicFaction, launchCrusade } from './religion';
import { setFactionRelation } from './campaign';

const HANSEATIC_HUBS = ['hamburg', 'venice', 'genoa', 'novgorod', 'lisbon'] as const;
const MONGOL_REGIONS = ['kiev', 'smolensk', 'moscow', 'warsaw', 'hungary'] as const;
const GREAT_FAMINE_SUBCONTINENTS: Subcontinent[] = [
  'british_isles',
  'western_europe',
  'central_europe',
  'scandinavia',
];
const BLACK_DEATH_SUBCONTINENTS: Subcontinent[] = [
  'british_isles',
  'western_europe',
  'central_europe',
  'italian_peninsula',
  'eastern_europe',
  'balkans',
  'scandinavia',
  'iberia',
];

export const HISTORICAL_EVENT_YEARS: readonly number[] = [
  1122, 1147, 1154, 1170, 1187,
  1204, 1215, 1241, 1258, 1273,
  1315, 1337, 1347, 1378, 1386,
];

function ensureHistoricalArrays(state: CampaignState): void {
  if (!state.historicalModifiers) state.historicalModifiers = [];
  if (!state.triggeredHistoricalYears) state.triggeredHistoricalYears = [];
}

function addModifier(state: CampaignState, mod: ActiveHistoricalModifier): void {
  ensureHistoricalArrays(state);
  // Replace existing modifier with the same id if present
  state.historicalModifiers = state.historicalModifiers!.filter((m) => m.id !== mod.id);
  state.historicalModifiers!.push(mod);
}

function adjustDiplomaticScore(
  state: CampaignState,
  fidA: string,
  fidB: string,
  scoreDelta: number,
  allowPeaceOnBoost = false
): void {
  const fA = state.factions[fidA];
  const fB = state.factions[fidB];
  if (!fA?.alive || !fB?.alive) return;
  const relA = fA.relations[fidB];
  const relB = fB.relations[fidA];
  if (!relA || !relB) return;

  const newScore = Math.max(-100, Math.min(100, relA.score + scoreDelta));
  let newStatus: RelationStatus = relA.status;

  if (scoreDelta < 0) {
    if (relA.status !== 'war') {
      if (newScore <= -20) newStatus = 'hostile';
      else if (newScore < 20) newStatus = 'neutral';
      else if (relA.status === 'ally' && newScore < 55) newStatus = 'friendly';
    }
  } else if (scoreDelta > 0) {
    if (relA.status === 'war') {
      if (allowPeaceOnBoost) {
        newStatus = newScore >= 25 ? 'friendly' : 'neutral';
      }
    } else if (relA.status !== 'ally') {
      if (newScore >= 75) newStatus = 'ally';
      else if (newScore >= 20) newStatus = 'friendly';
      else if (newScore > -20) newStatus = 'neutral';
    }
  }

  setFactionRelation(state, fidA, fidB, newStatus, newScore, true);
}

/**
 * Queries whether an active historical modifier applies to a given region.
 */
function modifierMatchesRegion(mod: ActiveHistoricalModifier, regionId: string): boolean {
  const rdef = REGION_MAP[regionId];
  if (!rdef) return false;
  if (mod.regionIds && !mod.regionIds.includes(regionId)) return false;
  if (mod.subcontinents && !mod.subcontinents.includes(rdef.subcontinent)) return false;
  return true;
}

/**
 * Queries whether an active historical modifier applies to a given faction.
 */
function modifierMatchesFaction(mod: ActiveHistoricalModifier, factionId: string): boolean {
  const fdef = FACTION_MAP[factionId];
  if (!fdef) return false;
  if (mod.factionIds && !mod.factionIds.includes(factionId)) return false;
  if (mod.religions && !mod.religions.includes(fdef.religion)) return false;
  return true;
}

export function getRegionalHistoricalMultipliers(
  state: CampaignState,
  regionId: string,
  ownerId: string | null
): { goldProdMult: number; foodProdMult: number; publicOrderPerTurn: number } {
  const mods = state.historicalModifiers ?? [];
  let goldProdMult = 0;
  let foodProdMult = 0;
  let publicOrderPerTurn = 0;

  for (const mod of mods) {
    if (mod.turnsRemaining <= 0) continue;
    if ((mod.regionIds || mod.subcontinents) && !modifierMatchesRegion(mod, regionId)) continue;
    if ((mod.factionIds || mod.religions) && (!ownerId || !modifierMatchesFaction(mod, ownerId))) continue;
    if (mod.goldProdMult) goldProdMult += mod.goldProdMult;
    if (mod.foodProdMult) foodProdMult += mod.foodProdMult;
    if (mod.publicOrderPerTurn) publicOrderPerTurn += mod.publicOrderPerTurn;
  }

  return { goldProdMult, foodProdMult, publicOrderPerTurn };
}

export function getFactionHistoricalTaxMult(state: CampaignState, factionId: string): number {
  const mods = state.historicalModifiers ?? [];
  let mult = 0;
  for (const mod of mods) {
    if (mod.turnsRemaining <= 0 || !mod.goldTaxMult) continue;
    if (!modifierMatchesFaction(mod, factionId)) continue;
    mult += mod.goldTaxMult;
  }
  return mult;
}

export function getFactionHistoricalInfantryCostMult(state: CampaignState, factionId: string): number {
  const mods = state.historicalModifiers ?? [];
  let mult = 0;
  for (const mod of mods) {
    if (mod.turnsRemaining <= 0 || !mod.infantryCostMult) continue;
    if (!modifierMatchesFaction(mod, factionId)) continue;
    mult += mod.infantryCostMult;
  }
  return mult;
}

export function getFactionHistoricalMoraleBonus(state: CampaignState, factionId: string | null): number {
  if (!factionId) return 0;
  const mods = state.historicalModifiers ?? [];
  let bonus = 0;
  for (const mod of mods) {
    if (mod.turnsRemaining <= 0 || !mod.moraleBonus) continue;
    if (!modifierMatchesFaction(mod, factionId)) continue;
    bonus += mod.moraleBonus;
  }
  return bonus;
}

/**
 * Returns active modifiers relevant to display in the player's HUD.
 */
export function getVisibleActiveModifiers(state: CampaignState): ActiveHistoricalModifier[] {
  const mods = state.historicalModifiers ?? [];
  return mods.filter((m) => m.turnsRemaining > 0);
}

/**
 * Ticks down all active multi-turn historical modifiers by 1 turn, applies any
 * ongoing per-turn special effects (like Western Schism Papal fluctuations),
 * and removes expired modifiers.
 */
export function tickHistoricalModifiers(state: CampaignState): void {
  if (!state.historicalModifiers || state.historicalModifiers.length === 0) return;

  const remaining: ActiveHistoricalModifier[] = [];
  for (const mod of state.historicalModifiers) {
    // Apply ongoing Western Schism wild Papal Ranking fluctuations
    if (mod.papalSchismFluctuation && state.religionMode && state.religionState) {
      for (const f of FACTIONS) {
        if (!isCatholicFaction(f.id) || !state.factions[f.id]?.alive) continue;
        const swing = Math.floor(Math.random() * 21) - 10; // -10 to +10
        const fr = state.factions[f.id];
        if (swing !== 0 && fr) {
          // Avoid accidental excommunication from pure RNG fluctuation
          const safeSwing = (fr.papalRanking ?? 50) + swing <= 5 && swing < 0 ? 0 : swing;
          if (safeSwing !== 0) {
            adjustPapalRanking(state, f.id, safeSwing, 'Western Schism turmoil');
          }
        }
      }
    }

    mod.turnsRemaining--;
    if (mod.turnsRemaining > 0) {
      remaining.push(mod);
    } else {
      state.log.unshift(`Historical effect ended: ${mod.title}.`);
    }
  }
  state.historicalModifiers = remaining;
}

/**
 * Checks whether `state.year` corresponds to one of the 15 Historical Events.
 * If so, applies its effects to the campaign state and returns the Historical
 * EndOfTurnEvent (replacing the normal random event for that turn).
 */
export function triggerHistoricalEventForYear(state: CampaignState): EndOfTurnEvent | null {
  if (state.isTutorial) return null;
  ensureHistoricalArrays(state);

  const year = state.year;
  if (state.triggeredHistoricalYears!.includes(year)) return null;

  const makeEvent = (
    id: string,
    era: Era,
    title: string,
    tone: EndOfTurnEvent['tone'],
    description: string,
    effectsSummary: string[]
  ): EndOfTurnEvent => {
    state.triggeredHistoricalYears!.push(year);
    const ev: EndOfTurnEvent = {
      id,
      title,
      tone,
      description,
      isHistorical: true,
      historicalYear: year,
      historicalEra: era,
      effectsSummary,
    };
    state.log.unshift(`[HISTORICAL EVENT • ${year} CE] ${title}: ${effectsSummary.join(' | ')}`);
    return ev;
  };

  switch (year) {
    // ==================== EARLY ERA (1100–1199 CE) ====================
    case 1122: {
      // 1. Concordat of Worms
      for (const f of FACTIONS) {
        if (!isCatholicFaction(f.id) || !state.factions[f.id]?.alive) continue;
        if (state.religionMode && state.religionState) {
          adjustPapalRanking(state, f.id, 15, 'Concordat of Worms');
        }
        const cap = state.regions[f.capitalId];
        if (cap && cap.ownerId === f.id) {
          cap.publicOrder = Math.min(100, cap.publicOrder + 10);
        }
      }
      const effects = [
        state.religionMode
          ? 'Catholic factions gain +15 Papal Ranking'
          : 'Catholic factions gain spiritual prestige across Christendom',
        'Catholic capitals gain +10% Public Order',
      ];
      return makeEvent(
        'hist_1122_concordat_of_worms',
        'early',
        'Concordat of Worms',
        'good',
        'Emperor Henry V and Pope Callixtus II settle the decades-long Investiture Controversy, restoring harmony between crown and altar across Catholic Christendom.',
        effects
      );
    }

    case 1147: {
      // 2. The Second Crusade
      if (state.religionMode && state.religionState) {
        launchCrusade(state, ['antioch', 'edessa']);
        const targetId = state.religionState.activeCrusade?.targetRegionId ?? 'antioch';
        const targetName = REGION_MAP[targetId]?.name ?? 'Antioch';
        return makeEvent(
          'hist_1147_second_crusade',
          'early',
          'The Second Crusade',
          'neutral',
          `Following the fall of the County of Edessa, royal hosts from across Europe take the cross. A Crusade has been proclaimed toward ${targetName}!`,
          [
            `Crusade called for ${targetName} (15 turns)`,
            'Eligible Christian realms may join to muster food-only Crusader troops',
          ]
        );
      } else {
        addModifier(state, {
          id: 'mod_1147_second_crusade',
          eventId: 'hist_1147_second_crusade',
          title: 'Second Crusade Zeal',
          shortLabel: 'Crusade Zeal (+1 Morale)',
          description: 'Christian armies fight with +1 Morale in battle.',
          turnsRemaining: 3,
          tone: 'good',
          religions: ['catholic', 'orthodox'],
          moraleBonus: 1,
        });
        return makeEvent(
          'hist_1147_second_crusade',
          'early',
          'The Second Crusade',
          'good',
          'Calls to defend the eastern frontier rally knights and pilgrims across Christendom, filling Christian armies with fervent resolve.',
          ['Christian factions gain +1 Battle Morale for 3 turns']
        );
      }
    }

    case 1154: {
      // 3. Rise of the Angevin Empire
      adjustDiplomaticScore(state, 'england', 'france', -35);
      const eng = state.factions['england'];
      let goldGranted = 0;
      const ownedHubs: string[] = [];
      if (eng?.alive) {
        if (state.regions['normandy']?.ownerId === 'england') {
          eng.gold += 60;
          goldGranted += 60;
          ownedHubs.push('Normandy');
        }
        if (state.regions['wessex']?.ownerId === 'england') {
          eng.gold += 60;
          goldGranted += 60;
          ownedHubs.push('Wessex');
        }
      }
      const goldEffect =
        goldGranted > 0
          ? `England gains +${goldGranted} Gold from royal domains (${ownedHubs.join(' & ')})`
          : 'England gains +60 Gold per owned Angevin heartland (Normandy / Wessex)';
      return makeEvent(
        'hist_1154_angevin_empire',
        'early',
        'Rise of the Angevin Empire',
        'neutral',
        'Henry II ascends the English throne, uniting Wessex, Normandy, and vast French fiefs under one crown—alarming Paris and igniting a bitter dynastic rivalry.',
        ['England and France suffer a -35 diplomatic relations drop', goldEffect]
      );
    }

    case 1170: {
      // 4. The Hanseatic League Forms
      addModifier(state, {
        id: 'mod_1170_hanseatic_league',
        eventId: 'hist_1170_hanseatic_league',
        title: 'Hanseatic Trade Boom',
        shortLabel: 'Hanseatic League (+25% Gold)',
        description: 'Hamburg, Venice, Genoa, Novgorod, and Lisbon produce +25% Gold.',
        turnsRemaining: 5,
        tone: 'good',
        regionIds: [...HANSEATIC_HUBS],
        goldProdMult: 0.25,
      });
      return makeEvent(
        'hist_1170_hanseatic_league',
        'early',
        'The Hanseatic League Forms',
        'good',
        'Northern merchant guilds unite to protect maritime routes, sparking a wave of commercial prosperity across Europe’s premier coastal trading ports.',
        ['Hamburg, Venice, Genoa, Novgorod, and Lisbon gain +25% Gold production for 5 turns']
      );
    }

    case 1187: {
      // 5. Fall of Jerusalem
      for (const f of FACTIONS) {
        const fr = state.factions[f.id];
        if (!fr?.alive) continue;
        if (f.religion === 'sunni') {
          fr.gems += 1;
        }
      }
      addModifier(state, {
        id: 'mod_1187_fall_of_jerusalem',
        eventId: 'hist_1187_fall_of_jerusalem',
        title: 'Triumph of the Crescent',
        shortLabel: 'Jerusalem Morale (+2)',
        description: 'Sunni Islam armies fight with +2 Morale in battle.',
        turnsRemaining: 3,
        tone: 'good',
        religions: ['sunni'],
        moraleBonus: 2,
      });
      const jerusalemOwner = state.regions['jerusalem']?.ownerId;
      if (state.religionMode && state.religionState) {
        for (const f of FACTIONS) {
          if (!isCatholicFaction(f.id) || !state.factions[f.id]?.alive) continue;
          if (jerusalemOwner !== f.id) {
            adjustPapalRanking(state, f.id, -10, 'Fall of Jerusalem');
          }
        }
      }
      return makeEvent(
        'hist_1187_fall_of_jerusalem',
        'early',
        'Fall of Jerusalem',
        'bad',
        'After the decisive victory at Hattin, the Holy City falls to Sunni forces. Shockwaves ripple across Catholic courts while the Islamic world celebrates.',
        [
          'Sunni Islam factions gain +1 Gem and +2 Battle Morale for 3 turns',
          state.religionMode
            ? 'Catholic factions lose -10 Papal Ranking unless they hold Jerusalem'
            : 'Catholic realms mourn the loss of the Holy City',
        ]
      );
    }

    // ==================== MID ERA (1200–1299 CE) ====================
    case 1204: {
      // 6. The Fourth Crusade
      const byz = state.factions['byzantium'];
      if (byz?.alive) {
        byz.gold = Math.max(0, byz.gold - 50);
      }
      const constReg = state.regions['constantinople'];
      if (constReg) {
        constReg.publicOrder = Math.max(0, constReg.publicOrder - 15);
      }
      const ita = state.factions['italians'];
      if (ita?.alive) {
        ita.gold += 80;
      }
      return makeEvent(
        'hist_1204_fourth_crusade',
        'mid',
        'The Fourth Crusade',
        'bad',
        'Diverted by Venetian debts and imperial intrigue, Crusader hosts sack Constantinople—crippling Byzantium while enriching Italian maritime republics.',
        [
          'Byzantium loses -50 Gold',
          'Constantinople suffers -15% Public Order',
          'Italian States gain a +80 Gold trade windfall',
        ]
      );
    }

    case 1215: {
      // 7. Signing of Magna Carta
      for (const r of REGIONS) {
        const rs = state.regions[r.id];
        if (rs.ownerId === 'england') {
          rs.publicOrder = Math.min(100, rs.publicOrder + 15);
        }
      }
      addModifier(state, {
        id: 'mod_1215_magna_carta',
        eventId: 'hist_1215_magna_carta',
        title: 'Magna Carta Tax Limits',
        shortLabel: 'Magna Carta (-10% Gold)',
        description: 'England collects -10% Gold tax income while baronial liberties take effect.',
        turnsRemaining: 5,
        tone: 'neutral',
        factionIds: ['england'],
        goldTaxMult: -0.1,
      });
      return makeEvent(
        'hist_1215_magna_carta',
        'mid',
        'Signing of Magna Carta',
        'neutral',
        'At Runnymede, King John seals the Great Charter, curbing arbitrary royal taxation in exchange for peace with the English barons.',
        [
          'England gains +15% Public Order across all owned regions',
          'England suffers -10% Gold tax income for 5 turns',
        ]
      );
    }

    case 1241: {
      // 8. Mongol Invasions of Europe
      const hitFactions = new Set<string>();
      for (const rid of MONGOL_REGIONS) {
        const rs = state.regions[rid];
        if (!rs) continue;
        rs.publicOrder = Math.max(0, rs.publicOrder - 15);
        if (rs.ownerId) hitFactions.add(rs.ownerId);
      }
      for (const fid of hitFactions) {
        const fr = state.factions[fid];
        if (!fr?.alive) continue;
        fr.food = Math.max(0, fr.food - 30);
        fr.gold = Math.max(0, fr.gold - 30);
      }
      return makeEvent(
        'hist_1241_mongol_invasions',
        'mid',
        'Mongol Invasions of Europe',
        'disastrous',
        'Swift Mongol tumens thunder across the steppes, devastating the Rus principalities, Poland, and the plains of Hungary in a storm of fire and arrows.',
        [
          'Kiev, Smolensk, Moscow, Warsaw, and Hungary suffer -15% Public Order',
          'Factions holding those regions lose -30 Food and -30 Gold',
        ]
      );
    }

    case 1258: {
      // 9. Fall of Baghdad
      for (const r of REGIONS) {
        const rs = state.regions[r.id];
        if (rs.ownerId && FACTION_MAP[rs.ownerId]?.religion === 'sunni') {
          rs.publicOrder = Math.max(0, rs.publicOrder - 10);
        }
      }
      const egypt = state.factions['egypt'];
      if (egypt?.alive) {
        egypt.gems += 1;
      }
      return makeEvent(
        'hist_1258_fall_of_baghdad',
        'mid',
        'Fall of Baghdad',
        'bad',
        'The Abbasid seat of Baghdad falls to Mongol siege engines. As shock grips Sunni lands, Cairo rises as the preeminent center of Islamic scholarship and power.',
        [
          'Sunni Islam factions suffer a temporary -10% Public Order dip across their regions',
          'Egyptian Caliphate gains +1 Gem as the new center of Islamic power',
        ]
      );
    }

    case 1273: {
      // 10. Rise of the Habsburgs
      for (const r of REGIONS) {
        const rs = state.regions[r.id];
        if (rs.ownerId === 'hre') {
          rs.publicOrder = Math.min(100, rs.publicOrder + 15);
        }
      }
      addModifier(state, {
        id: 'mod_1273_habsburgs',
        eventId: 'hist_1273_habsburgs',
        title: 'Habsburg Imperial Reforms',
        shortLabel: 'Habsburgs (-20% Infantry)',
        description: 'Holy Roman Empire infantry recruitment costs -20% less.',
        turnsRemaining: 5,
        tone: 'good',
        factionIds: ['hre'],
        infantryCostMult: -0.2,
      });
      return makeEvent(
        'hist_1273_habsburgs',
        'mid',
        'Rise of the Habsburgs',
        'good',
        'Rudolf of Habsburg is elected King of the Romans, ending the Great Interregnum and restoring order and military vigor to the Holy Roman Empire.',
        [
          'Holy Roman Empire gains +15% Public Order across all owned regions',
          'Holy Roman Empire infantry recruitment costs -20% for 5 turns',
        ]
      );
    }

    // ==================== LATE ERA (1300+ CE) ====================
    case 1315: {
      // 11. The Great Famine
      addModifier(state, {
        id: 'mod_1315_great_famine',
        eventId: 'hist_1315_great_famine',
        title: 'The Great Famine',
        shortLabel: 'Great Famine (-30% Food)',
        description: 'British Isles, Western Europe, Central Europe, and Scandinavia suffer -30% Food production and -10% Public Order per turn.',
        turnsRemaining: 3,
        tone: 'disastrous',
        subcontinents: [...GREAT_FAMINE_SUBCONTINENTS],
        foodProdMult: -0.3,
        publicOrderPerTurn: -10,
      });
      return makeEvent(
        'hist_1315_great_famine',
        'late',
        'The Great Famine',
        'disastrous',
        'Relentless rains rot harvests from the British Isles to Scandinavia. Granaries empty and hungry towns grow restive across Northern and Western Europe.',
        [
          'British Isles, Western Europe, Central Europe, and Scandinavia suffer -30% Food production for 3 turns',
          'Affected regions suffer -10% Public Order per turn for 3 turns',
        ]
      );
    }

    case 1337: {
      // 12. The Hundred Years' War
      const eng = state.factions['england'];
      const fra = state.factions['france'];
      let warDeclared = false;
      if (eng?.alive && fra?.alive) {
        const rel = eng.relations['france'];
        if (rel && rel.status !== 'ally' && rel.status !== 'war') {
          setFactionRelation(state, 'england', 'france', 'war', -85, true);
          warDeclared = true;
        }
      }
      if (eng?.alive) {
        eng.bonusMilitaryDraws = (eng.bonusMilitaryDraws ?? 0) + 1;
      }
      if (fra?.alive) {
        fra.bonusMilitaryDraws = (fra.bonusMilitaryDraws ?? 0) + 1;
      }
      return makeEvent(
        'hist_1337_hundred_years_war',
        'late',
        "The Hundred Years' War",
        'bad',
        'King Edward III presses his claim to the French crown, plunging England and France into a generational struggle for supremacy across Western Europe.',
        [
          warDeclared
            ? 'England and France automatically enter War!'
            : 'England and France mobilize for generational conflict (existing alliance respected)',
          'Both England and France gain +1 free military card draw next turn',
        ]
      );
    }

    case 1347: {
      // 13. The Black Death
      addModifier(state, {
        id: 'mod_1347_black_death',
        eventId: 'hist_1347_black_death',
        title: 'The Black Death',
        shortLabel: 'Black Death (-25% Food/Gold)',
        description: 'European regions suffer -25% Food & Gold production and -15% Public Order per turn.',
        turnsRemaining: 4,
        tone: 'disastrous',
        subcontinents: [...BLACK_DEATH_SUBCONTINENTS],
        foodProdMult: -0.25,
        goldProdMult: -0.25,
        publicOrderPerTurn: -15,
      });
      return makeEvent(
        'hist_1347_black_death',
        'late',
        'The Black Death',
        'disastrous',
        'Plague ships dock in Mediterranean ports, unleashing pestilence across the continent. Trade stalls, fields lie fallow, and terror grips every European city.',
        [
          'European regions suffer -25% Food and -25% Gold production for 4 turns',
          'Affected regions suffer -15% Public Order per turn for 4 turns',
        ]
      );
    }

    case 1378: {
      // 14. The Western Schism
      if (state.religionMode && state.religionState) {
        for (const f of FACTIONS) {
          if (!isCatholicFaction(f.id) || !state.factions[f.id]?.alive) continue;
          const wildSwing = Math.floor(Math.random() * 21) - 10; // -10 to +10
          const totalDelta = -10 + wildSwing;
          const cur = state.factions[f.id].papalRanking ?? 50;
          const clampedDelta = cur + totalDelta <= 5 && totalDelta < 0 ? Math.min(-10, 5 - cur) : totalDelta;
          adjustPapalRanking(state, f.id, clampedDelta, 'The Western Schism');
        }
        addModifier(state, {
          id: 'mod_1378_western_schism',
          eventId: 'hist_1378_western_schism',
          title: 'The Western Schism',
          shortLabel: 'Western Schism (Papal Chaos)',
          description: 'Rival Popes in Rome and Avignon cause wild Papal Ranking fluctuations each turn.',
          turnsRemaining: 3,
          tone: 'bad',
          religions: ['catholic'],
          papalSchismFluctuation: true,
        });
        return makeEvent(
          'hist_1378_western_schism',
          'late',
          'The Western Schism',
          'bad',
          'Rival conclaves elect competing Popes in Rome and Avignon, splitting Catholic loyalties and throwing ecclesiastical authority into chaos.',
          [
            'Catholic factions lose -10 Papal Ranking immediately',
            'Papal Ranking fluctuates wildly across Catholic realms for 3 turns',
          ]
        );
      } else {
        return makeEvent(
          'hist_1378_western_schism',
          'late',
          'The Western Schism',
          'neutral',
          'Rival Popes in Rome and Avignon divide the Western Church in a bitter dispute over spiritual legitimacy.',
          ['Religion Mode is inactive — no Papal Ranking penalties applied']
        );
      }
    }

    case 1386: {
      // 15. Union of Krewo
      adjustDiplomaticScore(state, 'poland', 'kievan_rus', 50, true);
      const easternNeighbors = ['hungary', 'byzantium'];
      for (const nb of easternNeighbors) {
        adjustDiplomaticScore(state, 'poland', nb, 30, true);
        adjustDiplomaticScore(state, 'kievan_rus', nb, 30, true);
      }
      return makeEvent(
        'hist_1386_union_of_krewo',
        'late',
        'Union of Krewo',
        'good',
        'A landmark dynastic union binds Poland with its eastern neighbors, forging a powerful diplomatic bloc across Eastern Europe.',
        [
          'Poland and Kievan Rus gain a major diplomatic relations boost (+50)',
          'Eastern neighbors (Hungary & Byzantium) gain +30 relations with Poland and Kievan Rus',
        ]
      );
    }

    default:
      return null;
  }
}
