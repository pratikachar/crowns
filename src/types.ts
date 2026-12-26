export type ScreenMode =
  | 'title'
  | 'faction_select'
  | 'playing'
  | 'battle'
  | 'gameover';

export type VictoryMode = 'conquest80' | 'objectives';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type Era = 'early' | 'mid' | 'late';

export type Subcontinent =
  | 'british_isles'
  | 'western_europe'
  | 'central_europe'
  | 'italian_peninsula'
  | 'eastern_europe'
  | 'balkans'
  | 'scandinavia'
  | 'africa'
  | 'iberia'
  | 'levant'
  | 'middle_east';

export type RegionTerrain = 'flatland' | 'hilly' | 'forest' | 'marshy';

export type Religion = 'catholic' | 'orthodox' | 'sunni';

export type CardCategory =
  | 'military'
  | 'command'
  | 'development'
  | 'intrigue'
  | 'character'
  | 'event';

export type UnitShape = 'infantry' | 'cavalry' | 'siege';
export type UnitSymbol = 'spear' | 'sword' | 'bow' | 'horse' | 'horse_archer' | 'siege' | 'general';
export type SpeedClass =
  | 'light_cavalry'
  | 'medium_cavalry'
  | 'heavy_cavalry'
  | 'light_infantry'
  | 'medium_infantry'
  | 'heavy_infantry'
  | 'siege';

export interface ResourceCost {
  wood?: number;
  iron?: number;
  food?: number;
  gold?: number;
}

export interface UnitStats {
  atkMin: number;
  atkMax: number;
  meleeAtkMin?: number;
  meleeAtkMax?: number;
  def: number;
  maxHp: number;
  morale: number;
  shape: UnitShape;
  symbol: UnitSymbol;
  speedClass: SpeedClass;
  range?: number; // >0 for archers/ranged
  chargeBonus?: number; // for cavalry
  traits?: ('spearman' | 'gunpowder' | 'castle_breacher')[];
  upkeepFood: number;
  upkeepGold: number;
}

export type CardRarity = 'common' | 'rare' | 'epic';

export interface CommandPayload {
  targetRegion?: 'owned' | 'any';
  gold?: number;
  wood?: number;
  iron?: number;
  food?: number;
  gems?: number;
  actions?: number;
  reputation?: number;
  papalRanking?: number;
  allRegionsPo?: number;
  capitalPo?: number;
  targetRegionPo?: number;
  healOwnedArmiesPct?: number;
  spawnUnits?: {
    count: number;
    useEraBasicInfantry?: boolean;
    useEraFactionUnit?: boolean;
  };
  bonusMilitaryDraws?: number;
  drawNow?: number;
  reduceRiotPenalty?: boolean;
}

export type IntrigueEffectKind =
  | 'sabotage_garrison'
  | 'incite_unrest'
  | 'bribe_garrison'
  | 'siphon_treasury'
  | 'diplomatic_charm'
  | 'sow_discord'
  | 'counter_espionage'
  | 'scout_network';

export interface IntriguePayload {
  kind: IntrigueEffectKind;
  target: 'foreign_region' | 'any_region' | 'owned_region';
  chance: number;
  damagePct?: number;
  poDelta?: number;
  stealGold?: number;
  relationDelta?: number;
  reputationDelta?: number;
  papalDelta?: number;
  revealTurns?: number;
  productionPenaltyTurns?: number;
}

