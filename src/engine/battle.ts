import { BattleResult, BattleSetup, SpeedClass, UnitInstance, UnitSymbol } from '../types';
import { FACTION_MAP } from '../data/factions';
import { REGION_MAP } from '../data/mapData';
import { getUnitIconPath } from '../data/cards';
import { audio } from '../audio';

export type TerrainType = 'forest' | 'high_ground' | 'marsh';
export type UnitStance = 'normal' | 'guard' | 'charge';

export interface TerrainZone {
  type: TerrainType;
  x: number;
  y: number;
  rx: number;
  ry: number;
  title: string;
  effects: string[];
}

export interface CastleWallSector {
  id: number;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  breached: boolean;
  towerCooldown: number;
}

export interface BattleUnit {
  source: UnitInstance;
  side: 'attacker' | 'defender';
  factionColor: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number; // radians
  hp: number;
  maxHp: number;
  morale: number;
  maxMorale: number;
  routing: boolean;
  escaped: boolean;
  dead: boolean;
  selected: boolean;
  stance: UnitStance;
  rallyCooldown: number;
  rallyEffectTimer: number;
  moveTarget: { x: number; y: number } | null;
  attackTargetUid: string | null;
  siegeWallId: number | null;
  attackTimer: number;
  chargeActive: boolean;
  recentDamageLog: { time: number; amount: number }[];
  lastDamageTime: number;
  lastBurstMoraleTime: number;
  lastFlankMoraleTime: number;
  casualtyTierApplied: number; // 0, 1 (30%), 2 (60%), 3 (85%)
  isMoving: boolean;
}

export type BarrierType = 'palisade' | 'stakes' | 'chevaux';

export interface DefensiveBarrier {
  id: number;
  type: BarrierType;
  title: string;
  effects: string[];
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ArrowProj {
  x: number;
  y: number;
  tx: number;
  ty: number;
  progress: number;
  color: string;
  isGunpowder?: boolean;
}

interface BoulderProj {
  x: number;
  y: number;
  tx: number;
  ty: number;
  progress: number;
  wallId: number;
  dmg: number;
}

interface StuckArrow {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
}

interface SlashArc {
  x: number;
  y: number;
  angle: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface BattleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'spark' | 'dust' | 'stone' | 'smoke' | 'mote';
  gravity?: number;
}

interface PulseRing {
  x: number;
  y: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth: number;
}

interface GroundDetail {
  x: number;
  y: number;
  r: number;
  kind: 'tuft' | 'pebble' | 'clover' | 'patch';
  shade: string;
  angle: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const SPEED_TABLE: Record<SpeedClass, number> = {
  light_cavalry: 108,
  medium_cavalry: 92,
  heavy_cavalry: 80,
  light_infantry: 64,
  medium_infantry: 54,
  heavy_infantry: 44,
  siege: 28,
};

const ALL_UNIT_SYMBOLS: UnitSymbol[] = [
  'spear',
  'sword',
  'bow',
  'horse_archer',
  'horse',
  'siege',
  'general',
];

const TERRAIN_META: Record<TerrainType, { title: string; effects: string[]; spritePath: string }> = {
  forest: {
    title: 'Dense Forest',
    effects: ['+1 Defense for units inside', '-28% Cavalry movement speed', 'Natural cover from charges'],
    spritePath: 'assets/terrain/forest.png',
  },
  high_ground: {
    title: 'High Ground',
    effects: ['+1 Attack from elevation', '+35 Archery & Ranged reach', 'Commanding hilltop vantage'],
    spritePath: 'assets/terrain/high_ground.png',
  },
  marsh: {
    title: 'Boggy Marsh',
    effects: ['-40% Movement speed for all units', 'Heavy mud slows advances', 'Vulnerable to ranged fire'],
    spritePath: 'assets/terrain/marsh.png',
  },
};

export type RegionBiome = 'highland' | 'forest' | 'marsh' | 'plains';

export function getRegionBiome(regionId: string): { biome: RegionBiome; label: string } {
  const terrain = REGION_MAP[regionId]?.terrain ?? 'flatland';
  switch (terrain) {
    case 'hilly':
      return { biome: 'highland', label: 'Hilly' };
    case 'forest':
      return { biome: 'forest', label: 'Forest' };
    case 'marshy':
      return { biome: 'marsh', label: 'Marshy' };
    case 'flatland':
    default:
      return { biome: 'plains', label: 'Flatland' };
  }
}

const unitSpriteCache: Record<string, HTMLImageElement> = {};
const battleFlagCache: Record<string, HTMLImageElement> = {};
const terrainSpriteCache: Partial<Record<TerrainType, HTMLImageElement>> = {};
const outlinedSpriteCache = new Map<string, HTMLCanvasElement>();

const INDEPENDENT_OUTLINE_COLOR = '#000000';
const OUTLINE_PAD_PX = 4;
const OUTLINE_RADIUS_PX = 1.8;
const OUTLINE_SUPERSAMPLE = 2;

export function getFactionOutlineColor(factionId: string | null | undefined): string {
  if (!factionId || factionId === 'independent') return INDEPENDENT_OUTLINE_COLOR;
  return FACTION_MAP[factionId]?.color ?? INDEPENDENT_OUTLINE_COLOR;
}

function getOutlinedBattleSprite(
  img: HTMLImageElement,
  outlineColor: string,
  drawW: number,
  drawH: number
): HTMLCanvasElement {
  const rw = Math.max(1, Math.round(drawW));
  const rh = Math.max(1, Math.round(drawH));
  const key = `${img.src}|${outlineColor}|${rw}x${rh}`;
  const cached = outlinedSpriteCache.get(key);
  if (cached) return cached;

  const ss = OUTLINE_SUPERSAMPLE;
  const pad = OUTLINE_PAD_PX * ss;
  const w = rw * ss;
  const h = rh * ss;

  const makeSilhouette = (fill: string): HTMLCanvasElement => {
    const sil = document.createElement('canvas');
    sil.width = w;
    sil.height = h;
    const sctx = sil.getContext('2d')!;
    sctx.imageSmoothingEnabled = true;
    sctx.drawImage(img, 0, 0, w, h);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = fill;
    sctx.fillRect(0, 0, w, h);
    return sil;
  };

  const out = document.createElement('canvas');
  out.width = w + pad * 2;
  out.height = h + pad * 2;
  const octx = out.getContext('2d')!;
  octx.imageSmoothingEnabled = true;

  const isBlack = outlineColor.toLowerCase() === '#000000';
  const outerR = (isBlack ? OUTLINE_RADIUS_PX + 0.25 : OUTLINE_RADIUS_PX) * ss;
  const innerR = outerR * 0.52;
  const steps = 16;

  // Subtle dark outer ink edge around non-black faction outlines so light/green colors pop crisply on grass and stone
  if (!isBlack) {
    const rimSil = makeSilhouette('#14100c');
    const rimR = (OUTLINE_RADIUS_PX + 0.55) * ss;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      octx.drawImage(rimSil, pad + Math.cos(a) * rimR, pad + Math.sin(a) * rimR);
    }
  }

  // Crisp faction-colored silhouette outline (outer + inner pass avoids diagonal gaps on thin spears/lances)
  const colorSil = makeSilhouette(outlineColor);
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    octx.drawImage(colorSil, pad + Math.cos(a) * outerR, pad + Math.sin(a) * outerR);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    octx.drawImage(colorSil, pad + Math.cos(a) * innerR, pad + Math.sin(a) * innerR);
  }

  // Crisp original unit sprite centered inside the outline
  octx.drawImage(img, pad, pad, w, h);

  if (outlinedSpriteCache.size > 256) {
    outlinedSpriteCache.clear();
  }
  outlinedSpriteCache.set(key, out);
  return out;
}

function getBattleUnitSprite(sym: UnitSymbol, factionId: string): HTMLImageElement {
  const path = getUnitIconPath(sym, factionId);
  if (!unitSpriteCache[path]) {
    const img = new Image();
    img.src = path;
    unitSpriteCache[path] = img;
  }
  return unitSpriteCache[path];
}

function getBattleFactionFlag(factionId: string): HTMLImageElement | null {
  const fDef = FACTION_MAP[factionId];
  if (!fDef) return null;
  if (!battleFlagCache[factionId]) {
    const img = new Image();
    img.src = fDef.flagPath;
    battleFlagCache[factionId] = img;
  }
  return battleFlagCache[factionId];
}

function getTerrainSprite(type: TerrainType): HTMLImageElement {
  if (!terrainSpriteCache[type]) {
    const img = new Image();
    img.src = TERRAIN_META[type].spritePath;
    terrainSpriteCache[type] = img;
  }
  return terrainSpriteCache[type]!;
}

let grassTexImg: HTMLImageElement | null = null;
function getBattleGrassTexture(): HTMLImageElement {
  if (!grassTexImg) {
    grassTexImg = new Image();
    grassTexImg.src = 'assets/terrain/battle_grass.png';
  }
  return grassTexImg;
}

function seededRand(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    return h / 4294967296;
  };
}

function ensureUnitSpritesLoaded(attackerFactionId: string, defenderFactionId: string | null): void {
  const fids = [attackerFactionId, defenderFactionId ?? 'independent'];
  for (const fid of fids) {
    getBattleFactionFlag(fid);
    for (const sym of ALL_UNIT_SYMBOLS) {
      getBattleUnitSprite(sym, fid);
    }
  }
  getTerrainSprite('forest');
  getTerrainSprite('high_ground');
  getTerrainSprite('marsh');
  getBattleGrassTexture();
}

export class TacticalBattleEngine {
  public setup: BattleSetup;
  public readonly playerSide: 'attacker' | 'defender';
  public readonly aiSide: 'attacker' | 'defender';
  public readonly biome: RegionBiome;
  public readonly biomeLabel: string;
  public units: BattleUnit[] = [];
  public terrain: TerrainZone[] = [];
  public defensiveBarriers: DefensiveBarrier[] = [];
  public castleWalls: CastleWallSector[] = [];
  public phase: 'deploy' | 'fighting' | 'ended' = 'deploy';
  public paused = false;
  public speedMult = 1;
  public elapsed = 0;
  public result: BattleResult | null = null;
  public hoveredUnit: BattleUnit | null = null;
  public hoveredTerrain: TerrainZone | null = null;
  public hoveredBarrier: DefensiveBarrier | null = null;
  public pointerWorld: { x: number; y: number } | null = null;
  public worldW = 1200;
  public worldH = 680;

  // Selection box & pre-battle drag-and-drop state in world coords
  public dragStart: { x: number; y: number } | null = null;
  public dragCurrent: { x: number; y: number } | null = null;
  public draggingDeployUnit: BattleUnit | null = null;
  private deployDragOffset = { x: 0, y: 0 };

  // Visual effects & atmosphere
  private arrows: ArrowProj[] = [];
  private boulders: BoulderProj[] = [];
  private stuckArrows: StuckArrow[] = [];
  private slashArcs: SlashArc[] = [];
  private particles: BattleParticle[] = [];
  private pulses: PulseRing[] = [];
  private groundDetails: GroundDetail[] = [];
  private floats: FloatingText[] = [];
  private shakeTime = 0;
  private shakeIntensity = 0;
  private dustTick = 0;
  private onBattleEnd: (res: BattleResult) => void;

  constructor(setup: BattleSetup, autoPause: boolean, onBattleEnd: (res: BattleResult) => void) {
    ensureUnitSpritesLoaded(setup.attackerFactionId, setup.defenderFactionId);
    this.setup = setup;
    this.playerSide = setup.playerSide ?? 'attacker';
    this.aiSide = this.playerSide === 'attacker' ? 'defender' : 'attacker';
    const bio = getRegionBiome(setup.regionId);
    this.biome = bio.biome;
    this.biomeLabel = bio.label;
    this.paused = autoPause;
    this.onBattleEnd = onBattleEnd;
    this.initBattlefield();
  }

  private makeTerrainZone(type: TerrainType, x: number, y: number, rx: number, ry: number): TerrainZone {
    const meta = TERRAIN_META[type];
    return {
      type,
      x,
      y,
      rx,
      ry,
      title: meta.title,
      effects: meta.effects,
    };
  }

