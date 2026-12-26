import { CardDef, CardRarity, Era, ResourceCost, SpeedClass, UnitShape, UnitSymbol } from '../types';

export function getGemCostForRarity(rarity: CardRarity): number {
  switch (rarity) {
    case 'epic':
      return 3;
    case 'rare':
      return 2;
    default:
      return 1;
  }
}

export type UnitCulture = 'western' | 'northern' | 'eastern' | 'islamic';

export function getFactionUnitCulture(factionId?: string | null): UnitCulture {
  switch (factionId) {
    case 'almoravid':
    case 'egypt':
    case 'seljuk':
      return 'islamic';
    case 'byzantium':
    case 'kievan_rus':
      return 'eastern';
    case 'hre':
    case 'denmark':
    case 'poland':
    case 'hungary':
    case 'scotland':
      return 'northern';
    default:
      return 'western';
  }
}

export function getUnitIconPath(symbol: UnitSymbol, factionId?: string | null): string {
  if (symbol === 'siege') return 'assets/units/siege.png';
  const culture = getFactionUnitCulture(factionId);
  const prefix = culture === 'western' ? 'assets/units' : `assets/units/${culture}`;
  switch (symbol) {
    case 'spear':
      return `${prefix}/spearman.png`;
    case 'sword':
      return `${prefix}/swordsman.png`;
    case 'bow':
      return `${prefix}/archer.png`;
    case 'horse_archer':
      return `${prefix}/horse_archer.png`;
    case 'horse':
      return `${prefix}/cavalry.png`;
    case 'general':
      return `${prefix}/general.png`;
  }
}

interface UnitSpec {
  id: string;
  name: string;
  rarity: CardRarity;
  era: Era;
  faction?: string;
  cost: ResourceCost;
  desc: string;
  atk: [number, number];
  melee?: [number, number];
  def: number;
  hp: number;
  mor: number;
  shape: UnitShape;
  sym: UnitSymbol;
  spd: SpeedClass;
  range?: number;
  chg?: number;
  traits?: ('spearman' | 'gunpowder' | 'castle_breacher')[];
  up: [number, number];
}

function u(s: UnitSpec): CardDef {
  return {
    id: s.id,
    name: s.name,
    category: 'military',
    rarity: s.rarity,
    era: s.era,
    factions: s.faction ? [s.faction] : undefined,
    cost: s.cost,
    description: s.desc,
    unitStats: {
      atkMin: s.atk[0],
      atkMax: s.atk[1],
      meleeAtkMin: s.melee?.[0],
      meleeAtkMax: s.melee?.[1],
      def: s.def,
      maxHp: s.hp,
      morale: s.mor,
      shape: s.shape,
      symbol: s.sym,
      speedClass: s.spd,
      range: s.range,
      chargeBonus: s.chg,
      traits: s.traits,
      upkeepFood: s.up[0],
      upkeepGold: s.up[1],
    },
  };
}

// =========================================================================
// GENERIC MILITARY UNITS (EXACTLY 4 PER ERA, SHARED BY ALL 16 FACTIONS)
// =========================================================================
const GENERIC_MILITARY_CARDS: CardDef[] = [
  // --- Early Era Generic (1100–1199 CE): 4 Units ---
  u({
    id: 'feudal_levies', name: 'Feudal Levies', rarity: 'common', era: 'early',
    cost: { food: 75, gold: 45, wood: 20 },
    desc: 'Basic feudal infantry recruited from the shires. Reliable frontline troops.',
    atk: [2, 3], def: 1, hp: 28, mor: 10, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [6, 0],
  }),
  u({
    id: 'spear_militia', name: 'Spear Militia', rarity: 'common', era: 'early',
    cost: { food: 70, gold: 40, wood: 40 },
    desc: 'Spearmen: -30% damage taken from cavalry, +30% damage dealt to cavalry.',
    atk: [2, 4], def: 2, hp: 32, mor: 12, shape: 'infantry', sym: 'spear', spd: 'medium_infantry', traits: ['spearman'], up: [7, 0],
  }),
  u({
    id: 'peasant_bowmen', name: 'Peasant Bowmen', rarity: 'common', era: 'early',
    cost: { food: 60, gold: 45, wood: 45 },
    desc: 'Ranged archers that fire from afar and kite approaching melee foes.',
    atk: [2, 4], melee: [1, 2], def: 1, hp: 22, mor: 10, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 170, up: [6, 0],
  }),
  u({
    id: 'battering_ram', name: 'Battering Ram', rarity: 'rare', era: 'early',
    cost: { wood: 80, iron: 40, gold: 70 },
    desc: 'Siege engine with huge HP. Breaches castle wall sectors during sieges.',
    atk: [7, 12], def: 4, hp: 85, mor: 18, shape: 'siege', sym: 'siege', spd: 'siege', traits: ['castle_breacher'], up: [4, 5],
  }),

  // --- Mid Era Generic (1200–1299 CE): 4 Units ---
  u({
    id: 'men_at_arms', name: 'Men-at-Arms', rarity: 'common', era: 'mid',
    cost: { food: 80, gold: 75, iron: 40 },
    desc: 'Armored professional foot soldiers with strong defense and steady morale.',
    atk: [4, 7], def: 3, hp: 40, mor: 14, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [8, 0],
  }),
  u({
    id: 'pike_phalanx', name: 'Pike Militia', rarity: 'common', era: 'mid',
    cost: { food: 80, gold: 70, wood: 45, iron: 30 },
    desc: 'Disciplined mid-era spearmen wall. -30% damage from & +30% vs cavalry.',
    atk: [4, 6], def: 3, hp: 40, mor: 15, shape: 'infantry', sym: 'spear', spd: 'medium_infantry', traits: ['spearman'], up: [8, 0],
  }),
  u({
    id: 'crossbow_militia', name: 'Crossbow Militia', rarity: 'common', era: 'mid',
    cost: { food: 70, gold: 70, wood: 40, iron: 20 },
    desc: 'Dependable mid-era crossbowmen delivering accurate armor-piercing bolts.',
    atk: [4, 6], melee: [1, 3], def: 2, hp: 28, mor: 12, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 190, up: [6, 0],
  }),
  u({
    id: 'trebuchet', name: 'Trebuchet', rarity: 'epic', era: 'mid',
    cost: { wood: 110, iron: 50, gold: 105 },
    desc: 'Heavy counterweight siege engine that pulverizes castle walls from afar.',
    atk: [11, 17], def: 3, hp: 95, mor: 18, shape: 'siege', sym: 'siege', spd: 'siege', range: 240, traits: ['castle_breacher'], up: [4, 8],
  }),

  // --- Late Era Generic (1300+ CE): 4 Units ---
  u({
    id: 'veteran_sergeants', name: 'Veteran Billmen', rarity: 'common', era: 'late',
    cost: { food: 90, gold: 80, iron: 45 },
    desc: 'Battle-hardened late medieval infantry equipped in brigandine and steel.',
    atk: [5, 8], def: 3, hp: 44, mor: 16, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [8, 0],
  }),
  u({
    id: 'plated_halberdiers', name: 'Professional Pikemen', rarity: 'rare', era: 'late',
    cost: { food: 100, gold: 105, iron: 60 },
    desc: 'Late-era anti-cavalry & heavy melee infantry armed with steel halberds and pikes.',
    atk: [6, 9], def: 4, hp: 48, mor: 18, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [9, 8],
  }),
  u({
    id: 'generic_arquebusiers', name: 'Arquebusier Levies', rarity: 'common', era: 'late',
    cost: { food: 75, gold: 100, iron: 45 },
    desc: 'Late-era gunpowder levies firing armor-piercing matchlock volleys.',
    atk: [6, 9], melee: [2, 3], def: 2, hp: 32, mor: 15, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 190, traits: ['gunpowder'], up: [7, 7],
  }),
  u({
    id: 'bombard_cannon', name: 'Siege Bombard', rarity: 'epic', era: 'late',
    cost: { wood: 80, iron: 100, gold: 140 },
    desc: 'Early gunpowder artillery that shatters stone walls and terrifies defenders.',
    atk: [14, 21], def: 3, hp: 90, mor: 19, shape: 'siege', sym: 'siege', spd: 'siege', range: 260, traits: ['gunpowder', 'castle_breacher'], up: [4, 12],
  }),
];

