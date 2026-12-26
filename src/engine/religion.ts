import {
  CampaignState,
  CardDef,
  EndOfTurnEvent,
  FactionRuntime,
  HolyWarState,
  PapalElectionCandidate,
  PapalMission,
  ReligionCampaignState,
  UnitInstance,
} from '../types';
import { FACTIONS, FACTION_MAP } from '../data/factions';
import { REGION_MAP } from '../data/mapData';
import { CARD_MAP } from '../data/cards';
import { canAfford, createUnitFromCard, nextUid, payCost, setFactionRelation } from './campaign';

export const CRUSADE_TARGETS = ['jerusalem', 'antioch', 'edessa'] as const;
export const JIHAD_TARGETS = ['jerusalem', 'antioch', 'toledo', 'constantinople', 'cordoba'] as const;
export const LEVANT_AREA = new Set([
  'jerusalem',
  'antioch',
  'edessa',
  'syria',
  'sinai_peninsula',
  'cyprus',
  'anatolia',
]);

export const CRUSADER_RECRUIT_IDS = ['crusader_pilgrims', 'crusader_soldiers', 'crusader_knights'] as const;
export const JIHAD_RECRUIT_IDS = ['jihad_ghazis', 'jihad_mujahideen', 'jihad_mamluks'] as const;

const POPE_NAMES = [
  'Pope Urban II',
  'Pope Paschal II',
  'Pope Gelasius II',
  'Pope Callixtus II',
  'Pope Honorius II',
  'Pope Innocent II',
  'Pope Celestine II',
  'Pope Eugenius III',
  'Pope Adrian IV',
  'Pope Alexander III',
  'Pope Gregory VIII',
  'Pope Clement III',
  'Pope Innocent III',
  'Pope Honorius III',
  'Pope Gregory IX',
  'Pope Boniface VIII',
];

const CARDINAL_NAMES = [
  'Cardinal Anselm',
  'Cardinal Bernard',
  'Cardinal Hildebrand',
  'Cardinal Odo',
  'Cardinal Matteo',
  'Cardinal Roderick',
  'Cardinal Siegfried',
  'Cardinal Guillaume',
  'Cardinal Ladislaus',
  'Cardinal Alfonso',
];

export function createInitialReligionState(): ReligionCampaignState {
  return {
    currentPopeName: 'Pope Paschal II',
    currentPopeFactionId: 'papacy',
    turnsUntilElection: 20,
    activeMission: null,
    missionCooldown: 2,
    catholicWarWarnings: {},
    pendingElection: null,
    activeCrusade: null,
    nextCrusadeTurn: 5,
    activeJihad: null,
    nextJihadTurn: 8,
  };
}

export function isCatholicFaction(factionId: string): boolean {
  const def = FACTION_MAP[factionId];
  return Boolean(def && def.religion === 'catholic' && factionId !== 'papacy');
}

export function isCrusadeEligible(factionId: string): boolean {
  if (factionId === 'papacy' || factionId === 'kievan_rus') return false;
  if (factionId === 'byzantium') return true;
  return isCatholicFaction(factionId);
}

export function isJihadEligible(factionId: string): boolean {
  return FACTION_MAP[factionId]?.religion === 'sunni';
}

export function getPriestCount(state: CampaignState, factionId: string): number {
  let count = 0;
  for (const rs of Object.values(state.regions)) {
    for (const ch of rs.characters) {
      if (ch.factionId === factionId && ch.role === 'priest') {
        count++;
      }
    }
  }
  return count;
}

export function getPapalRankingTier(f: FactionRuntime): {
  label: string;
  color: string;
  poDelta: number;
  diploDelta: number;
} {
  const rank = f.papalRanking ?? 50;
  if (f.excommunicated || rank <= 0) {
    return { label: 'EXCOMMUNICATED', color: '#991b1b', poDelta: -8, diploDelta: -4 };
  }
  if (rank < 35) {
    return { label: 'Low Standing', color: '#b45309', poDelta: -3, diploDelta: -2 };
  }
  if (rank <= 65) {
    return { label: 'Neutral Standing', color: '#475569', poDelta: 0, diploDelta: 0 };
  }
  if (rank < 85) {
    return { label: 'High Favor', color: '#166534', poDelta: 3, diploDelta: 2 };
  }
  return { label: 'Papal Champion', color: '#15803d', poDelta: 5, diploDelta: 3 };
}

export function triggerExcommunication(
  state: CampaignState,
  factionId: string,
  reason?: string
): void {
  const f = state.factions[factionId];
  if (!f || !isCatholicFaction(factionId)) return;
  f.papalRanking = 0;
  f.excommunicated = true;

  // All Catholic factions & allies turn hostile / declare war!
  for (const other of FACTIONS) {
    if (other.id === factionId || other.religion !== 'catholic') continue;
    const otherRuntime = state.factions[other.id];
    if (!otherRuntime?.alive) continue;
    setFactionRelation(state, factionId, other.id, 'war', -90);
  }
  if (state.factions['papacy']?.alive) {
    setFactionRelation(state, factionId, 'papacy', 'war', -100);
  }

  const msg = `EXCOMMUNICATED! ${FACTION_MAP[factionId].name} has been cast out of the Church${reason ? ` (${reason})` : ''}. All Catholic realms have turned against you!`;
  state.log.unshift(msg);
}