  private initBattlefield(): void {
    const biome = this.biome;
    const maxX = this.setup.hasCastle ? 725 : 770;
    const eastX = Math.min(maxX - 80, 645);

    if (biome === 'highland') {
      // Hilly regions: significantly more high-ground ridges across the battlefield
      this.terrain = [
        this.makeTerrainZone('high_ground', 430, 165, 102, 60),
        this.makeTerrainZone('high_ground', eastX, 185, 104, 62),
        this.makeTerrainZone('high_ground', 535, 340, 114, 68),
        this.makeTerrainZone('high_ground', 435, 515, 102, 60),
        this.makeTerrainZone('high_ground', eastX, 500, 104, 62),
      ];
    } else if (biome === 'forest') {
      // Forest regions: significantly more dense woodland groves across the battlefield
      this.terrain = [
        this.makeTerrainZone('forest', 435, 165, 106, 64),
        this.makeTerrainZone('forest', eastX, 190, 104, 62),
        this.makeTerrainZone('forest', 540, 345, 110, 66),
        this.makeTerrainZone('forest', 440, 515, 108, 64),
        this.makeTerrainZone('forest', eastX, 495, 102, 62),
      ];
    } else if (biome === 'marsh') {
      // Marshy regions: significantly more muddy bogs and wetlands across the battlefield
      this.terrain = [
        this.makeTerrainZone('marsh', 440, 175, 106, 60),
        this.makeTerrainZone('marsh', eastX, 195, 104, 60),
        this.makeTerrainZone('marsh', 535, 345, 112, 62),
        this.makeTerrainZone('marsh', 445, 510, 106, 60),
        this.makeTerrainZone('marsh', eastX, 495, 104, 60),
      ];
    } else {
      // Flatland regions: open plains and grass only (no hills, forests, or marshes)
      this.terrain = [];
    }

    // Generate seeded organic battlefield ground details (grass tufts, pebbles, wildflowers, earth patches)
    const rand = seededRand(`${this.setup.regionId}_${this.setup.hasCastle ? 'siege' : 'field'}`);
    this.groundDetails = [];
    for (let i = 0; i < 145; i++) {
      const r = rand();
      const kind: GroundDetail['kind'] =
        r < 0.5 ? 'tuft' : r < 0.75 ? 'pebble' : r < 0.9 ? 'clover' : 'patch';
      const shades =
        kind === 'tuft'
          ? ['#3f5524', '#4d662d', '#34471d', '#5c7235']
          : kind === 'pebble'
            ? ['#6b655a', '#7c7568', '#575248']
            : kind === 'clover'
              ? ['#eab308', '#facc15', '#d97706']
              : ['rgba(78, 59, 36, 0.22)', 'rgba(94, 73, 46, 0.18)'];
      this.groundDetails.push({
        x: 24 + rand() * (this.worldW - 48),
        y: 64 + rand() * (this.worldH - 128),
        r: kind === 'patch' ? 18 + rand() * 34 : kind === 'tuft' ? 4 + rand() * 5 : 2 + rand() * 3,
        kind,
        shade: shades[Math.floor(rand() * shades.length)],
        angle: rand() * Math.PI * 2,
      });
    }

    if (this.setup.hasCastle) {
      this.castleWalls = [
        { id: 0, name: 'North Wall', x: 870, y: 110, w: 38, h: 145, hp: 130, maxHp: 130, breached: false, towerCooldown: 1.8 },
        { id: 1, name: 'Main Gate', x: 870, y: 268, w: 38, h: 145, hp: 150, maxHp: 150, breached: false, towerCooldown: 1.8 },
        { id: 2, name: 'South Wall', x: 870, y: 426, w: 38, h: 145, hp: 130, maxHp: 130, breached: false, towerCooldown: 1.8 },
      ];
      // Outer siege defensive barriers protecting flanks while leaving clear approach lanes
      this.defensiveBarriers = [
        {
          id: 0,
          type: 'stakes',
          title: 'Sharpened Stakes & Earthwork',
          effects: ['Halts cavalry charge bonus', '-45% Cavalry / -25% Infantry speed', '+1 Defense for defenders behind'],
          x: 775,
          y: 122,
          w: 28,
          h: 96,
        },
        {
          id: 1,
          type: 'chevaux',
          title: 'Chevaux-de-Frise',
          effects: ['Iron-bound timber spikes break charges', '-45% Cavalry / -25% Infantry speed', '+1 Defense for defenders behind'],
          x: 792,
          y: 236,
          w: 26,
          h: 64,
        },
        {
          id: 2,
          type: 'chevaux',
          title: 'Chevaux-de-Frise',
          effects: ['Iron-bound timber spikes break charges', '-45% Cavalry / -25% Infantry speed', '+1 Defense for defenders behind'],
          x: 792,
          y: 382,
          w: 26,
          h: 64,
        },
        {
          id: 3,
          type: 'stakes',
          title: 'Sharpened Stakes & Earthwork',
          effects: ['Halts cavalry charge bonus', '-45% Cavalry / -25% Infantry speed', '+1 Defense for defenders behind'],
          x: 775,
          y: 468,
          w: 28,
          h: 96,
        },
      ];
    } else {
      // Realistic medieval field fortifications on the defender's forward line
      this.defensiveBarriers = [
        {
          id: 0,
          type: 'palisade',
          title: 'Timber Palisade & Berm',
          effects: ['Earthen barricade with sharpened logs', '-45% Cavalry / -25% Infantry speed', '+1 Defense for nearby defenders'],
          x: 822,
          y: 130,
          w: 28,
          h: 105,
        },
        {
          id: 1,
          type: 'chevaux',
          title: 'Chevaux-de-Frise',
          effects: ['Crossed iron-banded anti-cavalry spikes', 'Breaks enemy cavalry charges', '+1 Defense for nearby defenders'],
          x: 838,
          y: 300,
          w: 26,
          h: 82,
        },
        {
          id: 2,
          type: 'stakes',
          title: 'Sharpened Stakes & Earthwork',
          effects: ['Angled wooden pikes in earthen rampart', 'Breaks enemy cavalry charges', '+1 Defense for nearby defenders'],
          x: 822,
          y: 448,
          w: 28,
          h: 105,
        },
      ];
    }

    const atkColor = getFactionOutlineColor(this.setup.attackerFactionId);
    const defColor = getFactionOutlineColor(this.setup.defenderFactionId);

    this.setup.attackerUnits.forEach((u, i) => {
      const col = Math.floor(i / 5);
      const row = i % 5;
      this.units.push(
        this.makeBattleUnit(u, 'attacker', atkColor, 210 - col * 64, 155 + row * 92, 0)
      );
    });

    const defBaseX = this.setup.hasCastle ? 968 : 1015;
    this.setup.defenderUnits.forEach((u, i) => {
      const col = Math.floor(i / 5);
      const row = i % 5;
      this.units.push(
        this.makeBattleUnit(u, 'defender', defColor, defBaseX + col * 64, 155 + row * 92, Math.PI)
      );
    });
  }

  private makeBattleUnit(
    u: UnitInstance,
    side: 'attacker' | 'defender',
    color: string,
    x: number,
    y: number,
    facing: number
  ): BattleUnit {
    // Support legacy saved units with smaller maxHp/morale gracefully
    const maxHp = Math.max(12, u.stats.maxHp);
    const hp = Math.min(maxHp, Math.max(1, u.hp));
    const sideMoraleBonus =
      side === 'attacker'
        ? (this.setup.attackerMoraleBonus ?? 0)
        : (this.setup.defenderMoraleBonus ?? 0);
    const maxMorale = Math.max(8, u.stats.morale + sideMoraleBonus);
    return {
      source: u,
      side,
      factionColor: color,
      x,
      y,
      vx: 0,
      vy: 0,
      facing,
      hp,
      maxHp,
      morale: maxMorale,
      maxMorale,
      routing: false,
      escaped: false,
      dead: false,
      selected: false,
      stance: 'normal',
      rallyCooldown: 0,
      rallyEffectTimer: 0,
      moveTarget: null,
      attackTargetUid: null,
      siegeWallId: null,
      attackTimer: Math.random() * 0.35,
      chargeActive: false,
      recentDamageLog: [],
      lastDamageTime: -10,
      lastBurstMoraleTime: -10,
      lastFlankMoraleTime: -10,
      casualtyTierApplied: 0,
      isMoving: false,
    };
  }

  public getDeployBounds(): { minX: number; maxX: number } {
    if (this.playerSide === 'attacker') {
      return { minX: 40, maxX: 345 };
    }
    return { minX: this.setup.hasCastle ? 925 : 855, maxX: 1160 };
  }

  public setSelectedStance(stance: UnitStance): void {
    for (const u of this.units) {
      if (u.side === this.playerSide && u.selected && !u.dead && !u.routing) {
        u.stance = stance;
      }
    }
  }

  public triggerGeneralRally(): boolean {
    if (this.phase !== 'fighting') return false;
    let ralliedAny = false;
    const RALLY_RADIUS = 220;
    for (const gen of this.units) {
      if (
        gen.side === this.playerSide &&
        gen.selected &&
        !gen.dead &&
        !gen.routing &&
        gen.source.isGeneral &&
        gen.rallyCooldown <= 0
      ) {
        gen.rallyCooldown = 12;
        gen.rallyEffectTimer = 1.3;
        ralliedAny = true;
        this.pulses.push({ x: gen.x, y: gen.y, maxR: RALLY_RADIUS, color: '#fde047', life: 1.0, maxLife: 1.0, lineWidth: 4.5 });
        this.spawnRallyMotes(gen.x, gen.y, 12);
        this.floats.push({ x: gen.x, y: gen.y - 38, text: 'RALLY! FOR THE CROWN!', color: '#fde047', life: 1.4 });
        for (const ally of this.units) {
          if (ally.side !== this.playerSide || ally.dead || ally.escaped) continue;
          if (Math.hypot(ally.x - gen.x, ally.y - gen.y) <= RALLY_RADIUS) {
            const boost = 6;
            ally.morale = Math.min(ally.maxMorale, ally.morale + boost);
            if (ally.routing && ally.morale >= ally.maxMorale * 0.3) {
              ally.routing = false;
            }
            if (ally !== gen) {
              this.spawnRallyMotes(ally.x, ally.y, 5);
              this.floats.push({ x: ally.x, y: ally.y - 28, text: '+Morale', color: '#7dd3fc', life: 1.0 });
            }
          }
        }
      }
    }
    if (ralliedAny) {
      audio.playRallyHorn();
    }
    return ralliedAny;
  }

  public getSelectedControlInfo(): {
    count: number;
    commonStance: UnitStance | 'mixed';
    hasGeneral: boolean;
    rallyReady: boolean;
    rallyCooldownLeft: number;
  } {
    const sel = this.units.filter((u) => u.side === this.playerSide && u.selected && !u.dead && !u.routing);
    if (sel.length === 0) {
      return { count: 0, commonStance: 'normal', hasGeneral: false, rallyReady: false, rallyCooldownLeft: 0 };
    }
    const firstStance = sel[0].stance;
    const allSame = sel.every((u) => u.stance === firstStance);
    const generals = sel.filter((u) => u.source.isGeneral);
    const hasGeneral = generals.length > 0;
    const rallyReady = hasGeneral && this.phase === 'fighting' && generals.some((g) => g.rallyCooldown <= 0);
    const rallyCooldownLeft = hasGeneral
      ? Math.ceil(Math.min(...generals.map((g) => Math.max(0, g.rallyCooldown))))
      : 0;
    return {
      count: sel.length,
      commonStance: allSame ? firstStance : 'mixed',
      hasGeneral,
      rallyReady,
      rallyCooldownLeft,
    };
  }

  public startCombat(): void {
    if (this.phase !== 'deploy') return;
    this.draggingDeployUnit = null;
    this.dragStart = null;
    this.dragCurrent = null;
    this.phase = 'fighting';
    this.paused = false;
    audio.playHorn();
  }

  public autoResolve(): void {
    if (this.phase === 'ended') return;

    const unitPower = (u: BattleUnit): number => {
      const s = u.source.stats;
      const avgAtk = (s.atkMin + s.atkMax) / 2;
      let p = u.hp * 0.65 + avgAtk * 3.8 + s.def * 2.5 + u.maxMorale * 0.6;
      if (s.range) p *= 1.12;
      if (s.chargeBonus) p += s.chargeBonus * 2.0;
      if (u.source.isGeneral) p += (u.source.commandRating ?? 3) * 6;
      return p;
    };

    const attackers = this.units.filter((u) => u.side === 'attacker' && !u.dead);
    const defenders = this.units.filter((u) => u.side === 'defender' && !u.dead);

    let atkPower = attackers.reduce((sum, u) => sum + unitPower(u), 0);
    let defPower = defenders.reduce((sum, u) => sum + unitPower(u), 0);

    const hasSiege = attackers.some((u) => u.source.stats.shape === 'siege');
    if (this.setup.hasCastle) {
      // Castle strongly favors defender unless attacker brings siege engines
      defPower *= hasSiege ? 1.18 : 1.6;
    }

    // Modest tactical variance (±10%)
    const atkRoll = atkPower * (0.9 + Math.random() * 0.2);
    const defRoll = defPower * (0.9 + Math.random() * 0.2);

    const attackerWins = atkRoll >= defRoll;
    const winRatio = attackerWins
      ? defRoll / Math.max(1, atkRoll)
      : atkRoll / Math.max(1, defRoll);

    // Winner loses a fraction of HP/units proportional to enemy strength; loser suffers heavy losses
    const applyAutoCasualties = (group: BattleUnit[], lossRate: number, isLoser: boolean) => {
      for (const u of group) {
        const variance = 0.75 + Math.random() * 0.5;
        const dmgPct = Math.min(0.98, lossRate * variance);
        const dmg = Math.round(u.maxHp * dmgPct);
        u.hp = Math.max(0, u.hp - dmg);
        if (u.hp <= 0 || (isLoser && Math.random() < lossRate * 0.55)) {
          u.hp = 0;
          u.dead = true;
        } else if (isLoser) {
          u.routing = true;
        }
      }
      // Guarantee winner keeps at least 1 survivor if any started alive
      if (!isLoser && group.length > 0 && group.every((u) => u.dead)) {
        const strongest = group[0];
        strongest.dead = false;
        strongest.hp = Math.max(1, Math.round(strongest.maxHp * 0.2));
      }
    };

    if (attackerWins) {
      applyAutoCasualties(attackers, Math.min(0.62, winRatio * 0.58), false);
      applyAutoCasualties(defenders, Math.min(0.92, 0.55 + (1 - winRatio) * 0.38), true);
      if (this.setup.hasCastle) {
        this.castleWalls.forEach((w) => (w.breached = true));
      }
      this.finishBattle('attacker', this.setup.hasCastle);
    } else {
      applyAutoCasualties(defenders, Math.min(0.62, winRatio * 0.58), false);
      applyAutoCasualties(attackers, Math.min(0.85, 0.45 + (1 - winRatio) * 0.35), true);
      this.finishBattle('defender', false);
    }
  }