// =========================================================================
// FACTION-SPECIFIC MILITARY UNITS (5 PER ERA × 3 ERAS = 15 PER FACTION)
// =========================================================================
const FACTION_MILITARY_CARDS: CardDef[] = [
  // -------------------------------------------------------------------------
  // 1. ENGLAND — Exceptional archers, dependable infantry, strong early cav, poor late cav variety
  // -------------------------------------------------------------------------
  // Early (5)
  u({
    id: 'welsh_archers', name: 'Welsh Longbow Levies', rarity: 'common', era: 'early', faction: 'england',
    cost: { food: 60, gold: 50, wood: 45 },
    desc: 'Early English yew-bow archers with longer range and sharper volleys than peasant levies.',
    atk: [3, 5], melee: [1, 2], def: 1, hp: 24, mor: 12, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 195, up: [6, 0],
  }),
  u({
    id: 'fyrd_shieldwall', name: 'Fyrd Shieldwall', rarity: 'common', era: 'early', faction: 'england',
    cost: { food: 70, gold: 45, wood: 30 },
    desc: 'Dependable English shieldwall spearmen holding firm against enemy charges.',
    atk: [3, 5], def: 3, hp: 36, mor: 14, shape: 'infantry', sym: 'spear', spd: 'medium_infantry', traits: ['spearman'], up: [6, 0],
  }),
  u({
    id: 'huscarls', name: 'Anglo-Saxon Huscarls', rarity: 'rare', era: 'early', faction: 'england',
    cost: { food: 70, gold: 70, iron: 30 },
    desc: 'Stalwart royal household infantry with heavy axes and unyielding discipline.',
    atk: [4, 6], def: 3, hp: 38, mor: 15, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [7, 4],
  }),
  u({
    id: 'border_hobelars', name: 'Border Hobelars', rarity: 'rare', era: 'early', faction: 'england',
    cost: { food: 75, gold: 70, iron: 15 },
    desc: 'Agile northern scouting horsemen patrolling the Anglo-Scottish marches.',
    atk: [3, 6], def: 2, hp: 32, mor: 13, shape: 'cavalry', sym: 'horse', spd: 'light_cavalry', chg: 3, up: [8, 0],
  }),
  u({
    id: 'norman_knights', name: 'Norman Knights', rarity: 'epic', era: 'early', faction: 'england',
    cost: { food: 100, gold: 105, iron: 45 },
    desc: 'Armored feudal heavy cavalry with a devastating lance charge.',
    atk: [5, 8], def: 3, hp: 42, mor: 16, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 4, up: [10, 10],
  }),
  // Mid (5)
  u({
    id: 'english_billmen', name: 'Armored Billmen', rarity: 'common', era: 'mid', faction: 'england',
    cost: { food: 75, gold: 70, iron: 30, wood: 20 },
    desc: 'Dependable English polearm infantry that unhorse charging knights.',
    atk: [4, 7], def: 3, hp: 42, mor: 15, shape: 'infantry', sym: 'spear', spd: 'medium_infantry', traits: ['spearman'], up: [7, 0],
  }),
  u({
    id: 'shire_yeoman_archers', name: 'Shire Yeoman Archers', rarity: 'common', era: 'mid', faction: 'england',
    cost: { food: 70, gold: 70, wood: 45 },
    desc: 'Well-drilled English county archers delivering steady long-range arrow storms.',
    atk: [4, 7], melee: [2, 3], def: 1, hp: 26, mor: 13, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 210, up: [6, 0],
  }),
  u({
    id: 'english_longbowmen', name: 'English Longbowmen', rarity: 'rare', era: 'mid', faction: 'england',
    cost: { food: 75, gold: 80, wood: 50 },
    desc: 'Exceptional long-range archers capable of shredding armored foes.',
    atk: [5, 8], melee: [2, 3], def: 2, hp: 28, mor: 15, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 230, up: [7, 5],
  }),
  u({
    id: 'angevin_foot_knights', name: 'Angevin Foot Knights', rarity: 'rare', era: 'mid', faction: 'england',
    cost: { food: 80, gold: 100, iron: 45 },
    desc: 'Dependable dismounted knights anchoring English battle lines with steel.',
    atk: [5, 8], def: 4, hp: 46, mor: 17, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [8, 7],
  }),
  u({
    id: 'angevin_bannerets', name: 'Angevin Bannerets', rarity: 'epic', era: 'mid', faction: 'england',
    cost: { food: 100, gold: 120, iron: 50 },
    desc: 'English feudal heavy knights—capable shock horse, though rarer than French chivalry.',
    atk: [6, 9], def: 4, hp: 46, mor: 17, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 4, up: [10, 11],
  }),
  // Late (5) — No faction cavalry (poor late cavalry variety); pinnacle archers & heavy infantry
  u({
    id: 'royal_billmen_eng', name: 'Royal Billmen', rarity: 'common', era: 'late', faction: 'england',
    cost: { food: 80, gold: 80, iron: 40, wood: 20 },
    desc: 'Stalwart late-era English billhook infantry built to hold the line against cavalry.',
    atk: [6, 9], def: 4, hp: 48, mor: 17, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [8, 0],
  }),
  u({
    id: 'retinue_longbowmen', name: 'Retinue Longbowmen', rarity: 'rare', era: 'late', faction: 'england',
    cost: { food: 80, gold: 100, wood: 50, iron: 15 },
    desc: 'Veteran English archers loosing relentless bodkin volleys from 240 range.',
    atk: [6, 10], melee: [3, 4], def: 2, hp: 32, mor: 16, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 240, up: [7, 6],
  }),
  u({
    id: 'dismounted_knights_eng', name: 'English Foot Knights', rarity: 'rare', era: 'late', faction: 'england',
    cost: { food: 100, gold: 110, iron: 60 },
    desc: 'Dependable plate-armored English heavy infantry anchoring the longbow line.',
    atk: [6, 10], def: 5, hp: 52, mor: 19, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [9, 9],
  }),
  u({
    id: 'yeoman_longbowmen', name: 'Yeoman Longbowmen', rarity: 'epic', era: 'late', faction: 'england',
    cost: { food: 80, gold: 110, wood: 60, iron: 20 },
    desc: 'Pinnacle English archers with unmatched 255-range bodkin volleys that pierce plate.',
    atk: [7, 11], melee: [3, 5], def: 2, hp: 34, mor: 18, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 255, up: [8, 8],
  }),
  u({
    id: 'royal_poleaxe_guard', name: 'Household Poleaxe Guard', rarity: 'epic', era: 'late', faction: 'england',
    cost: { food: 100, gold: 130, iron: 70 },
    desc: 'Elite plate-armored English foot champions cleaving through armor with steel poleaxes.',
    atk: [7, 11], def: 5, hp: 56, mor: 20, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [10, 10],
  }),

  // -------------------------------------------------------------------------
  // 2. FRANCE — Weak early infantry, strongest heavy cavalry, powerful late-game infantry
  // -------------------------------------------------------------------------
  // Early (5) — Weak early infantry, dominant early heavy cavalry
  u({
    id: 'french_communal_levy', name: 'Communal Foot', rarity: 'common', era: 'early', faction: 'france',
    cost: { food: 60, gold: 35, wood: 20 },
    desc: 'Inexpensive but lightly equipped early French town levy—fragile in prolonged melee.',
    atk: [2, 4], def: 1, hp: 25, mor: 10, shape: 'infantry', sym: 'sword', spd: 'light_infantry', up: [5, 0],
  }),
  u({
    id: 'breton_skirmishers', name: 'Breton Skirmishers', rarity: 'common', era: 'early', faction: 'france',
    cost: { food: 65, gold: 50, wood: 40 },
    desc: 'Nimble western French bowmen supporting knightly charges from the flanks.',
    atk: [3, 5], melee: [1, 2], def: 1, hp: 24, mor: 11, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 180, up: [6, 0],
  }),
  u({
    id: 'french_mounted_sergeants', name: 'Mounted Sergeants', rarity: 'rare', era: 'early', faction: 'france',
    cost: { food: 80, gold: 80, iron: 30 },
    desc: 'Dependable French feudal horsemen that bolster early cavalry wings.',
    atk: [4, 7], def: 2, hp: 36, mor: 14, shape: 'cavalry', sym: 'horse', spd: 'medium_cavalry', chg: 3, up: [9, 0],
  }),
  u({
    id: 'frankish_chevaliers', name: 'Frankish Chevaliers', rarity: 'rare', era: 'early', faction: 'france',
    cost: { food: 95, gold: 100, iron: 40 },
    desc: 'Armored French noble lancers forged in the chivalric tournament tradition.',
    atk: [5, 8], def: 3, hp: 40, mor: 16, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 4, up: [10, 9],
  }),
  u({
    id: 'french_royal_knights_early', name: 'Royal Frankish Knights', rarity: 'epic', era: 'early', faction: 'france',
    cost: { food: 100, gold: 115, iron: 50 },
    desc: 'Peerless early-era French heavy cavalry with the fiercest lance charge in Europe.',
    atk: [6, 9], def: 4, hp: 45, mor: 17, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [11, 11],
  }),
  // Mid (5)
  u({
    id: 'french_sergeant_spears', name: 'Royal Sergeants', rarity: 'common', era: 'mid', faction: 'france',
    cost: { food: 75, gold: 70, wood: 30, iron: 20 },
    desc: 'Professional French crown spearmen shielding the flanks of chivalric cavalry.',
    atk: [4, 6], def: 3, hp: 40, mor: 15, shape: 'infantry', sym: 'spear', spd: 'medium_infantry', traits: ['spearman'], up: [7, 0],
  }),
  u({
    id: 'franc_archers', name: 'Franc-Archers', rarity: 'common', era: 'mid', faction: 'france',
    cost: { food: 70, gold: 70, wood: 40, iron: 15 },
    desc: 'Chartered French bowmen supplying dependable mid-era missile fire.',
    atk: [4, 7], melee: [2, 3], def: 2, hp: 28, mor: 13, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 195, up: [6, 0],
  }),
  u({
    id: 'french_pavise_crossbows', name: 'Royal Crossbowmen', rarity: 'rare', era: 'mid', faction: 'france',
    cost: { food: 70, gold: 90, wood: 40, iron: 30 },
    desc: 'Armored French crossbowmen loosing heavy bolts behind tall pavise shields.',
    atk: [5, 8], melee: [2, 3], def: 3, hp: 32, mor: 15, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 205, up: [7, 6],
  }),
  u({
    id: 'french_mounted_bannerets', name: 'Mounted Bannerets', rarity: 'rare', era: 'mid', faction: 'france',
    cost: { food: 100, gold: 115, iron: 50 },
    desc: 'Heavy French noble horsemen capable of breaking braced infantry formations.',
    atk: [6, 9], def: 4, hp: 48, mor: 18, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [10, 11],
  }),
  u({
    id: 'french_chivalric_knights', name: 'Chivalric Knights', rarity: 'epic', era: 'mid', faction: 'france',
    cost: { food: 110, gold: 140, iron: 65 },
    desc: 'Peerless French heavy cavalry renowned across Christendom for their thunderous charge.',
    atk: [7, 10], def: 4, hp: 52, mor: 19, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 6, up: [11, 13],
  }),
  // Late (5) — Strongest heavy cavalry + powerful late-game infantry
  u({
    id: 'french_aventuriers', name: 'French Aventuriers', rarity: 'common', era: 'late', faction: 'france',
    cost: { food: 80, gold: 90, iron: 45 },
    desc: 'Aggressive late-era French heavy footmen skilled in shock assaults.',
    atk: [6, 9], def: 4, hp: 48, mor: 17, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [8, 0],
  }),
  u({
    id: 'french_ordnance_crossbows', name: 'Ordnance Crossbowmen', rarity: 'rare', era: 'late', faction: 'france',
    cost: { food: 80, gold: 100, wood: 40, iron: 40 },
    desc: 'Standing-army French ranged corps delivering disciplined volleys.',
    atk: [6, 10], melee: [2, 4], def: 3, hp: 36, mor: 16, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 215, up: [7, 7],
  }),
  u({
    id: 'french_dismounted_gendarmes', name: 'Dismounted Gendarmes', rarity: 'rare', era: 'late', faction: 'france',
    cost: { food: 100, gold: 120, iron: 65 },
    desc: 'Full-plate French royal infantry crushing enemy lines in brutal close combat.',
    atk: [7, 11], def: 5, hp: 54, mor: 19, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [9, 9],
  }),
  u({
    id: 'french_voulgier_guard', name: 'Scots-Guard Voulgiers', rarity: 'epic', era: 'late', faction: 'france',
    cost: { food: 100, gold: 125, iron: 70 },
    desc: 'Powerful late-era French heavy polearm infantry cutting through armor and horse alike.',
    atk: [7, 11], def: 5, hp: 54, mor: 20, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [9, 10],
  }),
  u({
    id: 'french_gendarmes', name: 'Royal Gendarmes', rarity: 'epic', era: 'late', faction: 'france',
    cost: { food: 120, gold: 160, iron: 75 },
    desc: 'The strongest heavy cavalry in Medieval Europe—full plate knights with apocalyptic charge.',
    atk: [9, 13], def: 5, hp: 60, mor: 21, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 7, up: [13, 15],
  }),

  // -------------------------------------------------------------------------
  // 3. HOLY ROMAN EMPIRE — Strong unit roster overall (Teutonic/Imperial Knights, Landsknechts)
  // -------------------------------------------------------------------------
  // Early (5)
  u({
    id: 'imperial_foot_sergeants', name: 'Imperial Sergeants', rarity: 'common', era: 'early', faction: 'hre',
    cost: { food: 75, gold: 60, iron: 30 },
    desc: 'Well-armored Holy Roman spearmen forming an unyielding imperial line.',
    atk: [3, 5], def: 3, hp: 38, mor: 14, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [7, 0],
  }),
  u({
    id: 'swabian_swordsmen', name: 'Swabian Swordsmen', rarity: 'common', era: 'early', faction: 'hre',
    cost: { food: 70, gold: 55, iron: 25 },
    desc: 'Sturdy German heavy infantry armed with broadswords and kite shields.',
    atk: [4, 6], def: 3, hp: 36, mor: 14, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [7, 0],
  }),
  u({
    id: 'bohemian_crossbowmen', name: 'Bohemian Crossbowmen', rarity: 'rare', era: 'early', faction: 'hre',
    cost: { food: 65, gold: 65, wood: 40, iron: 20 },
    desc: 'Early imperial crossbowmen loosing heavy bolts from sturdy fortifications.',
    atk: [3, 6], melee: [2, 3], def: 2, hp: 27, mor: 13, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 190, up: [6, 0],
  }),
  u({
    id: 'german_armored_knights', name: 'Ritter Knights', rarity: 'rare', era: 'early', faction: 'hre',
    cost: { food: 90, gold: 100, iron: 45 },
    desc: 'Early German heavy cavalry clad in mail hauberks.',
    atk: [5, 8], def: 3, hp: 40, mor: 16, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 4, up: [9, 9],
  }),
  u({
    id: 'imperial_ministeriales', name: 'Imperial Ministeriales', rarity: 'epic', era: 'early', faction: 'hre',
    cost: { food: 100, gold: 110, iron: 50 },
    desc: 'Armored household knights sworn directly to the Emperor with ironclad defense.',
    atk: [5, 9], def: 4, hp: 44, mor: 17, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 4, up: [10, 10],
  }),
  // Mid (5)
  u({
    id: 'imperial_spear_guard', name: 'Imperial Spear Guard', rarity: 'common', era: 'mid', faction: 'hre',
    cost: { food: 80, gold: 75, wood: 40, iron: 30 },
    desc: 'Heavily armored imperial pikemen anchoring Central European battlefields.',
    atk: [4, 7], def: 4, hp: 44, mor: 16, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [8, 0],
  }),
  u({
    id: 'rhenish_crossbowmen', name: 'Rhenish Crossbowmen', rarity: 'common', era: 'mid', faction: 'hre',
    cost: { food: 70, gold: 80, wood: 40, iron: 25 },
    desc: 'Disciplined German guild crossbowmen delivering punchy mid-era fire.',
    atk: [5, 7], melee: [2, 3], def: 2, hp: 32, mor: 14, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 200, up: [7, 0],
  }),
  u({
    id: 'teutonic_foot_knights', name: 'Teutonic Foot Knights', rarity: 'rare', era: 'mid', faction: 'hre',
    cost: { food: 90, gold: 105, iron: 50 },
    desc: 'Heavily armored imperial crusading infantry with ironclad morale.',
    atk: [5, 8], def: 4, hp: 48, mor: 18, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [9, 7],
  }),
  u({
    id: 'teutonic_knights', name: 'Teutonic Knights', rarity: 'rare', era: 'mid', faction: 'hre',
    cost: { food: 100, gold: 125, iron: 55 },
    desc: 'Feared monastic heavy knights clad in white mantles and blackened steel.',
    atk: [6, 9], def: 4, hp: 48, mor: 18, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [10, 11],
  }),
  u({
    id: 'imperial_knights', name: 'Imperial Knights', rarity: 'epic', era: 'mid', faction: 'hre',
    cost: { food: 105, gold: 130, iron: 65 },
    desc: 'Heavily plated shock cavalry of the Holy Roman Empire that shatters enemy lines.',
    atk: [6, 10], def: 5, hp: 52, mor: 19, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [11, 12],
  }),
  // Late (5)
  u({
    id: 'landsknecht_pikemen', name: 'Landsknecht Pikemen', rarity: 'common', era: 'late', faction: 'hre',
    cost: { food: 90, gold: 100, wood: 40, iron: 50 },
    desc: 'Famed German mercenary pikemen forming an impenetrable hedge of steel.',
    atk: [6, 9], def: 4, hp: 50, mor: 18, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [8, 0],
  }),
  u({
    id: 'imperial_handgunners', name: 'Imperial Handgunners', rarity: 'rare', era: 'late', faction: 'hre',
    cost: { food: 80, gold: 115, iron: 60 },
    desc: 'German gunpowder troops firing armor-shattering volleys from the imperial line.',
    atk: [7, 11], melee: [2, 4], def: 2, hp: 36, mor: 17, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 205, traits: ['gunpowder'], up: [8, 9],
  }),
  u({
    id: 'landsknecht_doppelsoldners', name: 'Landsknecht Doppelsöldners', rarity: 'rare', era: 'late', faction: 'hre',
    cost: { food: 95, gold: 110, iron: 60 },
    desc: 'Double-pay imperial shock infantry wading into enemy ranks with heavy blades.',
    atk: [7, 10], def: 4, hp: 50, mor: 18, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [9, 8],
  }),
  u({
    id: 'zweihander_guard', name: 'Imperial Zweihanders', rarity: 'epic', era: 'late', faction: 'hre',
    cost: { food: 100, gold: 130, iron: 70 },
    desc: 'Elite German greatsword infantry trained to cleave through enemy pike walls.',
    atk: [8, 12], def: 4, hp: 54, mor: 20, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [9, 10],
  }),
  u({
    id: 'gothic_knights', name: 'Gothic Plate Knights', rarity: 'epic', era: 'late', faction: 'hre',
    cost: { food: 110, gold: 140, iron: 75 },
    desc: 'Imperial knights encased in fluted Gothic steel—nearly impervious to arrows.',
    atk: [8, 12], def: 6, hp: 56, mor: 20, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 6, up: [12, 14],
  }),

  // -------------------------------------------------------------------------
  // 4. CASTILLE — Strong early/mid infantry, weak spearmen (no elite faction spears), good late gunpowder
  // -------------------------------------------------------------------------
  // Early (5)
  u({
    id: 'castillian_infantry', name: 'Castillian Footmen', rarity: 'common', era: 'early', faction: 'castille',
    cost: { food: 70, gold: 50, iron: 20 },
    desc: 'Sturdy Reconquista swordsmen with superior early-era armor and discipline.',
    atk: [4, 6], def: 3, hp: 36, mor: 14, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [6, 0],
  }),
  u({
    id: 'leon_shield_foot', name: 'Leonese Buckler Men', rarity: 'common', era: 'early', faction: 'castille',
    cost: { food: 70, gold: 60, iron: 25 },
    desc: 'Well-drilled northern Iberian heavy swordsmen built for grueling frontline clashes.',
    atk: [4, 6], def: 3, hp: 38, mor: 15, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [7, 0],
  }),
  u({
    id: 'castillian_skirmishers', name: 'Castillian Skirmishers', rarity: 'common', era: 'early', faction: 'castille',
    cost: { food: 60, gold: 50, wood: 35 },
    desc: 'Agile Iberian bowmen harassing foes across the dry hills of Castille.',
    atk: [3, 5], melee: [2, 3], def: 1, hp: 25, mor: 12, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 180, up: [6, 0],
  }),
  u({
    id: 'jinetes', name: 'Iberian Jinetes', rarity: 'rare', era: 'early', faction: 'castille',
    cost: { food: 75, gold: 75, wood: 30 },
    desc: 'Swift light javelin cavalry expert at harassing heavier foes.',
    atk: [3, 6], melee: [2, 4], def: 2, hp: 30, mor: 13, shape: 'cavalry', sym: 'horse_archer', spd: 'light_cavalry', range: 145, chg: 2, up: [7, 0],
  }),
  u({
    id: 'caballeros_villanos', name: 'Caballeros Villanos', rarity: 'rare', era: 'early', faction: 'castille',
    cost: { food: 80, gold: 85, iron: 35 },
    desc: 'Frontier Castillian noble horsemen hardened by Reconquista border raids.',
    atk: [4, 7], def: 3, hp: 38, mor: 15, shape: 'cavalry', sym: 'horse', spd: 'medium_cavalry', chg: 3, up: [9, 0],
  }),
  // Mid (5)
  u({
    id: 'almogavars', name: 'Almogavar Shock Foot', rarity: 'common', era: 'mid', faction: 'castille',
    cost: { food: 70, gold: 70, iron: 20 },
    desc: 'Fierce Iberian assault infantry with high melee attack and swift movement.',
    atk: [5, 8], def: 2, hp: 38, mor: 16, shape: 'infantry', sym: 'sword', spd: 'light_infantry', up: [6, 0],
  }),
  u({
    id: 'reconquista_crossbowmen', name: 'Reconquista Crossbowmen', rarity: 'common', era: 'mid', faction: 'castille',
    cost: { food: 70, gold: 75, wood: 40, iron: 20 },
    desc: 'Reliable Iberian crossbowmen supporting advancing Castillian infantry.',
    atk: [4, 7], melee: [2, 3], def: 2, hp: 30, mor: 14, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 195, up: [6, 0],
  }),
  u({
    id: 'santiago_foot_knights', name: 'Knights of Santiago', rarity: 'rare', era: 'mid', faction: 'castille',
    cost: { food: 80, gold: 100, iron: 45 },
    desc: 'Devout Castillian heavy swordsmen forged in the fires of the Reconquista.',
    atk: [5, 8], def: 4, hp: 46, mor: 18, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [8, 6],
  }),
  u({
    id: 'calatrava_knights', name: 'Knights of Calatrava', rarity: 'rare', era: 'mid', faction: 'castille',
    cost: { food: 95, gold: 115, iron: 50 },
    desc: 'Crusading Castillian heavy cavalry charging under the crimson cross.',
    atk: [6, 9], def: 4, hp: 46, mor: 17, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 4, up: [10, 10],
  }),
  u({
    id: 'castillian_heavy_foot', name: 'Castillian Royal Foot', rarity: 'epic', era: 'mid', faction: 'castille',
    cost: { food: 90, gold: 110, iron: 55 },
    desc: 'Premier mid-era Spanish heavy swordsmen who outlast rival infantry lines.',
    atk: [6, 9], def: 5, hp: 50, mor: 19, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [9, 8],
  }),
  // Late (5) — Elite gunpowder/musketeers, agile swords, no elite spearmen
  u({
    id: 'castillian_handgunners', name: 'Iberian Handgunners', rarity: 'common', era: 'late', faction: 'castille',
    cost: { food: 75, gold: 100, iron: 50 },
    desc: 'Well-trained Castillian gunpowder skirmishers opening fire on advancing formations.',
    atk: [7, 10], melee: [2, 3], def: 2, hp: 34, mor: 16, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 205, traits: ['gunpowder'], up: [7, 8],
  }),
  u({
    id: 'rodeleros', name: 'Castillian Rodeleros', rarity: 'rare', era: 'late', faction: 'castille',
    cost: { food: 80, gold: 100, iron: 50 },
    desc: 'Agile sword-and-buckler infantry protecting Castillian gunpowder formations.',
    atk: [6, 9], def: 4, hp: 46, mor: 17, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [8, 0],
  }),
  u({
    id: 'hidalgo_lancers', name: 'Hidalgo Lancers', rarity: 'rare', era: 'late', faction: 'castille',
    cost: { food: 100, gold: 115, iron: 50 },
    desc: 'Armored Spanish noble cavalry sweeping the flanks of musket lines.',
    atk: [7, 10], def: 4, hp: 48, mor: 18, shape: 'cavalry', sym: 'horse', spd: 'medium_cavalry', chg: 5, up: [10, 10],
  }),
  u({
    id: 'tercio_arquebusiers', name: 'Castillian Musketeers', rarity: 'epic', era: 'late', faction: 'castille',
    cost: { food: 80, gold: 130, iron: 70 },
    desc: 'Premier Iberian gunpowder infantry firing disciplined, armor-shattering volleys.',
    atk: [8, 12], melee: [3, 4], def: 3, hp: 38, mor: 19, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 220, traits: ['gunpowder'], up: [8, 10],
  }),
  u({
    id: 'royal_culverin_guard', name: 'Royal Hand-Cannoneers', rarity: 'epic', era: 'late', faction: 'castille',
    cost: { food: 85, gold: 135, iron: 70 },
    desc: 'Heavy-caliber Spanish gunpowder specialists whose volleys punch clean through Gothic plate.',
    atk: [9, 13], melee: [2, 4], def: 3, hp: 36, mor: 18, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 230, traits: ['gunpowder'], up: [8, 11],
  }),

  // -------------------------------------------------------------------------
  // 5. PORTUGAL — Handy light infantry, strong skirmishers & ranged; LACKS heavy inf & heavy cav/knights
  // -------------------------------------------------------------------------
  // Early (5) — All light infantry / light cav / ranged
  u({
    id: 'lusitanian_skirmishers', name: 'Lusitanian Skirmishers', rarity: 'common', era: 'early', faction: 'portugal',
    cost: { food: 55, gold: 50, wood: 40 },
    desc: 'Agile Portuguese light ranged infantry skilled in ambush and rapid volleys.',
    atk: [3, 6], melee: [2, 3], def: 1, hp: 26, mor: 13, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 185, up: [5, 0],
  }),
  u({
    id: 'portuguese_light_foot', name: 'Coastal Light Foot', rarity: 'common', era: 'early', faction: 'portugal',
    cost: { food: 60, gold: 45, iron: 20 },
    desc: 'Fast, handy Portuguese light swordsmen able to outflank heavier infantry.',
    atk: [3, 6], def: 2, hp: 32, mor: 14, shape: 'infantry', sym: 'sword', spd: 'light_infantry', up: [6, 0],
  }),
  u({
    id: 'frontier_spearmen_por', name: 'Frontier Spearmen', rarity: 'common', era: 'early', faction: 'portugal',
    cost: { food: 60, gold: 40, wood: 35 },
    desc: 'Swift light spearmen guarding Portuguese skirmishers from enemy horse.',
    atk: [3, 5], def: 2, hp: 33, mor: 13, shape: 'infantry', sym: 'spear', spd: 'light_infantry', traits: ['spearman'], up: [6, 0],
  }),
  u({
    id: 'portuguese_jinetes', name: 'Portuguese Jinetes', rarity: 'rare', era: 'early', faction: 'portugal',
    cost: { food: 70, gold: 70, wood: 30 },
    desc: 'Swift light javelin cavalry expert at kiting armored knights.',
    atk: [3, 6], melee: [2, 4], def: 2, hp: 30, mor: 14, shape: 'cavalry', sym: 'horse_archer', spd: 'light_cavalry', range: 155, chg: 2, up: [7, 0],
  }),
  u({
    id: 'tagus_bowmen', name: 'Tagus Bowmen', rarity: 'rare', era: 'early', faction: 'portugal',
    cost: { food: 65, gold: 65, wood: 45 },
    desc: 'Sharp-eyed Portuguese archers raining accurate arrows across river crossings.',
    atk: [4, 6], melee: [2, 3], def: 1, hp: 26, mor: 14, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 200, up: [6, 0],
  }),
  // Mid (5) — All light infantry / light cav / ranged
  u({
    id: 'avis_light_foot', name: 'Avis Light Foot', rarity: 'common', era: 'mid', faction: 'portugal',
    cost: { food: 70, gold: 60, iron: 20 },
    desc: 'Handy Portuguese light swordsmen able to outmaneuver heavier formations.',
    atk: [4, 7], def: 2, hp: 36, mor: 15, shape: 'infantry', sym: 'sword', spd: 'light_infantry', up: [6, 0],
  }),
  u({
    id: 'iberian_peltasts', name: 'Algarve Skirmishers', rarity: 'common', era: 'mid', faction: 'portugal',
    cost: { food: 65, gold: 65, wood: 40 },
    desc: 'Fast-footed javelin and bow skirmishers who excel in both volley and close pursuit.',
    atk: [5, 7], melee: [3, 4], def: 2, hp: 32, mor: 15, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 190, up: [6, 0],
  }),
  u({
    id: 'portuguese_crossbowmen', name: 'Portuguese Crossbowmen', rarity: 'rare', era: 'mid', faction: 'portugal',
    cost: { food: 70, gold: 80, wood: 40, iron: 20 },
    desc: 'Nimble Portuguese marksmen delivering punishing mid-range volleys.',
    atk: [5, 8], melee: [2, 3], def: 2, hp: 30, mor: 15, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 215, up: [6, 5],
  }),
  u({
    id: 'algarve_light_horse', name: 'Algarve Light Horse', rarity: 'rare', era: 'mid', faction: 'portugal',
    cost: { food: 75, gold: 80, wood: 30 },
    desc: 'Fleet Atlantic mounted skirmishers that harass heavy cavalry without engaging head-on.',
    atk: [4, 7], melee: [2, 4], def: 2, hp: 34, mor: 15, shape: 'cavalry', sym: 'horse_archer', spd: 'light_cavalry', range: 165, chg: 2, up: [8, 0],
  }),
  u({
    id: 'lisbon_master_archers', name: 'Lisbon Master Archers', rarity: 'epic', era: 'mid', faction: 'portugal',
    cost: { food: 70, gold: 100, wood: 50, iron: 20 },
    desc: 'Elite Portuguese ranged corps renowned for rapid, lethal flanking fire.',
    atk: [6, 9], melee: [2, 4], def: 2, hp: 32, mor: 17, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 225, up: [7, 7],
  }),
  // Late (5) — All light infantry / ranged / gunpowder, NO heavy inf or knights
  u({
    id: 'maritime_skirmish_spears', name: 'Maritime Light Spears', rarity: 'common', era: 'late', faction: 'portugal',
    cost: { food: 70, gold: 70, wood: 40, iron: 20 },
    desc: 'Nimble Portuguese light spearmen protecting musketeers from cavalry charges.',
    atk: [5, 8], def: 3, hp: 42, mor: 16, shape: 'infantry', sym: 'spear', spd: 'light_infantry', traits: ['spearman'], up: [7, 0],
  }),
  u({
    id: 'portuguese_adventurers', name: 'Portuguese Adventurers', rarity: 'rare', era: 'late', faction: 'portugal',
    cost: { food: 75, gold: 90, iron: 40 },
    desc: 'Versatile late-era light infantry wielding longswords and swift flanking tactics.',
    atk: [6, 9], def: 3, hp: 40, mor: 17, shape: 'infantry', sym: 'sword', spd: 'light_infantry', up: [7, 0],
  }),
  u({
    id: 'porto_crossbowmen', name: 'Porto Heavy Crossbows', rarity: 'rare', era: 'late', faction: 'portugal',
    cost: { food: 75, gold: 100, wood: 40, iron: 30 },
    desc: 'Fast-moving late Portuguese crossbowmen punishing slow armored formations.',
    atk: [6, 10], melee: [3, 4], def: 2, hp: 34, mor: 17, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 220, up: [7, 6],
  }),
  u({
    id: 'atlantic_handgunners', name: 'Portuguese Arquebusiers', rarity: 'epic', era: 'late', faction: 'portugal',
    cost: { food: 75, gold: 110, iron: 50 },
    desc: 'Swift light-footed Portuguese gunpowder skirmishers with lethal accuracy.',
    atk: [7, 11], melee: [2, 4], def: 2, hp: 34, mor: 17, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 215, traits: ['gunpowder'], up: [7, 8],
  }),
  u({
    id: 'navigator_musketeers', name: 'Atlantic Musketeers', rarity: 'epic', era: 'late', faction: 'portugal',
    cost: { food: 80, gold: 125, iron: 60 },
    desc: 'Elite light-footed Portuguese gunpowder marksmen dominating coastal and open battles.',
    atk: [8, 12], melee: [3, 4], def: 2, hp: 36, mor: 18, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 230, traits: ['gunpowder'], up: [8, 9],
  }),

  // -------------------------------------------------------------------------
  // 6. SICILY — Versatile early-game roster, weak late-game cavalry
  // -------------------------------------------------------------------------
  // Early (5) — Super versatile Norman + Saracen + Italian mix!
  u({
    id: 'norman_foot_soldiers', name: 'Norman Footmen', rarity: 'common', era: 'early', faction: 'sicily',
    cost: { food: 70, gold: 50, iron: 20 },
    desc: 'Kite-shielded Norman spearmen giving Sicily a versatile early core.',
    atk: [3, 5], def: 3, hp: 36, mor: 14, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [6, 0],
  }),
  u({
    id: 'saracen_archers_sic', name: 'Sicilian Saracen Archers', rarity: 'common', era: 'early', faction: 'sicily',
    cost: { food: 60, gold: 50, wood: 40 },
    desc: 'Versatile Sicilian composite-bow archers recruited from the island coast.',
    atk: [3, 6], melee: [2, 3], def: 1, hp: 26, mor: 13, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 190, up: [6, 0],
  }),
  u({
    id: 'palermo_swordsmen', name: 'Palermo Sergeants', rarity: 'common', era: 'early', faction: 'sicily',
    cost: { food: 70, gold: 55, iron: 20 },
    desc: 'Well-rounded Sicilian melee infantry forged from Norman and Mediterranean traditions.',
    atk: [3, 6], def: 2, hp: 35, mor: 14, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [6, 0],
  }),
  u({
    id: 'apulian_lancers', name: 'Apulian Lancers', rarity: 'rare', era: 'early', faction: 'sicily',
    cost: { food: 80, gold: 80, iron: 30 },
    desc: 'Nimble southern Italian horsemen adept at flanking and pursuit.',
    atk: [4, 7], def: 2, hp: 36, mor: 14, shape: 'cavalry', sym: 'horse', spd: 'medium_cavalry', chg: 3, up: [8, 6],
  }),
  u({
    id: 'sicilian_norman_knights', name: 'Sicilian Norman Knights', rarity: 'epic', era: 'early', faction: 'sicily',
    cost: { food: 100, gold: 105, iron: 45 },
    desc: 'Famed Mediterranean Norman heavy cavalry giving Sicily immense early punch.',
    atk: [5, 8], def: 3, hp: 42, mor: 16, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 4, up: [10, 10],
  }),
  // Mid (5)
  u({
    id: 'messina_spearmen', name: 'Messina Spearmen', rarity: 'common', era: 'mid', faction: 'sicily',
    cost: { food: 75, gold: 70, wood: 40, iron: 20 },
    desc: 'Dependable Sicilian spearmen guarding island citadels and coastal passes.',
    atk: [4, 7], def: 3, hp: 42, mor: 15, shape: 'infantry', sym: 'spear', spd: 'medium_infantry', traits: ['spearman'], up: [7, 0],
  }),
  u({
    id: 'lucera_archers', name: 'Lucera Composite Archers', rarity: 'common', era: 'mid', faction: 'sicily',
    cost: { food: 70, gold: 70, wood: 40 },
    desc: 'Sworn Sicilian royal archers loosing swift composite-bow volleys.',
    atk: [5, 7], melee: [2, 3], def: 2, hp: 30, mor: 15, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 205, up: [6, 0],
  }),
  u({
    id: 'sicilian_dismounted_knights', name: 'Sicilian Foot Knights', rarity: 'rare', era: 'mid', faction: 'sicily',
    cost: { food: 80, gold: 100, iron: 45 },
    desc: 'Heavily armored Norman-Sicilian infantry holding the Mediterranean front.',
    atk: [5, 8], def: 4, hp: 45, mor: 17, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [8, 6],
  }),
  u({
    id: 'sicilian_royal_crossbows', name: 'Royal Sicilian Crossbows', rarity: 'rare', era: 'mid', faction: 'sicily',
    cost: { food: 75, gold: 90, wood: 40, iron: 30 },
    desc: 'Pavise-bearing Mediterranean crossbowmen delivering accurate bolts.',
    atk: [5, 8], melee: [2, 4], def: 3, hp: 34, mor: 15, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 210, up: [7, 6],
  }),
  u({
    id: 'neapolitan_horsemen', name: 'Neapolitan Horsemen', rarity: 'rare', era: 'mid', faction: 'sicily',
    cost: { food: 85, gold: 95, iron: 40 },
    desc: 'Serviceable southern Italian cavalry, though outclassed by northern heavy knights.',
    atk: [5, 8], def: 3, hp: 40, mor: 15, shape: 'cavalry', sym: 'horse', spd: 'medium_cavalry', chg: 3, up: [9, 0],
  }),
  // Late (5) — Weak late-game cavalry (only 1 light horseman), leans on crossbowmen & halberdiers
  u({
    id: 'sicilian_buckler_foot', name: 'Sicilian Buckler Foot', rarity: 'common', era: 'late', faction: 'sicily',
    cost: { food: 80, gold: 80, iron: 40 },
    desc: 'Sturdy late-era island swordsmen defending Sicilian ports and strongholds.',
    atk: [6, 9], def: 4, hp: 46, mor: 16, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [8, 0],
  }),
  u({
    id: 'island_light_horsemen', name: 'Island Light Horsemen', rarity: 'common', era: 'late', faction: 'sicily',
    cost: { food: 80, gold: 80, iron: 20 },
    desc: 'Lightly armored late Sicilian scouts—useful for flanking, but weak against heavy knights.',
    atk: [5, 8], def: 2, hp: 38, mor: 15, shape: 'cavalry', sym: 'horse', spd: 'light_cavalry', chg: 2, up: [8, 0],
  }),
  u({
    id: 'palermo_halberdiers', name: 'Palermo Halberdiers', rarity: 'rare', era: 'late', faction: 'sicily',
    cost: { food: 90, gold: 100, iron: 50 },
    desc: 'Dependable Sicilian royal foot soldiers compensating for thin late cavalry.',
    atk: [6, 9], def: 4, hp: 48, mor: 17, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [8, 7],
  }),
  u({
    id: 'sicilian_arquebusiers', name: 'Sicilian Arquebusiers', rarity: 'rare', era: 'late', faction: 'sicily',
    cost: { food: 80, gold: 110, iron: 50 },
    desc: 'Mediterranean gunpowder infantry backing up Sicily’s defensive pike lines.',
    atk: [7, 10], melee: [2, 4], def: 2, hp: 34, mor: 16, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 205, traits: ['gunpowder'], up: [7, 8],
  }),
  u({
    id: 'sicilian_pavise_crossbowmen', name: 'Sicilian Pavise Guard', rarity: 'epic', era: 'late', faction: 'sicily',
    cost: { food: 80, gold: 115, wood: 45, iron: 40 },
    desc: 'Heavy Mediterranean crossbowmen holding the line for late-era Sicily.',
    atk: [7, 11], melee: [3, 5], def: 4, hp: 40, mor: 18, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 225, up: [8, 8],
  }),

  // -------------------------------------------------------------------------
  // 7. ITALIAN STATES — Strong ranged units (Genoese Crossbowmen), mediocre cavalry
  // -------------------------------------------------------------------------
  // Early (5)
  u({
    id: 'italian_spear_militia', name: 'Communal Spearmen', rarity: 'common', era: 'early', faction: 'italians',
    cost: { food: 70, gold: 50, wood: 30, iron: 15 },
    desc: 'Disciplined Italian city-state spearmen with solid armor and civic morale.',
    atk: [3, 5], def: 3, hp: 36, mor: 14, shape: 'infantry', sym: 'spear', spd: 'medium_infantry', traits: ['spearman'], up: [6, 0],
  }),
  u({
    id: 'pisan_crossbowmen', name: 'Pisan Crossbowmen', rarity: 'common', era: 'early', faction: 'italians',
    cost: { food: 60, gold: 60, wood: 40, iron: 15 },
    desc: 'Early Italian ranged specialists firing heavy steel-tipped bolts.',
    atk: [3, 6], melee: [1, 2], def: 2, hp: 26, mor: 13, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 195, up: [6, 0],
  }),
  u({
    id: 'lombard_footmen', name: 'Lombard Footmen', rarity: 'common', era: 'early', faction: 'italians',
    cost: { food: 70, gold: 55, iron: 20 },
    desc: 'Well-equipped civic swordsmen defending northern Italian communes.',
    atk: [3, 6], def: 2, hp: 34, mor: 14, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [6, 0],
  }),
  u({
    id: 'civic_scouts_ita', name: 'Communal Horsemen', rarity: 'rare', era: 'early', faction: 'italians',
    cost: { food: 80, gold: 70, iron: 20 },
    desc: 'Modest Italian city-state cavalry suited for scouting rather than heavy shock.',
    atk: [3, 6], def: 2, hp: 32, mor: 13, shape: 'cavalry', sym: 'horse', spd: 'light_cavalry', chg: 2, up: [8, 0],
  }),
  u({
    id: 'genoese_boltsmen', name: 'Genoese Boltsmen', rarity: 'rare', era: 'early', faction: 'italians',
    cost: { food: 65, gold: 80, wood: 40, iron: 20 },
    desc: 'Armored early Genoese crossbowmen dominating early-era ranged duels.',
    atk: [4, 7], melee: [2, 3], def: 2, hp: 29, mor: 15, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 205, up: [6, 4],
  }),
  // Mid (5)
  u({
    id: 'milanese_spear_guild', name: 'Milanese Spear Guild', rarity: 'common', era: 'mid', faction: 'italians',
    cost: { food: 80, gold: 75, wood: 40, iron: 25 },
    desc: 'Sturdy Lombard spearmen shielding Italian ranged companies from knights.',
    atk: [4, 7], def: 4, hp: 42, mor: 16, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [7, 0],
  }),
  u({
    id: 'florentine_crossbowmen', name: 'Florentine Crossbowmen', rarity: 'common', era: 'mid', faction: 'italians',
    cost: { food: 70, gold: 75, wood: 40, iron: 20 },
    desc: 'Skilled Tuscan crossbowmen delivering steady armor-piercing volleys.',
    atk: [5, 7], melee: [2, 3], def: 2, hp: 30, mor: 14, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 205, up: [6, 0],
  }),
  u({
    id: 'venetian_heavy_infantry', name: 'Venetian Heavy Foot', rarity: 'rare', era: 'mid', faction: 'italians',
    cost: { food: 80, gold: 100, iron: 45 },
    desc: 'Richly equipped maritime republic infantry wielding war hammers and steel shields.',
    atk: [5, 8], def: 4, hp: 44, mor: 16, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [8, 6],
  }),
  u({
    id: 'condottieri_riders', name: 'Condottieri Riders', rarity: 'rare', era: 'mid', faction: 'italians',
    cost: { food: 85, gold: 95, iron: 40 },
    desc: 'Mercenary Italian cavalry—dependable flankers, though mediocre against top knights.',
    atk: [5, 8], def: 3, hp: 40, mor: 15, shape: 'cavalry', sym: 'horse', spd: 'medium_cavalry', chg: 3, up: [9, 0],
  }),
  u({
    id: 'genoese_crossbowmen', name: 'Genoese Crossbowmen', rarity: 'epic', era: 'mid', faction: 'italians',
    cost: { food: 75, gold: 100, wood: 40, iron: 35 },
    desc: 'Famed armored pavise crossbowmen with lethal bolts and unmatched mid-era ranged punch.',
    atk: [6, 9], melee: [2, 4], def: 3, hp: 36, mor: 17, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 220, up: [7, 7],
  }),
  // Late (5)
  u({
    id: 'venetian_marines', name: 'Venetian Marines', rarity: 'common', era: 'late', faction: 'italians',
    cost: { food: 80, gold: 90, iron: 40 },
    desc: 'Professional maritime republic infantry skilled in both boarding and pitched battles.',
    atk: [6, 9], def: 4, hp: 46, mor: 17, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [8, 0],
  }),
  u({
    id: 'italian_pavise_pikemen', name: 'Condottieri Pikemen', rarity: 'rare', era: 'late', faction: 'italians',
    cost: { food: 90, gold: 105, iron: 50 },
    desc: 'Professional Italian mercenary pikemen protecting ranged lines from enemy horse.',
    atk: [6, 9], def: 4, hp: 48, mor: 17, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [8, 7],
  }),
  u({
    id: 'venetian_arquebusiers', name: 'Venetian Arquebusiers', rarity: 'rare', era: 'late', faction: 'italians',
    cost: { food: 80, gold: 115, iron: 55 },
    desc: 'Arsenal-equipped Italian gunpowder troops firing crisp armor-piercing volleys.',
    atk: [7, 11], melee: [2, 4], def: 3, hp: 36, mor: 17, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 215, traits: ['gunpowder'], up: [8, 8],
  }),
  u({
    id: 'condottieri_lancers', name: 'Condottieri Lancers', rarity: 'rare', era: 'late', faction: 'italians',
    cost: { food: 95, gold: 115, iron: 50 },
    desc: 'Hired Italian lancers—capable support horse, though outclassed by French or Polish knights.',
    atk: [6, 10], def: 4, hp: 46, mor: 16, shape: 'cavalry', sym: 'horse', spd: 'medium_cavalry', chg: 4, up: [10, 10],
  }),
  u({
    id: 'condottieri_crossbowmen', name: 'Pavise Arbalests', rarity: 'epic', era: 'late', faction: 'italians',
    cost: { food: 80, gold: 125, wood: 45, iron: 45 },
    desc: 'Master Italian heavy crossbowmen behind steel-rimmed pavises with lethal 235 range.',
    atk: [8, 12], melee: [3, 5], def: 4, hp: 40, mor: 19, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 235, up: [8, 9],
  }),

  // -------------------------------------------------------------------------
  // 8. ALMORAVID DYNASTY — Powerful light inf, cavalry & ranged; falls off in late game
  // -------------------------------------------------------------------------
  // Early (5) — Very strong early light inf, cav & ranged!
  u({
    id: 'lamluna_spearmen', name: 'Lamtuna Spearmen', rarity: 'common', era: 'early', faction: 'almoravid',
    cost: { food: 60, gold: 45, wood: 30 },
    desc: 'Swift veiled desert light spearmen. +30% vs cavalry with rapid footwork.',
    atk: [3, 5], def: 2, hp: 35, mor: 15, shape: 'infantry', sym: 'spear', spd: 'light_infantry', traits: ['spearman'], up: [6, 0],
  }),
  u({
    id: 'desert_skirmishers', name: 'Desert Skirmishers', rarity: 'common', era: 'early', faction: 'almoravid',
    cost: { food: 55, gold: 50, wood: 35 },
    desc: 'Agile North African ranged troops adept at flanking and kiting heavier foes.',
    atk: [3, 6], melee: [2, 3], def: 1, hp: 27, mor: 13, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 185, up: [5, 0],
  }),
  u({
    id: 'andalusian_light_foot', name: 'Andalusian Light Foot', rarity: 'common', era: 'early', faction: 'almoravid',
    cost: { food: 65, gold: 50, iron: 20 },
    desc: 'Fierce, swift Iberian-Moorish light swordsmen who overwhelm slower levies.',
    atk: [4, 6], def: 2, hp: 34, mor: 15, shape: 'infantry', sym: 'sword', spd: 'light_infantry', up: [6, 0],
  }),
  u({
    id: 'berber_lancers', name: 'Berber Lancers', rarity: 'rare', era: 'early', faction: 'almoravid',
    cost: { food: 75, gold: 75, iron: 20 },
    desc: 'Blistering North African light shock cavalry with fierce flanking speed.',
    atk: [4, 7], def: 2, hp: 35, mor: 15, shape: 'cavalry', sym: 'horse', spd: 'light_cavalry', chg: 4, up: [8, 5],
  }),
  u({
    id: 'hasham_desert_lancers', name: 'Hasham Desert Lancers', rarity: 'epic', era: 'early', faction: 'almoravid',
    cost: { food: 90, gold: 100, iron: 40 },
    desc: 'Elite veiled Almoravid royal cavalry crushing foes with lightning desert charges.',
    atk: [6, 9], def: 3, hp: 42, mor: 18, shape: 'cavalry', sym: 'horse', spd: 'medium_cavalry', chg: 5, up: [9, 9],
  }),
  // Mid (5)
  u({
    id: 'maghreb_swordsmen', name: 'Maghreb Swordsmen', rarity: 'common', era: 'mid', faction: 'almoravid',
    cost: { food: 70, gold: 65, iron: 20 },
    desc: 'Nimble desert light infantry slicing through exposed flanks.',
    atk: [5, 7], def: 2, hp: 38, mor: 15, shape: 'infantry', sym: 'sword', spd: 'light_infantry', up: [6, 0],
  }),
  u({
    id: 'atlas_light_spears', name: 'Atlas Light Spears', rarity: 'common', era: 'mid', faction: 'almoravid',
    cost: { food: 70, gold: 60, wood: 35 },
    desc: 'Fast mountain spearmen screening Almoravid skirmishers from enemy knights.',
    atk: [4, 7], def: 3, hp: 40, mor: 15, shape: 'infantry', sym: 'spear', spd: 'light_infantry', traits: ['spearman'], up: [6, 0],
  }),
  u({
    id: 'andalusian_crossbowmen', name: 'Andalusian Crossbowmen', rarity: 'rare', era: 'mid', faction: 'almoravid',
    cost: { food: 70, gold: 80, wood: 40, iron: 20 },
    desc: 'Sharp-eyed Almoravid ranged infantry excelling in skirmish warfare.',
    atk: [5, 8], melee: [2, 3], def: 2, hp: 30, mor: 15, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 210, up: [6, 5],
  }),
  u({
    id: 'saharan_raiders', name: 'Saharan Horse Skirmishers', rarity: 'rare', era: 'mid', faction: 'almoravid',
    cost: { food: 75, gold: 80, wood: 30 },
    desc: 'Blistering desert cavalry throwing javelins and striking exposed flanks.',
    atk: [5, 8], melee: [2, 4], def: 2, hp: 34, mor: 15, shape: 'cavalry', sym: 'horse_archer', spd: 'light_cavalry', range: 165, chg: 3, up: [8, 0],
  }),
  u({
    id: 'zenata_shock_lancers', name: 'Zenata Shock Lancers', rarity: 'epic', era: 'mid', faction: 'almoravid',
    cost: { food: 95, gold: 110, iron: 40 },
    desc: 'Famed North African shock horsemen delivering rapid, devastating lance charges.',
    atk: [6, 9], def: 3, hp: 44, mor: 17, shape: 'cavalry', sym: 'horse', spd: 'medium_cavalry', chg: 5, up: [9, 9],
  }),
  // Late (5) — Falls off in late game: nimble light units, no heavy plate/gunpowder epics
  u({
    id: 'granadine_skirmishers', name: 'Granadine Javelinmen', rarity: 'common', era: 'late', faction: 'almoravid',
    cost: { food: 65, gold: 70, wood: 40 },
    desc: 'Nimble late-era skirmishers—effective in raids, though outmatched by heavy European plate.',
    atk: [5, 7], melee: [2, 4], def: 2, hp: 32, mor: 14, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 185, up: [6, 0],
  }),
  u({
    id: 'maghreb_militia_foot', name: 'Maghreb Footmen', rarity: 'common', era: 'late', faction: 'almoravid',
    cost: { food: 70, gold: 70, iron: 25 },
    desc: 'Fast-moving late desert swordsmen lacking the heavy steel of northern rivals.',
    atk: [5, 8], def: 2, hp: 40, mor: 15, shape: 'infantry', sym: 'sword', spd: 'light_infantry', up: [7, 0],
  }),
  u({
    id: 'granadine_spearmen', name: 'Granadine Spearmen', rarity: 'common', era: 'late', faction: 'almoravid',
    cost: { food: 70, gold: 70, wood: 40 },
    desc: 'Light late-era spearmen holding mountain passes against Reconquista knights.',
    atk: [5, 8], def: 3, hp: 42, mor: 15, shape: 'infantry', sym: 'spear', spd: 'light_infantry', traits: ['spearman'], up: [7, 0],
  }),
  u({
    id: 'granadine_crossbowmen', name: 'Granadine Crossbowmen', rarity: 'rare', era: 'late', faction: 'almoravid',
    cost: { food: 70, gold: 90, wood: 40, iron: 25 },
    desc: 'Veteran Andalusian crossbowmen defending the last strongholds of the dynasty.',
    atk: [6, 9], melee: [2, 4], def: 2, hp: 34, mor: 16, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 205, up: [7, 0],
  }),
  u({
    id: 'granadine_light_lancers', name: 'Granadine Light Lancers', rarity: 'rare', era: 'late', faction: 'almoravid',
    cost: { food: 85, gold: 100, iron: 35 },
    desc: 'Fast desert lancers—swift on the flank, but outgunned by late heavy knights.',
    atk: [6, 9], def: 3, hp: 42, mor: 16, shape: 'cavalry', sym: 'horse', spd: 'light_cavalry', chg: 4, up: [9, 8],
  }),

  // -------------------------------------------------------------------------
  // 9. SCOTLAND — Cheap infantry with higher HP than neighbors, thin cavalry roster
  // -------------------------------------------------------------------------
  // Early (5)
  u({
    id: 'highland_clansmen', name: 'Highland Clansmen', rarity: 'common', era: 'early', faction: 'scotland',
    cost: { food: 50, gold: 40, wood: 20 },
    desc: 'Cheap, hardy Scottish infantry with superior HP.',
    atk: [3, 5], def: 1, hp: 42, mor: 14, shape: 'infantry', sym: 'sword', spd: 'light_infantry', up: [5, 0],
  }),
  u({
    id: 'scottish_border_spears', name: 'Border Spearmen', rarity: 'common', era: 'early', faction: 'scotland',
    cost: { food: 55, gold: 40, wood: 30 },
    desc: 'Inexpensive high-HP Scottish spearmen built to blunt English cavalry.',
    atk: [3, 5], def: 2, hp: 42, mor: 14, shape: 'infantry', sym: 'spear', spd: 'medium_infantry', traits: ['spearman'], up: [5, 0],
  }),
  u({
    id: 'highland_archers', name: 'Highland Bowmen', rarity: 'common', era: 'early', faction: 'scotland',
    cost: { food: 55, gold: 40, wood: 35 },
    desc: 'Rugged Scottish hill archers with higher endurance than typical bowmen.',
    atk: [2, 5], melee: [2, 3], def: 1, hp: 28, mor: 13, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 180, up: [5, 0],
  }),
  u({
    id: 'border_reivers', name: 'Border Reivers', rarity: 'rare', era: 'early', faction: 'scotland',
    cost: { food: 70, gold: 65, iron: 15 },
    desc: 'Light Scottish raiding horsemen—fast scouts, though thin against heavy knights.',
    atk: [3, 6], def: 1, hp: 32, mor: 13, shape: 'cavalry', sym: 'horse', spd: 'light_cavalry', chg: 2, up: [7, 0],
  }),
  u({
    id: 'clan_axemen', name: 'Clan Axemen', rarity: 'rare', era: 'early', faction: 'scotland',
    cost: { food: 65, gold: 55, iron: 20 },
    desc: 'Tough, affordable Highland shock warriors boasting towering HP.',
    atk: [4, 7], def: 2, hp: 48, mor: 16, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [6, 0],
  }),
  // Mid (5) — All infantry/ranged, huge HP & cheap
  u({
    id: 'highland_raiders', name: 'Highland Veterans', rarity: 'common', era: 'mid', faction: 'scotland',
    cost: { food: 65, gold: 50, iron: 20 },
    desc: 'Hardened mid-era Scottish swordsmen boasting exceptional HP at low cost.',
    atk: [4, 7], def: 2, hp: 50, mor: 16, shape: 'infantry', sym: 'sword', spd: 'light_infantry', up: [6, 0],
  }),
  u({
    id: 'lowland_bowmen', name: 'Lowland Bowmen', rarity: 'common', era: 'mid', faction: 'scotland',
    cost: { food: 60, gold: 55, wood: 40 },
    desc: 'Sturdy Scottish archers able to trade volleys and endure counterattacks.',
    atk: [4, 6], melee: [2, 4], def: 2, hp: 34, mor: 14, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 195, up: [6, 0],
  }),
  u({
    id: 'schiltron_pikemen', name: 'Schiltron Pikemen', rarity: 'rare', era: 'mid', faction: 'scotland',
    cost: { food: 70, gold: 60, wood: 40, iron: 20 },
    desc: 'Dense, affordable Scottish pike rings with huge HP and anti-cavalry ferocity.',
    atk: [4, 7], def: 3, hp: 54, mor: 17, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [6, 4],
  }),
  u({
    id: 'highland_broadswords', name: 'Highland Broadswords', rarity: 'rare', era: 'mid', faction: 'scotland',
    cost: { food: 70, gold: 70, iron: 30 },
    desc: 'Inexpensive, high-vitality Scottish shock infantry built to outlast heavier knights.',
    atk: [5, 8], def: 3, hp: 56, mor: 17, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [6, 0],
  }),
  u({
    id: 'royal_schiltron_guard', name: 'Royal Schiltron Guard', rarity: 'epic', era: 'mid', faction: 'scotland',
    cost: { food: 75, gold: 80, wood: 40, iron: 35 },
    desc: 'Unbreakable Scottish noble pike wall with massive HP that swallows cavalry charges whole.',
    atk: [5, 9], def: 4, hp: 62, mor: 19, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [7, 5],
  }),
  // Late (5) — Huge HP cheap infantry, no faction cavalry
  u({
    id: 'border_pikemen_sco', name: 'Border Pikemen', rarity: 'common', era: 'late', faction: 'scotland',
    cost: { food: 70, gold: 70, wood: 40, iron: 30 },
    desc: 'Low-cost late Scottish pikemen with remarkable staying power.',
    atk: [5, 8], def: 3, hp: 56, mor: 17, shape: 'infantry', sym: 'spear', spd: 'medium_infantry', traits: ['spearman'], up: [6, 0],
  }),
  u({
    id: 'highland_marksmen_late', name: 'Highland Marksmen', rarity: 'common', era: 'late', faction: 'scotland',
    cost: { food: 65, gold: 70, wood: 40, iron: 20 },
    desc: 'Hardy late Scottish archers who hold their ground even when charged.',
    atk: [5, 8], melee: [3, 5], def: 2, hp: 38, mor: 16, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 205, up: [6, 0],
  }),
  u({
    id: 'galloglass_warriors', name: 'Galloglass Axemen', rarity: 'rare', era: 'late', faction: 'scotland',
    cost: { food: 75, gold: 80, iron: 40 },
    desc: 'Affordable, towering high-HP Highland heavy infantry wielding Lochaber axes.',
    atk: [6, 9], def: 3, hp: 60, mor: 18, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [7, 5],
  }),
  u({
    id: 'crown_pikemen_sco', name: 'Crown Pikemen', rarity: 'rare', era: 'late', faction: 'scotland',
    cost: { food: 80, gold: 85, wood: 40, iron: 40 },
    desc: 'Veteran Scottish royal pikemen boasting massive HP and lethal anti-cavalry reach.',
    atk: [6, 10], def: 4, hp: 62, mor: 19, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [7, 5],
  }),
  u({
    id: 'highland_noblemen', name: 'Highland Claymores', rarity: 'epic', era: 'late', faction: 'scotland',
    cost: { food: 80, gold: 100, iron: 45 },
    desc: 'Fierce late Scottish great-sword infantry with massive 66 HP and relentless charge.',
    atk: [7, 11], def: 3, hp: 66, mor: 20, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [8, 6],
  }),

  // -------------------------------------------------------------------------
  // 10. POLAND — Elite heavy cavalry (Winged/Polish Lancers), mediocre infantry
  // -------------------------------------------------------------------------
  // Early (5)
  u({
    id: 'vistula_footmen', name: 'Vistula Footmen', rarity: 'common', era: 'early', faction: 'poland',
    cost: { food: 65, gold: 40, wood: 20 },
    desc: 'Modest Polish levy infantry holding ground while noble cavalry delivers the blow.',
    atk: [2, 4], def: 2, hp: 30, mor: 11, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [6, 0],
  }),
  u({
    id: 'polish_woodland_archers', name: 'Woodland Archers', rarity: 'common', era: 'early', faction: 'poland',
    cost: { food: 60, gold: 50, wood: 40 },
    desc: 'Nimble forest hunters supporting Polish cavalry wings.',
    atk: [3, 5], melee: [1, 2], def: 1, hp: 24, mor: 12, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 180, up: [6, 0],
  }),
  u({
    id: 'strzelcy_riders', name: 'Strzelcy Riders', rarity: 'rare', era: 'early', faction: 'poland',
    cost: { food: 75, gold: 70, wood: 30 },
    desc: 'Light mounted Polish bowmen harassing enemy flanks before the heavy charge.',
    atk: [3, 6], melee: [2, 3], def: 1, hp: 30, mor: 13, shape: 'cavalry', sym: 'horse_archer', spd: 'light_cavalry', range: 150, chg: 2, up: [7, 0],
  }),
  u({
    id: 'polish_nobles', name: 'Polish Noble Horsemen', rarity: 'rare', era: 'early', faction: 'poland',
    cost: { food: 90, gold: 100, iron: 40 },
    desc: 'Fierce early Polish heavy cavalry that shatter flanks on the charge.',
    atk: [5, 8], def: 3, hp: 40, mor: 16, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 4, up: [9, 8],
  }),
  u({
    id: 'piast_heavy_lancers', name: 'Piast Heavy Lancers', rarity: 'epic', era: 'early', faction: 'poland',
    cost: { food: 100, gold: 115, iron: 50 },
    desc: 'Elite early Polish shock knights—feared across Eastern Europe for their charge.',
    atk: [6, 9], def: 3, hp: 44, mor: 17, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [10, 11],
  }),
  // Mid (5)
  u({
    id: 'ducal_spearmen_pol', name: 'Ducal Spearmen', rarity: 'common', era: 'mid', faction: 'poland',
    cost: { food: 70, gold: 65, wood: 40, iron: 20 },
    desc: 'Serviceable Polish spearmen screening royal cavalry camps.',
    atk: [4, 6], def: 3, hp: 38, mor: 14, shape: 'infantry', sym: 'spear', spd: 'medium_infantry', traits: ['spearman'], up: [7, 0],
  }),
  u({
    id: 'krakow_crossbowmen', name: 'Krakow Crossbowmen', rarity: 'common', era: 'mid', faction: 'poland',
    cost: { food: 70, gold: 70, wood: 40, iron: 20 },
    desc: 'City-trained Polish crossbowmen providing steady ranged support.',
    atk: [4, 7], melee: [2, 3], def: 2, hp: 29, mor: 13, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 195, up: [6, 0],
  }),
  u({
    id: 'polish_knights', name: 'Polish Heavy Knights', rarity: 'rare', era: 'mid', faction: 'poland',
    cost: { food: 100, gold: 110, iron: 50 },
    desc: 'Armored Polish lancers trained to break lines with relentless shock charges.',
    atk: [6, 9], def: 4, hp: 46, mor: 17, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [10, 10],
  }),
  u({
    id: 'baltic_horse_archers', name: 'Lithuanian Horse Archers', rarity: 'rare', era: 'mid', faction: 'poland',
    cost: { food: 80, gold: 85, wood: 30 },
    desc: 'Fast eastern mounted archers softening formations for Polish lancers.',
    atk: [4, 7], melee: [2, 4], def: 2, hp: 34, mor: 15, shape: 'cavalry', sym: 'horse_archer', spd: 'light_cavalry', range: 165, chg: 3, up: [8, 0],
  }),
  u({
    id: 'crown_heavy_lancers_pol', name: 'Crown Heavy Lancers', rarity: 'epic', era: 'mid', faction: 'poland',
    cost: { food: 110, gold: 135, iron: 65 },
    desc: 'Elite mid-era Polish noble heavy cavalry with thunderous lance impact.',
    atk: [7, 10], def: 4, hp: 52, mor: 19, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 6, up: [11, 13],
  }),
  // Late (5)
  u({
    id: 'polish_foot_retainers', name: 'Polish Foot Retainers', rarity: 'common', era: 'late', faction: 'poland',
    cost: { food: 80, gold: 80, iron: 40 },
    desc: 'Modest late Polish infantry holding the center while Hussaria decide the field.',
    atk: [5, 8], def: 3, hp: 44, mor: 16, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [8, 0],
  }),
  u({
    id: 'vistula_arquebusiers', name: 'Vistula Arquebusiers', rarity: 'rare', era: 'late', faction: 'poland',
    cost: { food: 80, gold: 105, iron: 50 },
    desc: 'Late Polish gunpowder footmen disrupting enemy pikemen before cavalry charges.',
    atk: [6, 10], melee: [2, 3], def: 2, hp: 34, mor: 16, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 200, traits: ['gunpowder'], up: [7, 8],
  }),
  u({
    id: 'pancerni_lancers', name: 'Pancerni Lancers', rarity: 'rare', era: 'late', faction: 'poland',
    cost: { food: 100, gold: 125, iron: 55 },
    desc: 'Mail-armored Polish noble cavalry combining rapid movement with lethal shock.',
    atk: [7, 11], def: 4, hp: 50, mor: 18, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [11, 11],
  }),
  u({
    id: 'winged_lancers', name: 'Royal Polish Lancers', rarity: 'epic', era: 'late', faction: 'poland',
    cost: { food: 110, gold: 145, iron: 70 },
    desc: 'Devastating late-era Polish elite heavy cavalry with terrifying lance charge.',
    atk: [8, 12], def: 5, hp: 56, mor: 20, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 6, up: [12, 14],
  }),
  u({
    id: 'royal_banner_knights', name: 'Polish Winged Hussaria', rarity: 'epic', era: 'late', faction: 'poland',
    cost: { food: 115, gold: 160, iron: 70 },
    desc: 'Legendary Polish shock cavalry whose thundering lances shatter any formation.',
    atk: [9, 13], def: 5, hp: 58, mor: 21, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 7, up: [12, 15],
  }),

  // -------------------------------------------------------------------------
  // 11. HUNGARY — Strong heavy cavalry and horse archers, weak early infantry
  // -------------------------------------------------------------------------
  // Early (5) — Weak early infantry, strong horse archers & heavy cav
  u({
    id: 'danube_foot_levy', name: 'Danube Foot Levy', rarity: 'common', era: 'early', faction: 'hungary',
    cost: { food: 60, gold: 35, wood: 20 },
    desc: 'Lightly armored early Hungarian foot levy—fragile compared to Hungary’s famed horse.',
    atk: [2, 4], def: 1, hp: 26, mor: 10, shape: 'infantry', sym: 'sword', spd: 'light_infantry', up: [5, 0],
  }),
  u({
    id: 'magyar_cavalry', name: 'Magyar Horse Archers', rarity: 'common', era: 'early', faction: 'hungary',
    cost: { food: 70, gold: 70, wood: 30 },
    desc: 'Swift Carpathian mounted bowmen continuing Hungary’s steppe heritage.',
    atk: [3, 6], melee: [2, 3], def: 1, hp: 29, mor: 14, shape: 'cavalry', sym: 'horse_archer', spd: 'light_cavalry', range: 165, chg: 2, up: [7, 0],
  }),
  u({
    id: 'szekely_raiders', name: 'Szekely Horse Archers', rarity: 'rare', era: 'early', faction: 'hungary',
    cost: { food: 80, gold: 80, wood: 35 },
    desc: 'Elite frontier horse archers firing deadly recurve volleys on the gallop.',
    atk: [4, 7], melee: [2, 4], def: 2, hp: 33, mor: 15, shape: 'cavalry', sym: 'horse_archer', spd: 'light_cavalry', range: 170, chg: 3, up: [8, 0],
  }),
  u({
    id: 'carpathian_lancers', name: 'Carpathian Lancers', rarity: 'rare', era: 'early', faction: 'hungary',
    cost: { food: 85, gold: 90, iron: 35 },
    desc: 'Armored Hungarian shock horsemen sweeping across the plains.',
    atk: [5, 8], def: 3, hp: 38, mor: 15, shape: 'cavalry', sym: 'horse', spd: 'medium_cavalry', chg: 4, up: [9, 8],
  }),
  u({
    id: 'arpad_royal_knights', name: 'Arpad Royal Knights', rarity: 'epic', era: 'early', faction: 'hungary',
    cost: { food: 100, gold: 110, iron: 45 },
    desc: 'Heavily armored royal Hungarian heavy cavalry smashing through enemy ranks.',
    atk: [6, 9], def: 3, hp: 44, mor: 17, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [10, 10],
  }),
  // Mid (5)
  u({
    id: 'croatian_axemen', name: 'Croatian Axemen', rarity: 'common', era: 'mid', faction: 'hungary',
    cost: { food: 70, gold: 65, iron: 25 },
    desc: 'Sturdy Balkan foot soldiers bolstering mid-era Hungarian infantry lines.',
    atk: [4, 7], def: 3, hp: 40, mor: 15, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [7, 0],
  }),
  u({
    id: 'cuman_horse_archers', name: 'Cuman Horse Archers', rarity: 'common', era: 'mid', faction: 'hungary',
    cost: { food: 75, gold: 80, wood: 35 },
    desc: 'Swift steppe-allied mounted archers harassing foes from every angle.',
    atk: [4, 7], melee: [2, 4], def: 2, hp: 34, mor: 15, shape: 'cavalry', sym: 'horse_archer', spd: 'light_cavalry', range: 170, chg: 2, up: [8, 0],
  }),
  u({
    id: 'hungarian_nobles', name: 'Hungarian Noble Archers', rarity: 'rare', era: 'mid', faction: 'hungary',
    cost: { food: 90, gold: 100, wood: 35, iron: 30 },
    desc: 'Armored Hungarian horse archers blending steppe agility with European steel.',
    atk: [5, 8], melee: [3, 5], def: 3, hp: 38, mor: 17, shape: 'cavalry', sym: 'horse_archer', spd: 'medium_cavalry', range: 180, chg: 3, up: [9, 8],
  }),
  u({
    id: 'danube_heavy_lancers', name: 'Royal Banner Lancers', rarity: 'rare', era: 'mid', faction: 'hungary',
    cost: { food: 100, gold: 115, iron: 55 },
    desc: 'Armored Hungarian heavy lancers breaking lines on the Carpathian plains.',
    atk: [6, 9], def: 4, hp: 48, mor: 18, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [10, 11],
  }),
  u({
    id: 'st_stephen_knights', name: 'Knights of St. Stephen', rarity: 'epic', era: 'mid', faction: 'hungary',
    cost: { food: 110, gold: 135, iron: 65 },
    desc: 'Elite mid-era Hungarian heavy cavalry revered for fearless shock charges.',
    atk: [7, 10], def: 4, hp: 52, mor: 19, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 6, up: [11, 13],
  }),
  // Late (5)
  u({
    id: 'pavise_crossbowmen_hun', name: 'Carpathian Crossbowmen', rarity: 'common', era: 'late', faction: 'hungary',
    cost: { food: 75, gold: 95, wood: 40, iron: 30 },
    desc: 'Disciplined late Hungarian pavise crossbowmen backing up heavy cavalry charges.',
    atk: [6, 9], melee: [2, 4], def: 3, hp: 36, mor: 16, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 205, up: [7, 0],
  }),
  u({
    id: 'black_army_infantry', name: 'Black Army Foot', rarity: 'rare', era: 'late', faction: 'hungary',
    cost: { food: 90, gold: 105, iron: 55 },
    desc: 'Professional mercenary heavy infantry of Hungary’s famed Black Army.',
    atk: [6, 10], def: 4, hp: 50, mor: 18, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [9, 8],
  }),
  u({
    id: 'magyar_hussars', name: 'Magyar Light Hussars', rarity: 'rare', era: 'late', faction: 'hungary',
    cost: { food: 90, gold: 110, wood: 35, iron: 30 },
    desc: 'Blistering late-era Hungarian horse archers and skirmishers raiding enemy flanks.',
    atk: [6, 10], melee: [3, 5], def: 3, hp: 42, mor: 18, shape: 'cavalry', sym: 'horse_archer', spd: 'light_cavalry', range: 185, chg: 4, up: [9, 9],
  }),
  u({
    id: 'black_army_handgunners', name: 'Black Army Handgunners', rarity: 'rare', era: 'late', faction: 'hungary',
    cost: { food: 80, gold: 115, iron: 55 },
    desc: 'Early Central European gunpowder infantry fielded by Hungary’s standing army.',
    atk: [7, 11], melee: [2, 4], def: 2, hp: 35, mor: 17, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 205, traits: ['gunpowder'], up: [8, 9],
  }),
  u({
    id: 'black_army_knights', name: 'Black Army Knights', rarity: 'epic', era: 'late', faction: 'hungary',
    cost: { food: 110, gold: 145, iron: 70 },
    desc: 'Feared late Hungarian mercenary heavy cavalry clad in blackened plate.',
    atk: [8, 12], def: 5, hp: 56, mor: 20, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 6, up: [12, 14],
  }),

  // -------------------------------------------------------------------------
  // 12. EGYPTIAN CALIPHATE — Strong Mamluk cavalry, weaker late infantry
  // -------------------------------------------------------------------------
  // Early (5)
  u({
    id: 'nubian_spearmen', name: 'Nubian Spearmen', rarity: 'common', era: 'early', faction: 'egypt',
    cost: { food: 65, gold: 45, wood: 30 },
    desc: 'Steadfast Nile spearmen defending Egyptian ranks from enemy charges.',
    atk: [3, 5], def: 2, hp: 35, mor: 14, shape: 'infantry', sym: 'spear', spd: 'light_infantry', traits: ['spearman'], up: [6, 0],
  }),
  u({
    id: 'nile_bowmen', name: 'Nile Bowmen', rarity: 'common', era: 'early', faction: 'egypt',
    cost: { food: 60, gold: 50, wood: 35 },
    desc: 'Agile Egyptian composite-bow archers defending the Levant and Delta.',
    atk: [3, 5], melee: [2, 3], def: 1, hp: 26, mor: 12, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 180, up: [6, 0],
  }),
  u({
    id: 'bedouin_riders', name: 'Bedouin Riders', rarity: 'common', era: 'early', faction: 'egypt',
    cost: { food: 75, gold: 65, iron: 20 },
    desc: 'Swift desert light cavalry scouting ahead of Fatimid armies.',
    atk: [4, 6], def: 2, hp: 32, mor: 14, shape: 'cavalry', sym: 'horse', spd: 'light_cavalry', chg: 3, up: [8, 0],
  }),
  u({
    id: 'fatimid_lancers', name: 'Fatimid Lancers', rarity: 'rare', era: 'early', faction: 'egypt',
    cost: { food: 80, gold: 90, iron: 35 },
    desc: 'Well-trained Egyptian cavalry precursors to the famed Mamluks.',
    atk: [5, 8], def: 3, hp: 38, mor: 15, shape: 'cavalry', sym: 'horse', spd: 'medium_cavalry', chg: 4, up: [9, 7],
  }),
  u({
    id: 'cairo_ghulam_cavalry', name: 'Cairo Ghulam Cavalry', rarity: 'epic', era: 'early', faction: 'egypt',
    cost: { food: 95, gold: 110, iron: 45 },
    desc: 'Armored elite household cavalry of Cairo—lethal in both shock and melee.',
    atk: [6, 9], def: 3, hp: 44, mor: 17, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [10, 10],
  }),
  // Mid (5)
  u({
    id: 'ayyubid_footmen', name: 'Ayyubid Footmen', rarity: 'common', era: 'mid', faction: 'egypt',
    cost: { food: 70, gold: 65, iron: 25 },
    desc: 'Disciplined Levantine infantry holding the line for Mamluk charges.',
    atk: [4, 7], def: 3, hp: 40, mor: 15, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [7, 0],
  }),
  u({
    id: 'delta_composite_archers', name: 'Delta Composite Archers', rarity: 'common', era: 'mid', faction: 'egypt',
    cost: { food: 70, gold: 70, wood: 40 },
    desc: 'Skilled Egyptian foot archers loosing rapid composite-bow volleys.',
    atk: [4, 7], melee: [2, 3], def: 2, hp: 29, mor: 14, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 195, up: [6, 0],
  }),
  u({
    id: 'mamluk_horse_archers', name: 'Mamluk Horse Archers', rarity: 'rare', era: 'mid', faction: 'egypt',
    cost: { food: 90, gold: 105, wood: 40, iron: 30 },
    desc: 'Elite Egyptian mounted archers trained in both composite bows and sabres.',
    atk: [5, 8], melee: [3, 5], def: 3, hp: 38, mor: 17, shape: 'cavalry', sym: 'horse_archer', spd: 'medium_cavalry', range: 175, chg: 3, up: [9, 8],
  }),
  u({
    id: 'bahri_mamluk_lancers', name: 'Bahri Mamluk Lancers', rarity: 'rare', era: 'mid', faction: 'egypt',
    cost: { food: 95, gold: 115, iron: 50 },
    desc: 'Armored Nile-island Mamluk shock horsemen devastating crusader lines.',
    atk: [6, 9], def: 4, hp: 46, mor: 18, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [10, 10],
  }),
  u({
    id: 'mamluk_cavalry', name: 'Mamluk Cavalry', rarity: 'epic', era: 'mid', faction: 'egypt',
    cost: { food: 100, gold: 130, iron: 55 },
    desc: 'Elite armored Egyptian cavalry equally deadly in lance charge and sustained melee.',
    atk: [7, 10], def: 4, hp: 50, mor: 19, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [11, 12],
  }),
  // Late (5) — Dominant Mamluk cavalry, weaker late infantry
  u({
    id: 'cairo_levy_foot', name: 'Cairo Levy Foot', rarity: 'common', era: 'late', faction: 'egypt',
    cost: { food: 70, gold: 65, iron: 25 },
    desc: 'Lightly armored late Egyptian footmen—outmatched by European plate, meant to screen Mamluks.',
    atk: [5, 7], def: 2, hp: 38, mor: 14, shape: 'infantry', sym: 'sword', spd: 'light_infantry', up: [7, 0],
  }),
  u({
    id: 'desert_archers_late', name: 'Nile Composite Archers', rarity: 'common', era: 'late', faction: 'egypt',
    cost: { food: 70, gold: 80, wood: 40 },
    desc: 'Fast desert foot archers supporting Egypt’s Mamluk heavy horse.',
    atk: [6, 9], melee: [2, 4], def: 2, hp: 32, mor: 15, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 205, up: [7, 0],
  }),
  u({
    id: 'veteran_mamluk_archers', name: 'Veteran Mamluk Archers', rarity: 'rare', era: 'late', faction: 'egypt',
    cost: { food: 95, gold: 115, wood: 35, iron: 40 },
    desc: 'Armored late Mamluk horse archers deadly at range and fierce in pursuit.',
    atk: [7, 10], melee: [4, 6], def: 4, hp: 44, mor: 18, shape: 'cavalry', sym: 'horse_archer', spd: 'medium_cavalry', range: 185, chg: 4, up: [10, 10],
  }),
  u({
    id: 'burji_mamluks', name: 'Burji Mamluk Lancers', rarity: 'rare', era: 'late', faction: 'egypt',
    cost: { food: 105, gold: 130, iron: 60 },
    desc: 'Heavily barded Circassian Mamluk lancers breaking enemy lines with disciplined charges.',
    atk: [8, 11], def: 5, hp: 52, mor: 19, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [11, 12],
  }),
  u({
    id: 'royal_mamluks', name: 'Royal Mamluks', rarity: 'epic', era: 'late', faction: 'egypt',
    cost: { food: 115, gold: 145, iron: 70 },
    desc: 'The Sultan’s finest armored heavy cavalry—masters of lance, mace, and horse.',
    atk: [9, 13], def: 5, hp: 58, mor: 21, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 6, up: [12, 14],
  }),

  // -------------------------------------------------------------------------
  // 13. SELJUK TURKS — Strong gunpowder & ranged, elite horse archers, poor early heavy infantry
  // -------------------------------------------------------------------------
  // Early (5) — No heavy infantry; strong horse archers & bowmen
  u({
    id: 'turkoman_raiders', name: 'Turkoman Horse Archers', rarity: 'common', era: 'early', faction: 'seljuk',
    cost: { food: 70, gold: 60, wood: 30 },
    desc: 'Fast Seljuk steppe riders who rain arrows while circling slower armies.',
    atk: [3, 6], melee: [1, 3], def: 1, hp: 28, mor: 14, shape: 'cavalry', sym: 'horse_archer', spd: 'light_cavalry', range: 165, chg: 2, up: [7, 0],
  }),
  u({
    id: 'anatolian_bowmen_early', name: 'Anatolian Bowmen', rarity: 'common', era: 'early', faction: 'seljuk',
    cost: { food: 60, gold: 50, wood: 40 },
    desc: 'Accurate Seljuk foot archers loosing swift recurve-bow volleys.',
    atk: [3, 6], melee: [1, 2], def: 1, hp: 25, mor: 13, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 190, up: [6, 0],
  }),
  u({
    id: 'azab_skirmish_foot', name: 'Azab Skirmish Foot', rarity: 'common', era: 'early', faction: 'seljuk',
    cost: { food: 60, gold: 40, iron: 15 },
    desc: 'Lightly armored early Turkish infantry—fast but fragile in heavy melee.',
    atk: [3, 5], def: 1, hp: 28, mor: 12, shape: 'infantry', sym: 'sword', spd: 'light_infantry', up: [5, 0],
  }),
  u({
    id: 'oghuz_horse_archers', name: 'Oghuz Horse Archers', rarity: 'rare', era: 'early', faction: 'seljuk',
    cost: { food: 80, gold: 80, wood: 35 },
    desc: 'Veteran steppe horse archers dominating open battles with mobile fire.',
    atk: [4, 7], melee: [2, 4], def: 2, hp: 33, mor: 15, shape: 'cavalry', sym: 'horse_archer', spd: 'light_cavalry', range: 175, chg: 3, up: [8, 0],
  }),
  u({
    id: 'sultan_ghulam_archers', name: 'Sultan’s Ghulam Archers', rarity: 'epic', era: 'early', faction: 'seljuk',
    cost: { food: 90, gold: 105, wood: 35, iron: 30 },
    desc: 'Armored royal Turkish horse archers excelling at both archery and close sabre charges.',
    atk: [5, 8], melee: [3, 5], def: 3, hp: 38, mor: 17, shape: 'cavalry', sym: 'horse_archer', spd: 'medium_cavalry', range: 180, chg: 3, up: [9, 9],
  }),
  // Mid (5)
  u({
    id: 'anatolian_spearmen', name: 'Anatolian Spearmen', rarity: 'common', era: 'mid', faction: 'seljuk',
    cost: { food: 70, gold: 65, wood: 40 },
    desc: 'Agile Seljuk light spearmen screening archer corps from enemy knights.',
    atk: [4, 6], def: 2, hp: 38, mor: 14, shape: 'infantry', sym: 'spear', spd: 'light_infantry', traits: ['spearman'], up: [6, 0],
  }),
  u({
    id: 'anatolian_archers', name: 'Anatolian Archers', rarity: 'rare', era: 'mid', faction: 'seljuk',
    cost: { food: 70, gold: 80, wood: 45 },
    desc: 'Skilled Seljuk foot archers delivering rapid high-velocity arrow storms.',
    atk: [5, 8], melee: [2, 3], def: 2, hp: 30, mor: 15, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 215, up: [6, 5],
  }),
  u({
    id: 'anatolian_sipahis', name: 'Anatolian Sipahis', rarity: 'rare', era: 'mid', faction: 'seljuk',
    cost: { food: 90, gold: 100, iron: 40 },
    desc: 'Armored Turkish noble lancers striking swiftly after horse-archer volleys.',
    atk: [5, 9], def: 3, hp: 44, mor: 16, shape: 'cavalry', sym: 'horse', spd: 'medium_cavalry', chg: 4, up: [9, 0],
  }),
  u({
    id: 'naphtha_grenadiers', name: 'Naphtha Grenadiers', rarity: 'rare', era: 'mid', faction: 'seljuk',
    cost: { food: 70, gold: 95, iron: 40 },
    desc: 'Early incendiary & black-powder skirmishers shattering armor and morale at close range.',
    atk: [6, 10], melee: [2, 3], def: 2, hp: 30, mor: 15, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 175, traits: ['gunpowder'], up: [7, 7],
  }),
  u({
    id: 'seljuk_heavy_horse_archers', name: 'Qapukulu Horse Archers', rarity: 'epic', era: 'mid', faction: 'seljuk',
    cost: { food: 95, gold: 115, wood: 40, iron: 40 },
    desc: 'Armored Seljuk elite horse archers dominating open plains with relentless fire.',
    atk: [6, 9], melee: [3, 5], def: 3, hp: 42, mor: 18, shape: 'cavalry', sym: 'horse_archer', spd: 'medium_cavalry', range: 190, chg: 3, up: [9, 10],
  }),
  // Late (5) — Dominant gunpowder, ranged & horse archers
  u({
    id: 'azab_archers_late', name: 'Azab Composite Archers', rarity: 'common', era: 'late', faction: 'seljuk',
    cost: { food: 70, gold: 85, wood: 40 },
    desc: 'Rapid-firing Turkish foot archers blanketing enemy lines in arrows.',
    atk: [6, 9], melee: [2, 4], def: 2, hp: 34, mor: 16, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 210, up: [7, 0],
  }),
  u({
    id: 'janissary_bowmen', name: 'Janissary Bowmen', rarity: 'rare', era: 'late', faction: 'seljuk',
    cost: { food: 80, gold: 105, wood: 45, iron: 30 },
    desc: 'Disciplined elite Turkish archers with exceptional 225 range and steady morale.',
    atk: [7, 10], melee: [3, 5], def: 3, hp: 38, mor: 18, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 225, up: [8, 8],
  }),
  u({
    id: 'sipahi_lancers', name: 'Sipahi Cavalry', rarity: 'rare', era: 'late', faction: 'seljuk',
    cost: { food: 100, gold: 120, iron: 50 },
    desc: 'Armored Anatolian noble cavalry striking swiftly after gunpowder volleys.',
    atk: [7, 10], def: 4, hp: 48, mor: 18, shape: 'cavalry', sym: 'horse', spd: 'medium_cavalry', chg: 5, up: [10, 0],
  }),
  u({
    id: 'turkish_arquebusiers', name: 'Anatolian Arquebusiers', rarity: 'rare', era: 'late', faction: 'seljuk',
    cost: { food: 80, gold: 115, iron: 60 },
    desc: 'Well-drilled Turkish matchlock troops unleashing devastating armor-piercing volleys.',
    atk: [7, 11], melee: [2, 4], def: 2, hp: 36, mor: 17, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 215, traits: ['gunpowder'], up: [8, 9],
  }),
  u({
    id: 'janissary_musketeers', name: 'Janissary Musketeers', rarity: 'epic', era: 'late', faction: 'seljuk',
    cost: { food: 90, gold: 135, iron: 70 },
    desc: 'Elite Turkish gunpowder corps combining disciplined 230-range musket volleys with fierce morale.',
    atk: [8, 13], melee: [3, 5], def: 3, hp: 42, mor: 20, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 230, traits: ['gunpowder'], up: [9, 11],
  }),

  // -------------------------------------------------------------------------
  // 14. DENMARK — Cheap and strong infantry (Huscarls / Norse Axemen)
  // -------------------------------------------------------------------------
  // Early (5)
  u({
    id: 'norse_axemen', name: 'Danish Axemen', rarity: 'common', era: 'early', faction: 'denmark',
    cost: { food: 50, gold: 40, iron: 20 },
    desc: 'Cheap, hard-hitting Danish infantry wielding bearded axes.',
    atk: [4, 6], def: 2, hp: 36, mor: 14, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [5, 0],
  }),
  u({
    id: 'nordic_spearwall', name: 'Nordic Spearwall', rarity: 'common', era: 'early', faction: 'denmark',
    cost: { food: 55, gold: 35, wood: 30 },
    desc: 'Affordable, sturdy Scandinavian shieldwall spearmen repelling cavalry.',
    atk: [3, 5], def: 3, hp: 36, mor: 14, shape: 'infantry', sym: 'spear', spd: 'medium_infantry', traits: ['spearman'], up: [5, 0],
  }),
  u({
    id: 'norse_bowmen', name: 'Nordic Bowmen', rarity: 'common', era: 'early', faction: 'denmark',
    cost: { food: 55, gold: 40, wood: 35 },
    desc: 'Hardy northern archers skilled in coastal raids and skirmishes.',
    atk: [3, 5], melee: [2, 3], def: 1, hp: 26, mor: 13, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 180, up: [5, 0],
  }),
  u({
    id: 'danish_huscarls', name: 'Nordic Huscarls', rarity: 'rare', era: 'early', faction: 'denmark',
    cost: { food: 60, gold: 50, iron: 30 },
    desc: 'Stalwart northern shieldwall infantry with high durability at low cost.',
    atk: [4, 7], def: 3, hp: 40, mor: 16, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [6, 4],
  }),
  u({
    id: 'royal_dane_axe_guard', name: 'Royal Dane-Axe Guard', rarity: 'epic', era: 'early', faction: 'denmark',
    cost: { food: 70, gold: 70, iron: 35 },
    desc: 'Fearsome two-handed axemen cleaving shields apart at remarkably modest cost.',
    atk: [6, 9], def: 3, hp: 44, mor: 18, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [7, 5],
  }),
  // Mid (5)
  u({
    id: 'danish_raiders', name: 'Nordic Swordsmen', rarity: 'common', era: 'mid', faction: 'denmark',
    cost: { food: 60, gold: 50, iron: 30 },
    desc: 'Affordable, high-impact Danish infantry excelling in close-quarters melee.',
    atk: [5, 7], def: 3, hp: 42, mor: 15, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [6, 0],
  }),
  u({
    id: 'baltic_crossbowmen', name: 'Baltic Crossbowmen', rarity: 'common', era: 'mid', faction: 'denmark',
    cost: { food: 65, gold: 65, wood: 35, iron: 20 },
    desc: 'Reliable Scandinavian crossbowmen supporting advancing axemen.',
    atk: [4, 7], melee: [2, 3], def: 2, hp: 30, mor: 14, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 195, up: [6, 0],
  }),
  u({
    id: 'obudshaer_spearmen', name: 'Obudshaer Spearmen', rarity: 'rare', era: 'mid', faction: 'denmark',
    cost: { food: 65, gold: 60, wood: 30, iron: 30 },
    desc: 'Cheap, heavily armored Danish polearm infantry with fierce anti-cavalry bite.',
    atk: [5, 7], def: 4, hp: 46, mor: 16, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [6, 4],
  }),
  u({
    id: 'jutland_heavy_axemen', name: 'Jutland Heavy Axemen', rarity: 'rare', era: 'mid', faction: 'denmark',
    cost: { food: 70, gold: 70, iron: 35 },
    desc: 'Inexpensive Danish heavy infantry shattering armor with sweeping battle-axes.',
    atk: [6, 9], def: 4, hp: 48, mor: 17, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [7, 4],
  }),
  u({
    id: 'valdemars_knights', name: 'Valdemar’s Knights', rarity: 'epic', era: 'mid', faction: 'denmark',
    cost: { food: 95, gold: 115, iron: 55 },
    desc: 'Crusading Danish heavy cavalry forged during the Baltic campaigns.',
    atk: [6, 9], def: 4, hp: 48, mor: 18, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 4, up: [10, 10],
  }),
  // Late (5)
  u({
    id: 'kalmar_heavy_foot', name: 'Kalmar Heavy Foot', rarity: 'common', era: 'late', faction: 'denmark',
    cost: { food: 70, gold: 70, iron: 40 },
    desc: 'Cheap, sturdy late Scandinavian heavy infantry anchoring the Kalmar line.',
    atk: [6, 9], def: 4, hp: 48, mor: 17, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [7, 0],
  }),
  u({
    id: 'kalmar_crossbowmen', name: 'Kalmar Crossbowmen', rarity: 'common', era: 'late', faction: 'denmark',
    cost: { food: 70, gold: 80, wood: 35, iron: 25 },
    desc: 'Well-armored northern crossbowmen backing up Danish halberds.',
    atk: [6, 9], melee: [2, 4], def: 3, hp: 36, mor: 16, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 205, up: [7, 0],
  }),
  u({
    id: 'nordic_halberdiers', name: 'Nordic Halberdiers', rarity: 'rare', era: 'late', faction: 'denmark',
    cost: { food: 75, gold: 80, iron: 45 },
    desc: 'Low-cost, rugged Scandinavian polearm troops built to repel imperial knights.',
    atk: [6, 9], def: 4, hp: 50, mor: 18, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [7, 5],
  }),
  u({
    id: 'baltic_handgunners', name: 'Baltic Handgunners', rarity: 'rare', era: 'late', faction: 'denmark',
    cost: { food: 80, gold: 100, iron: 50 },
    desc: 'Late Scandinavian gunpowder troops delivering punchy volleys at moderate cost.',
    atk: [7, 10], melee: [2, 4], def: 2, hp: 35, mor: 16, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 200, traits: ['gunpowder'], up: [7, 7],
  }),
  u({
    id: 'norse_war_clerics', name: 'Royal Danish Guard', rarity: 'epic', era: 'late', faction: 'denmark',
    cost: { food: 80, gold: 100, iron: 50 },
    desc: 'Inexpensive yet devastating late Danish heavy infantry in plate and mail.',
    atk: [7, 11], def: 5, hp: 54, mor: 19, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [8, 6],
  }),

  // -------------------------------------------------------------------------
  // 15. KIEVAN RUS — Strong cavalry and horse archers, weak early infantry
  // -------------------------------------------------------------------------
  // Early (5) — Weak early infantry, strong cav & horse archers
  u({
    id: 'smerd_levy_foot', name: 'Smerd Levy Foot', rarity: 'common', era: 'early', faction: 'kievan_rus',
    cost: { food: 60, gold: 35, wood: 20 },
    desc: 'Inexpensive early Rus foot levy—fragile in melee, meant to hold until cavalry arrives.',
    atk: [2, 4], def: 1, hp: 26, mor: 10, shape: 'infantry', sym: 'sword', spd: 'light_infantry', up: [5, 0],
  }),
  u({
    id: 'rus_steppe_archers', name: 'Steppe Horse Archers', rarity: 'common', era: 'early', faction: 'kievan_rus',
    cost: { food: 70, gold: 70, wood: 30 },
    desc: 'Swift Rus-allied mounted archers skirmishing across the vast eastern plains.',
    atk: [3, 6], melee: [2, 3], def: 1, hp: 29, mor: 14, shape: 'cavalry', sym: 'horse_archer', spd: 'light_cavalry', range: 160, chg: 2, up: [7, 0],
  }),
  u({
    id: 'kievan_bowmen', name: 'Kievan Bowmen', rarity: 'common', era: 'early', faction: 'kievan_rus',
    cost: { food: 60, gold: 50, wood: 35 },
    desc: 'Dependable forest bowmen defending Rus river towns.',
    atk: [3, 5], melee: [1, 2], def: 1, hp: 25, mor: 12, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 180, up: [6, 0],
  }),
  u({
    id: 'druzhina_cavalry', name: 'Druzhina Retinue', rarity: 'rare', era: 'early', faction: 'kievan_rus',
    cost: { food: 80, gold: 90, iron: 40 },
    desc: 'Armored princely Rus cavalry with balanced speed and melee punch.',
    atk: [5, 8], def: 3, hp: 38, mor: 15, shape: 'cavalry', sym: 'horse', spd: 'medium_cavalry', chg: 4, up: [9, 7],
  }),
  u({
    id: 'princely_druzhina', name: 'Princely Druzhina', rarity: 'epic', era: 'early', faction: 'kievan_rus',
    cost: { food: 95, gold: 110, iron: 45 },
    desc: 'Elite heavy Rus noble cavalry sworn to the Grand Prince of Kiev.',
    atk: [6, 9], def: 3, hp: 44, mor: 17, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [10, 10],
  }),
  // Mid (5)
  u({
    id: 'novgorod_spearmen', name: 'Novgorod Spearmen', rarity: 'common', era: 'mid', faction: 'kievan_rus',
    cost: { food: 70, gold: 65, wood: 35, iron: 20 },
    desc: 'Sturdy northern Rus spearmen defending trade cities against horsemen.',
    atk: [4, 6], def: 3, hp: 40, mor: 15, shape: 'infantry', sym: 'spear', spd: 'medium_infantry', traits: ['spearman'], up: [7, 0],
  }),
  u({
    id: 'dismounted_druzhina', name: 'Dismounted Druzhina', rarity: 'rare', era: 'mid', faction: 'kievan_rus',
    cost: { food: 80, gold: 90, iron: 45 },
    desc: 'Armored Rus axe-and-shield footmen reinforcing mid-era battle lines.',
    atk: [5, 8], def: 3, hp: 44, mor: 16, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [8, 6],
  }),
  u({
    id: 'boyar_sons', name: 'Boyar Horse Archers', rarity: 'rare', era: 'mid', faction: 'kievan_rus',
    cost: { food: 90, gold: 100, wood: 35, iron: 30 },
    desc: 'Armored Rus noble mounted archers lethal both at range and in pursuit.',
    atk: [5, 8], melee: [3, 5], def: 3, hp: 38, mor: 16, shape: 'cavalry', sym: 'horse_archer', spd: 'medium_cavalry', range: 175, chg: 3, up: [9, 8],
  }),
  u({
    id: 'rus_steppe_lancers', name: 'Steppe Lancers', rarity: 'rare', era: 'mid', faction: 'kievan_rus',
    cost: { food: 85, gold: 100, iron: 40 },
    desc: 'Fast eastern shock cavalry sweeping around enemy flanks.',
    atk: [6, 9], def: 3, hp: 42, mor: 16, shape: 'cavalry', sym: 'horse', spd: 'medium_cavalry', chg: 4, up: [9, 8],
  }),
  u({
    id: 'boyar_heavy_retinue', name: 'Boyar Heavy Retinue', rarity: 'epic', era: 'mid', faction: 'kievan_rus',
    cost: { food: 100, gold: 125, iron: 55 },
    desc: 'Heavily armored mid-era Rus noble cavalry breaking lines across the steppe.',
    atk: [6, 10], def: 4, hp: 50, mor: 18, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [11, 11],
  }),
  // Late (5)
  u({
    id: 'kievan_crossbowmen', name: 'Kievan Crossbowmen', rarity: 'common', era: 'late', faction: 'kievan_rus',
    cost: { food: 75, gold: 85, wood: 40, iron: 25 },
    desc: 'Dependable late Rus crossbowmen supporting Boyar cavalry wings.',
    atk: [6, 9], melee: [2, 4], def: 3, hp: 35, mor: 16, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 200, up: [7, 0],
  }),
  u({
    id: 'berdiche_axemen', name: 'Berdiche Guards', rarity: 'rare', era: 'late', faction: 'kievan_rus',
    cost: { food: 90, gold: 100, iron: 50 },
    desc: 'Stalwart late Rus poleaxe infantry guarding the flanks of Boyar cavalry.',
    atk: [6, 9], def: 4, hp: 48, mor: 17, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [8, 7],
  }),
  u({
    id: 'dvoryane_horse_archers', name: 'Dvoryane Horse Archers', rarity: 'rare', era: 'late', faction: 'kievan_rus',
    cost: { food: 95, gold: 115, wood: 35, iron: 40 },
    desc: 'Elite armored late Rus horse archers combining deadly volleys with fierce sabre charges.',
    atk: [7, 10], melee: [4, 6], def: 4, hp: 44, mor: 18, shape: 'cavalry', sym: 'horse_archer', spd: 'medium_cavalry', range: 185, chg: 4, up: [10, 0],
  }),
  u({
    id: 'early_streltsy', name: 'Early Streltsy', rarity: 'rare', era: 'late', faction: 'kievan_rus',
    cost: { food: 80, gold: 115, iron: 55 },
    desc: 'Late Rus gunpowder infantry pairing matchlock fire with heavy berdiche axes.',
    atk: [7, 10], melee: [3, 5], def: 3, hp: 38, mor: 17, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 205, traits: ['gunpowder'], up: [8, 9],
  }),
  u({
    id: 'tsars_guard_cavalry', name: 'Boyar Guard Cavalry', rarity: 'epic', era: 'late', faction: 'kievan_rus',
    cost: { food: 110, gold: 140, iron: 65 },
    desc: 'Heavily armored late Rus noble cavalry blending steppe horse mastery with plate.',
    atk: [8, 12], def: 5, hp: 56, mor: 20, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 6, up: [12, 13],
  }),

  // -------------------------------------------------------------------------
  // 16. BYZANTIUM — Strong ranged (Byzantine archers, Greek Fire, Varangians, Cataphracts), slowly growing weaker in late era
  // -------------------------------------------------------------------------
  // Early (5) — Peak imperial power!
  u({
    id: 'byzantine_archers', name: 'Byzantine Archers', rarity: 'common', era: 'early', faction: 'byzantium',
    cost: { food: 70, gold: 60, wood: 40 },
    desc: 'Armored imperial composite-bow archers capable of holding their own in melee.',
    atk: [4, 6], melee: [2, 3], def: 2, hp: 30, mor: 14, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 200, up: [6, 0],
  }),
  u({
    id: 'skoutatoi_spearmen', name: 'Skoutatoi Spearmen', rarity: 'common', era: 'early', faction: 'byzantium',
    cost: { food: 70, gold: 55, wood: 30, iron: 20 },
    desc: 'Disciplined imperial heavy spearmen forming an unbroken Byzantine shield wall.',
    atk: [3, 6], def: 3, hp: 38, mor: 15, shape: 'infantry', sym: 'spear', spd: 'heavy_infantry', traits: ['spearman'], up: [7, 0],
  }),
  u({
    id: 'trapezountine_horse_archers', name: 'Byzantine Horse Archers', rarity: 'rare', era: 'early', faction: 'byzantium',
    cost: { food: 80, gold: 85, wood: 35 },
    desc: 'Well-drilled imperial mounted archers skirmishing across Anatolia and the Balkans.',
    atk: [4, 7], melee: [2, 4], def: 2, hp: 32, mor: 15, shape: 'cavalry', sym: 'horse_archer', spd: 'light_cavalry', range: 165, chg: 2, up: [8, 0],
  }),
  u({
    id: 'greek_fire_siphoners', name: 'Greek Fire Siphoners', rarity: 'rare', era: 'early', faction: 'byzantium',
    cost: { food: 70, gold: 90, iron: 40 },
    desc: 'Secret imperial fire-weapon specialists unleashing terrifying liquid flame at close range.',
    atk: [6, 9], melee: [2, 3], def: 2, hp: 30, mor: 15, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 165, traits: ['gunpowder'], up: [7, 7],
  }),
  u({
    id: 'varangian_guard', name: 'Varangian Guard', rarity: 'epic', era: 'early', faction: 'byzantium',
    cost: { food: 90, gold: 110, iron: 45 },
    desc: 'Famed Norse-Byzantine imperial axe guard with unbreakable loyalty and armor.',
    atk: [6, 9], def: 4, hp: 48, mor: 20, shape: 'infantry', sym: 'sword', spd: 'heavy_infantry', up: [9, 9],
  }),
  // Mid (5) — Still strong ranged & Cataphracts
  u({
    id: 'pronoia_spearmen', name: 'Pronoia Spearmen', rarity: 'common', era: 'mid', faction: 'byzantium',
    cost: { food: 75, gold: 70, wood: 35, iron: 25 },
    desc: 'Provincial Byzantine spearmen defending the themes of the Empire.',
    atk: [4, 7], def: 3, hp: 40, mor: 15, shape: 'infantry', sym: 'spear', spd: 'medium_infantry', traits: ['spearman'], up: [7, 0],
  }),
  u({
    id: 'trebizond_archers', name: 'Trebizond Archers', rarity: 'rare', era: 'mid', faction: 'byzantium',
    cost: { food: 70, gold: 85, wood: 45 },
    desc: 'Elite Byzantine marksmen delivering deadly 220-range composite-bow volleys.',
    atk: [5, 8], melee: [2, 4], def: 2, hp: 32, mor: 16, shape: 'infantry', sym: 'bow', spd: 'light_infantry', range: 220, up: [7, 5],
  }),
  u({
    id: 'skythikon_horse_archers', name: 'Skythikon Horse Archers', rarity: 'rare', era: 'mid', faction: 'byzantium',
    cost: { food: 85, gold: 90, wood: 35 },
    desc: 'Imperial mercenary horse archers patrolling the Anatolian frontier.',
    atk: [5, 8], melee: [2, 4], def: 2, hp: 34, mor: 15, shape: 'cavalry', sym: 'horse_archer', spd: 'light_cavalry', range: 175, chg: 2, up: [8, 0],
  }),
  u({
    id: 'imperial_greek_fire', name: 'Imperial Fire-Throwers', rarity: 'rare', era: 'mid', faction: 'byzantium',
    cost: { food: 70, gold: 100, iron: 40 },
    desc: 'Veteran Byzantine Greek Fire corps scorching armored foes and siege lines.',
    atk: [6, 10], melee: [2, 4], def: 3, hp: 34, mor: 16, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 180, traits: ['gunpowder'], up: [7, 8],
  }),
  u({
    id: 'kataphraktoi', name: 'Imperial Kataphraktoi', rarity: 'epic', era: 'mid', faction: 'byzantium',
    cost: { food: 105, gold: 130, iron: 60 },
    desc: 'Barded Byzantine heavy cataphracts armored from crest to hoof.',
    atk: [6, 9], def: 5, hp: 50, mor: 18, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 4, up: [11, 11],
  }),
  // Late (5) — Slowly growing weaker in late era: relies on veteran archers & mercenaries, no towering late epics
  u({
    id: 'byzantine_levy_spears', name: 'Imperial Levy Spears', rarity: 'common', era: 'late', faction: 'byzantium',
    cost: { food: 75, gold: 70, wood: 40, iron: 25 },
    desc: 'Hard-pressed late Byzantine spearmen defending the walls of Constantinople.',
    atk: [5, 8], def: 3, hp: 42, mor: 15, shape: 'infantry', sym: 'spear', spd: 'medium_infantry', traits: ['spearman'], up: [7, 0],
  }),
  u({
    id: 'catalan_mercenaries', name: 'Mercenary Footmen', rarity: 'common', era: 'late', faction: 'byzantium',
    cost: { food: 80, gold: 85, iron: 35 },
    desc: 'Hired foreign infantry bolstering the shrinking armies of late Byzantium.',
    atk: [5, 8], def: 3, hp: 44, mor: 15, shape: 'infantry', sym: 'sword', spd: 'medium_infantry', up: [7, 0],
  }),
  u({
    id: 'byzantine_guard_archers', name: 'Byzantine Guard Archers', rarity: 'rare', era: 'late', faction: 'byzantium',
    cost: { food: 75, gold: 100, wood: 45, iron: 30 },
    desc: 'Veteran imperial palace bowmen defending the fading glory of Constantinople.',
    atk: [6, 10], melee: [3, 5], def: 3, hp: 38, mor: 17, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 225, up: [7, 7],
  }),
  u({
    id: 'late_pronoia_cavalry', name: 'Pronoia Horsemen', rarity: 'rare', era: 'late', faction: 'byzantium',
    cost: { food: 90, gold: 105, iron: 40 },
    desc: 'Diminished late Byzantine cavalry—still disciplined, though outmatched by western plate.',
    atk: [6, 9], def: 4, hp: 44, mor: 16, shape: 'cavalry', sym: 'horse', spd: 'medium_cavalry', chg: 4, up: [9, 0],
  }),
  u({
    id: 'palace_greek_fire_guard', name: 'Palace Greek Fire Guard', rarity: 'rare', era: 'late', faction: 'byzantium',
    cost: { food: 80, gold: 110, iron: 50 },
    desc: 'Last keepers of the imperial fire-siphons holding the Theodosian Walls.',
    atk: [7, 10], melee: [2, 4], def: 3, hp: 36, mor: 17, shape: 'infantry', sym: 'bow', spd: 'medium_infantry', range: 195, traits: ['gunpowder'], up: [8, 9],
  }),
];