export function adjustPapalRanking(
  state: CampaignState,
  factionId: string,
  delta: number,
  reason?: string
): number {
  if (!state.religionMode || !state.religionState) return 0;
  if (!isCatholicFaction(factionId)) return 0;
  const f = state.factions[factionId];
  if (!f) return 0;

  let actualDelta = delta;
  if (actualDelta < 0 && state.religionState.currentPopeFactionId === factionId) {
    actualDelta = Math.round(actualDelta * 0.5);
  }

  const cur = f.papalRanking ?? 50;
  const next = Math.max(0, Math.min(100, cur + actualDelta));
  f.papalRanking = next;

  if (next === 0 && !f.excommunicated) {
    triggerExcommunication(state, factionId, reason);
  } else if (reason && factionId === state.playerFactionId && actualDelta !== 0) {
    state.log.unshift(
      `Papal Ranking ${actualDelta > 0 ? '+' : ''}${actualDelta} (${next}/100): ${reason}`
    );
  }
  return actualDelta;
}

export function seekPapalReconciliation(
  state: CampaignState,
  factionId: string
): { ok: boolean; message: string } {
  if (!state.religionMode || !state.religionState) {
    return { ok: false, message: 'Religion Mode is not active.' };
  }
  const f = state.factions[factionId];
  if (!f || !f.excommunicated) {
    return { ok: false, message: 'Your realm is not excommunicated.' };
  }
  if (f.gold < 150) {
    return { ok: false, message: 'Need 150 Gold for Papal Penance.' };
  }
  f.gold -= 150;
  f.excommunicated = false;
  f.papalRanking = 25;
  state.religionState.catholicWarWarnings = {};
  if (state.factions['papacy']?.alive) {
    setFactionRelation(state, factionId, 'papacy', 'neutral', 0);
  }
  const msg = `${state.religionState.currentPopeName} accepted your 150 Gold penance and lifted Excommunication! Papal Ranking restored to 25.`;
  state.log.unshift(msg);
  return { ok: true, message: msg };
}

export function onCatholicWarDeclared(
  state: CampaignState,
  aggressorId: string,
  targetId: string
): void {
  if (!state.religionMode || !state.religionState || state.isTutorial) return;
  if (aggressorId !== state.playerFactionId) return;
  if (!isCatholicFaction(aggressorId)) return;

  const targetDef = FACTION_MAP[targetId];
  if (!targetDef || targetDef.religion !== 'catholic') return;

  if (targetId === 'papacy') {
    adjustPapalRanking(state, aggressorId, -35, 'Attacked The Papacy in Rome!');
    return;
  }

  adjustPapalRanking(state, aggressorId, -12, `War against fellow Catholic realm ${targetDef.name}`);
  if (!state.religionState.catholicWarWarnings[targetId]) {
    state.religionState.catholicWarWarnings[targetId] = {
      targetFactionId: targetId,
      turnsLeft: 3,
      warningsGiven: 1,
    };
    state.log.unshift(
      `${state.religionState.currentPopeName} warns you: Make peace with ${targetDef.name} within 3 turns or face Excommunication!`
    );
  }
}

export function onPeaceSigned(state: CampaignState, fidA: string, fidB: string): void {
  if (!state.religionMode || !state.religionState) return;
  const pid = state.playerFactionId;
  const other = fidA === pid ? fidB : fidB === pid ? fidA : null;
  if (!other) return;

  if (state.religionState.catholicWarWarnings[other]) {
    delete state.religionState.catholicWarWarnings[other];
    adjustPapalRanking(state, pid, 5, `Heeded the Pope and made peace with ${FACTION_MAP[other]?.name ?? other}`);
  }

  const mission = state.religionState.activeMission;
  if (mission && mission.type === 'make_peace' && mission.targetFactionId === other) {
    adjustPapalRanking(state, pid, mission.rewardRanking, `Completed Papal Mission: ${mission.title}`);
    state.religionState.activeMission = null;
    state.religionState.missionCooldown = 5;
  }
}

export function completeSendGoldMission(state: CampaignState): { ok: boolean; message: string } {
  if (!state.religionMode || !state.religionState) {
    return { ok: false, message: 'Religion Mode is disabled.' };
  }
  const mission = state.religionState.activeMission;
  if (!mission || mission.type !== 'send_gold') {
    return { ok: false, message: 'No active Papal Tithe mission.' };
  }
  const pf = state.factions[state.playerFactionId];
  const amount = mission.goldAmount ?? 80;
  if (!pf || pf.gold < amount) {
    return { ok: false, message: `Need ${amount} Gold to send the Papal Tithe.` };
  }
  pf.gold -= amount;
  adjustPapalRanking(state, pf.id, mission.rewardRanking, `Sent ${amount} Gold tithe to Rome`);
  state.religionState.activeMission = null;
  state.religionState.missionCooldown = 5;
  return {
    ok: true,
    message: `Sent ${amount} Gold to Rome! Papal Ranking +${mission.rewardRanking}.`,
  };
}