  public screenToWorld(sx: number, sy: number, cw: number, ch: number): { x: number; y: number } {
    const scale = Math.min(cw / this.worldW, ch / this.worldH);
    const ox = (cw - this.worldW * scale) / 2;
    const oy = (ch - this.worldH * scale) / 2;
    return { x: (sx - ox) / scale, y: (sy - oy) / scale };
  }

  public handleLeftDown(wx: number, wy: number): void {
    // Pre-battle drag-and-drop formation: grab any player unit directly!
    if (this.phase === 'deploy') {
      const clicked = this.findUnitAt(wx, wy, 28, this.playerSide);
      if (clicked && !clicked.dead) {
        this.draggingDeployUnit = clicked;
        this.deployDragOffset = { x: clicked.x - wx, y: clicked.y - wy };
        for (const u of this.units) u.selected = u === clicked;
        this.dragStart = null;
        this.dragCurrent = null;
        return;
      }
    }
    this.dragStart = { x: wx, y: wy };
    this.dragCurrent = { x: wx, y: wy };
  }

  public handlePointerMove(wx: number, wy: number): void {
    this.pointerWorld = { x: wx, y: wy };
    if (this.phase === 'deploy' && this.draggingDeployUnit) {
      const bounds = this.getDeployBounds();
      const nx = Math.max(bounds.minX, Math.min(bounds.maxX, wx + this.deployDragOffset.x));
      const ny = Math.max(82, Math.min(this.worldH - 76, wy + this.deployDragOffset.y));
      this.draggingDeployUnit.x = nx;
      this.draggingDeployUnit.y = ny;
      return;
    }
    if (this.dragStart) {
      this.dragCurrent = { x: wx, y: wy };
    }
    this.hoveredUnit = this.findUnitAt(wx, wy, 28);
    this.hoveredBarrier = this.hoveredUnit ? null : this.getBarrierAt(wx, wy, 8);
    this.hoveredTerrain = this.hoveredUnit || this.hoveredBarrier ? null : this.getTerrainAt(wx, wy);
  }

  public handleLeftUp(wx: number, wy: number): void {
    if (this.phase === 'deploy' && this.draggingDeployUnit) {
      // Gently separate if dropped directly on top of another friendly unit
      const dragged = this.draggingDeployUnit;
      const bounds = this.getDeployBounds();
      for (const other of this.units) {
        if (other === dragged || other.side !== this.playerSide || other.dead) continue;
        const d = Math.hypot(dragged.x - other.x, dragged.y - other.y);
        if (d < 34) {
          const ang = d > 1 ? Math.atan2(dragged.y - other.y, dragged.x - other.x) : Math.PI / 2;
          dragged.x = Math.max(bounds.minX, Math.min(bounds.maxX, other.x + Math.cos(ang) * 36));
          dragged.y = Math.max(82, Math.min(this.worldH - 76, other.y + Math.sin(ang) * 36));
        }
      }
      this.draggingDeployUnit = null;
      return;
    }

    if (!this.dragStart) return;
    const dist = Math.hypot(wx - this.dragStart.x, wy - this.dragStart.y);
    if (dist > 14) {
      // Box select player units
      const x0 = Math.min(this.dragStart.x, wx);
      const x1 = Math.max(this.dragStart.x, wx);
      const y0 = Math.min(this.dragStart.y, wy);
      const y1 = Math.max(this.dragStart.y, wy);
      for (const u of this.units) {
        u.selected =
          u.side === this.playerSide &&
          !u.dead &&
          !u.routing &&
          u.x >= x0 &&
          u.x <= x1 &&
          u.y >= y0 &&
          u.y <= y1;
      }
    } else {
      const clickedFriendly = this.findUnitAt(wx, wy, 28, this.playerSide);
      if (clickedFriendly && !clickedFriendly.dead && !clickedFriendly.routing) {
        for (const u of this.units) u.selected = u === clickedFriendly;
      } else {
        const selected = this.units.filter((u) => u.side === this.playerSide && u.selected && !u.dead && !u.routing);
        if (selected.length > 0) {
          // During fighting, left-clicking an enemy or intact castle wall also issues an Attack order (great for touch/trackpad!)
          if (this.phase === 'fighting') {
            if (this.playerSide === 'attacker') {
              const wall = this.castleWalls.find(
                (w) => !w.breached && wx >= w.x - 16 && wx <= w.x + w.w + 16 && wy >= w.y && wy <= w.y + w.h
              );
              if (wall && selected.some((u) => u.source.stats.shape === 'siege')) {
                for (const u of selected) {
                  if (u.source.stats.shape === 'siege') {
                    u.siegeWallId = wall.id;
                    u.attackTargetUid = null;
                    u.moveTarget = null;
                  }
                }
                this.dragStart = null;
                this.dragCurrent = null;
                return;
              }
            }
            const clickedEnemy = this.findUnitAt(wx, wy, 30, this.aiSide);
            if (clickedEnemy) {
              for (const u of selected) {
                if (u.source.stats.shape === 'siege') continue;
                u.attackTargetUid = clickedEnemy.source.uid;
                u.moveTarget = null;
              }
              this.dragStart = null;
              this.dragCurrent = null;
              return;
            }
          }

          // Otherwise move selected units to clicked ground
          const bounds = this.getDeployBounds();
          const clampedX =
            this.phase === 'deploy'
              ? Math.max(bounds.minX, Math.min(bounds.maxX, wx))
              : Math.max(30, Math.min(this.worldW - 30, wx));
          const clampedY = Math.max(82, Math.min(this.worldH - 76, wy));
          selected.forEach((u, idx) => {
            const offset = (idx - (selected.length - 1) / 2) * 38;
            const ty = Math.max(82, Math.min(this.worldH - 76, clampedY + offset));
            if (this.phase === 'deploy') {
              u.x = clampedX;
              u.y = ty;
            } else {
              u.moveTarget = { x: clampedX, y: ty };
              u.attackTargetUid = null;
              u.siegeWallId = null;
            }
          });
        }
      }
    }
    this.dragStart = null;
    this.dragCurrent = null;
  }

  public handleRightClick(wx: number, wy: number): void {
    const selected = this.units.filter((u) => u.side === this.playerSide && u.selected && !u.dead && !u.routing);
    if (selected.length === 0) return;

    if (this.playerSide === 'attacker') {
      const wall = this.castleWalls.find(
        (w) => !w.breached && wx >= w.x - 16 && wx <= w.x + w.w + 16 && wy >= w.y && wy <= w.y + w.h
      );
      if (wall) {
        for (const u of selected) {
          if (u.source.stats.shape === 'siege') {
            u.siegeWallId = wall.id;
            u.attackTargetUid = null;
            u.moveTarget = null;
          }
        }
        return;
      }
    }

    const enemy = this.findUnitAt(wx, wy, 30, this.aiSide);
    if (enemy) {
      for (const u of selected) {
        if (u.source.stats.shape === 'siege') continue;
        u.attackTargetUid = enemy.source.uid;
        u.moveTarget = null;
      }
    }
  }

  public retreat(): void {
    if (this.phase === 'ended') return;
    for (const u of this.units) {
      if (u.side === this.playerSide && !u.dead) {
        u.routing = true;
        u.escaped = true;
      }
    }
    this.finishBattle(this.aiSide, false);
  }

  private findUnitAt(wx: number, wy: number, rad: number, sideFilter?: 'attacker' | 'defender'): BattleUnit | null {
    let best: BattleUnit | null = null;
    let bestD = Infinity;
    for (const u of this.units) {
      if (u.dead || u.escaped) continue;
      if (sideFilter && u.side !== sideFilter) continue;
      const d = Math.hypot(wx - u.x, wy - u.y);
      if (d <= rad && d < bestD) {
        bestD = d;
        best = u;
      }
    }
    return best;
  }

  private getTerrainAt(x: number, y: number): TerrainZone | null {
    for (const t of this.terrain) {
      const dx = (x - t.x) / t.rx;
      const dy = (y - t.y) / t.ry;
      if (dx * dx + dy * dy <= 1) return t;
    }
    return null;
  }

  private getBarrierAt(x: number, y: number, pad = 10): DefensiveBarrier | null {
    for (const b of this.defensiveBarriers) {
      if (x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad) {
        return b;
      }
    }
    return null;
  }

  private isDefenderNearBarrierCover(u: BattleUnit): boolean {
    if (u.side !== 'defender') return false;
    for (const b of this.defensiveBarriers) {
      if (u.x >= b.x && u.x <= b.x + b.w + 48 && u.y >= b.y - 12 && u.y <= b.y + b.h + 12) {
        return true;
      }
    }
    return false;
  }