export interface CardDef {
  id: string;
  name: string;
  category: CardCategory;
  rarity: CardRarity;
  era: Era;
  cost: ResourceCost;
  description: string;
  factions?: string[]; // if omitted, available to all
  unitStats?: UnitStats;
  buildingType?:
    | 'village'
    | 'castle'
    | 'farms'
    | 'iron_mine'
    | 'timber_mill'
    | 'port'
    | 'tavern'
    | 'church'
    | 'workshop'
    | 'barracks';
  buildingLevel?: 1 | 2 | 3;
  upgradesCardId?: string; // previous level card ID that this upgrade replaces
  productionBonus?: {
    wood?: number;
    iron?: number;
    food?: number;
    gold?: number;
    publicOrder?: number; // immediate PO boost on build/upgrade
    publicOrderPerTurn?: number; // ongoing PO delta per turn
  };
  papalBonus?: number; // Papal Ranking boost when built/played by Catholic faction in Religion Mode
  commandEffect?:
    | 'royal_taxes'
    | 'forced_march'
    | 'war_levy'
    | 'harvest_feast'
    | 'supply_train'
    | 'diplomatic_envoy'
    | 'war_chest';
  commandPayload?: CommandPayload;
  intriguePayload?: IntriguePayload;
  characterRole?: 'governor' | 'general' | 'merchant' | 'princess' | 'spy' | 'priest';
  characterPower?: number; // command 1-5, spy chance %, marriage chance %, governor/priest PO boost
  temporaryRemoval?: boolean; // castle & character cards stay on map
  gemCost?: number;
}

export interface UnitInstance {
  uid: string;
  cardId: string;
  name: string;
  factionId: string;
  stats: UnitStats;
  hp: number;
  hasFought: boolean;
  isGeneral?: boolean;
  commandRating?: number; // 1-5
  loyalty?: number; // 1-5
  turnsRemaining?: number; // generals last 10 turns
  holyWarTag?: 'crusade' | 'jihad';
}

export interface CharacterToken {
  uid: string;
  cardId: string;
  name: string;
  role: 'governor' | 'merchant' | 'princess' | 'spy' | 'priest';
  factionId: string;
  regionId: string;
  power: number;
  turnsRemaining?: number;
  taxMode?: 'low' | 'normal' | 'high'; // for governors: -25%, 0%, +25%
}

export interface BuildingInstance {
  uid: string;
  cardId: string;
  name: string;
  type: NonNullable<CardDef['buildingType']>;
  level?: 1 | 2 | 3;
}

export interface ShipInstance {
  uid: string;
  factionId: string;
  seaZoneId: string;
  movedThisTurn: boolean;
  cargoUnits: UnitInstance[];
}

export interface RegionDef {
  id: string;
  name: string;
  subcontinent: Subcontinent;
  terrain: RegionTerrain;
  x: number; // normalized 0..1600 map space
  y: number; // normalized 0..1000 map space
  radius: number;
  wood: number;
  iron: number;
  food: number;
  gold: number;
  neighbors: string[];
  seaZones: string[]; // coastal if length > 0
  sacred?: boolean;
  religion: Religion;
  polygon?: [number, number][];
}

export interface RegionState {
  id: string;
  ownerId: string | null; // null = independent
  publicOrder: number; // 0..100
  riotStallTurns: number;
  productionPenaltyTurns: number;
  peacefulThisTurn: boolean;
  garrison: UnitInstance[]; // units belonging to ownerId
  foreignArmies: Record<string, UnitInstance[]>; // stationed non-owner armies
  buildings: BuildingInstance[];
  characters: CharacterToken[];
  everConqueredBy: Record<string, boolean>;
  spiedByPlayerTurns: number;
}

export interface SeaZoneDef {
  id: string;
  name: string;
  x: number;
  y: number;
  neighbors: string[];
  adjacentRegions: string[];
  polygon: [number, number][];
}

export interface SaveSlotMeta {
  id: string;
  name: string;
  factionId: string;
  factionName: string;
  year: number;
  turn: number;
  regionCount: number;
  savedAt: number;
}

export interface VictoryObjectiveDef {
  id: string;
  title: string;
  description: string;
  requiredRegions?: string[];
  minTotalRegions?: number;
  minGold?: number;
  eliminateFaction?: string;
  minSubcontinentRegions?: { subcontinents: Subcontinent[]; count: number };
  minExtraCoastalRegions?: number;
  minPublicOrderAll?: number;
  minPublicOrderSubcontinent?: { subcontinent: Subcontinent; minOrder: number };
  extraRegionCountInSubcontinent?: {
    subcontinents: Subcontinent[];
    extraCount: number;
  };
}