export function onBuildingConstructedReligion(
  state: CampaignState,
  factionId: string,
  card: CardDef
): string | null {
  if (!state.religionMode || !state.religionState) return null;
  if (card.buildingType !== 'church' || !isCatholicFaction(factionId)) return null;

  const bonus = card.papalBonus ?? 6;
  adjustPapalRanking(state, factionId, bonus, `Built ${card.name}`);

  const mission = state.religionState.activeMission;
  if (factionId === state.playerFactionId && mission && mission.type === 'build_church') {
    adjustPapalRanking(state, factionId, mission.rewardRanking, `Completed Papal Mission: ${mission.title}`);
    state.religionState.activeMission = null;
    state.religionState.missionCooldown = 5;
    return ` Papal Ranking +${bonus + mission.rewardRanking} (Papal Mission Complete!).`;
  }
  return ` Papal Ranking +${bonus}.`;
}

export function onPriestAssignedReligion(
  state: CampaignState,
  factionId: string,
  card: CardDef
): string | null {
  if (!state.religionMode || !state.religionState) return null;
  if (!isCatholicFaction(factionId)) return null;

  const bonus = card.papalBonus ?? 8;
  adjustPapalRanking(state, factionId, bonus, `Ordained ${card.name}`);

  const mission = state.religionState.activeMission;
  if (factionId === state.playerFactionId && mission && mission.type === 'recruit_priest') {
    adjustPapalRanking(state, factionId, mission.rewardRanking, `Completed Papal Mission: ${mission.title}`);
    state.religionState.activeMission = null;
    state.religionState.missionCooldown = 5;
    return ` Papal Ranking +${bonus + mission.rewardRanking} (Papal Mission Complete!).`;
  }
  return ` Papal Ranking +${bonus}.`;
}

export function joinHolyWar(
  state: CampaignState,
  kind: 'crusade' | 'jihad',
  regionId: string
): { ok: boolean; message: string } {
  if (!state.religionMode || !state.religionState) {
    return { ok: false, message: 'Religion Mode is not active.' };
  }
  const war = kind === 'crusade' ? state.religionState.activeCrusade : state.religionState.activeJihad;
  if (!war) {
    return { ok: false, message: `No active ${kind === 'crusade' ? 'Crusade' : 'Jihad'}.` };
  }
  const pid = state.playerFactionId;
  if (kind === 'crusade' && !isCrusadeEligible(pid)) {
    return { ok: false, message: `${FACTION_MAP[pid].name} cannot join a Catholic Crusade.` };
  }
  if (kind === 'jihad' && !isJihadEligible(pid)) {
    return { ok: false, message: `Only Sunni Islam factions can join a Jihad.` };
  }
  if (war.participants[pid]?.joined) {
    return { ok: false, message: `You have already joined this ${kind === 'crusade' ? 'Crusade' : 'Jihad'}.` };
  }

  const rs = state.regions[regionId];
  if (!rs || rs.ownerId !== pid) {
    return { ok: false, message: 'Select one of your owned regions to muster the army.' };
  }
  if (rs.garrison.length < 3) {
    return {
      ok: false,
      message: `Need an army of at least 3 units in ${REGION_MAP[regionId].name} to join (currently ${rs.garrison.length}).`,
    };
  }

  // Tag existing army units + grant 1 free volunteer unit
  const taggedUids: string[] = [];
  for (const u of rs.garrison) {
    u.holyWarTag = kind;
    taggedUids.push(u.uid);
  }
  const freeCardId = kind === 'crusade' ? 'crusader_pilgrims' : 'jihad_ghazis';
  const freeUnit = createUnitFromCard(freeCardId, pid);
  freeUnit.holyWarTag = kind;
  rs.garrison.push(freeUnit);
  taggedUids.push(freeUnit.uid);

  const alreadyNear =
    kind === 'crusade'
      ? LEVANT_AREA.has(regionId)
      : regionId === war.targetRegionId ||
        (REGION_MAP[war.targetRegionId]?.neighbors.includes(regionId) ?? false);

  war.participants[pid] = {
    joined: true,
    reachedTargetArea: alreadyNear,
    armyDestroyed: false,
    recruitsRemaining: 3,
    unitUids: taggedUids,
  };

  if (kind === 'crusade' && isCatholicFaction(pid)) {
    adjustPapalRanking(state, pid, 5, 'Answered the Papal call to Crusade');
  }

  const targetName = REGION_MAP[war.targetRegionId]?.name ?? war.targetRegionId;
  const label = kind === 'crusade' ? 'Crusade' : 'Jihad';
  const msg = `Joined the ${label} for ${targetName}! ${freeUnit.name} rallied to ${REGION_MAP[regionId].name}, and you may now recruit 3 food-only ${label} units here!`;
  state.log.unshift(msg);
  return { ok: true, message: msg };
}