// =========================================================================
// NON-MILITARY CARDS (COMMAND, DEVELOPMENT, CHARACTER, INTRIGUE)
// =========================================================================
const NON_MILITARY_CARDS: CardDef[] = [
  // ================= COMMAND CARDS =================
  {
    id: 'royal_taxes',
    name: 'Royal Taxes',
    category: 'command',
    rarity: 'common',
    era: 'early',
    cost: { food: 35 },
    commandEffect: 'royal_taxes',
    description: 'Immediately levy +70 Gold from the realm (-5% Public Order in capital).',
  },
  {
    id: 'forced_march',
    name: 'Forced March',
    category: 'command',
    rarity: 'rare',
    era: 'early',
    cost: { food: 75, gold: 45 },
    commandEffect: 'forced_march',
    description: 'Grant +2 extra Actions this turn for swift campaigns.',
  },
  {
    id: 'harvest_feast',
    name: 'Harvest Feast',
    category: 'command',
    rarity: 'rare',
    era: 'early',
    cost: { food: 105, gold: 60 },
    commandEffect: 'harvest_feast',
    description: 'Boost Public Order by +15% in all your regions.',
  },
  {
    id: 'supply_train',
    name: 'Supply Train',
    category: 'command',
    rarity: 'common',
    era: 'early',
    cost: { gold: 70 },
    commandEffect: 'supply_train',
    description: 'Deliver +45 Wood, +30 Iron, and +50 Food to your treasury.',
  },
  {
    id: 'war_levy',
    name: 'Emergency Levy',
    category: 'command',
    rarity: 'rare',
    era: 'mid',
    cost: { gold: 120 },
    commandEffect: 'war_levy',
    description: 'Raise 2 current-era infantry immediately in your selected owned region.',
  },
  {
    id: 'diplomatic_envoy',
    name: 'Royal Envoy',
    category: 'command',
    rarity: 'common',
    era: 'early',
    cost: { gold: 75 },
    commandEffect: 'diplomatic_envoy',
    description: 'Improves your diplomatic Reputation by +2.',
  },
  {
    id: 'war_chest',
    name: 'Royal War Chest',
    category: 'command',
    rarity: 'epic',
    era: 'early',
    cost: { wood: 45, iron: 30 },
    commandEffect: 'war_chest',
    description: 'Unlock the sovereign reserve: +150 Gold, +100 Food, and +1 Action this turn.',
  },
  // --- New Shared Command Cards ---
  {
    id: 'cmd_field_surgeons',
    name: 'Field Surgeons',
    category: 'command',
    rarity: 'common',
    era: 'early',
    cost: { gold: 85, food: 55 },
    commandPayload: {
      targetRegion: 'owned',
      healOwnedArmiesPct: 0.4,
      targetRegionPo: 5,
    },
    description: 'Target owned region: heals garrisoned troops by 40% Max HP & +5% Public Order.',
  },
  {
    id: 'cmd_royal_charter',
    name: 'Royal Charter',
    category: 'command',
    rarity: 'common',
    era: 'early',
    cost: { gold: 90, wood: 45 },
    commandPayload: {
      drawNow: 2,
      reputation: 1,
    },
    description: 'Immediately draw 2 cards from your Royal Deck into hand & +1 Reputation.',
  },
  {
    id: 'cmd_iron_requisition',
    name: 'Iron Requisition',
    category: 'command',
    rarity: 'common',
    era: 'early',
    cost: { gold: 95, food: 45 },
    commandPayload: {
      iron: 60,
      wood: 60,
    },
    description: 'Conscript foundries & sawmills: +60 Iron and +60 Wood to your treasury.',
  },
  {
    id: 'cmd_garrison_muster',
    name: 'Frontier Muster',
    category: 'command',
    rarity: 'rare',
    era: 'early',
    cost: { gold: 135, food: 75 },
    commandPayload: {
      targetRegion: 'owned',
      spawnUnits: { count: 1, useEraBasicInfantry: true },
      healOwnedArmiesPct: 0.3,
      targetRegionPo: 10,
    },
    description: 'Target owned region: raise 1 current-era infantry, heal garrison 30%, & +10% Public Order.',
  },
  {
    id: 'cmd_royal_amnesty',
    name: 'Royal Amnesty',
    category: 'command',
    rarity: 'rare',
    era: 'mid',
    cost: { gold: 140, food: 80 },
    commandPayload: {
      allRegionsPo: 12,
      reduceRiotPenalty: true,
      reputation: 1,
    },
    description: 'Clears riot & production penalties across your realm, +12% Public Order everywhere, & +1 Reputation.',
  },
  {
    id: 'cmd_imperial_mobilization',
    name: 'Grand Mobilization',
    category: 'command',
    rarity: 'epic',
    era: 'mid',
    cost: { gold: 195, food: 120 },
    commandPayload: {
      actions: 2,
      drawNow: 2,
      bonusMilitaryDraws: 2,
    },
    description: 'Grant +2 Actions this turn, draw 2 cards now, & +2 bonus Military draws next turn.',
  },

  // ================= DEVELOPMENT CARDS (Balanced by Rarity + 3-Level Upgrade System) =================
  // --- Food Line: Farms (Lv. 1 -> Lv. 2 -> Lv. 3) ---
  {
    id: 'dev_farms',
    name: 'Farms',
    category: 'development',
    rarity: 'common',
    era: 'early',
    cost: { wood: 80, gold: 80 },
    buildingType: 'farms',
    buildingLevel: 1,
    productionBonus: { food: 8, publicOrder: 3, publicOrderPerTurn: 1 },
    description: 'Lv. 1 • Build in an owned region: +8 Food/turn & +3% Public Order.',
  },
  {
    id: 'dev_farms_2',
    name: 'Irrigated Estates II',
    category: 'development',
    rarity: 'rare',
    era: 'early',
    cost: { wood: 95, gold: 110 },
    buildingType: 'farms',
    buildingLevel: 2,
    upgradesCardId: 'dev_farms',
    productionBonus: { food: 18, publicOrder: 5, publicOrderPerTurn: 2 },
    description: 'Lv. 2 Upgrade (replaces Farms): +18 Food/turn & +5% Public Order.',
  },
  {
    id: 'dev_farms_3',
    name: 'Royal Granary Domains III',
    category: 'development',
    rarity: 'epic',
    era: 'early',
    cost: { wood: 115, iron: 50, gold: 145 },
    buildingType: 'farms',
    buildingLevel: 3,
    upgradesCardId: 'dev_farms_2',
    productionBonus: { food: 28, publicOrder: 8, publicOrderPerTurn: 3 },
    description: 'Lv. 3 Upgrade (replaces Irrigated Estates II): +28 Food/turn & +8% Public Order.',
  },

  // --- Gold Line: Market Village (Lv. 1 -> Lv. 2 -> Lv. 3) ---
  {
    id: 'dev_village',
    name: 'Market Village',
    category: 'development',
    rarity: 'common',
    era: 'early',
    cost: { wood: 85, gold: 90 },
    buildingType: 'village',
    buildingLevel: 1,
    productionBonus: { gold: 8, publicOrder: 6, publicOrderPerTurn: 2 },
    description: 'Lv. 1 • Build in an owned region: +8 Gold/turn & +6% Public Order.',
  },
  {
    id: 'dev_village_2',
    name: 'Chartered Market Town II',
    category: 'development',
    rarity: 'rare',
    era: 'early',
    cost: { wood: 100, gold: 120 },
    buildingType: 'village',
    buildingLevel: 2,
    upgradesCardId: 'dev_village',
    productionBonus: { gold: 14, publicOrder: 10, publicOrderPerTurn: 3 },
    description: 'Lv. 2 Upgrade (replaces Market Village): +14 Gold/turn & +10% Public Order.',
  },
  {
    id: 'dev_village_3',
    name: 'Grand Trade Metropolis III',
    category: 'development',
    rarity: 'epic',
    era: 'early',
    cost: { wood: 120, iron: 55, gold: 165 },
    buildingType: 'village',
    buildingLevel: 3,
    upgradesCardId: 'dev_village_2',
    productionBonus: { gold: 24, publicOrder: 14, publicOrderPerTurn: 4 },
    description: 'Lv. 3 Upgrade (replaces Chartered Market Town II): +24 Gold/turn & +14% Public Order.',
  },

  // --- Wood Line: Timber Mill (Lv. 1 -> Lv. 2 -> Lv. 3) ---
  {
    id: 'dev_timber_mill',
    name: 'Timber Mill',
    category: 'development',
    rarity: 'common',
    era: 'early',
    cost: { wood: 80, gold: 80, food: 40 },
    buildingType: 'timber_mill',
    buildingLevel: 1,
    productionBonus: { wood: 4 },
    description: 'Lv. 1 • Build in an owned region: +4 Wood/turn.',
  },
  {
    id: 'dev_timber_mill_2',
    name: 'Waterwheel Sawmill II',
    category: 'development',
    rarity: 'rare',
    era: 'early',
    cost: { wood: 90, iron: 50, gold: 110 },
    buildingType: 'timber_mill',
    buildingLevel: 2,
    upgradesCardId: 'dev_timber_mill',
    productionBonus: { wood: 9 },
    description: 'Lv. 2 Upgrade (replaces Timber Mill): +9 Wood/turn.',
  },
  {
    id: 'dev_timber_mill_3',
    name: 'Royal Forestry Works III',
    category: 'development',
    rarity: 'epic',
    era: 'early',
    cost: { wood: 110, iron: 65, gold: 150 },
    buildingType: 'timber_mill',
    buildingLevel: 3,
    upgradesCardId: 'dev_timber_mill_2',
    productionBonus: { wood: 14 },
    description: 'Lv. 3 Upgrade (replaces Waterwheel Sawmill II): +14 Wood/turn.',
  },

  // --- Iron Line: Iron Mine (Lv. 1 -> Lv. 2 -> Lv. 3) ---
  {
    id: 'dev_iron_mine',
    name: 'Iron Mine',
    category: 'development',
    rarity: 'common',
    era: 'early',
    cost: { wood: 90, gold: 95 },
    buildingType: 'iron_mine',
    buildingLevel: 1,
    productionBonus: { iron: 3 },
    description: 'Lv. 1 • Build in an owned region: +3 Iron/turn.',
  },
  {
    id: 'dev_iron_mine_2',
    name: 'Deep Shaft Foundry II',
    category: 'development',
    rarity: 'rare',
    era: 'early',
    cost: { wood: 105, iron: 50, gold: 125 },
    buildingType: 'iron_mine',
    buildingLevel: 2,
    upgradesCardId: 'dev_iron_mine',
    productionBonus: { iron: 6 },
    description: 'Lv. 2 Upgrade (replaces Iron Mine): +6 Iron/turn.',
  },
  {
    id: 'dev_iron_mine_3',
    name: 'Imperial Blast Smeltery III',
    category: 'development',
    rarity: 'epic',
    era: 'early',
    cost: { wood: 125, iron: 70, gold: 165 },
    buildingType: 'iron_mine',
    buildingLevel: 3,
    upgradesCardId: 'dev_iron_mine_2',
    productionBonus: { iron: 10 },
    description: 'Lv. 3 Upgrade (replaces Deep Shaft Foundry II): +10 Iron/turn.',
  },

  // --- Maritime Line: Harbor Port (Lv. 1 -> Lv. 2 -> Lv. 3) ---
  {
    id: 'dev_port',
    name: 'Harbor Port',
    category: 'development',
    rarity: 'common',
    era: 'early',
    cost: { wood: 95, gold: 90 },
    buildingType: 'port',
    buildingLevel: 1,
    productionBonus: { gold: 6 },
    description: 'Lv. 1 • Coastal region: spawns a Transport Ship & +6 Gold/turn.',
  },
  {
    id: 'dev_port_2',
    name: 'Grand Shipyard II',
    category: 'development',
    rarity: 'rare',
    era: 'early',
    cost: { wood: 110, iron: 50, gold: 125 },
    buildingType: 'port',
    buildingLevel: 2,
    upgradesCardId: 'dev_port',
    productionBonus: { gold: 12 },
    description: 'Lv. 2 Upgrade (replaces Harbor Port): spawns a Transport Ship & +12 Gold/turn.',
  },
  {
    id: 'dev_port_3',
    name: 'Imperial Naval Arsenal III',
    category: 'development',
    rarity: 'epic',
    era: 'early',
    cost: { wood: 130, iron: 65, gold: 165 },
    buildingType: 'port',
    buildingLevel: 3,
    upgradesCardId: 'dev_port_2',
    productionBonus: { gold: 20 },
    description: 'Lv. 3 Upgrade (replaces Grand Shipyard II): spawns a Transport Ship & +20 Gold/turn.',
  },

  // --- Craft Line: Artisans' Workshop (Lv. 1 -> Lv. 2 -> Lv. 3) ---
  {
    id: 'dev_workshop',
    name: "Artisans' Workshop",
    category: 'development',
    rarity: 'common',
    era: 'early',
    cost: { wood: 85, gold: 90 },
    buildingType: 'workshop',
    buildingLevel: 1,
    productionBonus: { gold: 6, iron: 2 },
    description: 'Lv. 1 • Build in an owned region: +6 Gold/turn & +2 Iron/turn.',
  },
  {
    id: 'dev_workshop_2',
    name: 'Master Smithy II',
    category: 'development',
    rarity: 'rare',
    era: 'early',
    cost: { wood: 100, iron: 50, gold: 125 },
    buildingType: 'workshop',
    buildingLevel: 2,
    upgradesCardId: 'dev_workshop',
    productionBonus: { gold: 12, iron: 4 },
    description: 'Lv. 2 Upgrade (replaces Artisans\' Workshop): +12 Gold/turn & +4 Iron/turn.',
  },
  {
    id: 'dev_workshop_3',
    name: 'Royal Manufactory III',
    category: 'development',
    rarity: 'epic',
    era: 'early',
    cost: { wood: 120, iron: 70, gold: 170 },
    buildingType: 'workshop',
    buildingLevel: 3,
    upgradesCardId: 'dev_workshop_2',
    productionBonus: { gold: 20, iron: 7 },
    description: 'Lv. 3 Upgrade (replaces Master Smithy II): +20 Gold/turn & +7 Iron/turn.',
  },

  // --- Military Infrastructure Line: Muster Yard (Lv. 1 -> Lv. 2 -> Lv. 3) ---
  {
    id: 'dev_barracks',
    name: 'Muster Yard',
    category: 'development',
    rarity: 'common',
    era: 'early',
    cost: { wood: 85, iron: 50, gold: 85 },
    buildingType: 'barracks',
    buildingLevel: 1,
    productionBonus: { food: 6, publicOrder: 6, publicOrderPerTurn: 2 },
    description: 'Lv. 1 • Build in an owned region: +6 Food/turn & +6% Public Order (+2/yr).',
  },
  {
    id: 'dev_barracks_2',
    name: 'Royal Armory II',
    category: 'development',
    rarity: 'rare',
    era: 'early',
    cost: { wood: 105, iron: 65, gold: 130 },
    buildingType: 'barracks',
    buildingLevel: 2,
    upgradesCardId: 'dev_barracks',
    productionBonus: { iron: 4, food: 12, publicOrder: 10, publicOrderPerTurn: 3 },
    description: 'Lv. 2 Upgrade (replaces Muster Yard): +4 Iron/turn, +12 Food/turn & +10% Public Order.',
  },
  {
    id: 'dev_barracks_3',
    name: 'Grand War Academy III',
    category: 'development',
    rarity: 'epic',
    era: 'early',
    cost: { wood: 125, iron: 85, gold: 175 },
    buildingType: 'barracks',
    buildingLevel: 3,
    upgradesCardId: 'dev_barracks_2',
    productionBonus: { iron: 8, food: 22, publicOrder: 15, publicOrderPerTurn: 5 },
    description: 'Lv. 3 Upgrade (replaces Royal Armory II): +8 Iron/turn, +22 Food/turn & +15% Public Order.',
  },

  // --- Fortification & Civic ---
  {
    id: 'dev_castle',
    name: 'Stone Castle',
    category: 'development',
    rarity: 'epic',
    era: 'early',
    cost: { wood: 130, iron: 110, gold: 180 },
    buildingType: 'castle',
    buildingLevel: 1,
    productionBonus: { publicOrder: 15, publicOrderPerTurn: 5 },
    temporaryRemoval: true,
    description: 'Fortifies a region with stone castle walls (requires Siege Engines to breach) & +15% Public Order.',
  },
  {
    id: 'dev_castle_2',
    name: 'Concentric Keep II',
    category: 'development',
    rarity: 'epic',
    era: 'early',
    cost: { wood: 140, iron: 120, gold: 200 },
    buildingType: 'castle',
    buildingLevel: 2,
    upgradesCardId: 'dev_castle',
    productionBonus: { gold: 15, publicOrder: 20, publicOrderPerTurn: 7 },
    description: 'Lv. 2 Upgrade (replaces Stone Castle): +15 Gold/turn & +20% Public Order (+7/yr).',
  },
  {
    id: 'dev_tavern',
    name: 'Civic Guildhall',
    category: 'development',
    rarity: 'rare',
    era: 'mid',
    cost: { wood: 85, gold: 105 },
    buildingType: 'tavern',
    buildingLevel: 1,
    productionBonus: { gold: 12, publicOrder: 12, publicOrderPerTurn: 4 },
    description: 'Build in an owned region: +12 Gold/turn & +12% Public Order.',
  },
  {
    id: 'dev_tavern_2',
    name: 'Merchant Exchange II',
    category: 'development',
    rarity: 'epic',
    era: 'mid',
    cost: { wood: 110, gold: 145 },
    buildingType: 'tavern',
    buildingLevel: 2,
    upgradesCardId: 'dev_tavern',
    productionBonus: { gold: 18, publicOrder: 16, publicOrderPerTurn: 5 },
    description: 'Lv. 2 Upgrade (replaces Civic Guildhall): +18 Gold/turn & +16% Public Order (+5/yr).',
  },
  {
    id: 'dev_church',
    name: 'Parish Church',
    category: 'development',
    rarity: 'common',
    era: 'early',
    cost: { wood: 80, gold: 80 },
    buildingType: 'church',
    buildingLevel: 1,
    productionBonus: { publicOrder: 8, publicOrderPerTurn: 3 },
    papalBonus: 6,
    description: 'Lv. 1 • Build in an owned region: +8% Public Order (+3/yr), calms religious unrest & +6 Papal Ranking (Catholic).',
  },
  {
    id: 'dev_church_2',
    name: 'Grand Cathedral II',
    category: 'development',
    rarity: 'rare',
    era: 'early',
    cost: { wood: 95, iron: 50, gold: 120 },
    buildingType: 'church',
    buildingLevel: 2,
    upgradesCardId: 'dev_church',
    productionBonus: { publicOrder: 14, publicOrderPerTurn: 5 },
    papalBonus: 10,
    description: 'Lv. 2 Upgrade (replaces Parish Church): +14% Public Order (+5/yr), calms religious unrest & +10 Papal Ranking.',
  },
  {
    id: 'dev_church_3',
    name: 'Archdiocese Basilica III',
    category: 'development',
    rarity: 'epic',
    era: 'early',
    cost: { wood: 120, iron: 55, gold: 165 },
    buildingType: 'church',
    buildingLevel: 3,
    upgradesCardId: 'dev_church_2',
    productionBonus: { gold: 16, publicOrder: 20, publicOrderPerTurn: 6 },
    papalBonus: 15,
    description: 'Lv. 3 Upgrade (replaces Grand Cathedral II): +16 Gold/turn, +20% Public Order (+6/yr) & +15 Papal Ranking.',
  },

  // ================= CHARACTER & INTRIGUE CARDS =================
  {
    id: 'char_general',
    name: 'Field General',
    category: 'character',
    rarity: 'epic',
    era: 'early',
    cost: { gold: 65, food: 35 },
    characterRole: 'general',
    characterPower: 3,
    temporaryRemoval: true,
    description: 'Atk 5-9, Def 5, Morale 22, Command 3 (-30% nearby morale loss) + Rally ability. Lasts 10 turns.',
    unitStats: {
      atkMin: 5, atkMax: 9, def: 5, maxHp: 54, morale: 22,
      shape: 'cavalry', symbol: 'general', speedClass: 'heavy_cavalry',
      chargeBonus: 3,
      upkeepFood: 6, upkeepGold: 8,
    },
  },
  {
    id: 'char_governor',
    name: 'Royal Governor',
    category: 'character',
    rarity: 'rare',
    era: 'early',
    cost: { gold: 55 },
    characterRole: 'governor',
    characterPower: 15,
    temporaryRemoval: true,
    description: 'Assign to owned region: +15% Public Order & toggle tax rate (-25% / +25% Gold).',
  },
  {
    id: 'char_merchant',
    name: 'Master Merchant',
    category: 'character',
    rarity: 'rare',
    era: 'early',
    cost: { gold: 50 },
    characterRole: 'merchant',
    characterPower: 25,
    temporaryRemoval: true,
    description: 'Assign to owned region: +25% Gold income & +1 Diplomatic Point in trades.',
  },
  {
    id: 'char_priest',
    name: 'Ordained Priest',
    category: 'character',
    rarity: 'rare',
    era: 'early',
    cost: { gold: 50, food: 20 },
    characterRole: 'priest',
    characterPower: 10,
    papalBonus: 8,
    temporaryRemoval: true,
    description: 'Assign to owned region: +10% Public Order (+2/yr), +8 Papal Ranking & +1 Vote in Papal Elections.',
  },
  {
    id: 'intrigue_spy',
    name: 'Master Spy',
    category: 'intrigue',
    rarity: 'rare',
    era: 'early',
    cost: { gold: 45 },
    characterRole: 'spy',
    characterPower: 65,
    temporaryRemoval: true,
    description: 'Infiltrate any region (65% success): reveals owner, garrison, buildings & order. 50% survive on fail.',
  },
  {
    id: 'intrigue_princess',
    name: 'Royal Princess',
    category: 'intrigue',
    rarity: 'epic',
    era: 'early',
    cost: { gold: 70 },
    characterRole: 'princess',
    characterPower: 70,
    temporaryRemoval: true,
    description: 'Attempt Royal Marriage (70% chance) with a discovered faction: immediate Alliance + Prince General!',
  },
  // --- New Shared Intrigue Cards ---
  {
    id: 'intrigue_scout_ring',
    name: 'Border Scouts',
    category: 'intrigue',
    rarity: 'common',
    era: 'early',
    cost: { gold: 45 },
    intriguePayload: {
      kind: 'scout_network',
      target: 'any_region',
      chance: 100,
      revealTurns: 4,
    },
    description: 'Target any region: reveals the region, its neighbors, and their owners for 4 turns.',
  },
  {
    id: 'intrigue_incite_unrest',
    name: 'Agitators',
    category: 'intrigue',
    rarity: 'common',
    era: 'early',
    cost: { gold: 55 },
    intriguePayload: {
      kind: 'incite_unrest',
      target: 'foreign_region',
      chance: 70,
      poDelta: -22,
      productionPenaltyTurns: 2,
    },
    description: 'Foreign region (70%): -22% Public Order & inflicts 2 turns of production disruption.',
  },
  {
    id: 'intrigue_diplomatic_gift',
    name: 'Courtly Envoy',
    category: 'intrigue',
    rarity: 'common',
    era: 'early',
    cost: { gold: 60 },
    intriguePayload: {
      kind: 'diplomatic_charm',
      target: 'foreign_region',
      chance: 100,
      relationDelta: 25,
      reputationDelta: 1,
    },
    description: 'Foreign realm: improves relations by +25 & grants +1 Diplomatic Reputation.',
  },
  {
    id: 'intrigue_sabotage',
    name: 'Night Saboteurs',
    category: 'intrigue',
    rarity: 'rare',
    era: 'early',
    cost: { gold: 75, iron: 20 },
    intriguePayload: {
      kind: 'sabotage_garrison',
      target: 'foreign_region',
      chance: 68,
      damagePct: 0.25,
      poDelta: -12,
    },
    description: 'Foreign region (68%): damages enemy garrison by 25% Max HP & -12% Public Order.',
  },
  {
    id: 'intrigue_siphon_gold',
    name: 'Shadow Embezzlers',
    category: 'intrigue',
    rarity: 'rare',
    era: 'early',
    cost: { gold: 65 },
    intriguePayload: {
      kind: 'siphon_treasury',
      target: 'foreign_region',
      chance: 70,
      stealGold: 90,
      revealTurns: 3,
    },
    description: 'Foreign region (70%): siphons up to 90 Gold from owner & reveals region intel for 3 turns.',
  },
  {
    id: 'intrigue_counterspy',
    name: 'Royal Informers',
    category: 'intrigue',
    rarity: 'rare',
    era: 'early',
    cost: { gold: 65 },
    intriguePayload: {
      kind: 'counter_espionage',
      target: 'owned_region',
      chance: 100,
      poDelta: 18,
      stealGold: 45,
      reputationDelta: 1,
    },
    description: 'Owned region: purges spies, +18% Public Order, clears unrest penalties & seizes +45 Gold.',
  },
  {
    id: 'intrigue_bribe_garrison',
    name: 'Gold for Treason',
    category: 'intrigue',
    rarity: 'epic',
    era: 'early',
    cost: { gold: 130 },
    intriguePayload: {
      kind: 'bribe_garrison',
      target: 'foreign_region',
      chance: 65,
      poDelta: -15,
      revealTurns: 3,
    },
    description: 'Foreign region (65%): bribes 1 enemy garrison unit to desert & -15% Public Order.',
  },

  // =========================================================================
  // FACTION-SPECIFIC DEVELOPMENT, COMMAND & INTRIGUE CARDS (16 FACTIONS × 3 = 48)
  // =========================================================================

  // --- 1. ENGLAND ---
  {
    id: 'dev_eng_yew_groves',
    name: 'Royal Yew Groves',
    category: 'development',
    rarity: 'common',
    era: 'early',
    factions: ['england'],
    cost: { wood: 80, gold: 85 },
    buildingType: 'timber_mill',
    buildingLevel: 1,
    productionBonus: { wood: 5, food: 4, publicOrder: 4, publicOrderPerTurn: 1 },
    description: 'England • Build in owned region: +5 Wood/turn, +4 Food/turn & +4% Public Order.',
  },
  {
    id: 'cmd_eng_bowyer_muster',
    name: 'Shire Bowyer Writ',
    category: 'command',
    rarity: 'rare',
    era: 'early',
    factions: ['england'],
    cost: { gold: 125, wood: 65 },
    commandPayload: {
      targetRegion: 'owned',
      spawnUnits: { count: 1, useEraFactionUnit: true },
      healOwnedArmiesPct: 0.25,
      bonusMilitaryDraws: 1,
    },
    description: 'England • Owned region: muster 1 English era unit, heal garrison 25%, & +1 Military draw next turn.',
  },
  {
    id: 'intrigue_eng_channel_corsairs',
    name: 'Channel Corsairs',
    category: 'intrigue',
    rarity: 'rare',
    era: 'early',
    factions: ['england'],
    cost: { gold: 70 },
    intriguePayload: {
      kind: 'siphon_treasury',
      target: 'foreign_region',
      chance: 72,
      stealGold: 85,
      poDelta: -10,
      revealTurns: 3,
    },
    description: 'England • Foreign region (72%): raid 85 Gold, -10% Public Order & reveal intel for 3 turns.',
  },

  // --- 2. FRANCE ---
  {
    id: 'dev_fra_royal_vineyards',
    name: 'Champagne Vineyards',
    category: 'development',
    rarity: 'rare',
    era: 'early',
    factions: ['france'],
    cost: { wood: 95, gold: 120 },
    buildingType: 'farms',
    buildingLevel: 1,
    productionBonus: { food: 14, gold: 12, publicOrder: 8, publicOrderPerTurn: 2 },
    description: 'France • Build in owned region: +14 Food/turn, +12 Gold/turn & +8% Public Order.',
  },
  {
    id: 'cmd_fra_chevalerie',
    name: 'Call of Chivalry',
    category: 'command',
    rarity: 'epic',
    era: 'early',
    factions: ['france'],
    cost: { gold: 180, food: 100 },
    commandPayload: {
      targetRegion: 'owned',
      spawnUnits: { count: 1, useEraFactionUnit: true },
      actions: 1,
      targetRegionPo: 15,
    },
    description: 'France • Owned region: muster 1 French era unit, +1 Action this turn & +15% Public Order.',
  },
  {
    id: 'intrigue_fra_court_salons',
    name: 'Parisian Court Envoys',
    category: 'intrigue',
    rarity: 'rare',
    era: 'early',
    factions: ['france'],
    cost: { gold: 75 },
    intriguePayload: {
      kind: 'diplomatic_charm',
      target: 'foreign_region',
      chance: 100,
      relationDelta: 35,
      reputationDelta: 2,
    },
    description: 'France • Foreign realm: improves relations by +35 & grants +2 Diplomatic Reputation.',
  },

  // --- 3. CASTILLE ---
  {
    id: 'dev_cas_mesta_pastures',
    name: 'Mesta Wool Pastures',
    category: 'development',
    rarity: 'common',
    era: 'early',
    factions: ['castille'],
    cost: { wood: 80, gold: 80 },
    buildingType: 'farms',
    buildingLevel: 1,
    productionBonus: { food: 9, gold: 7, publicOrder: 4, publicOrderPerTurn: 1 },
    description: 'Castille • Build in owned region: +9 Food/turn, +7 Gold/turn & +4% Public Order.',
  },
  {
    id: 'cmd_cas_reconquista_decree',
    name: 'Reconquista Decree',
    category: 'command',
    rarity: 'rare',
    era: 'early',
    factions: ['castille'],
    cost: { gold: 130, food: 70 },
    commandPayload: {
      actions: 1,
      allRegionsPo: 12,
      papalRanking: 8,
      bonusMilitaryDraws: 1,
    },
    description: 'Castille • +1 Action, +12% Public Order realm-wide, +8 Papal Ranking & +1 Military draw next turn.',
  },
  {
    id: 'intrigue_cas_alcazar_informants',
    name: 'Alcázar Informants',
    category: 'intrigue',
    rarity: 'common',
    era: 'early',
    factions: ['castille'],
    cost: { gold: 55 },
    intriguePayload: {
      kind: 'incite_unrest',
      target: 'foreign_region',
      chance: 75,
      poDelta: -24,
      productionPenaltyTurns: 2,
    },
    description: 'Castille • Foreign region (75%): -24% Public Order & 2 turns of production disruption.',
  },

  // --- 4. PORTUGAL ---
  {
    id: 'dev_por_atlantic_feitoria',
    name: 'Atlantic Feitoria',
    category: 'development',
    rarity: 'rare',
    era: 'early',
    factions: ['portugal'],
    cost: { wood: 100, gold: 120 },
    buildingType: 'port',
    buildingLevel: 1,
    productionBonus: { gold: 14, wood: 6, publicOrder: 6, publicOrderPerTurn: 2 },
    description: 'Portugal • Coastal region: spawns a Transport Ship, +14 Gold/turn & +6 Wood/turn.',
  },
  {
    id: 'cmd_por_navigator_charter',
    name: "Navigator's Charter",
    category: 'command',
    rarity: 'common',
    era: 'early',
    factions: ['portugal'],
    cost: { gold: 90, wood: 50 },
    commandPayload: {
      gold: 65,
      wood: 55,
      actions: 1,
      drawNow: 1,
    },
    description: 'Portugal • Atlantic trade windfall: +65 Gold, +55 Wood, +1 Action & draw 1 card.',
  },
  {
    id: 'intrigue_por_maritime_envoys',
    name: 'Lisbon Trade Envoys',
    category: 'intrigue',
    rarity: 'common',
    era: 'early',
    factions: ['portugal'],
    cost: { gold: 55 },
    intriguePayload: {
      kind: 'diplomatic_charm',
      target: 'foreign_region',
      chance: 100,
      relationDelta: 30,
      reputationDelta: 1,
    },
    description: 'Portugal • Foreign realm: improves relations by +30 & grants +1 Diplomatic Reputation.',
  },

  // --- 5. ALMORAVID DYNASTY ---
  {
    id: 'dev_alm_saharan_caravanserai',
    name: 'Saharan Caravanserai',
    category: 'development',
    rarity: 'rare',
    era: 'early',
    factions: ['almoravid'],
    cost: { wood: 90, gold: 115 },
    buildingType: 'village',
    buildingLevel: 1,
    productionBonus: { gold: 15, food: 10, publicOrder: 6, publicOrderPerTurn: 2 },
    description: 'Almoravid • Build in owned region: +15 Gold/turn, +10 Food/turn & +6% Public Order.',
  },
  {
    id: 'cmd_alm_desert_razzia',
    name: 'Maghreb Razzia',
    category: 'command',
    rarity: 'rare',
    era: 'early',
    factions: ['almoravid'],
    cost: { gold: 120, food: 75 },
    commandPayload: {
      actions: 2,
      gold: 75,
    },
    description: 'Almoravid • Swift frontier campaign: +2 Actions this turn & +75 Gold plunder.',
  },
  {
    id: 'intrigue_alm_andalus_whispers',
    name: 'Córdoba Whisperers',
    category: 'intrigue',
    rarity: 'rare',
    era: 'early',
    factions: ['almoravid'],
    cost: { gold: 75 },
    intriguePayload: {
      kind: 'sabotage_garrison',
      target: 'foreign_region',
      chance: 72,
      damagePct: 0.25,
      poDelta: -14,
    },
    description: 'Almoravid • Foreign region (72%): deals 25% HP damage to garrison & -14% Public Order.',
  },

  // --- 6. SCOTLAND ---
  {
    id: 'dev_sco_highland_crofts',
    name: 'Highland Crofts',
    category: 'development',
    rarity: 'common',
    era: 'early',
    factions: ['scotland'],
    cost: { wood: 80, gold: 80 },
    buildingType: 'farms',
    buildingLevel: 1,
    productionBonus: { food: 10, wood: 4, publicOrder: 6, publicOrderPerTurn: 2 },
    description: 'Scotland • Build in owned region: +10 Food/turn, +4 Wood/turn & +6% Public Order.',
  },
  {
    id: 'cmd_sco_clan_muster',
    name: 'Fiery Cross Muster',
    category: 'command',
    rarity: 'rare',
    era: 'early',
    factions: ['scotland'],
    cost: { gold: 115, food: 65 },
    commandPayload: {
      targetRegion: 'owned',
      spawnUnits: { count: 2, useEraBasicInfantry: true },
      targetRegionPo: 12,
    },
    description: 'Scotland • Owned region: rally 2 current-era infantry & +12% Public Order.',
  },
  {
    id: 'intrigue_sco_border_reivers',
    name: 'Border Reivers',
    category: 'intrigue',
    rarity: 'common',
    era: 'early',
    factions: ['scotland'],
    cost: { gold: 50 },
    intriguePayload: {
      kind: 'siphon_treasury',
      target: 'foreign_region',
      chance: 74,
      stealGold: 70,
      poDelta: -12,
    },
    description: 'Scotland • Foreign region (74%): raids 70 Gold from rival coffers & -12% Public Order.',
  },

  // --- 7. HOLY ROMAN EMPIRE ---
  {
    id: 'dev_hre_imperial_foundry',
    name: 'Imperial Mint & Foundry',
    category: 'development',
    rarity: 'epic',
    era: 'early',
    factions: ['hre'],
    cost: { wood: 115, iron: 65, gold: 160 },
    buildingType: 'workshop',
    buildingLevel: 1,
    productionBonus: { gold: 20, iron: 8, publicOrder: 6, publicOrderPerTurn: 2 },
    description: 'HRE • Build in owned region: +20 Gold/turn, +8 Iron/turn & +6% Public Order.',
  },
  {
    id: 'cmd_hre_imperial_diet',
    name: 'Imperial Diet',
    category: 'command',
    rarity: 'epic',
    era: 'early',
    factions: ['hre'],
    cost: { gold: 175, food: 90 },
    commandPayload: {
      allRegionsPo: 18,
      reduceRiotPenalty: true,
      reputation: 2,
    },
    description: 'HRE • Restores +18% Public Order in all owned regions, clears unrest penalties & +2 Reputation.',
  },
  {
    id: 'intrigue_hre_elector_bribe',
    name: "Elector's Purse",
    category: 'intrigue',
    rarity: 'rare',
    era: 'early',
    factions: ['hre'],
    cost: { gold: 80 },
    intriguePayload: {
      kind: 'sow_discord',
      target: 'foreign_region',
      chance: 75,
      poDelta: -22,
    },
    description: 'HRE • Foreign region (75%): sows diplomatic discord (-22% PO & worsens their neighbor ties).',
  },

  // --- 8. ITALIAN STATES ---
  {
    id: 'dev_ita_banking_house',
    name: 'Florentine Banking House',
    category: 'development',
    rarity: 'epic',
    era: 'early',
    factions: ['italians'],
    cost: { wood: 110, gold: 160 },
    buildingType: 'tavern',
    buildingLevel: 1,
    productionBonus: { gold: 25, publicOrder: 10, publicOrderPerTurn: 3 },
    description: 'Italian States • Build in owned region: +25 Gold/turn & +10% Public Order (+3/yr).',
  },
  {
    id: 'cmd_ita_condottieri_contract',
    name: 'Condottieri Contract',
    category: 'command',
    rarity: 'rare',
    era: 'early',
    factions: ['italians'],
    cost: { gold: 150 },
    commandPayload: {
      targetRegion: 'owned',
      spawnUnits: { count: 1, useEraFactionUnit: true },
      actions: 1,
    },
    description: 'Italian States • Owned region: hire 1 Italian era unit immediately & +1 Action this turn.',
  },
  {
    id: 'intrigue_ita_venetian_spymaster',
    name: 'Council of Ten',
    category: 'intrigue',
    rarity: 'epic',
    era: 'early',
    factions: ['italians'],
    cost: { gold: 120 },
    intriguePayload: {
      kind: 'bribe_garrison',
      target: 'foreign_region',
      chance: 75,
      poDelta: -12,
      revealTurns: 4,
    },
    description: 'Italian States • Foreign region (75%): bribes 1 enemy unit to desert, -12% PO & 4-turn intel.',
  },

  // --- 9. POLAND ---
  {
    id: 'dev_pol_wieliczka_works',
    name: 'Crown Salt & Timber Works',
    category: 'development',
    rarity: 'common',
    era: 'early',
    factions: ['poland'],
    cost: { wood: 80, gold: 85 },
    buildingType: 'timber_mill',
    buildingLevel: 1,
    productionBonus: { gold: 9, wood: 5, publicOrder: 4, publicOrderPerTurn: 1 },
    description: 'Poland • Build in owned region: +9 Gold/turn, +5 Wood/turn & +4% Public Order.',
  },
  {
    id: 'cmd_pol_szlachta_banner',
    name: 'Szlachta Banner Call',
    category: 'command',
    rarity: 'rare',
    era: 'early',
    factions: ['poland'],
    cost: { gold: 135, food: 75 },
    commandPayload: {
      targetRegion: 'owned',
      spawnUnits: { count: 1, useEraFactionUnit: true },
      healOwnedArmiesPct: 0.35,
      actions: 1,
    },
    description: 'Poland • Owned region: muster 1 Polish era unit, heal garrison 35% & +1 Action.',
  },
  {
    id: 'intrigue_pol_dynastic_match',
    name: 'Crown Matchmakers',
    category: 'intrigue',
    rarity: 'rare',
    era: 'early',
    factions: ['poland'],
    cost: { gold: 65 },
    intriguePayload: {
      kind: 'diplomatic_charm',
      target: 'foreign_region',
      chance: 100,
      relationDelta: 35,
      reputationDelta: 2,
    },
    description: 'Poland • Foreign realm: strengthens eastern pacts (+35 relation & +2 Reputation).',
  },

  // --- 10. KIEVAN RUS ---
  {
    id: 'dev_rus_river_trading_post',
    name: 'Dnieper River Post',
    category: 'development',
    rarity: 'common',
    era: 'early',
    factions: ['kievan_rus'],
    cost: { wood: 85, gold: 80 },
    buildingType: 'village',
    buildingLevel: 1,
    productionBonus: { gold: 8, wood: 5, food: 6 },
    description: 'Kievan Rus • Build in owned region: +8 Gold/turn, +5 Wood/turn & +6 Food/turn.',
  },
  {
    id: 'cmd_rus_boyar_rally',
    name: 'Boyar Host Muster',
    category: 'command',
    rarity: 'rare',
    era: 'early',
    factions: ['kievan_rus'],
    cost: { gold: 125, food: 80 },
    commandPayload: {
      wood: 70,
      iron: 50,
      actions: 1,
      bonusMilitaryDraws: 1,
    },
    description: 'Kievan Rus • +70 Wood, +50 Iron, +1 Action this turn & +1 Military draw next turn.',
  },
  {
    id: 'intrigue_rus_steppe_scouts',
    name: 'Steppe Outriders',
    category: 'intrigue',
    rarity: 'common',
    era: 'early',
    factions: ['kievan_rus'],
    cost: { gold: 45 },
    intriguePayload: {
      kind: 'scout_network',
      target: 'any_region',
      chance: 100,
      revealTurns: 5,
    },
    description: 'Kievan Rus • Any region: reveals target & all neighboring territories and owners for 5 turns.',
  },

  // --- 11. BYZANTIUM ---
  {
    id: 'dev_byz_theodosian_bastion',
    name: 'Imperial Stone Bastion',
    category: 'development',
    rarity: 'epic',
    era: 'early',
    factions: ['byzantium'],
    cost: { wood: 135, iron: 115, gold: 185 },
    buildingType: 'castle',
    buildingLevel: 1,
    productionBonus: { gold: 16, publicOrder: 18, publicOrderPerTurn: 6 },
    temporaryRemoval: true,
    description: 'Byzantium • Fortifies an unfortified region with Byzantine walls, +16 Gold/turn & +18% PO.',
  },
  {
    id: 'cmd_byz_theme_reforms',
    name: 'Imperial Theme Reform',
    category: 'command',
    rarity: 'rare',
    era: 'early',
    factions: ['byzantium'],
    cost: { gold: 135, food: 75 },
    commandPayload: {
      healOwnedArmiesPct: 0.3,
      allRegionsPo: 12,
      drawNow: 1,
    },
    description: 'Byzantium • Heals all owned garrisons by 30%, +12% Public Order realm-wide & draw 1 card.',
  },
  {
    id: 'intrigue_byz_bureau_barbarians',
    name: 'Bureau of Barbarians',
    category: 'intrigue',
    rarity: 'epic',
    era: 'early',
    factions: ['byzantium'],
    cost: { gold: 105 },
    intriguePayload: {
      kind: 'sow_discord',
      target: 'foreign_region',
      chance: 80,
      poDelta: -25,
      stealGold: 70,
      revealTurns: 4,
    },
    description: 'Byzantium • Foreign region (80%): -25% PO, siphons 70 Gold, sows rivalry & 4-turn intel.',
  },

  // --- 12. SICILY ---
  {
    id: 'dev_sic_palermo_arsenal',
    name: 'Palermo Maritime Arsenal',
    category: 'development',
    rarity: 'rare',
    era: 'early',
    factions: ['sicily'],
    cost: { wood: 100, iron: 50, gold: 125 },
    buildingType: 'port',
    buildingLevel: 1,
    productionBonus: { gold: 13, food: 10, publicOrder: 6, publicOrderPerTurn: 2 },
    description: 'Sicily • Coastal region: spawns a Transport Ship, +13 Gold/turn & +10 Food/turn.',
  },
  {
    id: 'cmd_sic_norman_expedition',
    name: 'Norman Sea Expedition',
    category: 'command',
    rarity: 'rare',
    era: 'early',
    factions: ['sicily'],
    cost: { gold: 130, wood: 65 },
    commandPayload: {
      actions: 2,
      food: 60,
    },
    description: 'Sicily • Mediterranean campaign drive: +2 Actions this turn & +60 Food supplies.',
  },
  {
    id: 'intrigue_sic_med_brokers',
    name: 'Palermo Court Brokers',
    category: 'intrigue',
    rarity: 'common',
    era: 'early',
    factions: ['sicily'],
    cost: { gold: 55 },
    intriguePayload: {
      kind: 'diplomatic_charm',
      target: 'foreign_region',
      chance: 100,
      relationDelta: 30,
      reputationDelta: 1,
    },
    description: 'Sicily • Foreign realm: bridges Mediterranean courts (+30 relation & +1 Reputation).',
  },

  // --- 13. SELJUK TURKS ---
  {
    id: 'dev_sel_anatolian_caravanserai',
    name: "Sultan's Han",
    category: 'development',
    rarity: 'common',
    era: 'early',
    factions: ['seljuk'],
    cost: { wood: 85, gold: 85 },
    buildingType: 'village',
    buildingLevel: 1,
    productionBonus: { gold: 9, iron: 3, publicOrder: 5, publicOrderPerTurn: 1 },
    description: 'Seljuk Turks • Build in owned region: +9 Gold/turn, +3 Iron/turn & +5% Public Order.',
  },
  {
    id: 'cmd_sel_ghazi_fervor',
    name: 'Ghazi War Call',
    category: 'command',
    rarity: 'rare',
    era: 'early',
    factions: ['seljuk'],
    cost: { gold: 130, food: 70 },
    commandPayload: {
      targetRegion: 'owned',
      spawnUnits: { count: 1, useEraFactionUnit: true },
      actions: 1,
      bonusMilitaryDraws: 1,
    },
    description: 'Seljuk Turks • Owned region: muster 1 Seljuk era unit, +1 Action & +1 Military draw next turn.',
  },
  {
    id: 'intrigue_sel_anatolian_raiders',
    name: 'Frontier Saboteurs',
    category: 'intrigue',
    rarity: 'rare',
    era: 'early',
    factions: ['seljuk'],
    cost: { gold: 70 },
    intriguePayload: {
      kind: 'sabotage_garrison',
      target: 'foreign_region',
      chance: 74,
      damagePct: 0.3,
      poDelta: -12,
    },
    description: 'Seljuk Turks • Foreign region (74%): ambushes garrison for 30% HP damage & -12% PO.',
  },

  // --- 14. EGYPTIAN CALIPHATE ---
  {
    id: 'dev_egy_nile_nilometer',
    name: 'Nile Irrigation Canals',
    category: 'development',
    rarity: 'epic',
    era: 'early',
    factions: ['egypt'],
    cost: { wood: 110, gold: 150 },
    buildingType: 'farms',
    buildingLevel: 1,
    productionBonus: { food: 26, gold: 16, publicOrder: 8, publicOrderPerTurn: 2 },
    description: 'Egypt • Build in owned region: +26 Food/turn, +16 Gold/turn & +8% Public Order.',
  },
  {
    id: 'cmd_egy_mamluk_tithe',
    name: "Sultan's Iqta Levy",
    category: 'command',
    rarity: 'rare',
    era: 'early',
    factions: ['egypt'],
    cost: { food: 95, wood: 50 },
    commandPayload: {
      gold: 120,
      iron: 40,
      actions: 1,
    },
    description: 'Egypt • Collects Egyptian land grants: +120 Gold, +40 Iron & +1 Action this turn.',
  },
  {
    id: 'intrigue_egy_cairo_agents',
    name: 'Cairo Palace Spies',
    category: 'intrigue',
    rarity: 'rare',
    era: 'early',
    factions: ['egypt'],
    cost: { gold: 70 },
    intriguePayload: {
      kind: 'siphon_treasury',
      target: 'foreign_region',
      chance: 75,
      stealGold: 95,
      revealTurns: 4,
    },
    description: 'Egypt • Foreign region (75%): siphons 95 Gold from rival treasury & 4-turn intel.',
  },

  // --- 15. DENMARK ---
  {
    id: 'dev_den_sound_tolls',
    name: 'Baltic Longship Wharf',
    category: 'development',
    rarity: 'common',
    era: 'early',
    factions: ['denmark'],
    cost: { wood: 85, gold: 80 },
    buildingType: 'port',
    buildingLevel: 1,
    productionBonus: { gold: 8, food: 8, publicOrder: 4, publicOrderPerTurn: 1 },
    description: 'Denmark • Coastal region: spawns a Transport Ship, +8 Gold/turn & +8 Food/turn.',
  },
  {
    id: 'cmd_den_leidang_fleet',
    name: 'Leidang Raid Levy',
    category: 'command',
    rarity: 'common',
    era: 'early',
    factions: ['denmark'],
    cost: { gold: 85, food: 50 },
    commandPayload: {
      actions: 1,
      gold: 75,
      food: 55,
    },
    description: 'Denmark • Baltic sea tribute: +1 Action this turn, +75 Gold & +55 Food.',
  },
  {
    id: 'intrigue_den_north_sea_pillage',
    name: 'North Sea Raiders',
    category: 'intrigue',
    rarity: 'rare',
    era: 'early',
    factions: ['denmark'],
    cost: { gold: 70 },
    intriguePayload: {
      kind: 'sabotage_garrison',
      target: 'foreign_region',
      chance: 72,
      damagePct: 0.25,
      stealGold: 60,
      poDelta: -12,
    },
    description: 'Denmark • Foreign region (72%): damages garrison 25% HP, plunders 60 Gold & -12% PO.',
  },

  // --- 16. HUNGARY ---
  {
    id: 'dev_hun_carpathian_mines',
    name: 'Carpathian Ore Shafts',
    category: 'development',
    rarity: 'rare',
    era: 'early',
    factions: ['hungary'],
    cost: { wood: 95, iron: 50, gold: 120 },
    buildingType: 'iron_mine',
    buildingLevel: 1,
    productionBonus: { iron: 6, gold: 12, publicOrder: 4, publicOrderPerTurn: 1 },
    description: 'Hungary • Build in owned region: +6 Iron/turn, +12 Gold/turn & +4% Public Order.',
  },
  {
    id: 'cmd_hun_golden_bull',
    name: 'Golden Bull Charter',
    category: 'command',
    rarity: 'rare',
    era: 'early',
    factions: ['hungary'],
    cost: { gold: 130, food: 75 },
    commandPayload: {
      allRegionsPo: 16,
      reputation: 2,
      drawNow: 1,
    },
    description: 'Hungary • +16% Public Order across all owned regions, +2 Reputation & draw 1 card.',
  },
  {
    id: 'intrigue_hun_border_watch',
    name: 'Carpathian Watchers',
    category: 'intrigue',
    rarity: 'common',
    era: 'early',
    factions: ['hungary'],
    cost: { gold: 55 },
    intriguePayload: {
      kind: 'counter_espionage',
      target: 'owned_region',
      chance: 100,
      poDelta: 20,
      stealGold: 40,
    },
    description: 'Hungary • Owned region: purges agents, +20% Public Order, clears unrest & +40 Gold.',
  },
];