export interface FactionDef {
  id: string;
  name: string;
  color: string;
  textColor: string;
  flagPath: string;
  shipPath: string;
  capitalId: string;
  startingRegions: string[];
  subcontinent: Subcontinent;
  religion: Religion;
  strengths: string[];
  weaknesses: string[];
  primaryGoal: string;
  secondaryGoal: string;
  targetRegions: string[];
  rivalFactions: string[];
  objectives: VictoryObjectiveDef[];
  unplayable?: boolean;
}

export type RelationStatus = 'war' | 'hostile' | 'neutral' | 'friendly' | 'ally';

export type DiplomacyAction =
  | 'alliance'
  | 'trade'
  | 'map_info'
  | 'give_settlement'
  | 'military_access'
  | 'vassal'
  | 'attack_faction';

export interface DiplomaticRelation {
  status: RelationStatus;
  score: number; // -100..100
  previousAlly: boolean;
  previousEnemy: boolean;
  tradeRights: boolean;
  mapInfoShared: boolean;
  militaryAccess: boolean;
  vassalOf: string | null;
}

export interface FactionRuntime {
  id: string;
  alive: boolean;
  wood: number;
  iron: number;
  food: number;
  gold: number;
  gems: number;
  reputation: number; // -10..+10
  papalRanking?: number; // 0..100 for Catholic factions in Religion Mode
  excommunicated?: boolean;
  deck: string[]; // card IDs in pool
  hand: string[]; // current 5 drawn card IDs (for player)
  playedCardsThisTurn: number;
  actionsRemaining: number;
  maxActions: number;
  discoveredFactions: Record<string, boolean>;
  discoveredRegions: Record<string, boolean>;
  relations: Record<string, DiplomaticRelation>;
  shopCards: { cardId: string; gemCost: number; bought: boolean }[];
  bonusMilitaryDraws?: number;
}

export interface PapalMission {
  id: string;
  type: 'build_church' | 'recruit_priest' | 'make_peace' | 'send_gold';
  title: string;
  description: string;
  targetFactionId?: string;
  goldAmount?: number;
  turnsLeft: number;
  rewardRanking: number;
  penaltyRanking: number;
}

export interface PapalWarning {
  targetFactionId: string;
  turnsLeft: number;
  warningsGiven: number;
}

export interface PapalElectionCandidate {
  id: string;
  name: string;
  factionId: string;
  prestige: number;
  votes: number;
}

export interface PapalElectionState {
  year: number;
  candidates: PapalElectionCandidate[];
  playerVotes: number;
  votedCandidateId: string | null;
  winnerId: string | null;
  resolved: boolean;
}

export interface HolyWarParticipant {
  joined: boolean;
  reachedTargetArea: boolean;
  armyDestroyed: boolean;
  recruitsRemaining: number;
  unitUids: string[];
}

export interface HolyWarState {
  kind: 'crusade' | 'jihad';
  targetRegionId: string;
  calledTurn: number;
  turnsRemaining: number;
  participants: Record<string, HolyWarParticipant>;
}

export interface ReligionCampaignState {
  currentPopeName: string;
  currentPopeFactionId: string;
  turnsUntilElection: number;
  activeMission: PapalMission | null;
  missionCooldown: number;
  catholicWarWarnings: Record<string, PapalWarning>;
  pendingElection: PapalElectionState | null;
  activeCrusade: HolyWarState | null;
  nextCrusadeTurn: number;
  activeJihad: HolyWarState | null;
  nextJihadTurn: number;
}