export function recruitHolyWarUnit(
  state: CampaignState,
  kind: 'crusade' | 'jihad',
  regionId: string,
  cardId: string
): { ok: boolean; message: string } {
  if (!state.religionMode || !state.religionState) {
    return { ok: false, message: 'Religion Mode is disabled.' };
  }
  const war = kind === 'crusade' ? state.religionState.activeCrusade : state.religionState.activeJihad;
  const pid = state.playerFactionId;
  const part = war?.participants[pid];
  if (!war || !part?.joined) {
    return { ok: false, message: `Join the ${kind === 'crusade' ? 'Crusade' : 'Jihad'} first.` };
  }
  if (part.recruitsRemaining <= 0) {
    return { ok: false, message: 'All volunteer levies for this campaign have been recruited.' };
  }
  const rs = state.regions[regionId];
  if (!rs || rs.ownerId !== pid) {
    return { ok: false, message: 'Select an owned region to recruit volunteers.' };
  }
  const card = CARD_MAP[cardId];
  const pf = state.factions[pid];
  if (!card || !pf) return { ok: false, message: 'Invalid unit.' };
  if (!canAfford(pf, card.cost)) {
    return { ok: false, message: `Need ${card.cost.food ?? 0} Food to recruit ${card.name}.` };
  }

  payCost(pf, card.cost);
  const unit = createUnitFromCard(card.id, pid);
  unit.holyWarTag = kind;
  rs.garrison.push(unit);
  part.unitUids.push(unit.uid);
  part.recruitsRemaining--;

  const msg = `Recruited ${card.name} (${card.cost.food ?? 0} Food) in ${REGION_MAP[regionId].name}!`;
  state.log.unshift(msg);
  return { ok: true, message: msg };
}

export function onArmyEnteredRegionReligion(
  state: CampaignState,
  factionId: string,
  regionId: string,
  units: UnitInstance[]
): void {
  if (!state.religionMode || !state.religionState) return;
  const rs = state.religionState;

  if (rs.activeCrusade && rs.activeCrusade.participants[factionId]?.joined) {
    const hasCrusader = units.some((u) => u.holyWarTag === 'crusade');
    if (hasCrusader && LEVANT_AREA.has(regionId)) {
      rs.activeCrusade.participants[factionId].reachedTargetArea = true;
    }
  }
  if (rs.activeJihad && rs.activeJihad.participants[factionId]?.joined) {
    const hasJihad = units.some((u) => u.holyWarTag === 'jihad');
    const targetNeighbors = REGION_MAP[rs.activeJihad.targetRegionId]?.neighbors ?? [];
    if (hasJihad && (regionId === rs.activeJihad.targetRegionId || targetNeighbors.includes(regionId))) {
      rs.activeJihad.participants[factionId].reachedTargetArea = true;
    }
  }
}

export function onRegionCapturedReligion(
  state: CampaignState,
  regionId: string,
  newOwnerId: string
): string | null {
  if (!state.religionMode || !state.religionState) return null;
  const rs = state.religionState;
  const pid = state.playerFactionId;

  // Check Crusade Victory
  if (rs.activeCrusade && rs.activeCrusade.targetRegionId === regionId && isCrusadeEligible(newOwnerId)) {
    const targetName = REGION_MAP[regionId]?.name ?? regionId;
    const winner = state.factions[newOwnerId];
    const playerPart = rs.activeCrusade.participants[pid];

    if (newOwnerId === pid) {
      if (winner) {
        winner.gold += 250;
        winner.gems += 3;
      }
      if (isCatholicFaction(pid)) {
        adjustPapalRanking(state, pid, 35, `Liberated ${targetName} in the Crusade!`);
      }
      state.log.unshift(
        `CRUSADE VICTORY! You captured ${targetName}! Earned +250 Gold, +3 Gems${isCatholicFaction(pid) ? ', +35 Papal Ranking' : ''}, and kept the city & Crusader army!`
      );
      rs.activeCrusade = null;
      rs.nextCrusadeTurn = state.turn + 25;
      return `CRUSADE VICTORY! Captured ${targetName}! +250 Gold, +3 Gems${isCatholicFaction(pid) ? ', +35 Papal Ranking' : ''}!`;
    } else {
      if (isCatholicFaction(pid)) {
        if (playerPart?.joined) {
          adjustPapalRanking(state, pid, 5, `Participated in the Crusade for ${targetName}`);
          state.factions[pid].gold += 50;
        } else {
          adjustPapalRanking(state, pid, -20, `Failed to join the Crusade for ${targetName}`);
        }
      }
      state.log.unshift(
        `Crusade Ended! ${FACTION_MAP[newOwnerId]?.name ?? newOwnerId} captured ${targetName}!`
      );
      rs.activeCrusade = null;
      rs.nextCrusadeTurn = state.turn + 25;
      return null;
    }
  }

  // Check Jihad Victory
  if (rs.activeJihad && rs.activeJihad.targetRegionId === regionId && isJihadEligible(newOwnerId)) {
    const targetName = REGION_MAP[regionId]?.name ?? regionId;
    const winner = state.factions[newOwnerId];
    if (newOwnerId === pid && winner) {
      winner.gold += 250;
      winner.gems += 3;
      for (const r of Object.values(state.regions)) {
        if (r.ownerId === pid) {
          r.publicOrder = Math.min(100, r.publicOrder + 15);
        }
      }
      state.log.unshift(
        `JIHAD VICTORY! You seized ${targetName}! Earned +250 Gold, +3 Gems, +15% Public Order across your realm, and kept your forces!`
      );
      rs.activeJihad = null;
      rs.nextJihadTurn = state.turn + 24;
      return `JIHAD VICTORY! Seized ${targetName}! +250 Gold, +3 Gems, +15% Public Order!`;
    } else {
      state.log.unshift(
        `Jihad Ended! ${FACTION_MAP[newOwnerId]?.name ?? newOwnerId} captured ${targetName}!`
      );
      rs.activeJihad = null;
      rs.nextJihadTurn = state.turn + 24;
      return null;
    }
  }

  return null;
}