// Special food-only units recruited exclusively during Crusades & Jihads
export const HOLY_WAR_UNIT_CARDS: CardDef[] = [
  u({
    id: 'crusader_pilgrims', name: 'Crusader Pilgrims', rarity: 'common', era: 'early',
    cost: { food: 25 },
    desc: 'Zealous pilgrims marching to the Holy Land. Costs only Food to recruit during a Crusade.',
    atk: [3, 5], def: 1, hp: 28, mor: 16, shape: 'infantry', sym: 'sword', spd: 'light_infantry', up: [3, 0],
  }),
  u({
    id: 'crusader_soldiers', name: 'Crusader Footmen', rarity: 'common', era: 'early',
    cost: { food: 40 },
    desc: 'Sworn men-at-arms bearing the cross. Costs only Food to recruit during a Crusade.',
    atk: [4, 7], def: 3, hp: 38, mor: 18, shape: 'infantry', sym: 'spear', spd: 'medium_infantry', traits: ['spearman'], up: [4, 0],
  }),
  u({
    id: 'crusader_knights', name: 'Crusader Knights', rarity: 'rare', era: 'early',
    cost: { food: 65 },
    desc: 'Chivalric holy knights vowed to liberate the Levant. Costs only Food during a Crusade.',
    atk: [6, 9], def: 4, hp: 46, mor: 20, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [6, 0],
  }),
  u({
    id: 'jihad_ghazis', name: 'Ghazi Volunteers', rarity: 'common', era: 'early',
    cost: { food: 30 },
    desc: 'Devoted frontier warriors answering the call of Jihad. Costs only Food to recruit.',
    atk: [4, 6], def: 2, hp: 32, mor: 17, shape: 'infantry', sym: 'sword', spd: 'light_infantry', up: [3, 0],
  }),
  u({
    id: 'jihad_mujahideen', name: 'Mujahideen Raiders', rarity: 'common', era: 'early',
    cost: { food: 45 },
    desc: 'Swift mounted archers rallied for the Jihad. Costs only Food to recruit.',
    atk: [5, 8], melee: [3, 5], def: 2, hp: 36, mor: 18, shape: 'cavalry', sym: 'horse_archer', spd: 'light_cavalry', range: 165, chg: 3, up: [4, 0],
  }),
  u({
    id: 'jihad_mamluks', name: 'Holy Mamluk Guard', rarity: 'rare', era: 'early',
    cost: { food: 65 },
    desc: 'Elite Sunni cavalry sworn to the Jihad. Costs only Food to recruit.',
    atk: [6, 10], def: 4, hp: 46, mor: 20, shape: 'cavalry', sym: 'horse', spd: 'heavy_cavalry', chg: 5, up: [6, 0],
  }),
];