  private pushParticle(p: BattleParticle): void {
    if (this.particles.length >= 220) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  private spawnSparks(x: number, y: number, count: number, color = '#fef08a'): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 95;
      const life = 0.18 + Math.random() * 0.22;
      this.pushParticle({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 15,
        size: 1.8 + Math.random() * 1.8,
        color: i % 3 === 0 ? '#ffffff' : color,
        alpha: 1,
        life,
        maxLife: life,
        kind: 'spark',
        gravity: 140,
      });
    }
  }

  private spawnDust(x: number, y: number, count: number, scale = 1): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 8 + Math.random() * 22 * scale;
      const life = 0.45 + Math.random() * 0.45;
      this.pushParticle({
        x: x + (Math.random() - 0.5) * 12,
        y: y + 10 + (Math.random() - 0.5) * 6,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 8,
        size: (4.5 + Math.random() * 5.5) * scale,
        color: this.biome === 'marsh' ? '#6b6756' : '#a89472',
        alpha: 0.48,
        life,
        maxLife: life,
        kind: 'dust',
      });
    }
  }

  private spawnStoneDebris(x: number, y: number, count: number, big = false): void {
    const colors = ['#78716c', '#a8a29e', '#57534e', '#d6d3d1'];
    for (let i = 0; i < count; i++) {
      const ang = Math.PI * 0.55 + (Math.random() - 0.5) * Math.PI * 1.1;
      const spd = (big ? 60 : 35) + Math.random() * (big ? 115 : 75);
      const life = 0.45 + Math.random() * 0.55;
      this.pushParticle({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * (big ? 36 : 16),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: (big ? 3.5 : 2.5) + Math.random() * (big ? 4.5 : 3),
        color: colors[i % colors.length],
        alpha: 0.95,
        life,
        maxLife: life,
        kind: 'stone',
        gravity: 210,
      });
    }
    this.spawnDust(x - 6, y, big ? 10 : 5, big ? 1.7 : 1.2);
  }

  private spawnSmoke(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const life = 0.55 + Math.random() * 0.45;
      this.pushParticle({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 24,
        vy: -16 - Math.random() * 20,
        size: 5 + Math.random() * 6,
        color: '#e2e8f0',
        alpha: 0.65,
        life,
        maxLife: life,
        kind: 'smoke',
      });
    }
  }

  private spawnRallyMotes(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const life = 0.7 + Math.random() * 0.55;
      this.pushParticle({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 14,
        vy: -24 - Math.random() * 26,
        size: 2.2 + Math.random() * 2.2,
        color: '#fde047',
        alpha: 0.95,
        life,
        maxLife: life,
        kind: 'mote',
      });
    }
  }

  private triggerShake(duration: number, intensity: number): void {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private applyWallDamage(wall: CastleWallSector, dmg: number, impactY: number): void {
    if (wall.breached) return;
    wall.hp = Math.max(0, wall.hp - dmg);
    this.floats.push({ x: wall.x, y: impactY - 10, text: `-${dmg} Wall`, color: '#fb923c', life: 0.9 });
    this.spawnStoneDebris(wall.x, impactY, 10, false);
    this.pulses.push({ x: wall.x, y: impactY, maxR: 38, color: '#d6d3d1', life: 0.4, maxLife: 0.4, lineWidth: 2.5 });
    this.triggerShake(0.2, 4.5);
    audio.playSiegeImpact();
    if (wall.hp <= 0) {
      wall.breached = true;
      this.spawnStoneDebris(wall.x + wall.w * 0.4, wall.y + wall.h / 2, 26, true);
      this.pulses.push({ x: wall.x + wall.w * 0.4, y: wall.y + wall.h / 2, maxR: 85, color: '#fbbf24', life: 0.75, maxLife: 0.75, lineWidth: 4 });
      this.triggerShake(0.45, 8.5);
      audio.playWallCrumble();
      this.floats.push({ x: wall.x, y: impactY - 26, text: 'WALL BREACHED!', color: '#fde047', life: 1.6 });
    }
  }

  public update(dt: number): void {
    if (this.phase !== 'fighting' || this.paused) return;
    const step = dt * this.speedMult;
    this.elapsed += step;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - step);
      if (this.shakeTime <= 0) this.shakeIntensity = 0;
    }

    // Update arrows & spawn impact sparks / stuck arrows on landing
    this.arrows = this.arrows.filter((a) => {
      a.progress += step * (a.isGunpowder ? 4.4 : 2.6);
      if (a.progress >= 1) {
        this.spawnSparks(a.tx, a.ty, a.isGunpowder ? 6 : 3, a.isGunpowder ? '#fb923c' : '#fef08a');
        if (!a.isGunpowder) {
          audio.playArrowImpact();
          const ang = Math.atan2(a.ty - a.y, a.tx - a.x) + (Math.random() - 0.5) * 0.25;
          if (this.stuckArrows.length >= 45) this.stuckArrows.shift();
          this.stuckArrows.push({
            x: a.tx + (Math.random() - 0.5) * 14,
            y: a.ty + 8 + (Math.random() - 0.5) * 10,
            angle: ang,
            life: 7.0,
            maxLife: 7.0,
          });
        }
        return false;
      }
      return true;
    });

    // Update siege boulders
    this.boulders = this.boulders.filter((b) => {
      b.progress += step * 1.45;
      if (Math.random() < 0.45) {
        const cx = b.x + (b.tx - b.x) * b.progress;
        const cy = b.y + (b.ty - b.y) * b.progress - Math.sin(b.progress * Math.PI) * 58;
        this.pushParticle({
          x: cx,
          y: cy,
          vx: (Math.random() - 0.5) * 10,
          vy: (Math.random() - 0.5) * 10,
          size: 3.5,
          color: '#a8a29e',
          alpha: 0.45,
          life: 0.3,
          maxLife: 0.3,
          kind: 'dust',
        });
      }
      if (b.progress >= 1) {
        const wall = this.castleWalls.find((w) => w.id === b.wallId);
        if (wall && !wall.breached) {
          this.applyWallDamage(wall, b.dmg, b.ty);
        }
        return false;
      }
      return true;
    });

    // Update stuck arrows, slash arcs, particles, pulses, and floating text
    this.stuckArrows = this.stuckArrows.filter((sa) => {
      sa.life -= step;
      return sa.life > 0;
    });
    this.slashArcs = this.slashArcs.filter((s) => {
      s.life -= step;
      return s.life > 0;
    });
    this.particles = this.particles.filter((p) => {
      p.life -= step;
      p.x += p.vx * step;
      p.y += p.vy * step;
      if (p.gravity) p.vy += p.gravity * step;
      if (p.kind === 'dust' || p.kind === 'smoke') {
        p.size += step * 7;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
      return p.life > 0;
    });
    this.pulses = this.pulses.filter((pr) => {
      pr.life -= step;
      return pr.life > 0;
    });
    this.floats = this.floats.filter((f) => {
      f.y -= step * 24;
      f.life -= step;
      return f.life > 0;
    });

    this.dustTick += step;
    const emitMovementDust = this.dustTick >= 0.14;
    if (emitMovementDust) this.dustTick = 0;

    const activeAttackers = this.units.filter((u) => u.side === 'attacker' && !u.dead && !u.escaped);
    const activeDefenders = this.units.filter((u) => u.side === 'defender' && !u.dead && !u.escaped);

    // Castle tower fire against attackers approaching walls
    for (const wall of this.castleWalls) {
      if (wall.breached) continue;
      wall.towerCooldown -= step;
      if (wall.towerCooldown <= 0) {
        wall.towerCooldown = 1.8;
        const target = activeAttackers.find(
          (a) => Math.hypot(a.x - wall.x, a.y - (wall.y + wall.h / 2)) < 260
        );
        if (target) {
          this.arrows.push({
            x: wall.x,
            y: wall.y + wall.h / 2,
            tx: target.x,
            ty: target.y,
            progress: 0,
            color: '#facc15',
          });
          audio.playBowTwang();
          this.dealDamage(target, 2, null);
        }
      }
    }

    for (const u of this.units) {
      if (u.dead || u.escaped) continue;
      u.isMoving = false;
      if (u.rallyCooldown > 0) u.rallyCooldown = Math.max(0, u.rallyCooldown - step);
      if (u.rallyEffectTimer > 0) u.rallyEffectTimer = Math.max(0, u.rallyEffectTimer - step);

      // Gradual morale recovery if unit hasn't taken damage for 4+ seconds and isn't routing
      if (!u.routing && this.elapsed - u.lastDamageTime >= 4.0 && u.morale < u.maxMorale * 0.8) {
        u.morale = Math.min(u.maxMorale * 0.8, u.morale + 0.45 * step);
      }

      const terr = this.getTerrainAt(u.x, u.y);
      const barrier = this.getBarrierAt(u.x, u.y, 6);
      let speed = SPEED_TABLE[u.source.stats.speedClass];
      if (terr?.type === 'marsh') speed *= 0.6;
      if (terr?.type === 'forest' && u.source.stats.shape === 'cavalry') speed *= 0.72;
      if (barrier && u.side === 'attacker') {
        if (u.source.stats.shape === 'cavalry') {
          speed *= 0.55;
          if (u.chargeActive) {
            u.chargeActive = false;
            this.floats.push({ x: u.x, y: u.y - 26, text: 'STAKES!', color: '#fbbf24', life: 0.75 });
          }
        } else {
          speed *= 0.75;
        }
      }

      // Routing units flee toward their map edge
      if (u.routing) {
        const edgeX = u.side === 'attacker' ? 15 : this.worldW - 15;
        const dx = edgeX - u.x;
        const dir = dx >= 0 ? 1 : -1;
        u.x += dir * speed * 1.15 * step;
        u.facing = dir >= 0 ? 0 : Math.PI;
        u.isMoving = true;
        if (emitMovementDust) this.spawnDust(u.x, u.y, 1, 0.8);
        if ((u.side === 'attacker' && u.x <= 24) || (u.side === 'defender' && u.x >= this.worldW - 24)) {
          u.escaped = true;
        }
        continue;
      }

      const isPlayerUnit = u.side === this.playerSide;
      const isAIAttacker = !isPlayerUnit && u.side === 'attacker';
      const isAIDefender = !isPlayerUnit && u.side === 'defender';

      const enemies = u.side === 'attacker' ? activeDefenders : activeAttackers;
      const liveEnemies = enemies.filter((e) => !e.dead && !e.escaped && !e.routing);

      // Siege engine behavior
      if (u.source.stats.shape === 'siege') {
        if (u.moveTarget) {
          const dx = u.moveTarget.x - u.x;
          const dy = u.moveTarget.y - u.y;
          const d = Math.hypot(dx, dy);
          if (d > 8) {
            u.x += (dx / d) * speed * step;
            u.y += (dy / d) * speed * step;
            u.facing = Math.atan2(dy, dx);
            u.isMoving = true;
          } else {
            u.moveTarget = null;
          }
          continue;
        }
        // AI attacking siege engines automatically target an intact castle wall
        if (isAIAttacker && u.siegeWallId === null) {
          const intact = this.castleWalls.find((w) => !w.breached);
          if (intact) u.siegeWallId = intact.id;
        }
        const targetWall =
          u.side === 'attacker'
            ? this.castleWalls.find((w) => w.id === u.siegeWallId && !w.breached) ?? null
            : null;
        if (targetWall) {
          const wx = targetWall.x - 18;
          const wy = targetWall.y + targetWall.h / 2;
          const dist = Math.hypot(wx - u.x, wy - u.y);
          const siegeRange = u.source.stats.range ?? 44;
          if (dist > siegeRange) {
            u.x += ((wx - u.x) / dist) * speed * step;
            u.y += ((wy - u.y) / dist) * speed * step;
            u.facing = Math.atan2(wy - u.y, wx - u.x);
            u.isMoving = true;
          } else {
            u.attackTimer += step;
            if (u.attackTimer >= 1.6) {
              u.attackTimer -= 1.6;
              const dmg = this.rollRange(u.source.stats.atkMin, u.source.stats.atkMax);
              if ((u.source.stats.range ?? 0) > 80) {
                // Ranged siege engine (Trebuchet): launch arcing stone boulder
                this.boulders.push({
                  x: u.x,
                  y: u.y - 10,
                  tx: targetWall.x + 8,
                  ty: wy + (Math.random() - 0.5) * 44,
                  progress: 0,
                  wallId: targetWall.id,
                  dmg,
                });
                audio.playBowTwang();
              } else {
                // Battering Ram: direct impact against wall
                this.applyWallDamage(targetWall, dmg, wy);
              }
            }
          }
        }
        continue;
      }

      // Move order takes priority until arrival
      if (u.moveTarget) {
        const dx = u.moveTarget.x - u.x;
        const dy = u.moveTarget.y - u.y;
        const d = Math.hypot(dx, dy);
        if (d > 8) {
          let nx = u.x + (dx / d) * speed * step;
          const ny = u.y + (dy / d) * speed * step;
          if (u.side === 'attacker' && this.castleWalls.length > 0 && this.castleWalls.every((w) => !w.breached)) {
            if (nx > 845) nx = 845;
          }
          u.x = Math.max(25, Math.min(this.worldW - 25, nx));
          u.y = Math.max(70, Math.min(this.worldH - 65, ny));
          u.facing = Math.atan2(dy, dx);
          u.isMoving = true;
          if (u.source.stats.shape === 'cavalry') {
            u.chargeActive = true;
            if (emitMovementDust) this.spawnDust(u.x, u.y, 2, 1.15);
          } else if (emitMovementDust && Math.random() < 0.45) {
            this.spawnDust(u.x, u.y, 1, 0.75);
          }
        } else {
          u.moveTarget = null;
          u.chargeActive = false;
        }
        continue;
      }

      const isRanged = (u.source.stats.range ?? 0) > 0;
      const rangeBonus = terr?.type === 'high_ground' ? 35 : 0;
      const effRange = (u.source.stats.range ?? 38) + rangeBonus;

      // Target acquisition
      let target = liveEnemies.find((e) => e.source.uid === u.attackTargetUid) ?? null;
      if (!target && u.attackTargetUid) {
        u.attackTargetUid = null;
      }

      if (!target && liveEnemies.length > 0) {
        if (isAIAttacker) {
          let bestD = Infinity;
          for (const e of liveEnemies) {
            const d = Math.hypot(e.x - u.x, e.y - u.y);
            if (d < bestD) {
              bestD = d;
              target = e;
            }
          }
        } else if (isAIDefender) {
          const engageRadius = isRanged ? effRange : Math.max(effRange + 16, 56);
          let bestD = engageRadius;
          for (const e of liveEnemies) {
            const d = Math.hypot(e.x - u.x, e.y - u.y);
            if (d <= bestD) {
              bestD = d;
              target = e;
            }
          }
        } else {
          const selfDefRadius = isRanged ? effRange : 46;
          let bestD = selfDefRadius;
          for (const e of liveEnemies) {
            const d = Math.hypot(e.x - u.x, e.y - u.y);
            if (d <= bestD) {
              bestD = d;
              target = e;
            }
          }
        }
      }

      if (!target) continue;

      const dx = target.x - u.x;
      const dy = target.y - u.y;
      const dist = Math.hypot(dx, dy);

      // Ranged kiting only for actively attacking units
      if (isRanged && dist < 68 && !target.source.stats.range && (isAIAttacker || (isPlayerUnit && u.attackTargetUid))) {
        const fleeX = u.x - (dx / (dist || 1)) * speed * step;
        const fleeY = u.y - (dy / (dist || 1)) * speed * step;
        u.x = Math.max(30, Math.min(this.worldW - 30, fleeX));
        u.y = Math.max(70, Math.min(this.worldH - 65, fleeY));
        u.facing = Math.atan2(dy, dx);
        u.isMoving = true;
        if (emitMovementDust) this.spawnDust(u.x, u.y, 1, 0.75);
        continue;
      }

      if (dist > effRange) {
        if (isAIAttacker || (isPlayerUnit && u.attackTargetUid)) {
          let nx = u.x + (dx / dist) * speed * step;
          const ny = u.y + (dy / dist) * speed * step;
          if (u.side === 'attacker' && this.castleWalls.length > 0) {
            const allIntact = this.castleWalls.every((w) => !w.breached);
            if (allIntact && nx > 845) nx = 845;
          }
          u.x = Math.max(25, Math.min(this.worldW - 25, nx));
          u.y = Math.max(70, Math.min(this.worldH - 65, ny));
          u.facing = Math.atan2(dy, dx);
          u.isMoving = true;
          if (u.source.stats.shape === 'cavalry' && dist > 60) {
            u.chargeActive = true;
            if (emitMovementDust) this.spawnDust(u.x, u.y, 2, 1.25);
          } else if (emitMovementDust && Math.random() < 0.4) {
            this.spawnDust(u.x, u.y, 1, 0.75);
          }
        }
      } else {
        u.facing = Math.atan2(dy, dx);
        u.attackTimer += step;
        if (u.attackTimer >= 1.6) {
          u.attackTimer -= 1.6;
          this.performAttack(u, target, dist <= 46);
        }
      }
    }

    // Castle capture win
    const wallBreached = this.castleWalls.some((w) => w.breached);
    if (wallBreached && activeAttackers.some((a) => !a.routing && a.x > 985)) {
      this.finishBattle('attacker', true);
      return;
    }

    // 80% rout/destroyed win condition
    const totalAtk = this.setup.attackerUnits.length;
    const totalDef = this.setup.defenderUnits.length;
    const fightingAtk = this.units.filter((u) => u.side === 'attacker' && !u.dead && !u.routing && !u.escaped).length;
    const fightingDef = this.units.filter((u) => u.side === 'defender' && !u.dead && !u.routing && !u.escaped).length;

    if (totalDef === 0 || fightingDef / totalDef <= 0.2) {
      this.finishBattle('attacker', wallBreached);
    } else if (totalAtk === 0 || fightingAtk / totalAtk <= 0.2) {
      this.finishBattle('defender', false);
    }
  }

  private performAttack(attacker: BattleUnit, defender: BattleUnit, isMelee: boolean): void {
    const aStats = attacker.source.stats;
    const dStats = defender.source.stats;

    let atkRoll =
      isMelee && aStats.meleeAtkMin !== undefined
        ? this.rollRange(aStats.meleeAtkMin, aStats.meleeAtkMax ?? aStats.meleeAtkMin)
        : this.rollRange(aStats.atkMin, aStats.atkMax);

    // Stance Attack Modifiers: Guard = -25% Atk, Charge = +25% Atk
    if (attacker.stance === 'guard') atkRoll *= 0.75;
    else if (attacker.stance === 'charge') atkRoll *= 1.25;

    const aTerr = this.getTerrainAt(attacker.x, attacker.y);
    if (aTerr?.type === 'high_ground') atkRoll += 1;

    let didCharge = false;
    if (isMelee && attacker.chargeActive && aStats.chargeBonus) {
      atkRoll += aStats.chargeBonus;
      attacker.chargeActive = false;
      didCharge = true;
      this.floats.push({ x: attacker.x, y: attacker.y - 28, text: 'CHARGE!', color: '#fde047', life: 0.75 });
      this.spawnDust(defender.x, defender.y, 7, 1.5);
      this.pulses.push({ x: defender.x, y: defender.y, maxR: 34, color: '#fbbf24', life: 0.35, maxLife: 0.35, lineWidth: 3 });
      audio.playCavalryCharge();
    }

    let defVal = dStats.def;
    if (defender.stance === 'guard') defVal *= 1.25;
    else if (defender.stance === 'charge') defVal *= 0.75;

    const dTerr = this.getTerrainAt(defender.x, defender.y);
    if (dTerr?.type === 'forest') defVal += 1;
    if (this.isDefenderNearBarrierCover(defender)) defVal += 1;

    // Balanced Flanking & Encirclement
    if (isMelee) {
      const nearbyEnemies = this.units.filter(
        (u) => u.side === attacker.side && !u.dead && !u.routing && Math.hypot(u.x - defender.x, u.y - defender.y) < 58
      );
      if (nearbyEnemies.length >= 4) {
        if (this.elapsed - defender.lastFlankMoraleTime >= 2.2) {
          defender.lastFlankMoraleTime = this.elapsed;
          this.applyMoralePenalty(defender, 4.0);
          this.floats.push({ x: defender.x, y: defender.y - 34, text: 'ENCIRCLED!', color: '#fb923c', life: 0.9 });
        }
        defVal = Math.max(0, defVal * 0.4);
      } else if (nearbyEnemies.length >= 2) {
        const flankers = nearbyEnemies.length - 1;
        defVal = Math.max(0, defVal * (1 - 0.2 * flankers));
        if (this.elapsed - defender.lastFlankMoraleTime >= 2.4) {
          defender.lastFlankMoraleTime = this.elapsed;
          this.applyMoralePenalty(defender, flankers * 0.65);
        }
      }
    }

    let dmg = Math.max(1, Math.round(atkRoll - defVal));

    // Spearman trait vs cavalry
    const atkIsSpear = aStats.traits?.includes('spearman');
    const defIsSpear = dStats.traits?.includes('spearman');
    if (atkIsSpear && dStats.shape === 'cavalry') dmg = Math.max(1, Math.round(dmg * 1.3));
    if (defIsSpear && aStats.shape === 'cavalry') dmg = Math.max(1, Math.round(dmg * 0.7));

    if (!isMelee) {
      const isGunpowder = Boolean(aStats.traits?.includes('gunpowder'));
      this.arrows.push({
        x: attacker.x,
        y: attacker.y - 4,
        tx: defender.x,
        ty: defender.y,
        progress: 0,
        color: isGunpowder ? '#fb923c' : '#fef08a',
        isGunpowder,
      });
      if (isGunpowder) {
        this.spawnSmoke(attacker.x + Math.cos(attacker.facing) * 14, attacker.y - 4, 6);
        this.spawnSparks(attacker.x + Math.cos(attacker.facing) * 14, attacker.y - 4, 4, '#fb923c');
        audio.playGunpowderShot();
      } else {
        audio.playBowTwang();
      }
    } else {
      const ang = Math.atan2(defender.y - attacker.y, defender.x - attacker.x);
      const mx = (attacker.x + defender.x) * 0.5;
      const my = (attacker.y + defender.y) * 0.5;
      this.slashArcs.push({
        x: mx,
        y: my,
        angle: ang,
        radius: didCharge ? 24 : 18,
        color: didCharge ? '#fde047' : '#f8fafc',
        life: 0.22,
        maxLife: 0.22,
      });
      this.spawnSparks(mx, my, didCharge ? 10 : 5, didCharge ? '#f59e0b' : '#fef08a');
      if (!didCharge) audio.playSwordClash();
    }

    this.dealDamage(defender, dmg, attacker);

    // Mild intimidation only when opponent has significantly higher HP (>60% more)
    if (attacker.hp > defender.hp * 1.6 && this.elapsed - defender.lastBurstMoraleTime >= 2.5) {
      this.applyMoralePenalty(defender, 0.35);
    }
  }

  private dealDamage(target: BattleUnit, dmg: number, _attacker: BattleUnit | null): void {
    target.hp = Math.max(0, target.hp - dmg);
    target.lastDamageTime = this.elapsed;
    this.floats.push({ x: target.x, y: target.y - 26, text: `-${dmg}`, color: '#fca5a5', life: 0.75 });

    target.recentDamageLog.push({ time: this.elapsed, amount: dmg });
    target.recentDamageLog = target.recentDamageLog.filter((e) => this.elapsed - e.time <= 3.0);
    if (this.elapsed - target.lastBurstMoraleTime >= 2.5) {
      const recentSum = target.recentDamageLog.reduce((s, e) => s + e.amount, 0);
      const recentPct = recentSum / target.maxHp;
      if (recentPct >= 0.35) {
        target.lastBurstMoraleTime = this.elapsed;
        this.applyMoralePenalty(target, 1.5);
      } else if (recentPct >= 0.2) {
        target.lastBurstMoraleTime = this.elapsed;
        this.applyMoralePenalty(target, 0.75);
      }
    }

    if (target.hp <= 0) {
      target.dead = true;
      target.selected = false;
      this.spawnDust(target.x, target.y, 6, 1.1);
      if (target.source.isGeneral) {
        for (const ally of this.units) {
          if (ally.side === target.side && !ally.dead && !ally.routing) {
            this.applyMoralePenalty(ally, 3.5);
          }
        }
        this.pulses.push({ x: target.x, y: target.y, maxR: 120, color: '#ef4444', life: 0.9, maxLife: 0.9, lineWidth: 4 });
        audio.playRoutHorn();
        this.floats.push({ x: target.x, y: target.y - 36, text: 'GENERAL FALLEN!', color: '#ef4444', life: 1.4 });
      }
      return;
    }

    const lostPct = 1 - target.hp / target.maxHp;
    if (lostPct >= 0.85 && target.casualtyTierApplied < 3) {
      target.casualtyTierApplied = 3;
      this.applyMoralePenalty(target, 3.5);
    } else if (lostPct >= 0.6 && target.casualtyTierApplied < 2) {
      target.casualtyTierApplied = 2;
      this.applyMoralePenalty(target, 2.5);
    } else if (lostPct >= 0.3 && target.casualtyTierApplied < 1) {
      target.casualtyTierApplied = 1;
      this.applyMoralePenalty(target, 1.5);
    }
  }

  private applyMoralePenalty(unit: BattleUnit, rawLoss: number): void {
    if (unit.dead || unit.routing) return;
    let reduction = 0;
    for (const ally of this.units) {
      if (
        ally.side === unit.side &&
        !ally.dead &&
        !ally.routing &&
        ally.source.isGeneral &&
        Math.hypot(ally.x - unit.x, ally.y - unit.y) <= 220
      ) {
        const cmd = ally.source.commandRating ?? 3;
        reduction = Math.max(reduction, cmd * 0.1);
      }
    }
    const finalLoss = rawLoss * (1 - reduction);
    unit.morale = Math.max(0, unit.morale - finalLoss);
    if (unit.morale <= 0) {
      this.triggerRout(unit, 'ROUTED!');
    }
  }

  private triggerRout(unit: BattleUnit, label: string): void {
    if (unit.routing || unit.dead) return;
    unit.routing = true;
    unit.selected = false;
    this.pulses.push({ x: unit.x, y: unit.y, maxR: 65, color: '#f87171', life: 0.65, maxLife: 0.65, lineWidth: 3 });
    audio.playRoutHorn();
    this.floats.push({ x: unit.x, y: unit.y - 30, text: label, color: '#ffffff', life: 1.1 });

    for (const ally of this.units) {
      if (
        ally !== unit &&
        ally.side === unit.side &&
        !ally.dead &&
        !ally.routing &&
        Math.hypot(ally.x - unit.x, ally.y - unit.y) <= 125
      ) {
        this.applyMoralePenalty(ally, 1.5);
      }
    }
  }

  private finishBattle(winner: 'attacker' | 'defender', castleBreached: boolean): void {
    if (this.phase === 'ended') return;
    this.phase = 'ended';
    const attackerSurvivors: UnitInstance[] = [];
    const defenderSurvivors: UnitInstance[] = [];
    let attackerCasualties = 0;
    let defenderCasualties = 0;

    for (const u of this.units) {
      if (u.side === 'attacker') {
        if (!u.dead) attackerSurvivors.push({ ...u.source, hp: Math.max(1, Math.round(u.hp)), hasFought: true });
        else attackerCasualties++;
      } else {
        if (!u.dead) defenderSurvivors.push({ ...u.source, hp: Math.max(1, Math.round(u.hp)), hasFought: true });
        else defenderCasualties++;
      }
    }

    this.result = {
      winner,
      regionId: this.setup.regionId,
      attackerFactionId: this.setup.attackerFactionId,
      defenderFactionId: this.setup.defenderFactionId,
      attackerSurvivors,
      defenderSurvivors,
      castleBreached,
      attackerCasualties,
      defenderCasualties,
      sourceRegionId: this.setup.sourceRegionId,
      fromShipUid: this.setup.fromShipUid,
    };
    audio.playFanfare(winner === this.playerSide);
    this.onBattleEnd(this.result);
  }

  private rollRange(min: number, max: number): number {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  private renderRealisticGround(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, this.worldW, this.worldH);
    ctx.clip();

    // Base rich grass fill fallback
    const baseGrad = ctx.createLinearGradient(0, 0, this.worldW, this.worldH);
    baseGrad.addColorStop(0, '#5a6b38');
    baseGrad.addColorStop(0.5, '#687942');
    baseGrad.addColorStop(1, '#4f5e31');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, this.worldW, this.worldH);

    // Seamless tiled realistic medieval grass texture
    const grass = getBattleGrassTexture();
    if (grass && grass.complete && grass.naturalWidth > 0) {
      const tile = 320;
      for (let gx = 0; gx < this.worldW; gx += tile) {
        for (let gy = 0; gy < this.worldH; gy += tile) {
          ctx.drawImage(grass, gx, gy, tile, tile);
        }
      }
    }

    // Biome atmospheric color wash
    if (this.biome === 'highland') {
      ctx.fillStyle = 'rgba(138, 114, 66, 0.16)';
      ctx.fillRect(0, 0, this.worldW, this.worldH);
    } else if (this.biome === 'forest') {
      ctx.fillStyle = 'rgba(26, 62, 32, 0.14)';
      ctx.fillRect(0, 0, this.worldW, this.worldH);
    } else if (this.biome === 'marsh') {
      ctx.fillStyle = 'rgba(54, 68, 58, 0.18)';
      ctx.fillRect(0, 0, this.worldW, this.worldH);
    }

    // Castle interior stone courtyard floor (behind the walls)
    if (this.setup.hasCastle) {
      const cyGrad = ctx.createLinearGradient(895, 0, this.worldW, 0);
      cyGrad.addColorStop(0, 'rgba(96, 90, 82, 0.72)');
      cyGrad.addColorStop(0.35, 'rgba(108, 100, 88, 0.56)');
      cyGrad.addColorStop(1, 'rgba(84, 78, 68, 0.38)');
      ctx.fillStyle = cyGrad;
      ctx.fillRect(892, 95, this.worldW - 892, 492);

      // Subtle flagstone mortar lines in castle bailey
      ctx.strokeStyle = 'rgba(38, 34, 28, 0.22)';
      ctx.lineWidth = 1;
      for (let sy = 110; sy < 580; sy += 24) {
        ctx.beginPath();
        ctx.moveTo(896, sy);
        ctx.lineTo(this.worldW - 10, sy);
        ctx.stroke();
        const off = ((sy / 24) % 2) * 18;
        for (let sx = 910 + off; sx < this.worldW - 10; sx += 36) {
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, sy + 24);
          ctx.stroke();
        }
      }

      // Cobblestone road approaching the Main Gatehouse
      ctx.save();
      ctx.fillStyle = 'rgba(116, 102, 82, 0.58)';
      ctx.beginPath();
      ctx.moveTo(0, 316);
      ctx.quadraticCurveTo(430, 302, 875, 314);
      ctx.lineTo(875, 368);
      ctx.quadraticCurveTo(430, 356, 0, 368);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(62, 48, 32, 0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    } else {
      // Subtle worn dirt campaign track across open battlefield
      ctx.save();
      ctx.strokeStyle = 'rgba(108, 86, 56, 0.32)';
      ctx.lineWidth = 34;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 346);
      ctx.bezierCurveTo(320, 312, 680, 378, this.worldW, 338);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(84, 65, 42, 0.22)';
      ctx.lineWidth = 18;
      ctx.stroke();
      ctx.restore();
    }

    // Seeded organic micro-details (grass blade tufts, scattered pebbles, wildflower specks)
    for (const d of this.groundDetails) {
      if (this.setup.hasCastle && d.x > 895 && d.y > 100 && d.y < 580) continue;
      if (d.kind === 'patch') {
        ctx.fillStyle = d.shade;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.r, d.r * 0.58, d.angle, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.kind === 'tuft') {
        ctx.strokeStyle = d.shade;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(d.x - 3, d.y + 2);
        ctx.lineTo(d.x - 5, d.y - d.r);
        ctx.moveTo(d.x, d.y + 2);
        ctx.lineTo(d.x, d.y - d.r - 1.5);
        ctx.moveTo(d.x + 3, d.y + 2);
        ctx.lineTo(d.x + 5, d.y - d.r + 0.5);
        ctx.stroke();
      } else if (d.kind === 'pebble') {
        ctx.fillStyle = d.shade;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.r, d.r * 0.7, d.angle, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = d.shade;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // Subtle tactical grid ONLY during pre-battle deployment for clean formation alignment
    if (this.phase === 'deploy') {
      ctx.strokeStyle = 'rgba(28, 22, 12, 0.09)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= this.worldW; x += 60) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.worldH); ctx.stroke();
      }
      for (let y = 0; y <= this.worldH; y += 60) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.worldW, y); ctx.stroke();
      }
    }

    // Soft atmospheric edge vignette for natural depth
    const vig = ctx.createRadialGradient(
      this.worldW * 0.5,
      this.worldH * 0.5,
      this.worldH * 0.38,
      this.worldW * 0.5,
      this.worldH * 0.5,
      this.worldW * 0.65
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(18, 14, 8, 0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.worldW, this.worldH);

    ctx.restore();
  }

  private renderDefensiveBarriers(ctx: CanvasRenderingContext2D): void {
    for (const b of this.defensiveBarriers) {
      ctx.save();
      const isHovered = this.hoveredBarrier === b;

      // Ground cast shadow & dug earthwork berm
      ctx.fillStyle = 'rgba(18, 12, 6, 0.36)';
      ctx.beginPath();
      ctx.ellipse(b.x + b.w * 0.62, b.y + b.h * 0.5 + 4, b.w * 0.85, b.h * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();

      // Earthwork mound (dark dug soil)
      const bermGrad = ctx.createLinearGradient(b.x - 4, b.y, b.x + b.w + 6, b.y);
      bermGrad.addColorStop(0, '#4a3520');
      bermGrad.addColorStop(0.5, '#64482c');
      bermGrad.addColorStop(1, '#3c2a18');
      ctx.fillStyle = bermGrad;
      ctx.beginPath();
      ctx.roundRect(b.x - 3, b.y - 2, b.w + 6, b.h + 4, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(28, 18, 10, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (b.type === 'palisade') {
        // Row of sharpened vertical timber logs with horizontal lashed cross-beam
        const logSpacing = 11;
        for (let ly = b.y + 4; ly <= b.y + b.h - 4; ly += logSpacing) {
          // Cast shadow behind log
          ctx.fillStyle = 'rgba(15, 10, 5, 0.45)';
          ctx.fillRect(b.x + 8, ly - 3, 14, 8);

          // Timber log trunk
          ctx.fillStyle = '#5c3a1e';
          ctx.strokeStyle = '#291709';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(b.x + b.w * 0.5, ly, 6.5, 4.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Sharpened pale wood tip pointing west toward attacker
          ctx.fillStyle = '#b08956';
          ctx.beginPath();
          ctx.moveTo(b.x - 7, ly);
          ctx.lineTo(b.x + 5, ly - 3.5);
          ctx.lineTo(b.x + 5, ly + 3.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#3b2410';
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
        // Horizontal wooden tie beam & iron straps
        ctx.fillStyle = '#472b14';
        ctx.fillRect(b.x + b.w * 0.44, b.y + 2, 5, b.h - 4);
        ctx.fillStyle = '#52525b';
        for (let sy = b.y + 16; sy < b.y + b.h - 10; sy += 28) {
          ctx.fillRect(b.x + b.w * 0.4, sy, 8, 3.5);
        }
      } else if (b.type === 'stakes') {
        // Double staggered rows of angled sharpened wooden anti-cavalry stakes
        const stepY = 12;
        for (let row = 0; row < 2; row++) {
          const sx = b.x + 7 + row * 11;
          for (let sy = b.y + 6 + row * 5; sy <= b.y + b.h - 6; sy += stepY) {
            ctx.strokeStyle = 'rgba(15, 10, 5, 0.45)';
            ctx.lineWidth = 3.6;
            ctx.beginPath();
            ctx.moveTo(sx + 2, sy + 2);
            ctx.lineTo(sx - 13, sy - 1);
            ctx.stroke();

            ctx.strokeStyle = '#6b4222';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(sx + 4, sy + 1);
            ctx.lineTo(sx - 11, sy - 2);
            ctx.stroke();

            // Freshly whittled bright sharpened spike tip
            ctx.fillStyle = '#d4b483';
            ctx.beginPath();
            ctx.moveTo(sx - 16, sy - 2.6);
            ctx.lineTo(sx - 9, sy - 4.2);
            ctx.lineTo(sx - 9, sy + 0.4);
            ctx.closePath();
            ctx.fill();
          }
        }
      } else {
        // Chevaux-de-Frise: heavy central timber axle with iron-banded crossed spikes
        const cx = b.x + b.w * 0.5;
        // Central beam
        ctx.fillStyle = '#4f3219';
        ctx.strokeStyle = '#241408';
        ctx.lineWidth = 1.5;
        ctx.fillRect(cx - 4, b.y + 3, 8, b.h - 6);
        ctx.strokeRect(cx - 4, b.y + 3, 8, b.h - 6);

        // Crossed timber spikes + metallic iron tips & binding bands
        for (let sy = b.y + 10; sy <= b.y + b.h - 10; sy += 13) {
          ctx.strokeStyle = '#6b4523';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(cx - 14, sy - 5);
          ctx.lineTo(cx + 12, sy + 5);
          ctx.moveTo(cx - 14, sy + 5);
          ctx.lineTo(cx + 12, sy - 5);
          ctx.stroke();

          // Iron spike tips on western face
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(cx - 14, sy - 5, 1.8, 0, Math.PI * 2);
          ctx.arc(cx - 14, sy + 5, 1.8, 0, Math.PI * 2);
          ctx.fill();

          // Iron binding collar around beam
          ctx.fillStyle = '#3f3f46';
          ctx.fillRect(cx - 5, sy - 1.5, 10, 3);
        }
      }

      if (isHovered) {
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x - 6, b.y - 5, b.w + 12, b.h + 10);
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
  }

  private renderCastleFortifications(ctx: CanvasRenderingContext2D, timeSec: number): void {
    if (this.castleWalls.length === 0) return;
    const defColor = getFactionOutlineColor(this.setup.defenderFactionId);

    // Draw each wall sector (North Wall, Main Gate, South Wall)
    for (const wall of this.castleWalls) {
      ctx.save();
      const pct = Math.max(0, Math.min(1, wall.hp / wall.maxHp));

      if (wall.breached) {
        // Trampled dusty breach earth
        ctx.fillStyle = 'rgba(82, 72, 58, 0.62)';
        ctx.fillRect(wall.x - 14, wall.y + 6, wall.w + 28, wall.h - 12);

        // Jagged broken masonry stubs at top and bottom of breached sector
        ctx.fillStyle = '#6c665f';
        ctx.strokeStyle = '#292524';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(wall.x, wall.y);
        ctx.lineTo(wall.x + wall.w, wall.y);
        ctx.lineTo(wall.x + wall.w, wall.y + 18);
        ctx.lineTo(wall.x + wall.w * 0.55, wall.y + 24);
        ctx.lineTo(wall.x + 8, wall.y + 15);
        ctx.lineTo(wall.x, wall.y + 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(wall.x, wall.y + wall.h);
        ctx.lineTo(wall.x + wall.w, wall.y + wall.h);
        ctx.lineTo(wall.x + wall.w, wall.y + wall.h - 20);
        ctx.lineTo(wall.x + wall.w * 0.6, wall.y + wall.h - 14);
        ctx.lineTo(wall.x + 10, wall.y + wall.h - 24);
        ctx.lineTo(wall.x, wall.y + wall.h - 16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Scattered realistic rubble stones & broken timber across the breach
        const rRand = seededRand(`rubble_${wall.id}`);
        for (let i = 0; i < 24; i++) {
          const rx = wall.x - 10 + rRand() * (wall.w + 22);
          const ry = wall.y + 18 + rRand() * (wall.h - 36);
          const rw = 4 + rRand() * 8;
          const rh = 3 + rRand() * 6;
          ctx.fillStyle = i % 3 === 0 ? '#8c857c' : i % 3 === 1 ? '#5c5751' : '#736c63';
          ctx.beginPath();
          ctx.ellipse(rx, ry, rw, rh, rRand() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#292524';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }

        // Readable BREACHED banner pill
        ctx.fillStyle = 'rgba(28, 16, 12, 0.82)';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(wall.x - 12, wall.y + wall.h / 2 - 10, wall.w + 24, 20, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fca5a5';
        ctx.font = 'bold 10px "Spectral", serif';
        ctx.textAlign = 'center';
        ctx.fillText('BREACHED', wall.x + wall.w / 2, wall.y + wall.h / 2 + 3.5);
      } else {
        // Drop shadow cast onto courtyard/grass
        ctx.fillStyle = 'rgba(14, 10, 6, 0.42)';
        ctx.fillRect(wall.x + 8, wall.y + 5, wall.w + 4, wall.h + 2);

        // Main ashlar stone masonry wall body
        const wallGrad = ctx.createLinearGradient(wall.x, wall.y, wall.x + wall.w, wall.y);
        wallGrad.addColorStop(0, '#968f84');
        wallGrad.addColorStop(0.28, '#827b71');
        wallGrad.addColorStop(0.75, '#6b655c');
        wallGrad.addColorStop(1, '#524d46');
        ctx.fillStyle = wallGrad;
        ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

        // Stone block courses & mortar lines
        const courseH = 12;
        for (let row = 0; row * courseH < wall.h; row++) {
          const by = wall.y + row * courseH;
          const bh = Math.min(courseH, wall.y + wall.h - by);
          ctx.strokeStyle = 'rgba(34, 30, 26, 0.48)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(wall.x, by);
          ctx.lineTo(wall.x + wall.w, by);
          ctx.stroke();

          // Slight stone tone variation per block
          const offset = (row % 2) * 11;
          for (let bx = wall.x + offset; bx < wall.x + wall.w - 4; bx += 18) {
            ctx.fillStyle = (row + Math.floor(bx)) % 3 === 0 ? 'rgba(255,250,240,0.08)' : 'rgba(20,18,15,0.08)';
            ctx.fillRect(bx, by + 1, Math.min(16, wall.x + wall.w - bx - 1), bh - 2);
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(bx, by + bh);
            ctx.stroke();
          }
        }

        // Inner timber/stone parapet walkway along eastern edge
        ctx.fillStyle = '#5c5348';
        ctx.fillRect(wall.x + wall.w - 11, wall.y + 2, 9, wall.h - 4);
        ctx.strokeStyle = 'rgba(28, 24, 20, 0.65)';
        ctx.lineWidth = 1;
        ctx.strokeRect(wall.x + wall.w - 11, wall.y + 2, 9, wall.h - 4);

        // Protruding stone crenellations / merlons along western outer face
        const merlonStep = 16;
        for (let my = wall.y + 5; my < wall.y + wall.h - 10; my += merlonStep) {
          // Chipped/missing merlons when damaged
          if (pct < 0.55 && ((Math.floor(my) + wall.id) % 3 === 0)) continue;
          ctx.fillStyle = '#aba498';
          ctx.strokeStyle = '#292524';
          ctx.lineWidth = 1.1;
          ctx.fillRect(wall.x - 4, my, 10, 10);
          ctx.strokeRect(wall.x - 4, my, 10, 10);
          // Top bevel highlight
          ctx.fillStyle = 'rgba(255, 252, 245, 0.25)';
          ctx.fillRect(wall.x - 3, my + 1, 8, 2);
        }

        // Main Gatehouse (center sector id === 1): recessed timber/iron portcullis & twin barbican piers
        if (wall.id === 1) {
          const gy = wall.y + wall.h / 2 - 28;
          const gh = 56;
          // Recessed wooden gate & iron portcullis lattice
          ctx.fillStyle = '#3b2312';
          ctx.fillRect(wall.x - 3, gy, wall.w + 4, gh);
          ctx.strokeStyle = '#1c130a';
          ctx.lineWidth = 2;
          ctx.strokeRect(wall.x - 3, gy, wall.w + 4, gh);

          // Iron portcullis bars
          ctx.strokeStyle = '#3f3f46';
          ctx.lineWidth = 1.6;
          for (let px = wall.x + 2; px < wall.x + wall.w; px += 7) {
            ctx.beginPath();
            ctx.moveTo(px, gy + 2);
            ctx.lineTo(px, gy + gh - 2);
            ctx.stroke();
          }
          for (let py = gy + 8; py < gy + gh; py += 10) {
            ctx.beginPath();
            ctx.moveTo(wall.x - 2, py);
            ctx.lineTo(wall.x + wall.w, py);
            ctx.stroke();
          }

          // Twin projecting stone barbican buttresses flanking the gate
          ctx.fillStyle = '#9e978b';
          ctx.strokeStyle = '#1c1917';
          ctx.lineWidth = 1.5;
          ctx.fillRect(wall.x - 9, gy - 11, 14, 12);
          ctx.strokeRect(wall.x - 9, gy - 11, 14, 12);
          ctx.fillRect(wall.x - 9, gy + gh - 1, 14, 12);
          ctx.strokeRect(wall.x - 9, gy + gh - 1, 14, 12);
        }

        // Outer border outline
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 2;
        ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);

        // Visible progressive damage states (cracks, craters, and fallen rubble as HP drops)
        if (pct < 0.85) {
          ctx.strokeStyle = '#1c1917';
          ctx.lineWidth = pct < 0.4 ? 2.4 : 1.5;
          const cy = wall.y + wall.h * 0.5;
          ctx.beginPath();
          ctx.moveTo(wall.x, cy - 18);
          ctx.lineTo(wall.x + 12, cy - 8);
          ctx.lineTo(wall.x + 8, cy + 4);
          ctx.lineTo(wall.x + 22, cy + 14);
          ctx.stroke();
        }
        if (pct < 0.6) {
          // Secondary fracture & small rubble pile at western base
          const cy = wall.y + wall.h * 0.5;
          ctx.strokeStyle = '#18181b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(wall.x + 2, cy + 26);
          ctx.lineTo(wall.x + 16, cy + 18);
          ctx.lineTo(wall.x + 28, cy + 28);
          ctx.stroke();

          ctx.fillStyle = '#78716c';
          for (let i = 0; i < 6; i++) {
            ctx.beginPath();
            ctx.arc(wall.x - 5 - (i % 3) * 4, cy - 18 + i * 7, 2.5 + (i % 2), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (pct < 0.35) {
          // Heavy battered masonry crater & large fallen stones
          const cy = wall.y + wall.h * 0.5;
          ctx.fillStyle = 'rgba(28, 22, 18, 0.58)';
          ctx.beginPath();
          ctx.ellipse(wall.x + 10, cy, 10, 18, 0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#8c857c';
          for (let i = 0; i < 8; i++) {
            ctx.beginPath();
            ctx.arc(wall.x - 8 - (i % 4) * 4, cy - 24 + i * 7, 3.2 + (i % 2), 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Crisp wall integrity HP bar
        ctx.fillStyle = 'rgba(18, 14, 10, 0.9)';
        ctx.fillRect(wall.x - 5, wall.y + wall.h / 2 - 6, wall.w + 10, 9);
        ctx.fillStyle = pct > 0.5 ? '#f59e0b' : pct > 0.25 ? '#ea580c' : '#ef4444';
        ctx.fillRect(wall.x - 4, wall.y + wall.h / 2 - 5, (wall.w + 8) * pct, 7);
      }
      ctx.restore();
    }

    // 4 Fortified Stone Flanking Towers at ends & junctions of wall sectors
    const towerYs = [110, 261, 419, 571];
    const tx = 889;
    for (let i = 0; i < towerYs.length; i++) {
      const ty = towerYs[i];
      ctx.save();
      // Tower drop shadow
      ctx.fillStyle = 'rgba(12, 9, 5, 0.45)';
      ctx.beginPath();
      ctx.arc(tx + 5, ty + 5, 25, 0, Math.PI * 2);
      ctx.fill();

      // Circular ashlar tower masonry
      const tGrad = ctx.createRadialGradient(tx - 6, ty - 6, 4, tx, ty, 24);
      tGrad.addColorStop(0, '#b5aea2');
      tGrad.addColorStop(0.65, '#7c756b');
      tGrad.addColorStop(1, '#4f4a43');
      ctx.fillStyle = tGrad;
      ctx.beginPath();
      ctx.arc(tx, ty, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner sunken turret roof deck
      ctx.fillStyle = '#5c554c';
      ctx.beginPath();
      ctx.arc(tx, ty, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Radial crenellations around tower rim
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const mx = tx + Math.cos(ang) * 19;
        const my = ty + Math.sin(ang) * 19;
        ctx.fillStyle = '#a8a29e';
        ctx.beginPath();
        ctx.arc(mx, my, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      // Waving defender faction pennant atop each tower
      ctx.strokeStyle = '#2b1b0e';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx, ty - 18);
      ctx.stroke();
      const wave = Math.sin(timeSec * 5.5 + i * 1.3) * 2;
      ctx.fillStyle = defColor;
      ctx.beginPath();
      ctx.moveTo(tx, ty - 18);
      ctx.lineTo(tx + 14, ty - 14 + wave);
      ctx.lineTo(tx, ty - 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1c130a';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    }
  }

  public render(ctx: CanvasRenderingContext2D, cw: number, ch: number, timeSec: number): void {
    ctx.save();
    ctx.fillStyle = '#2b2318';
    ctx.fillRect(0, 0, cw, ch);

    const scale = Math.min(cw / this.worldW, ch / this.worldH);
    const ox = (cw - this.worldW * scale) / 2;
    const oy = (ch - this.worldH * scale) / 2;
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    // Micro camera shake during heavy siege impacts / wall breaches
    if (this.shakeTime > 0 && this.shakeIntensity > 0) {
      const mag = this.shakeIntensity * Math.min(1, this.shakeTime * 4);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    // 1. Realistic medieval grass ground, biome wash, dirt tracks & atmospheric vignette
    this.renderRealisticGround(ctx);

    // Deployment zone highlight
    if (this.phase === 'deploy') {
      const bounds = this.getDeployBounds();
      const dzX = Math.max(18, bounds.minX - 20);
      const dzW = Math.min(this.worldW - 36, bounds.maxX + 18) - dzX;
      ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
      ctx.fillRect(dzX, 68, dzW, this.worldH - 132);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.78)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2.2;
      ctx.strokeRect(dzX, 68, dzW, this.worldH - 132);
      ctx.setLineDash([]);
      ctx.fillStyle = '#fef9c3';
      ctx.font = 'bold 13.5px "MedievalSharp", serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(20, 14, 8, 0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText('DEPLOYMENT ZONE — Drag & Drop Units', dzX + dzW / 2, 90);
      ctx.fillText('DEPLOYMENT ZONE — Drag & Drop Units', dzX + dzW / 2, 90);
    }

    // 2. Realistic Terrain Zones (hand-painted sprites; hover reveals effects)
    for (const t of this.terrain) {
      ctx.save();
      const isHovered = this.hoveredTerrain === t;
      const img = getTerrainSprite(t.type);

      if (img && img.complete && img.naturalWidth > 0) {
        const drawW = t.rx * 2.48;
        const drawH = t.ry * 3.22;
        ctx.drawImage(img, t.x - drawW / 2, t.y - drawH / 2, drawW, drawH);
      } else {
        ctx.beginPath();
        ctx.ellipse(t.x, t.y, t.rx, t.ry, 0, 0, Math.PI * 2);
        ctx.fillStyle =
          t.type === 'forest'
            ? 'rgba(34, 84, 42, 0.5)'
            : t.type === 'high_ground'
              ? 'rgba(180, 152, 102, 0.48)'
              : 'rgba(72, 86, 78, 0.54)';
        ctx.fill();
      }

      if (isHovered) {
        ctx.beginPath();
        ctx.ellipse(t.x, t.y, t.rx, t.ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    // 3. Stuck arrows in the grass
    for (const sa of this.stuckArrows) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, sa.life / 2.0) * 0.78;
      ctx.translate(sa.x, sa.y);
      ctx.rotate(sa.angle);
      ctx.strokeStyle = '#452b14';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(3, 0);
      ctx.stroke();
      // White fletching
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-8, -2);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-8, 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Realistic Defensive Barriers (palisades, stakes, chevaux-de-frise)
    this.renderDefensiveBarriers(ctx);

    // 5. Realistic Medieval Castle Fortifications (stone walls, gatehouse, towers, damage states)
    this.renderCastleFortifications(ctx, timeSec);

    // 6. Ground-level dust & smoke particles (behind units)
    for (const p of this.particles) {
      if (p.kind !== 'dust' && p.kind !== 'smoke') continue;
      const ratio = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = p.alpha * ratio;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. Tactical pulse rings (Rally / Rout / Siege impact)
    for (const pr of this.pulses) {
      const prog = 1 - pr.life / pr.maxLife;
      const r = 12 + prog * pr.maxR;
      ctx.save();
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = pr.color;
      ctx.globalAlpha = Math.max(0, 1 - prog) * 0.85;
      ctx.lineWidth = pr.lineWidth * (1 - prog * 0.5);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Draw Units (Detailed Character Sprites + Faction Baseplates + Crisp Healthbars)
    const sortedUnits = [...this.units].sort((a, b) => a.y - b.y);
    for (const u of sortedUnits) {
      if (u.dead || u.escaped) continue;
      ctx.save();

      // General command & rally aura ring
      if (u.source.isGeneral && !u.routing) {
        ctx.beginPath();
        ctx.arc(u.x, u.y, 220, 0, Math.PI * 2);
        ctx.strokeStyle = u.selected ? 'rgba(250, 204, 21, 0.55)' : 'rgba(250, 204, 21, 0.24)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = u.selected ? 2.2 : 1.6;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Order lines (Move = gold, Attack = crimson)
      if (u.selected && u.moveTarget) {
        ctx.beginPath();
        ctx.moveTo(u.x, u.y);
        ctx.lineTo(u.moveTarget.x, u.moveTarget.y);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.8)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (u.selected && u.attackTargetUid) {
        const tgt = this.units.find((e) => e.source.uid === u.attackTargetUid && !e.dead);
        if (tgt) {
          ctx.beginPath();
          ctx.moveTo(u.x, u.y);
          ctx.lineTo(tgt.x, tgt.y);
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.82)';
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      const isDragged = this.draggingDeployUnit === u;
      const flashWhite = u.routing && Math.floor(timeSec * 8) % 2 === 0;
      const bobY = u.isMoving ? Math.sin(timeSec * 12 + u.x * 0.1) * 2.2 : 0;

      // Ground faction medallion & selection ring
      const rx = isDragged ? 24 : 20;
      const ry = isDragged ? 10 : 8;
      if (u.selected || isDragged) {
        // High-contrast outer selection halo so yellow/white/light factions remain unmistakably selected
        ctx.beginPath();
        ctx.ellipse(u.x, u.y + 15, rx + 4, ry + 2.5, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(18, 14, 10, 0.78)';
        ctx.lineWidth = 4.6;
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(u.x, u.y + 15, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = flashWhite ? 'rgba(255,255,255,0.85)' : u.factionColor;
      ctx.globalAlpha = 0.72;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = u.selected || isDragged ? '#fde047' : '#18181b';
      ctx.lineWidth = u.selected || isDragged ? 2.6 : 1.8;
      ctx.stroke();

      // Draw faction-specific cultural character sprite with crisp faction-colored outline
      const sym = u.source.stats.symbol;
      const img = getBattleUnitSprite(sym, u.source.factionId);
      const targetH = sym === 'horse' || sym === 'horse_archer' || sym === 'siege' ? 48 : sym === 'general' ? 50 : 44;

      // Waving faction heraldic battle standard behind unit
      const flagImg = getBattleFactionFlag(u.source.factionId);
      const faceLeft = Math.cos(u.facing) < -0.05;
      if (flagImg && flagImg.complete && flagImg.naturalWidth > 0) {
        const poleX = u.x + (faceLeft ? 15 : -15);
        const poleTopY = u.y + bobY - targetH / 2 - 4;
        const poleBotY = u.y + bobY + 12;
        ctx.save();
        ctx.strokeStyle = '#3b2412';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(poleX, poleBotY);
        ctx.lineTo(poleX, poleTopY);
        ctx.stroke();

        const fw = 15;
        const fh = 11;
        const fx = faceLeft ? poleX + 1 : poleX - fw - 1;
        const fy = poleTopY + 1 + Math.sin(timeSec * 6 + u.x * 0.05) * 0.8;
        ctx.fillStyle = '#1c130a';
        ctx.fillRect(fx - 1, fy - 1, fw + 2, fh + 2);
        ctx.drawImage(flagImg, fx, fy, fw, fh);
        ctx.restore();
      }

      if (img && img.complete && img.naturalWidth > 0) {
        const aspect = img.naturalWidth / img.naturalHeight;
        const drawH = targetH;
        const drawW = drawH * aspect;
        const outlined = getOutlinedBattleSprite(img, u.factionColor, drawW, drawH);
        const pad = OUTLINE_PAD_PX;
        ctx.save();
        ctx.translate(u.x, u.y + bobY - 2);
        if (faceLeft) ctx.scale(-1, 1);
        if (flashWhite) ctx.globalAlpha = 0.55;
        ctx.drawImage(outlined, -drawW / 2 - pad, -drawH / 2 - pad, drawW + pad * 2, drawH + pad * 2);
        ctx.restore();
      } else {
        ctx.save();
        if (flashWhite) ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(u.x, u.y, 16, 0, Math.PI * 2);
        ctx.fillStyle = '#3f362c';
        ctx.fill();
        ctx.strokeStyle = u.factionColor;
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.restore();
      }

      // Crisp Healthbar & Morale Bar above units (spaced clearly above the faction outline)
      const barW = 46;
      const barX = u.x - barW / 2;
      const barY = u.y - targetH / 2 - 17;
      const hpPct = Math.max(0, Math.min(1, u.hp / u.maxHp));
      const morPct = Math.max(0, Math.min(1, u.morale / Math.max(1, u.maxMorale)));

      ctx.fillStyle = 'rgba(18, 14, 10, 0.92)';
      ctx.fillRect(barX - 1.5, barY - 1.5, barW + 3, 12);

      ctx.fillStyle = '#292524';
      ctx.fillRect(barX, barY, barW, 6);
      ctx.fillStyle = u.side === this.playerSide ? '#22c55e' : '#ef4444';
      ctx.fillRect(barX, barY, barW * hpPct, 6);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(barX, barY + 6.5, barW, 3);
      ctx.fillStyle = u.routing ? '#f87171' : '#38bdf8';
      ctx.fillRect(barX, barY + 6.5, barW * morPct, 3);

      if (u.stance !== 'normal' && !u.routing) {
        const badgeX = barX + barW + 4;
        const badgeY = barY - 1;
        ctx.fillStyle = u.stance === 'guard' ? '#1d4ed8' : '#c2410c';
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1;
        ctx.fillRect(badgeX, badgeY, 13, 11);
        ctx.strokeRect(badgeX, badgeY, 13, 11);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px "Spectral", serif';
        ctx.textAlign = 'center';
        ctx.fillText(u.stance === 'guard' ? 'G' : 'C', badgeX + 6.5, badgeY + 8.5);
      }

      ctx.restore();
    }

    // 9. Melee slash arcs
    for (const s of this.slashArcs) {
      const ratio = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = ratio * 0.9;
      ctx.lineWidth = 3.2 * ratio + 0.8;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, -0.85, 0.85);
      ctx.stroke();
      ctx.restore();
    }

    // 10. Arrows & Gunpowder Shots (with parabolic rotation & motion trail)
    for (const a of this.arrows) {
      const arcH = a.isGunpowder ? 4 : 32;
      const t = a.progress;
      const tPrev = Math.max(0, t - 0.12);
      const cx = a.x + (a.tx - a.x) * t;
      const cy = a.y + (a.ty - a.y) * t - Math.sin(t * Math.PI) * arcH;
      const px = a.x + (a.tx - a.x) * tPrev;
      const py = a.y + (a.ty - a.y) * tPrev - Math.sin(tPrev * Math.PI) * arcH;
      const ang = Math.atan2(cy - py, cx - px);

      ctx.save();
      // Motion trail
      ctx.strokeStyle = a.isGunpowder ? 'rgba(251, 146, 60, 0.55)' : 'rgba(254, 240, 138, 0.38)';
      ctx.lineWidth = a.isGunpowder ? 2.4 : 1.5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      // Arrow body
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      if (a.isGunpowder) {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#5c3a1e';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-7, 0);
        ctx.lineTo(6, 0);
        ctx.stroke();
        // Steel arrowhead
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(4, -2.2);
        ctx.lineTo(4, 2.2);
        ctx.closePath();
        ctx.fill();
        // White fletching
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-8, -2);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-8, 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 11. Siege Boulders
    for (const b of this.boulders) {
      const cx = b.x + (b.tx - b.x) * b.progress;
      const cy = b.y + (b.ty - b.y) * b.progress - Math.sin(b.progress * Math.PI) * 58;
      ctx.save();
      // Ground shadow
      const sy = b.y + (b.ty - b.y) * b.progress + 10;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.ellipse(cx, sy, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Boulder sphere
      ctx.fillStyle = '#78716c';
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#a8a29e';
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 12. Foreground particles (sparks, stone debris, golden rally motes)
    for (const p of this.particles) {
      if (p.kind === 'dust' || p.kind === 'smoke') continue;
      const ratio = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = p.alpha * ratio;
      ctx.fillStyle = p.color;
      if (p.kind === 'stone') {
        ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size * 0.85);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 13. Floating combat text
    for (const f of this.floats) {
      ctx.font = 'bold 13px "Spectral", serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 3;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }

    // Selection drag box
    if (this.dragStart && this.dragCurrent) {
      const x = Math.min(this.dragStart.x, this.dragCurrent.x);
      const y = Math.min(this.dragStart.y, this.dragCurrent.y);
      const w = Math.abs(this.dragCurrent.x - this.dragStart.x);
      const h = Math.abs(this.dragCurrent.y - this.dragStart.y);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x, y, w, h);
    }

    // Hover tooltips (Unit -> Barrier -> Terrain)
    if (this.hoveredUnit && !this.hoveredUnit.dead) {
      const hu = this.hoveredUnit;
      const stanceLabel =
        hu.stance === 'guard'
          ? 'Guard (-25% Atk, +25% Def)'
          : hu.stance === 'charge'
            ? 'Charge (+25% Atk, -25% Def)'
            : 'Normal';
      const boxW = 216;
      const boxH = 84;
      const tx = Math.min(this.worldW - boxW - 10, Math.max(10, hu.x + 26));
      const ty = Math.max(12, Math.min(this.worldH - boxH - 12, hu.y - 60));
      ctx.fillStyle = 'rgba(28, 22, 14, 0.94)';
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 1.5;
      ctx.fillRect(tx, ty, boxW, boxH);
      ctx.strokeRect(tx, ty, boxW, boxH);
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 12px "Spectral", serif';
      ctx.textAlign = 'left';
      ctx.fillText(hu.source.name, tx + 8, ty + 17);
      ctx.font = '11px "Spectral", serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(
        `HP: ${Math.ceil(hu.hp)}/${hu.maxHp}  Atk: ${hu.source.stats.atkMin}-${hu.source.stats.atkMax}  Def: ${hu.source.stats.def}`,
        tx + 8,
        ty + 35
      );
      ctx.fillStyle = hu.routing ? '#f87171' : '#38bdf8';
      ctx.fillText(
        hu.routing ? 'Status: ROUTING!' : `Morale: ${hu.morale.toFixed(1)} / ${hu.maxMorale}`,
        tx + 8,
        ty + 52
      );
      ctx.fillStyle = hu.stance === 'guard' ? '#93c5fd' : hu.stance === 'charge' ? '#fdba74' : '#d6c59d';
      ctx.fillText(`Stance: ${stanceLabel}`, tx + 8, ty + 70);
    } else if (this.hoveredBarrier) {
      const hb = this.hoveredBarrier;
      const anchorX = this.pointerWorld ? this.pointerWorld.x + 18 : hb.x - 250;
      const anchorY = this.pointerWorld ? this.pointerWorld.y - 16 : hb.y;
      const boxW = 250;
      const boxH = 30 + hb.effects.length * 18;
      const tx = Math.min(this.worldW - boxW - 12, Math.max(12, anchorX));
      const ty = Math.max(66, Math.min(this.worldH - boxH - 58, anchorY));

      ctx.fillStyle = 'rgba(28, 20, 11, 0.95)';
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 1.8;
      ctx.fillRect(tx, ty, boxW, boxH);
      ctx.strokeRect(tx, ty, boxW, boxH);

      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 13px "MedievalSharp", serif';
      ctx.textAlign = 'left';
      ctx.fillText(hb.title, tx + 10, ty + 19);

      ctx.font = '11.5px "Spectral", serif';
      ctx.fillStyle = '#f5e6c4';
      hb.effects.forEach((eff, idx) => {
        ctx.fillText(`• ${eff}`, tx + 10, ty + 38 + idx * 18);
      });
    } else if (this.hoveredTerrain) {
      const ht = this.hoveredTerrain;
      const anchorX = this.pointerWorld ? this.pointerWorld.x + 18 : ht.x + 20;
      const anchorY = this.pointerWorld ? this.pointerWorld.y - 16 : ht.y - 40;
      const boxW = 242;
      const boxH = 30 + ht.effects.length * 18;
      const tx = Math.min(this.worldW - boxW - 12, Math.max(12, anchorX));
      const ty = Math.max(66, Math.min(this.worldH - boxH - 58, anchorY));

      ctx.fillStyle = 'rgba(28, 20, 11, 0.95)';
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 1.8;
      ctx.fillRect(tx, ty, boxW, boxH);
      ctx.strokeRect(tx, ty, boxW, boxH);

      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 13px "MedievalSharp", serif';
      ctx.textAlign = 'left';
      ctx.fillText(ht.title, tx + 10, ty + 19);

      ctx.font = '11.5px "Spectral", serif';
      ctx.fillStyle = '#f5e6c4';
      ht.effects.forEach((eff, idx) => {
        ctx.fillText(`• ${eff}`, tx + 10, ty + 38 + idx * 18);
      });
    }

    ctx.restore();
  }
}