function countAliveTaggedUnits(state: CampaignState, factionId: string, kind: 'crusade' | 'jihad'): number {
  let count = 0;
  for (const r of Object.values(state.regions)) {
    if (r.ownerId === factionId) {
      count += r.garrison.filter((u) => u.holyWarTag === kind).length;
    }
    const foreign = r.foreignArmies[factionId];
    if (foreign) {
      count += foreign.filter((u) => u.holyWarTag === kind).length;
    }
  }
  for (const s of state.ships) {
    if (s.factionId === factionId) {
      count += s.cargoUnits.filter((u) => u.holyWarTag === kind).length;
    }
  }
  return count;
}

export function startPapalElection(state: CampaignState): void {
  if (!state.religionMode || !state.religionState) return;
  const rs = state.religionState;
  const pid = state.playerFactionId;

  const catholicAlive = FACTIONS.filter(
    (f) => f.religion === 'catholic' && state.factions[f.id]?.alive
  );
  if (catholicAlive.length === 0) {
    rs.turnsUntilElection = 20;
    return;
  }

  const candidates: PapalElectionCandidate[] = [];
  const usedNames = new Set<string>();
  const pickName = (fid: string): string => {
    const avail = CARDINAL_NAMES.filter((n) => !usedNames.has(n));
    const base = avail.length > 0 ? avail[Math.floor(Math.random() * avail.length)] : 'Cardinal Pius';
    usedNames.add(base);
    return `${base} of ${FACTION_MAP[fid]?.name ?? fid}`;
  };

  // Nominate player's most prestigious priest if player is Catholic
  if (isCatholicFaction(pid) && state.factions[pid]?.alive) {
    const priests = getPriestCount(state, pid);
    candidates.push({
      id: nextUid('cand'),
      name: pickName(pid),
      factionId: pid,
      prestige: 50 + priests * 15,
      votes: 0,
    });
  }

  // Nominate 3 other Catholic factions
  const others = catholicAlive
    .filter((f) => f.id !== pid)
    .sort(() => Math.random() - 0.5)
    .slice(0, isCatholicFaction(pid) ? 3 : 4);

  for (const f of others) {
    const aiPriests = getPriestCount(state, f.id) + Math.floor(Math.random() * 2) + 1;
    candidates.push({
      id: nextUid('cand'),
      name: pickName(f.id),
      factionId: f.id,
      prestige: 45 + aiPriests * 12,
      votes: 0,
    });
  }

  if (isCatholicFaction(pid) && state.factions[pid]?.alive) {
    const playerVotes = 1 + getPriestCount(state, pid);
    rs.pendingElection = {
      year: state.year,
      candidates,
      playerVotes,
      votedCandidateId: null,
      winnerId: null,
      resolved: false,
    };
  } else {
    // Auto-resolve silently for non-Catholic players
    const winner = candidates[Math.floor(Math.random() * candidates.length)];
    const popeTitle = POPE_NAMES[Math.floor(Math.random() * POPE_NAMES.length)];
    rs.currentPopeName = popeTitle;
    rs.currentPopeFactionId = winner.factionId;
    rs.turnsUntilElection = 20;
    state.log.unshift(
      `Papal Election (${state.year} CE): ${popeTitle} (from ${FACTION_MAP[winner.factionId]?.name ?? 'Rome'}) has been elected!`
    );
  }
}