export interface ActiveHistoricalModifier {
  id: string;
  eventId: string;
  title: string;
  shortLabel: string;
  description: string;
  turnsRemaining: number;
  tone: 'good' | 'bad' | 'neutral' | 'disastrous';
  factionIds?: string[];
  religions?: Religion[];
  regionIds?: string[];
  subcontinents?: Subcontinent[];
  goldProdMult?: number; // e.g. +0.25 or -0.25 applied to regional gold production
  foodProdMult?: number; // e.g. -0.30 or -0.25 applied to regional food production
  goldTaxMult?: number; // e.g. -0.10 applied to total faction gold income
  publicOrderPerTurn?: number; // e.g. -10 or -15 applied per turn to affected regions
  moraleBonus?: number; // e.g. +1 or +2 unit morale in battles
  infantryCostMult?: number; // e.g. -0.20 for -20% infantry recruitment cost
  papalSchismFluctuation?: boolean; // causes wild Papal Ranking swings per turn
}

export interface EndOfTurnEvent {
  id: string;
  title: string;
  tone: 'good' | 'bad' | 'neutral' | 'disastrous';
  description: string;
  affectedRegionName?: string;
  isHistorical?: boolean;
  historicalYear?: number;
  historicalEra?: Era;
  effectsSummary?: string[];
}

export interface EraTransitionInfo {
  fromEra: Era;
  toEra: 'mid' | 'late';
  year: number;
}

export interface SettingsState {
  masterVolume: number; // 0..1
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  muted?: boolean;
  difficulty: Difficulty;
  showRegionNames: boolean;
  autoPauseBattle: boolean;
}

export interface BattleSetup {
  regionId: string;
  attackerFactionId: string;
  defenderFactionId: string | null; // null = independent
  attackerUnits: UnitInstance[];
  defenderUnits: UnitInstance[];
  hasCastle: boolean;
  sourceRegionId: string;
  fromShipUid?: string;
  playerSide?: 'attacker' | 'defender';
  attackerMoraleBonus?: number;
  defenderMoraleBonus?: number;
}

export interface BattleResult {
  winner: 'attacker' | 'defender';
  regionId: string;
  attackerFactionId: string;
  defenderFactionId: string | null;
  attackerSurvivors: UnitInstance[];
  defenderSurvivors: UnitInstance[];
  castleBreached: boolean;
  attackerCasualties: number;
  defenderCasualties: number;
  sourceRegionId: string;
  fromShipUid?: string;
}

export interface CampaignState {
  schemaVersion: number;
  turn: number;
  year: number; // starts 1100
  era: Era;
  victoryMode: VictoryMode;
  religionMode?: boolean;
  religionState?: ReligionCampaignState | null;
  playerFactionId: string;
  factions: Record<string, FactionRuntime>;
  regions: Record<string, RegionState>;
  ships: ShipInstance[];
  selectedRegionId: string | null;
  selectedUnitUids: string[];
  selectedShipUid: string | null;
  activeCardIndex: number | null;
  pendingEvent: EndOfTurnEvent | null;
  pendingEraTransition?: EraTransitionInfo | null;
  pendingDefensiveBattle?: BattleSetup | null;
  historicalModifiers?: ActiveHistoricalModifier[];
  triggeredHistoricalYears?: number[];
  log: string[];
  winnerFactionId: string | null;
  victoryReason: string | null;
  continuedAfterVictory?: boolean;
  isTutorial?: boolean;
  tutorialRegionIds?: string[];
  devRevealMap?: boolean;
}

export interface GameHandle {
  state: {
    screen: ScreenMode;
    score: number;
    lives: number;
    year: number;
    turn: number;
    era?: Era;
    religionMode?: boolean;
    pendingEraTransition?: EraTransitionInfo | null;
    playerFactionId: string;
    player: {
      gold: number;
      wood: number;
      iron: number;
      food: number;
      gems: number;
      regions: number;
      actions: number;
    };
    battleActive: boolean;
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startCampaign(factionId?: string, victoryMode?: VictoryMode, religionMode?: boolean): void;
  startTutorial(): void;
  triggerTestBattle(playerSide?: 'attacker' | 'defender', regionId?: string, hasCastle?: boolean): void;
  autoResolveBattle(): void;
  endTurn(): void;
  jumpToTurn?(turn: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