export const CARDS: CardDef[] = [
  ...GENERIC_MILITARY_CARDS,
  ...FACTION_MILITARY_CARDS,
  ...NON_MILITARY_CARDS,
];

export const CARD_MAP: Record<string, CardDef> = Object.fromEntries(
  [...CARDS, ...HOLY_WAR_UNIT_CARDS].map((c) => [c.id, c])
);

/**
 * Returns true if the card applies immediately on click with no map region target.
 */
export function isGlobalInstantCard(card: CardDef | undefined | null): boolean {
  if (!card) return false;
  if (card.category !== 'command') return false;
  if (card.commandEffect === 'war_levy') return false;
  if (card.commandPayload?.targetRegion) return false;
  return true;
}

/**
 * Returns the exact 9-unit military roster (4 generic + 5 faction-specific)
 * for a given era and faction. Factions do NOT retain military units from previous eras.
 */
export function getMilitaryRosterForEra(era: Era, factionId: string): CardDef[] {
  return CARDS.filter(
    (c) =>
      c.category === 'military' &&
      c.era === era &&
      (!c.factions || c.factions.includes(factionId))
  );
}

/**
 * Returns the 6 starter military units automatically added to a faction's deck
 * when entering `era`: 3 of the 4 generic units + 3 of the 5 faction-specific units.
 * The remaining 1 generic unit and 2 faction-specific units must be unlocked via the Gem Shop or Gem Roll.
 */