export function castPapalElectionVote(
  state: CampaignState,
  candidateId: string
): { ok: boolean; message: string } {
  const rs = state.religionState;
  const elec = rs?.pendingElection;
  if (!rs || !elec || elec.resolved) {
    return { ok: false, message: 'No active Papal Election.' };
  }
  const chosen = elec.candidates.find((c) => c.id === candidateId);
  if (!chosen) return { ok: false, message: 'Invalid candidate.' };

  elec.votedCandidateId = candidateId;
  chosen.votes += elec.playerVotes;

  // AI Catholic factions cast votes
  const pid = state.playerFactionId;
  for (const f of FACTIONS) {
    if (f.id === pid || f.religion !== 'catholic' || !state.factions[f.id]?.alive) continue;
    const aiVotes = 1 + getPriestCount(state, f.id);
    const ownCand = elec.candidates.find((c) => c.factionId === f.id);
    if (ownCand) {
      ownCand.votes += aiVotes;
    } else {
      // Vote for a friendly/random candidate
      const rel = state.factions[f.id].relations[pid];
      const playerCand = elec.candidates.find((c) => c.factionId === pid);
      if (playerCand && rel && (rel.status === 'ally' || rel.status === 'friendly') && !state.factions[pid].excommunicated) {
        playerCand.votes += aiVotes;
      } else {
        const randCand = elec.candidates[Math.floor(Math.random() * elec.candidates.length)];
        randCand.votes += aiVotes;
      }
    }
  }

  const sorted = [...elec.candidates].sort((a, b) => b.votes - a.votes || b.prestige - a.prestige);
  const winner = sorted[0];
  elec.winnerId = winner.id;
  elec.resolved = true;

  const newPopeName = POPE_NAMES[Math.floor(Math.random() * POPE_NAMES.length)];
  rs.currentPopeName = newPopeName;
  rs.currentPopeFactionId = winner.factionId;
  rs.turnsUntilElection = 20;

  let msg = `${newPopeName} (${FACTION_MAP[winner.factionId]?.name ?? winner.factionId}) has been elected Pope with ${winner.votes} votes!`;
  if (winner.factionId === pid) {
    adjustPapalRanking(state, pid, 20, 'Your Priest was elected Pope!');
    msg += ' Your Papal Ranking surged by +20 and future penalties are halved!';
  }
  state.log.unshift(msg);
  return { ok: true, message: msg };
}

function generatePapalMission(state: CampaignState): PapalMission | null {
  const pid = state.playerFactionId;
  const pf = state.factions[pid];
  if (!pf || !isCatholicFaction(pid) || pf.excommunicated) return null;

  // If at war with a Catholic faction, ask for peace
  const catholicEnemy = FACTIONS.find(
    (f) => f.id !== pid && f.religion === 'catholic' && state.factions[f.id]?.alive && pf.relations[f.id]?.status === 'war'
  );
  if (catholicEnemy) {
    return {
      id: nextUid('pm'),
      type: 'make_peace',
      title: `Make Peace with ${catholicEnemy.name}`,
      description: `The Pope commands you to end hostilities with fellow Catholic realm ${catholicEnemy.name} within 4 turns.`,
      targetFactionId: catholicEnemy.id,
      turnsLeft: 4,
      rewardRanking: 12,
      penaltyRanking: 12,
    };
  }

  const roll = Math.random();
  if (roll < 0.36) {
    return {
      id: nextUid('pm'),
      type: 'build_church',
      title: 'Construct a Parish Church',
      description: 'Build a Parish Church or Grand Cathedral in any owned region within 6 turns.',
      turnsLeft: 6,
      rewardRanking: 10,
      penaltyRanking: 8,
    };
  } else if (roll < 0.7) {
    return {
      id: nextUid('pm'),
      type: 'recruit_priest',
      title: 'Ordain a Priest',
      description: 'Play an Ordained Priest card on any owned region within 6 turns.',
      turnsLeft: 6,
      rewardRanking: 10,
      penaltyRanking: 8,
    };
  } else {
    return {
      id: nextUid('pm'),
      type: 'send_gold',
      title: 'Send Papal Tithe (80 Gold)',
      description: 'Dispatch 80 Gold to Rome from the Papal Ranking tab within 5 turns.',
      goldAmount: 80,
      turnsLeft: 5,
      rewardRanking: 10,
      penaltyRanking: 6,
    };
  }
}