export function getStarterMilitaryRosterForEra(era: Era, factionId: string): CardDef[] {
  const all = getMilitaryRosterForEra(era, factionId);
  const generic = all.filter((c) => !c.factions);
  const factionSpecific = all.filter((c) => c.factions && c.factions.includes(factionId));
  return [...generic.slice(0, 3), ...factionSpecific.slice(0, 3)];
}

/**
 * Returns the 3 Gem Shop / Roll unlockable military units for `era` and `factionId`:
 * the remaining 1 generic unit + 2 faction-specific units.
 */
export function getShopOnlyMilitaryRosterForEra(era: Era, factionId: string): CardDef[] {
  const all = getMilitaryRosterForEra(era, factionId);
  const generic = all.filter((c) => !c.factions);
  const factionSpecific = all.filter((c) => c.factions && c.factions.includes(factionId));
  return [...generic.slice(3), ...factionSpecific.slice(3)];
}

/**
 * Returns the basic generic melee infantry card ID for a given era.
 */
export function getBasicInfantryCardIdForEra(era: Era): string {
  switch (era) {
    case 'late':
      return 'veteran_sergeants';
    case 'mid':
      return 'men_at_arms';
    default:
      return 'feudal_levies';
  }
}

/**
 * Faction-specific starter non-military cards (2 of each faction's 3 signature cards).
 * The 3rd faction card (typically Epic or high-impact Rare) is unlocked via the Gem Shop / Gem Roll.
 */
const FACTION_STARTER_NON_MILITARY: Record<string, string[]> = {
  england: ['dev_eng_yew_groves', 'cmd_eng_bowyer_muster'],
  france: ['dev_fra_royal_vineyards', 'intrigue_fra_court_salons'],
  castille: ['dev_cas_mesta_pastures', 'intrigue_cas_alcazar_informants'],
  portugal: ['cmd_por_navigator_charter', 'intrigue_por_maritime_envoys'],
  almoravid: ['dev_alm_saharan_caravanserai', 'cmd_alm_desert_razzia'],
  scotland: ['dev_sco_highland_crofts', 'intrigue_sco_border_reivers'],
  hre: ['intrigue_hre_elector_bribe', 'cmd_hre_imperial_diet'],
  italians: ['cmd_ita_condottieri_contract', 'char_merchant'],
  poland: ['dev_pol_wieliczka_works', 'intrigue_pol_dynastic_match'],
  kievan_rus: ['dev_rus_river_trading_post', 'intrigue_rus_steppe_scouts'],
  byzantium: ['cmd_byz_theme_reforms', 'dev_byz_theodosian_bastion'],
  sicily: ['dev_sic_palermo_arsenal', 'intrigue_sic_med_brokers'],
  seljuk: ['dev_sel_anatolian_caravanserai', 'intrigue_sel_anatolian_raiders'],
  egypt: ['cmd_egy_mamluk_tithe', 'intrigue_egy_cairo_agents'],
  denmark: ['dev_den_sound_tolls', 'cmd_den_leidang_fleet'],
  hungary: ['dev_hun_carpathian_mines', 'intrigue_hun_border_watch'],
};