export function launchCrusade(
  state: CampaignState,
  preferredTargets?: readonly string[]
): EndOfTurnEvent | null {
  if (!state.religionMode || !state.religionState) return null;
  const rs = state.religionState;
  const pid = state.playerFactionId;

  const baseTargets = preferredTargets && preferredTargets.length > 0 ? preferredTargets : CRUSADE_TARGETS;
  // Pick a target in the Levant not owned by a Catholic faction
  const eligibleTargets = baseTargets.filter((tid) => {
    const owner = state.regions[tid]?.ownerId;
    return !owner || FACTION_MAP[owner]?.religion !== 'catholic';
  });
  const pool = eligibleTargets.length > 0 ? eligibleTargets : [...baseTargets];
  const targetRegionId = pool[Math.floor(Math.random() * pool.length)];

  const participants: HolyWarState['participants'] = {};
  const aiCatholics = FACTIONS.filter(
    (f) => f.id !== pid && f.religion === 'catholic' && state.factions[f.id]?.alive
  ).slice(0, 3);
  for (const ai of aiCatholics) {
    participants[ai.id] = {
      joined: true,
      reachedTargetArea: false,
      armyDestroyed: false,
      recruitsRemaining: 0,
      unitUids: [],
    };
  }

  rs.activeCrusade = {
    kind: 'crusade',
    targetRegionId,
    calledTurn: state.turn,
    turnsRemaining: 15,
    participants,
  };

  const targetName = REGION_MAP[targetRegionId]?.name ?? targetRegionId;
  state.log.unshift(`CRUSADE CALLED! ${rs.currentPopeName} calls a Crusade to liberate ${targetName} (15 turns)!`);

  if (isCrusadeEligible(pid)) {
    return {
      id: 'crusade_called',
      title: `Crusade Called for ${targetName}!`,
      tone: 'neutral',
      description: `${rs.currentPopeName} has proclaimed a Holy Crusade for ${targetName} (15 turns)! Select any owned region with 3+ units and click "Join Crusade" to muster cheap food-only Crusader troops and sail to the Levant.`,
      affectedRegionName: targetName,
    };
  }
  return null;
}

export function launchJihad(state: CampaignState): EndOfTurnEvent | null {
  if (!state.religionMode || !state.religionState) return null;
  const rs = state.religionState;
  const pid = state.playerFactionId;

  const eligibleTargets = JIHAD_TARGETS.filter((tid) => {
    const owner = state.regions[tid]?.ownerId;
    return owner !== pid && (!owner || FACTION_MAP[owner]?.religion !== 'sunni');
  });
  const pool = eligibleTargets.length > 0 ? eligibleTargets : [...JIHAD_TARGETS];
  const targetRegionId = pool[Math.floor(Math.random() * pool.length)];

  rs.activeJihad = {
    kind: 'jihad',
    targetRegionId,
    calledTurn: state.turn,
    turnsRemaining: 15,
    participants: {},
  };

  const targetName = REGION_MAP[targetRegionId]?.name ?? targetRegionId;
  state.log.unshift(`JIHAD CALLED! Sunni scholars have proclaimed a Jihad for ${targetName} (15 turns)!`);

  if (isJihadEligible(pid)) {
    return {
      id: 'jihad_called',
      title: `Jihad Proclaimed for ${targetName}!`,
      tone: 'neutral',
      description: `A great Jihad has been called for ${targetName} (15 turns)! Select any owned region with 3+ units and click "Join Jihad" to rally food-only Ghazi & Mujahideen volunteers.`,
      affectedRegionName: targetName,
    };
  }
  return null;
}