export function buildStartingDeck(factionId: string, religionMode = false): string[] {
  const earlyMilitary = getStarterMilitaryRosterForEra('early', factionId).map((c) => c.id);
  const baseNonMilitary = [
    'royal_taxes',
    'forced_march',
    'harvest_feast',
    'supply_train',
    'cmd_field_surgeons',
    'dev_farms',
    'dev_village',
    'dev_timber_mill',
    'dev_iron_mine',
    'dev_workshop',
    'dev_barracks',
    'dev_castle',
    'dev_port',
    'dev_church',
    'char_general',
    'char_governor',
    'char_merchant',
    'intrigue_spy',
    'intrigue_princess',
    'intrigue_scout_ring',
    'intrigue_incite_unrest',
  ];
  if (religionMode) {
    baseNonMilitary.push('char_priest');
  }

  const factionExtras = FACTION_STARTER_NON_MILITARY[factionId] ?? [];

  // Preserve faction flavor adjustments (e.g., HRE lacks Royal Governor)
  const filteredBase =
    factionId === 'hre'
      ? baseNonMilitary.filter((id) => id !== 'char_governor')
      : baseNonMilitary;

  return [...earlyMilitary, ...filteredBase, ...factionExtras];
}

export function getEraUnlockCards(era: Era, factionId: string): CardDef[] {
  const military = getStarterMilitaryRosterForEra(era, factionId);
  const genericNonMilitary = CARDS.filter(
    (c) =>
      c.era === era &&
      c.category !== 'military' &&
      (!c.factions || c.factions.includes(factionId))
  );
  return [...military, ...genericNonMilitary];
}

export function getRollPoolForEra(era: Era, factionId: string): CardDef[] {
  const eraRank: Record<Era, number> = { early: 0, mid: 1, late: 2 };
  const currentRank = eraRank[era];
  return CARDS.filter((c) => {
    if (c.factions && !c.factions.includes(factionId)) return false;
    // Complete Era Replacement: military units come strictly from the current era's 9-unit roster
    if (c.category === 'military') {
      return c.era === era;
    }
    return eraRank[c.era] <= currentRank;
  });
}