export function processReligionTurn(state: CampaignState): EndOfTurnEvent | null {
  if (!state.religionMode || !state.religionState || state.isTutorial) return null;
  const rs = state.religionState;
  const pid = state.playerFactionId;
  const pf = state.factions[pid];
  let notableEvent: EndOfTurnEvent | null = null;

  // 1. Catholic War Warnings
  if (isCatholicFaction(pid) && pf && !pf.excommunicated) {
    for (const [rivalId, warn] of Object.entries(rs.catholicWarWarnings)) {
      if (pf.relations[rivalId]?.status !== 'war' || !state.factions[rivalId]?.alive) {
        delete rs.catholicWarWarnings[rivalId];
        continue;
      }
      warn.turnsLeft--;
      if (warn.turnsLeft <= 0) {
        const rivalName = FACTION_MAP[rivalId]?.name ?? rivalId;
        if (warn.warningsGiven < 2) {
          warn.warningsGiven++;
          warn.turnsLeft = 2;
          adjustPapalRanking(state, pid, -20, `Ignored Papal demand to make peace with ${rivalName}`);
          if (!pf.excommunicated) {
            notableEvent = {
              id: 'papal_warning',
              title: 'Final Papal Warning!',
              tone: 'bad',
              description: `${rs.currentPopeName} is furious that you remain at war with ${rivalName}! Papal Ranking -20. Make peace within 2 turns or be Excommunicated!`,
            };
          } else {
            notableEvent = {
              id: 'excommunicated',
              title: 'EXCOMMUNICATED BY ROME!',
              tone: 'disastrous',
              description: `${rs.currentPopeName} has excommunicated ${FACTION_MAP[pid].name}! Public Order suffers across all regions and Catholic realms have turned hostile.`,
            };
          }
        } else {
          delete rs.catholicWarWarnings[rivalId];
          triggerExcommunication(state, pid, `Refused to make peace with ${rivalName}`);
          notableEvent = {
            id: 'excommunicated',
            title: 'EXCOMMUNICATED BY ROME!',
            tone: 'disastrous',
            description: `You defied ${rs.currentPopeName}'s ultimatum regarding ${rivalName}! Your realm is Excommunicated and Catholic states have declared war!`,
          };
        }
      }
    }
  }

  // 2. Papal Missions
  if (isCatholicFaction(pid) && pf && !pf.excommunicated) {
    if (rs.activeMission) {
      rs.activeMission.turnsLeft--;
      if (rs.activeMission.turnsLeft <= 0) {
        const m = rs.activeMission;
        rs.activeMission = null;
        rs.missionCooldown = 4;
        adjustPapalRanking(state, pid, -m.penaltyRanking, `Failed Papal Mission: ${m.title}`);
        if (!notableEvent) {
          notableEvent = {
            id: 'papal_mission_failed',
            title: 'Papal Mission Failed',
            tone: 'bad',
            description: `You failed to complete "${m.title}" in time. Your Papal Ranking dropped by -${m.penaltyRanking}.`,
          };
        }
      }
    } else {
      rs.missionCooldown--;
      if (rs.missionCooldown <= 0) {
        const nextM = generatePapalMission(state);
        if (nextM) {
          rs.activeMission = nextM;
          state.log.unshift(`New Papal Mission: ${nextM.title} (${nextM.turnsLeft} turns).`);
        } else {
          rs.missionCooldown = 4;
        }
      }
    }
  }

  // 3. Papal Elections (Every 20 turns)
  rs.turnsUntilElection--;
  if (rs.turnsUntilElection <= 0 && !rs.pendingElection) {
    startPapalElection(state);
  }

  // 4. Active Crusade Processing
  if (rs.activeCrusade) {
    const cr = rs.activeCrusade;
    const pPart = cr.participants[pid];
    if (pPart?.joined && !pPart.reachedTargetArea && !pPart.armyDestroyed) {
      const aliveCrusaders = countAliveTaggedUnits(state, pid, 'crusade');
      if (aliveCrusaders === 0) {
        pPart.armyDestroyed = true;
        if (isCatholicFaction(pid)) {
          adjustPapalRanking(state, pid, -18, 'Crusading army destroyed before reaching the Levant');
        }
        state.log.unshift('Your Crusading army was destroyed before reaching the Levant!');
      }
    }

    cr.turnsRemaining--;
    if (cr.turnsRemaining <= 0) {
      const targetName = REGION_MAP[cr.targetRegionId]?.name ?? cr.targetRegionId;
      let desc = `The Crusade for ${targetName} has ended without capturing the city.`;
      if (isCatholicFaction(pid)) {
        if (!pPart?.joined) {
          adjustPapalRanking(state, pid, -22, `Failed to join the Crusade for ${targetName}`);
          desc += ' Because you never joined, your Papal Ranking suffered a heavy -22 penalty!';
        } else if (pPart.armyDestroyed && !pPart.reachedTargetArea) {
          desc += ' Your army perished before reaching the Levant, displeasing Rome.';
        } else {
          adjustPapalRanking(state, pid, 5, `Answered the Crusade for ${targetName}`);
          pf.gold += 40;
          desc += ' Rome thanks you for answering the call (+5 Papal Ranking, +40 Gold).';
        }
      }
      rs.activeCrusade = null;
      rs.nextCrusadeTurn = state.turn + 25;
      state.log.unshift(`Crusade for ${targetName} expired.`);
      if (!notableEvent && isCrusadeEligible(pid)) {
        notableEvent = {
          id: 'crusade_ended',
          title: `Crusade for ${targetName} Ended`,
          tone: !pPart?.joined && isCatholicFaction(pid) ? 'bad' : 'neutral',
          description: desc,
        };
      }
    }
  } else if (state.turn >= rs.nextCrusadeTurn) {
    const ev = launchCrusade(state);
    if (ev && !notableEvent) notableEvent = ev;
  }

  // 5. Active Jihad Processing
  if (rs.activeJihad) {
    const jh = rs.activeJihad;
    jh.turnsRemaining--;
    if (jh.turnsRemaining <= 0) {
      const targetName = REGION_MAP[jh.targetRegionId]?.name ?? jh.targetRegionId;
      rs.activeJihad = null;
      rs.nextJihadTurn = state.turn + 24;
      state.log.unshift(`The Jihad for ${targetName} has ended.`);
      if (!notableEvent && isJihadEligible(pid)) {
        notableEvent = {
          id: 'jihad_ended',
          title: `Jihad for ${targetName} Ended`,
          tone: 'neutral',
          description: `The 15-turn Jihad for ${targetName} has concluded without the city falling.`,
        };
      }
    }
  } else if (state.turn >= rs.nextJihadTurn) {
    const ev = launchJihad(state);
    if (ev && !notableEvent) notableEvent = ev;
  }

  return notableEvent;
}
