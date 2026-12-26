import {
  BattleResult,
  CampaignState,
  CardCategory,
  CardDef,
  Difficulty,
  DiplomacyAction,
  SaveSlotMeta,
  ScreenMode,
  SettingsState,
  UnitStats,
  VictoryMode,
} from '../types';
import { FACTIONS, FACTION_MAP, RELIGION_ICONS, RELIGION_LABELS } from '../data/factions';
import { FACTION_GUIDES } from '../data/factionGuides';
import {
  REGION_MAP,
  REGION_TERRAIN_DESCRIPTIONS,
  REGION_TERRAIN_LABELS,
  SUBCONTINENT_LABELS,
} from '../data/mapData';
import {
  CARD_MAP,
  CARDS,
  getGemCostForRarity,
  getShopOnlyMilitaryRosterForEra,
  getStarterMilitaryRosterForEra,
  getUnitIconPath,
  isGlobalInstantCard,
} from '../data/cards';
import { TUTORIAL_STEPS, TutorialStepId } from '../data/tutorial';
import { renderCardIllustration, renderResourceIcon } from './cardIcons';
import {
  buyShopCard,
  canAfford,
  captureRegion,
  computeFactionIncome,
  devAddCard,
  devGrantResources,
  devResetActions,
  devSwitchFaction,
  devToggleRevealMap,
  devTravelToTurn,
  DIPLOMACY_ACTION_LABELS,
  DIPLOMACY_ACTION_POINTS,
  evaluateDiplomacyProposal,
  evaluateObjective,
  getEffectiveCardCost,
  getPlayerUnitsInRegion,
  getRegionPublicOrderDelta,
  setFactionRelation,
  spendGemRoll,
} from '../engine/campaign';
import { getVisibleActiveModifiers } from '../engine/historicalEvents';
import {
  adjustPapalRanking,
  castPapalElectionVote,
  completeSendGoldMission,
  CRUSADER_RECRUIT_IDS,
  getPapalRankingTier,
  getPriestCount,
  isCatholicFaction,
  isCrusadeEligible,
  isJihadEligible,
  JIHAD_RECRUIT_IDS,
  joinHolyWar,
  launchCrusade,
  launchJihad,
  recruitHolyWarUnit,
  seekPapalReconciliation,
  startPapalElection,
} from '../engine/religion';
import { renderFactionMiniMap } from '../engine/mapRenderer';
import { TacticalBattleEngine, UnitStance } from '../engine/battle';
import { audio } from '../audio';
import { getPWAInstallState } from '../pwa';

export interface UICallbacks {
  onStartNewCampaign: (factionId: string, victoryMode: VictoryMode, religionMode: boolean) => void;
  onInstallApp: () => void;
  onStartTutorial: () => void;
  onExitTutorial: () => void;
  onTutorialBuildingsTab: () => void;
  onContinueCampaign: () => void;
  onSaveToSlot: (slotId: string | null, customName?: string) => void;
  onLoadFromSlot: (slotId: string) => void;
  onDeleteSlot: (slotId: string) => void;
  onPlayCard: (handIndex: number, targetRegionId?: string) => void;
  onCardPointerDown: (handIndex: number, event: PointerEvent) => void;
  onEndTurn: () => void;
  onSelectUnitToggle: (uid: string) => void;
  onSelectAllUnits: () => void;
  onSplitArmyHalf: () => void;
  onEmbarkSelected: (shipUid: string) => void;
  onGovernorTaxChange: (regionId: string, mode: 'low' | 'normal' | 'high') => void;
  onResolveMoveChoice: (intent: 'move' | 'attack') => void;
  onCancelMoveChoice: () => void;
  onCloseEvent: () => void;
  onCloseEraTransition: () => void;
  onSettingsChanged: (settings: SettingsState) => void;
  onReturnToTitle: () => void;
  onContinueAfterVictory: () => void;
  onBattleStartCombat: () => void;
  onBattleAutoResolve: () => void;
  onBattleTogglePause: () => void;
  onBattleToggleSpeed: () => void;
  onBattleSetStance: (stance: UnitStance) => void;
  onBattleGeneralRally: () => void;
  onBattleRetreat: () => void;
  onBattleFinishDismiss: () => void;
  onDevCenterFaction: (factionId: string) => void;
  onDevLaunchSiegeTest: () => void;
}

export class UIManager {
  private root: HTMLElement;
  private cb: UICallbacks;

  public selectedFactionId = 'england';
  public selectedVictoryMode: VictoryMode = 'objectives';
  public selectedReligionMode = true;
  public diploTab: 'realms' | 'papal' = 'realms';
  public dockTab: 'armies' | 'buildings' = 'armies';
  public activeModal:
    | null
    | 'settings'
    | 'diplomacy'
    | 'shop'
    | 'objectives'
    | 'deck'
    | 'save_load'
    | 'exit'
    | 'install'
    | 'confirm_main_menu'
    | 'faction_guide'
    | 'dev_auth'
    | 'dev_mode' = null;
  public guideFactionId = 'england';
  public guideSlideIndex = 0;
  public tutorialStep: TutorialStepId | null = null;
  public saveLoadMode: 'save' | 'load' = 'load';
  public deckFilter: 'all' | CardCategory = 'all';

  // Dev Mode state (password-protected: QWERTZ)
  public devUnlocked = false;
  public devAuthError: string | null = null;
  public devTab: 'tools' | 'cards' = 'tools';
  public devCardFilter: 'all' | CardCategory = 'all';
  public devFactionFilter: string = 'all';

  public diploTargetId: string | null = null;
  public diploActions: DiplomacyAction[] = ['trade'];
  public diploOfferGold = 0;
  public diploDemandGold = 0;
  public diploOfferFood = 0;
  public diploDemandFood = 0;
  public diploOfferWood = 0;
  public diploDemandWood = 0;
  public diploOfferIron = 0;
  public diploDemandIron = 0;
  public diploReciprocal = true;

  public pendingMovePrompt: {
    fromId: string;
    toId: string;
    unitCount: number;
    shipUid?: string;
    seaZoneName?: string;
  } | null = null;
  public pendingBattleSummary: BattleResult | null = null;
  public lastRolledCard: { card: CardDef; seq: number } | null = null;
  private rollSeq = 0;
  public toastMessage: string | null = null;
  private toastTimer = 0;

  // Card draw slide & 3D flip animation state
  private pendingCardDraw: { mode: 'all' } | { mode: 'tail'; count: number } | null = null;
  private inFlightHandIndices = new Set<number>();
  private drawTimers: number[] = [];

  constructor(root: HTMLElement, cb: UICallbacks) {
    this.root = root;
    this.cb = cb;
  }

  public queueHandDraw(mode: 'all' | 'tail', count = 0): void {
    this.cancelCardDrawAnimations(false);
    if (mode === 'all') {
      this.pendingCardDraw = { mode: 'all' };
    } else if (count > 0) {
      this.pendingCardDraw = { mode: 'tail', count };
    }
  }

  public cancelCardDrawAnimations(clearPending = false): void {
    for (const tid of this.drawTimers) {
      window.clearTimeout(tid);
    }
    this.drawTimers = [];
    const layer = document.getElementById('card-draw-layer');
    if (layer) {
      layer.innerHTML = '';
    }
    this.inFlightHandIndices.clear();
    this.root.querySelectorAll('.game-card.card-drawing-hidden').forEach((el) => {
      el.classList.remove('card-drawing-hidden');
    });
    if (clearPending) {
      this.pendingCardDraw = null;
    }
  }

  public isCardDrawAnimating(): boolean {
    return this.inFlightHandIndices.size > 0;
  }

  public openDevModePrompt(): void {
    this.devAuthError = null;
    this.activeModal = this.devUnlocked ? 'dev_mode' : 'dev_auth';
  }

  public openFactionGuide(factionId: string): void {
    this.guideFactionId = FACTION_GUIDES[factionId] ? factionId : 'england';
    this.guideSlideIndex = 0;
    this.activeModal = 'faction_guide';
  }

  public stepFactionGuide(delta: number): void {
    const slides = FACTION_GUIDES[this.guideFactionId] ?? [];
    if (slides.length === 0) {
      this.activeModal = null;
      return;
    }
    const next = this.guideSlideIndex + delta;
    if (next < 0) {
      this.guideSlideIndex = 0;
    } else if (next >= slides.length) {
      this.activeModal = null;
    } else {
      this.guideSlideIndex = next;
    }
  }

  public showToast(msg: string): void {
    this.toastMessage = msg;
    this.toastTimer = 3.2;
  }

  public tickToast(dt: number): boolean {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastMessage = null;
        return true;
      }
    }
    return false;
  }

  public render(
    screen: ScreenMode,
    state: CampaignState | null,
    settings: SettingsState,
    saveSlots: SaveSlotMeta[],
    battle: TacticalBattleEngine | null
  ): void {
    let html = '';

    if (screen === 'title') {
      html += this.renderTitleScreen(saveSlots);
    } else if (screen === 'faction_select') {
      html += this.renderFactionSelect();
    } else if (screen === 'playing' && state) {
      html += this.renderCampaignHUD(state);
    } else if (screen === 'battle' && battle) {
      html += this.renderBattleHUD(battle);
    } else if (screen === 'gameover' && state) {
      html += this.renderGameOver(state);
    }

    // Interactive Tutorial Banner (non-blocking during gameplay & battle)
    if (
      state?.isTutorial &&
      this.tutorialStep &&
      this.tutorialStep !== 'complete' &&
      (screen === 'playing' || screen === 'battle') &&
      !this.activeModal &&
      !state.pendingEraTransition &&
      !state.pendingEvent &&
      !this.pendingBattleSummary
    ) {
      html += this.renderTutorialBanner(screen);
    }

    // Active Modals
    if (this.activeModal === 'faction_guide') {
      html += this.renderFactionGuideModal();
    } else if (this.activeModal === 'settings') {
      html += this.renderSettingsModal(settings);
    } else if (this.activeModal === 'exit') {
      html += this.renderExitModal();
    } else if (this.activeModal === 'install') {
      html += this.renderInstallModal();
    } else if (this.activeModal === 'confirm_main_menu') {
      html += this.renderConfirmMainMenuModal(state);
    } else if (this.activeModal === 'diplomacy' && state) {
      html += this.renderDiplomacyModal(state);
    } else if (this.activeModal === 'shop' && state) {
      html += this.renderShopModal(state);
    } else if (this.activeModal === 'objectives' && state) {
      html += this.renderObjectivesModal(state);
    } else if (this.activeModal === 'deck' && state) {
      html += this.renderDeckModal(state);
    } else if (this.activeModal === 'save_load') {
      html += this.renderSaveLoadModal(state, saveSlots);
    } else if (this.activeModal === 'dev_auth') {
      html += this.renderDevAuthModal();
    } else if (this.activeModal === 'dev_mode') {
      html += this.renderDevModeModal(state);
    }

    if (this.pendingMovePrompt && state) {
      html += this.renderMoveChoiceModal(state);
    }

    if (state?.pendingEraTransition && screen === 'playing') {
      html += this.renderEraTransitionModal(state);
    } else if (state?.religionMode && state.religionState?.pendingElection && screen === 'playing') {
      html += this.renderPapalElectionModal(state);
    } else if (state?.pendingEvent && screen === 'playing') {
      html += this.renderEventModal(state);
    }

    if (this.pendingBattleSummary) {
      html += this.renderBattleSummaryModal(this.pendingBattleSummary, state?.playerFactionId ?? null);
    }

    if (
      state?.isTutorial &&
      this.tutorialStep === 'complete' &&
      screen === 'playing' &&
      !state.pendingEraTransition &&
      !state.pendingEvent
    ) {
      html += this.renderTutorialCompleteModal();
    }

    if (this.toastMessage) {
      html += `<div class="toast-banner">${this.esc(this.toastMessage)}</div>`;
    }

    const isCampaignUnobstructed =
      screen === 'playing' &&
      state !== null &&
      !this.activeModal &&
      !this.pendingMovePrompt &&
      !state.pendingEraTransition &&
      !state.pendingEvent &&
      !(state.religionMode && state.religionState?.pendingElection) &&
      !this.pendingBattleSummary &&
      !(state.isTutorial && this.tutorialStep === 'complete');

    if (!isCampaignUnobstructed) {
      this.cancelCardDrawAnimations(false);
    }

    this.root.innerHTML = html;
    this.bindEvents(screen, state, settings);

    if (isCampaignUnobstructed && this.pendingCardDraw && state) {
      this.launchPendingCardDraws(state);
    }

    if (screen === 'faction_select') {
      const mini = document.getElementById('fs-minimap') as HTMLCanvasElement | null;
      if (mini) renderFactionMiniMap(mini, this.selectedFactionId);
    }
  }

  private renderTitleScreen(saveSlots: SaveSlotMeta[]): string {
    const hasSaves = saveSlots.length > 0;
    const pwa = getPWAInstallState();
    const installIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v11"/><path d="M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 19.5h15"/></svg>`;
    const installButton = pwa.installed
      ? `<button class="med-btn installed" disabled title="Crowns &amp; Cards is installed on this device">✓ APP INSTALLED</button>`
      : `<button class="med-btn install" data-act="install-app" title="Install Crowns &amp; Cards as an app">${installIcon}<span>INSTALL APP</span></button>`;
    return `
      <div class="title-screen interactive">
        <div class="title-emblem">
          <h1>CROWNS &amp; CARDS</h1>
          <p>Medieval Europe Grand Strategy • 1100–1400 CE</p>
        </div>
        <div class="title-bottom-group">
          <div class="title-menu-stack">
            <button class="med-btn primary" data-act="open-faction-select">PLAY</button>
            <button class="med-btn emerald" data-act="start-tutorial">TUTORIAL</button>
            ${hasSaves ? '<button class="med-btn emerald" data-act="continue-save">CONTINUE</button>' : ''}
            <button class="med-btn" data-act="open-load-menu">LOAD GAME${hasSaves ? ` (${saveSlots.length})` : ''}</button>
            ${installButton}
            <button class="med-btn" data-act="open-settings">SETTINGS</button>
            <button class="med-btn" data-act="open-exit">EXIT</button>
          </div>
          <div class="title-credit">Created By Pratyay Acharya</div>
        </div>
      </div>
    `;
  }

  private renderFactionSelect(): string {
    const f = FACTION_MAP[this.selectedFactionId];
    const capName = REGION_MAP[f.capitalId]?.name ?? f.capitalId;
    const startNames = f.startingRegions.map((id) => REGION_MAP[id]?.name ?? id).join(', ');
    const relIcon = RELIGION_ICONS[f.religion];
    const relLabel = RELIGION_LABELS[f.religion];

    return `
      <div class="faction-select-screen interactive">
        <div class="fs-header">
          <h1>Choose Your Medieval Realm (1100 CE)</h1>
          <div style="color:#e9d8b4;font-size:13px;">16 Historical Factions • Crowns and Cards</div>
        </div>
        <div class="fs-body">
          <div class="fs-left">
            <div class="faction-grid">
              ${FACTIONS.map(
                (fac) => `
                <div class="faction-tile ${fac.id === this.selectedFactionId ? 'selected' : ''}" data-select-faction="${fac.id}">
                  <img src="${fac.flagPath}" alt="${fac.name}" />
                  <span>${fac.name}</span>
                  <div style="font-size:10px;color:var(--ink-muted);">${RELIGION_ICONS[fac.religion]} ${fac.religion === 'catholic' ? 'Catholic' : fac.religion === 'orthodox' ? 'Orthodox' : 'Sunni'}</div>
                </div>
              `
              ).join('')}
            </div>
            <div class="parchment-panel fs-placeholder-box" style="flex-wrap:wrap;">
              <div>
                <strong>Capital Fortification:</strong>
                <span style="margin-left:6px;color:#166534;font-weight:700;">Stone Castle in ${capName}</span>
                <div style="font-size:11.5px;color:var(--ink-muted);margin-top:2px;">
                  ${
                    this.selectedReligionMode
                      ? 'Religion Mode ON: Papacy in Rome, Papal Ranking, Elections, Crusades & Jihad enabled.'
                      : 'Religion Mode OFF: Papacy, Crusades & Jihad disabled (religious unrest penalties still apply).'
                  }
                </div>
              </div>
              <div style="font-size:12px;color:var(--ink-muted);">
                Starting Regions: <strong>${startNames}</strong>
              </div>
            </div>
          </div>

          <div class="parchment-panel fs-right">
            <div style="display:flex;align-items:center;gap:10px;border-bottom:1.5px solid var(--wood-light);padding-bottom:6px;">
              <img src="${f.flagPath}" alt="${f.name}" style="width:56px;height:42px;object-fit:contain;" />
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <div style="font-family:'MedievalSharp',serif;font-size:21px;">${f.name}</div>
                  <span class="religion-badge">${relIcon} ${relLabel}</span>
                </div>
                <div style="font-size:12.5px;color:var(--ink-muted);">Capital: <strong>${capName}</strong> • Region: ${SUBCONTINENT_LABELS[f.subcontinent]}</div>
              </div>
            </div>
            <div class="fs-minimap-wrap">
              <canvas id="fs-minimap" width="360" height="220"></canvas>
            </div>
            <div class="fs-lists">
              <div>
                <h4 style="color:#166534;">Strengths</h4>
                <ul>${f.strengths.map((s) => `<li>${this.esc(s)}</li>`).join('')}</ul>
              </div>
              <div>
                <h4 style="color:#991b1b;">Weaknesses</h4>
                <ul>${f.weaknesses.map((w) => `<li>${this.esc(w)}</li>`).join('')}</ul>
              </div>
            </div>
          </div>
        </div>

        <div class="fs-footer">
          <button class="med-btn" data-act="return-title">RETURN</button>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="color:#f5e6c4;font-size:13px;font-weight:700;">Religion Mode:</span>
            <button class="med-btn sm ${this.selectedReligionMode ? 'active' : ''}" data-religion-mode="on">ON</button>
            <button class="med-btn sm ${!this.selectedReligionMode ? 'active' : ''}" data-religion-mode="off">OFF</button>
            <span style="color:#f5e6c4;font-size:13px;font-weight:700;margin-left:6px;">Victory:</span>
            <button class="med-btn sm ${this.selectedVictoryMode === 'objectives' ? 'active' : ''}" data-victory-mode="objectives">Objectives</button>
            <button class="med-btn sm ${this.selectedVictoryMode === 'conquest80' ? 'active' : ''}" data-victory-mode="conquest80">80% Map</button>
            <button class="med-btn primary" data-act="start-campaign">START CAMPAIGN</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderCampaignHUD(state: CampaignState): string {
    const pid = state.playerFactionId;
    const pf = state.factions[pid];
    const fDef = FACTION_MAP[pid];
    const inc = computeFactionIncome(state, pid);
    const netFood = inc.food - inc.upkeepFood;
    const netGold = inc.gold - inc.upkeepGold;

    const eraLabel =
      state.era === 'early' ? 'Early Era' : state.era === 'mid' ? 'Mid Era' : 'Late Era';

    const showPapalPill = Boolean(state.religionMode && state.religionState && isCatholicFaction(pid));
    const papalTier = showPapalPill ? getPapalRankingTier(pf) : null;
    const papalPillHtml = showPapalPill && papalTier
      ? `<button class="med-btn sm" data-act="open-papal-tab" style="border-color:${papalTier.color};" title="Open Papal Ranking (${papalTier.label})">✝️ ${pf.excommunicated ? 'EXCOMM.' : `Papal ${pf.papalRanking ?? 50}`}</button>`
      : '';

    let holyWarBannerHtml = '';
    if (state.religionMode && state.religionState && !state.isTutorial) {
      const cr = state.religionState.activeCrusade;
      const jh = state.religionState.activeJihad;
      if (cr && isCrusadeEligible(pid)) {
        const targetName = REGION_MAP[cr.targetRegionId]?.name ?? cr.targetRegionId;
        const joined = Boolean(cr.participants[pid]?.joined);
        holyWarBannerHtml = `
          <div class="parchment-panel holy-war-banner crusade interactive">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong style="font-family:'MedievalSharp',serif;font-size:14.5px;color:#78350f;">✝️ Crusade for ${this.esc(targetName)}</strong>
              <span style="font-weight:700;color:#991b1b;">${cr.turnsRemaining} turns left</span>
            </div>
            <div style="font-size:11.5px;color:var(--ink-muted);margin-top:2px;">
              ${
                joined
                  ? '<strong style="color:#166534;">✓ Joined!</strong> Sail or march your Crusader host to the Levant to claim the city.'
                  : 'Select an owned region with 3+ units and click <strong>Join Crusade</strong> to muster food-only troops!'
              }
            </div>
          </div>
        `;
      } else if (jh && isJihadEligible(pid)) {
        const targetName = REGION_MAP[jh.targetRegionId]?.name ?? jh.targetRegionId;
        const joined = Boolean(jh.participants[pid]?.joined);
        holyWarBannerHtml = `
          <div class="parchment-panel holy-war-banner jihad interactive">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong style="font-family:'MedievalSharp',serif;font-size:14.5px;color:#14532d;">☪️ Jihad for ${this.esc(targetName)}</strong>
              <span style="font-weight:700;color:#991b1b;">${jh.turnsRemaining} turns left</span>
            </div>
            <div style="font-size:11.5px;color:var(--ink-muted);margin-top:2px;">
              ${
                joined
                  ? '<strong style="color:#166534;">✓ Joined!</strong> Capture the target city for Gold, Gems & Public Order!'
                  : 'Select an owned region with 3+ units and click <strong>Join Jihad</strong> to rally food-only volunteers!'
              }
            </div>
          </div>
        `;
      }
    }

    const activeMods = getVisibleActiveModifiers(state);
    const activeModsHtml =
      activeMods.length > 0
        ? `
        <div class="hist-mod-strip ${holyWarBannerHtml ? 'below-holy-war' : ''} interactive">
          ${activeMods
            .map(
              (m) => `
              <div class="hist-mod-pill tone-${m.tone}" title="${this.esc(`${m.title}: ${m.description} (${m.turnsRemaining} turn${m.turnsRemaining === 1 ? '' : 's'} remaining)`)}">
                <span>📜 ${this.esc(m.shortLabel)}</span>
                <span class="hist-mod-turns">${m.turnsRemaining}t</span>
              </div>
            `
            )
            .join('')}
        </div>
      `
        : '';

    return `
      <div class="top-bar interactive">
        <div class="res-group">
          <img src="${fDef.flagPath}" alt="${fDef.name}" style="width:32px;height:24px;object-fit:contain;" />
          <strong style="font-family:'MedievalSharp',serif;font-size:16px;color:var(--gold-bright);">${fDef.name}</strong>
          <span class="res-pill" title="Wood (+${inc.wood}/yr)">${renderResourceIcon('wood', 15)} ${pf.wood} <small>+${inc.wood}</small></span>
          <span class="res-pill" title="Iron (+${inc.iron}/yr)">${renderResourceIcon('iron', 15)} ${pf.iron} <small>+${inc.iron}</small></span>
          <span class="res-pill" title="Food (+${inc.food} -${inc.upkeepFood} upkeep)">${renderResourceIcon('food', 15)} ${pf.food} <small class="${netFood < 0 ? 'neg' : ''}">${netFood >= 0 ? '+' : ''}${netFood}</small></span>
          <span class="res-pill" title="Gold (+${inc.gold} -${inc.upkeepGold} upkeep)">${renderResourceIcon('gold', 15)} ${pf.gold} <small class="${netGold < 0 ? 'neg' : ''}">${netGold >= 0 ? '+' : ''}${netGold}</small></span>
          <span class="res-pill" title="Gems for Deck Shop & Rolls">💎 ${pf.gems}</span>
        </div>
        <div class="res-group">
          <span class="res-pill">${state.year} CE • ${eraLabel}</span>
          <span class="res-pill">Actions: ${pf.actionsRemaining}/${pf.maxActions}</span>
          <span class="res-pill">Cards: ${pf.playedCardsThisTurn}/3</span>
          ${papalPillHtml}
          <button class="med-btn sm" data-act="open-diplomacy">Diplomacy</button>
          <button class="med-btn sm" data-act="open-shop">Gem Shop</button>
          <button class="med-btn sm" data-act="open-objectives">Objectives</button>
          <button class="med-btn sm" data-act="open-settings" title="Settings">⚙</button>
          <button class="med-btn sm" data-act="open-dev-mode" title="Dev Mode (F9)" style="opacity:0.82;">🛠</button>
        </div>
      </div>

      ${activeModsHtml}
      ${holyWarBannerHtml}
      ${state.selectedRegionId ? this.renderRegionDock(state, state.selectedRegionId) : ''}

      <div class="bottom-hud">
        <div class="interactive" style="display:flex;flex-direction:column;gap:6px;">
          <button class="med-btn sm" data-act="open-deck">View Deck (${pf.deck.length})</button>
          <button class="med-btn sm" data-act="open-save-menu">Save / Load</button>
          <button class="med-btn sm" data-act="confirm-main-menu">Main Menu</button>
        </div>

        <div class="hand-tray interactive">
          ${pf.hand.map((cid, idx) => this.renderHandCard(state, CARD_MAP[cid], idx, pf)).join('')}
        </div>

        <div class="interactive" style="display:flex;flex-direction:column;gap:6px;align-items:flex-end;">
          <button class="med-btn primary ${state.isTutorial && this.tutorialStep === 'end_turn' ? 'tut-pulse' : ''}" data-act="end-turn">End Turn ▶</button>
        </div>
      </div>
    `;
  }

  private renderRarityBadge(rarity: CardDef['rarity']): string {
    const letter = rarity === 'epic' ? 'E' : rarity === 'rare' ? 'R' : 'C';
    const label = rarity === 'epic' ? 'Epic' : rarity === 'rare' ? 'Rare' : 'Common';
    return `<span class="rarity-circle rarity-${rarity}" title="${label} Card" aria-label="${label}">${letter}</span>`;
  }

  private renderCardBody(
    card: CardDef,
    opts: {
      factionId?: string | null;
      cost?: CardDef['cost'];
      isDiscounted?: boolean;
      qty?: number;
      showEra?: boolean;
      factionLabel?: string;
      compactStats?: boolean;
    } = {}
  ): string {
    const costToUse = opts.cost ?? card.cost;
    const costStr = this.formatCost(costToUse);
    const levelBadge =
      card.buildingLevel && card.buildingLevel >= 2
        ? `<span class="card-level-badge ${card.buildingLevel === 3 ? 'lv3' : ''}">Lv.${card.buildingLevel}</span>`
        : '';
    const qtyBadge = opts.qty !== undefined ? `<span class="card-qty-pill">×${opts.qty}</span>` : '';
    const cornerHtml =
      levelBadge || qtyBadge ? `<div class="card-art-corner">${levelBadge}${qtyBadge}</div>` : '';

    const statLine = card.unitStats
      ? opts.compactStats
        ? `Atk ${card.unitStats.atkMin}-${card.unitStats.atkMax} | Def ${card.unitStats.def} | HP ${card.unitStats.maxHp} | Mor ${card.unitStats.morale}`
        : `Atk ${card.unitStats.atkMin}-${card.unitStats.atkMax} • Def ${card.unitStats.def} • HP ${card.unitStats.maxHp} • Mor ${card.unitStats.morale}`
      : '';
    const upkeepHtml = card.unitStats ? `<div class="card-upkeep">${this.formatUpkeep(card.unitStats)}</div>` : '';
    const upgradeHint = card.upgradesCardId
      ? `<div class="card-upgrade-hint">▲ Upgrades: ${this.esc(CARD_MAP[card.upgradesCardId]?.name ?? card.upgradesCardId)}</div>`
      : '';
    const eraTag = opts.showEra
      ? `<span class="card-era-tag">${card.era}${opts.factionLabel ? ` • ${this.esc(opts.factionLabel)}` : ''}</span>`
      : '';

    return `
      <div class="card-header">
        <div class="card-title">${this.esc(card.name)}</div>
        ${this.renderRarityBadge(card.rarity)}
      </div>
      <div class="card-divider"></div>
      <div class="card-art-frame">
        ${renderCardIllustration(card, opts.factionId)}
        ${cornerHtml}
      </div>
      <div class="card-divider"></div>
      <div class="card-bottom">
        <div class="card-meta-row">
          <span class="card-cat cat-${card.category}">${card.category}</span>
          ${eraTag}
        </div>
        ${upgradeHint}
        ${statLine ? `<div class="card-stats">${statLine}</div>` : ''}
        <div class="card-desc">${this.esc(card.description)}</div>
        ${upkeepHtml}
        <div class="card-cost ${opts.isDiscounted ? 'card-cost-discounted' : ''}" title="${opts.isDiscounted ? 'Discounted by active Historical Event' : ''}">${costStr}${opts.isDiscounted ? ' <span>(-20%)</span>' : ''}</div>
      </div>
    `;
  }

  private renderHandCard(
    state: CampaignState,
    card: CardDef,
    idx: number,
    pf: CampaignState['factions'][string]
  ): string {
    if (!card) return '';
    const effectiveCost = getEffectiveCardCost(state, pf.id, card);
    const isDiscounted = effectiveCost !== card.cost;
    const affordable = canAfford(pf, effectiveCost) && pf.playedCardsThisTurn < 3;

    const isTutCardHighlight =
      this.tutorialStep === 'play_card' &&
      affordable &&
      (card.category === 'development' || card.category === 'military');

    const rarityClass =
      card.rarity === 'epic'
        ? 'card-rarity-epic'
        : card.rarity === 'rare'
          ? 'card-rarity-rare'
          : '';

    const isInFlight = this.inFlightHandIndices.has(idx);
    const isGlobalCommand = isGlobalInstantCard(card);
    const cardTitleHint = isGlobalCommand
      ? 'Click to apply immediately'
      : 'Click to play on selected region, or drag & drop onto any map region';

    return `
      <div class="game-card ${rarityClass} ${affordable ? '' : 'unaffordable'} ${isTutCardHighlight ? 'tut-pulse' : ''} ${isInFlight ? 'card-drawing-hidden' : ''}" data-play-card="${idx}" title="${cardTitleHint}">
        ${this.renderCardBody(card, {
          factionId: pf.id,
          cost: effectiveCost,
          isDiscounted,
          compactStats: true,
        })}
      </div>
    `;
  }

  private renderCardBack(): string {
    return `
      <span class="card-back-corner tl"></span>
      <span class="card-back-corner tr"></span>
      <span class="card-back-corner bl"></span>
      <span class="card-back-corner br"></span>
      <svg class="card-back-emblem" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="40" cy="40" r="34" stroke="#d4af37" stroke-width="2" stroke-dasharray="4 3" opacity="0.85"/>
        <circle cx="40" cy="40" r="27" fill="rgba(26, 10, 7, 0.62)" stroke="#f5d76e" stroke-width="1.6"/>
        <path d="M22 48 L25 30 L34 39 L40 24 L46 39 L55 30 L58 48 Z" fill="url(#crownGrad)" stroke="#fef08a" stroke-width="1.4" stroke-linejoin="round"/>
        <rect x="22" y="49" width="36" height="5" rx="2" fill="#d4af37" stroke="#fef08a" stroke-width="1"/>
        <circle cx="40" cy="22" r="2.4" fill="#fef08a"/>
        <circle cx="24.5" cy="28.5" r="2" fill="#fef08a"/>
        <circle cx="55.5" cy="28.5" r="2" fill="#fef08a"/>
        <path d="M40 58 L43 62 L40 66 L37 62 Z" fill="#d4af37" opacity="0.9"/>
        <defs>
          <linearGradient id="crownGrad" x1="22" y1="24" x2="58" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fde68a"/>
            <stop offset="50%" stop-color="#d4af37"/>
            <stop offset="100%" stop-color="#926311"/>
          </linearGradient>
        </defs>
      </svg>
      <div class="card-back-label">Crowns &amp; Cards</div>
    `;
  }

  private launchPendingCardDraws(state: CampaignState): void {
    const req = this.pendingCardDraw;
    this.pendingCardDraw = null;
    if (!req) return;

    const pf = state.factions[state.playerFactionId];
    if (!pf || pf.hand.length === 0) return;

    const indices: number[] = [];
    if (req.mode === 'all') {
      for (let i = 0; i < pf.hand.length; i++) indices.push(i);
    } else {
      const start = Math.max(0, pf.hand.length - req.count);
      for (let i = start; i < pf.hand.length; i++) indices.push(i);
    }
    if (indices.length === 0) return;

    const layer = document.getElementById('card-draw-layer');
    if (!layer) return;

    const handTray = this.root.querySelector<HTMLElement>('.hand-tray');
    if (req.mode === 'tail' && handTray) {
      handTray.scrollLeft = handTray.scrollWidth;
    }

    const deckBtn = this.root.querySelector<HTMLElement>('[data-act="open-deck"]');
    const deckRect = deckBtn
      ? deckBtn.getBoundingClientRect()
      : { left: 24, top: window.innerHeight - 105, width: 120, height: 32 };

    if (deckBtn) {
      deckBtn.classList.remove('deck-dealing-pulse');
      void deckBtn.offsetWidth;
      deckBtn.classList.add('deck-dealing-pulse');
    }

    const STAGGER_MS = 75;
    const DURATION_MS = 520;
    const cardBackHtml = this.renderCardBack();

    indices.forEach((handIdx, order) => {
      const cardId = pf.hand[handIdx];
      const cardDef = cardId ? CARD_MAP[cardId] : null;
      const slotEl = this.root.querySelector<HTMLElement>(`[data-play-card="${handIdx}"]`);
      if (!cardDef || !slotEl) return;

      const slotRect = slotEl.getBoundingClientRect();
      if (slotRect.width <= 0 || slotRect.height <= 0) return;

      const dx = deckRect.left + deckRect.width * 0.5 - (slotRect.left + slotRect.width * 0.5);
      const dy = deckRect.top + deckRect.height * 0.5 - (slotRect.top + slotRect.height * 0.5);
      const delayMs = order * STAGGER_MS;

      this.inFlightHandIndices.add(handIdx);
      slotEl.classList.add('card-drawing-hidden');

      const frontClass = slotEl.className
        .replace(/\bcard-drawing-hidden\b/g, '')
        .replace(/\btut-pulse\b/g, '')
        .trim();

      const flightSlot = document.createElement('div');
      flightSlot.className = 'draw-flight-slot';
      flightSlot.style.left = `${slotRect.left}px`;
      flightSlot.style.top = `${slotRect.top}px`;
      flightSlot.style.width = `${slotRect.width}px`;
      flightSlot.style.height = `${slotRect.height}px`;
      flightSlot.style.setProperty('--draw-dx', `${Math.round(dx)}px`);
      flightSlot.style.setProperty('--draw-dy', `${Math.round(dy)}px`);
      flightSlot.style.setProperty('--draw-delay', `${delayMs}ms`);
      flightSlot.style.setProperty('--draw-dur', `${DURATION_MS}ms`);

      flightSlot.innerHTML = `
        <div class="draw-flight-mover">
          <div class="draw-flip-inner">
            <div class="draw-face draw-face-front rarity-${cardDef.rarity}">
              <div class="${frontClass}">${slotEl.innerHTML}</div>
            </div>
            <div class="draw-face draw-face-back">
              ${cardBackHtml}
            </div>
          </div>
        </div>
      `;

      layer.appendChild(flightSlot);

      const sfxTimer = window.setTimeout(() => {
        audio.playCardDraw(order);
      }, delayMs);
      this.drawTimers.push(sfxTimer);

      let completed = false;
      const finish = () => {
        if (completed) return;
        completed = true;
        flightSlot.remove();
        this.inFlightHandIndices.delete(handIdx);
        const liveCard = this.root.querySelector<HTMLElement>(`[data-play-card="${handIdx}"]`);
        if (liveCard) {
          liveCard.classList.remove('card-drawing-hidden');
          if (cardDef.rarity === 'rare') {
            liveCard.classList.add('card-landed-rare');
          } else if (cardDef.rarity === 'epic') {
            liveCard.classList.add('card-landed-epic');
          }
        }
      };

      const mover = flightSlot.querySelector('.draw-flight-mover');
      mover?.addEventListener('animationend', (ev) => {
        if (ev.target === mover) finish();
      });

      const fallbackTimer = window.setTimeout(finish, delayMs + DURATION_MS + 90);
      this.drawTimers.push(fallbackTimer);
    });
  }

  private formatCost(cost: CardDef['cost']): string {
    const costParts: string[] = [];
    if (cost.gold) costParts.push(`<span class="cost-chip">${renderResourceIcon('gold', 13)}${cost.gold}</span>`);
    if (cost.food) costParts.push(`<span class="cost-chip">${renderResourceIcon('food', 13)}${cost.food}</span>`);
    if (cost.wood) costParts.push(`<span class="cost-chip">${renderResourceIcon('wood', 13)}${cost.wood}</span>`);
    if (cost.iron) costParts.push(`<span class="cost-chip">${renderResourceIcon('iron', 13)}${cost.iron}</span>`);
    return costParts.length > 0 ? costParts.join('') : '<span class="cost-chip">Free</span>';
  }

  private formatUpkeep(stats: UnitStats, compact = false): string {
    const parts: string[] = [];
    if (stats.upkeepFood > 0) {
      parts.push(`<span class="cost-chip">${renderResourceIcon('food', 12)}${stats.upkeepFood}</span>`);
    }
    if (stats.upkeepGold > 0) {
      parts.push(`<span class="cost-chip">${renderResourceIcon('gold', 12)}${stats.upkeepGold}</span>`);
    }
    if (parts.length === 0) return '';
    return compact ? `${parts.join('')}/yr` : `Upkeep: ${parts.join('')}/yr`;
  }

  private renderRegionDock(state: CampaignState, regionId: string): string {
    const rdef = REGION_MAP[regionId];
    const rs = state.regions[regionId];
    if (!rdef || !rs) return '';
    const pid = state.playerFactionId;
    const pf = state.factions[pid];
    const discovered = Boolean(pf.discoveredRegions[regionId]);
    const isOwned = rs.ownerId === pid;
    const ownerDef = rs.ownerId ? FACTION_MAP[rs.ownerId] : null;
    const playerUnits = getPlayerUnitsInRegion(state, regionId);

    const adjShips = state.ships.filter(
      (s) => s.factionId === pid && rdef.seaZones.includes(s.seaZoneId)
    );

    const poDelta = isOwned ? getRegionPublicOrderDelta(state, regionId) : 0;

    const terrainIcon =
      rdef.terrain === 'hilly'
        ? '⛰️'
        : rdef.terrain === 'forest'
          ? '🌲'
          : rdef.terrain === 'marshy'
            ? '💧'
            : '🌿';
    const terrainLabel = REGION_TERRAIN_LABELS[rdef.terrain];
    const terrainDesc = REGION_TERRAIN_DESCRIPTIONS[rdef.terrain];

    return `
      <div class="parchment-panel region-dock interactive">
        <div class="dock-header">
          <div>
            <h3>${rdef.name}</h3>
            <div style="font-size:11px;color:var(--ink-muted);">
              ${SUBCONTINENT_LABELS[rdef.subcontinent]} ${rdef.seaZones.length > 0 ? '• Coastal' : '• Inland'}
            </div>
          </div>
          ${discovered && ownerDef ? `<img src="${ownerDef.flagPath}" style="width:34px;height:24px;object-fit:contain;" />` : ''}
        </div>

        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;background:rgba(92,58,33,0.1);padding:4px 6px;border-radius:4px;">
          <span class="cost-chip">${renderResourceIcon('wood', 14)} ${rdef.wood}</span>
          <span class="cost-chip">${renderResourceIcon('iron', 14)} ${rdef.iron}</span>
          <span class="cost-chip">${renderResourceIcon('food', 14)} ${rdef.food}</span>
          <span class="cost-chip">${renderResourceIcon('gold', 14)} ${rdef.gold}</span>
        </div>

        <div style="font-size:12px;margin-bottom:6px;">
          Terrain: <strong>${terrainIcon} ${terrainLabel}</strong> <span style="font-size:11px;color:var(--ink-muted);">(${terrainDesc})</span><br/>
          Religion: <strong>${RELIGION_ICONS[rdef.religion]} ${RELIGION_LABELS[rdef.religion]}</strong>${
            ownerDef && ownerDef.religion !== rdef.religion
              ? ' <span style="color:#991b1b;font-weight:700;font-size:11px;">(-5/yr unrest)</span>'
              : ''
          }<br/>
          Owner: <strong>${!discovered ? 'Unknown (Fog of War)' : ownerDef ? ownerDef.name : 'Independent'}</strong>
          ${
            isOwned || rs.spiedByPlayerTurns > 0
              ? `<br/>Public Order: <strong style="color:${rs.publicOrder < 45 ? '#991b1b' : '#166534'}">${Math.round(rs.publicOrder)}%</strong> ${isOwned ? `(${poDelta >= 0 ? '+' : ''}${poDelta}/yr)` : ''}`
              : ''
          }
        </div>

        ${
          isOwned
            ? `
            <div style="display:flex;gap:6px;margin-bottom:8px;">
              <button class="med-btn sm ${this.dockTab === 'armies' ? 'active' : ''} ${state.isTutorial && (this.tutorialStep === 'move_army' || this.tutorialStep === 'launch_battle') && this.dockTab !== 'armies' ? 'tut-pulse' : ''}" style="flex:1" data-dock-tab="armies">Armies (${rs.garrison.length})</button>
              <button class="med-btn sm ${this.dockTab === 'buildings' ? 'active' : ''} ${state.isTutorial && this.tutorialStep === 'inspect_region' ? 'tut-pulse' : ''}" style="flex:1" data-dock-tab="buildings">Buildings (${rs.buildings.length})</button>
            </div>
            ${
              this.dockTab === 'armies'
                ? this.renderDockArmies(state, playerUnits, adjShips, regionId, true)
                : this.renderDockBuildings(rs)
            }
          `
            : `
            ${
              playerUnits.length > 0
                ? `<div style="margin-top:6px;"><strong>Your Stationed Army (${playerUnits.length}):</strong>${this.renderDockArmies(state, playerUnits, adjShips, regionId, false)}</div>`
                : `<div style="font-size:11.5px;color:var(--ink-muted);">Click an owned region's units, then click an adjacent region to move or attack. Right-click to unselect.</div>`
            }
            ${
              rs.spiedByPlayerTurns > 0
                ? `<div style="margin-top:6px;border-top:1px solid #9c7e54;padding-top:4px;font-size:11.5px;"><strong>Spy Intel:</strong> ${rs.garrison.length} garrison unit(s), ${rs.buildings.length} building(s).</div>`
                : ''
            }
          `
        }
      </div>
    `;
  }

  private renderDockArmies(
    state: CampaignState,
    units: ReturnType<typeof getPlayerUnitsInRegion>,
    adjShips: CampaignState['ships'],
    regionId: string,
    isOwnedRegion: boolean
  ): string {
    const pid = state.playerFactionId;
    const pf = state.factions[pid];
    let holyWarHtml = '';
    if (isOwnedRegion && state.religionMode && state.religionState && !state.isTutorial) {
      const cr = state.religionState.activeCrusade;
      const jh = state.religionState.activeJihad;
      if (cr && isCrusadeEligible(pid)) {
        const part = cr.participants[pid];
        if (!part?.joined) {
          const canJoin = units.length >= 3;
          holyWarHtml = `
            <div style="margin-bottom:6px;padding:6px;background:rgba(202,138,4,0.16);border:1.5px solid #ca8a04;border-radius:4px;">
              <button class="med-btn sm primary" style="width:100%;" data-join-holy-war="crusade:${regionId}" ${canJoin ? '' : 'disabled'}>
                ✝️ Join Crusade${canJoin ? '' : ' (Need 3+ Units)'}
              </button>
            </div>
          `;
        } else if (part.recruitsRemaining > 0) {
          holyWarHtml = `
            <div style="margin-bottom:6px;padding:6px;background:rgba(202,138,4,0.16);border:1.5px solid #ca8a04;border-radius:4px;">
              <div style="font-size:11px;font-weight:700;color:#78350f;">✝️ Crusader Volunteers (${part.recruitsRemaining} left, Food only):</div>
              <div class="holy-war-recruit-grid">
                ${CRUSADER_RECRUIT_IDS.map((cid) => {
                  const c = CARD_MAP[cid];
                  const ok = canAfford(pf, c.cost);
                  return `<button class="med-btn sm emerald" style="font-size:10.5px;padding:2px 6px;min-height:24px;display:inline-flex;align-items:center;gap:3px;" data-recruit-holy-war="crusade:${regionId}:${cid}" ${ok ? '' : 'disabled'}>${c.name.replace('Crusader ', '')} ${renderResourceIcon('food', 12)}${c.cost.food ?? 0}</button>`;
                }).join('')}
              </div>
            </div>
          `;
        }
      } else if (jh && isJihadEligible(pid)) {
        const part = jh.participants[pid];
        if (!part?.joined) {
          const canJoin = units.length >= 3;
          holyWarHtml = `
            <div style="margin-bottom:6px;padding:6px;background:rgba(21,128,61,0.14);border:1.5px solid #15803d;border-radius:4px;">
              <button class="med-btn sm emerald" style="width:100%;" data-join-holy-war="jihad:${regionId}" ${canJoin ? '' : 'disabled'}>
                ☪️ Join Jihad${canJoin ? '' : ' (Need 3+ Units)'}
              </button>
            </div>
          `;
        } else if (part.recruitsRemaining > 0) {
          holyWarHtml = `
            <div style="margin-bottom:6px;padding:6px;background:rgba(21,128,61,0.14);border:1.5px solid #15803d;border-radius:4px;">
              <div style="font-size:11px;font-weight:700;color:#14532d;">☪️ Jihad Volunteers (${part.recruitsRemaining} left, Food only):</div>
              <div class="holy-war-recruit-grid">
                ${JIHAD_RECRUIT_IDS.map((cid) => {
                  const c = CARD_MAP[cid];
                  const ok = canAfford(pf, c.cost);
                  return `<button class="med-btn sm emerald" style="font-size:10.5px;padding:2px 6px;min-height:24px;display:inline-flex;align-items:center;gap:3px;" data-recruit-holy-war="jihad:${regionId}:${cid}" ${ok ? '' : 'disabled'}>${c.name.split(' ')[0]} ${renderResourceIcon('food', 12)}${c.cost.food ?? 0}</button>`;
                }).join('')}
              </div>
            </div>
          `;
        }
      }
    }

    if (units.length === 0) {
      return `${holyWarHtml}<div style="font-size:12px;color:var(--ink-muted);">No troops stationed. Play Military cards to recruit here!</div>`;
    }
    const highlightSelectAll =
      state.isTutorial &&
      (this.tutorialStep === 'move_army' || this.tutorialStep === 'launch_battle') &&
      state.selectedUnitUids.length === 0;
    const totalUpFood = units.reduce((acc, u) => acc + (u.stats.upkeepFood ?? 0), 0);
    const totalUpGold = units.reduce((acc, u) => acc + (u.stats.upkeepGold ?? 0), 0);
    return `
      ${holyWarHtml}
      <div style="display:flex;gap:4px;margin-bottom:6px;flex-wrap:wrap;">
        <button class="med-btn sm ${highlightSelectAll ? 'tut-pulse' : ''}" data-act="select-all-units">Select All</button>
        ${units.length >= 2 ? '<button class="med-btn sm" data-act="split-army">Split Half</button>' : ''}
        ${
          adjShips.length > 0 && state.selectedUnitUids.length > 0
            ? `<button class="med-btn sm emerald" data-embark-ship="${adjShips[0].uid}" style="display:inline-flex;align-items:center;gap:4px;"><img src="${FACTION_MAP[state.playerFactionId]?.shipPath ?? ''}" alt="" style="width:18px;height:16px;object-fit:contain;" />Embark Ship</button>`
            : ''
        }
      </div>
      <div style="font-size:10.5px;color:#7c2d12;font-weight:700;margin-bottom:4px;display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
        <span>Garrison Upkeep:</span>
        <span class="cost-chip">${renderResourceIcon('food', 12)}${totalUpFood}</span>${totalUpGold > 0 ? `<span class="cost-chip">${renderResourceIcon('gold', 12)}${totalUpGold}</span>` : ''}<span>/yr</span>
      </div>
      <div style="max-height:170px;overflow-y:auto;">
        ${units
          .map((u) => {
            const sel = state.selectedUnitUids.includes(u.uid);
            const upCompact = this.formatUpkeep(u.stats, true);
            const upPlainParts: string[] = [];
            if (u.stats.upkeepFood > 0) upPlainParts.push(`${u.stats.upkeepFood} Food`);
            if (u.stats.upkeepGold > 0) upPlainParts.push(`${u.stats.upkeepGold} Gold`);
            const upPlain = upPlainParts.length > 0 ? `${upPlainParts.join(', ')}/yr` : '';
            const hwBadge = u.holyWarTag === 'crusade' ? ' ✝️' : u.holyWarTag === 'jihad' ? ' ☪️' : '';
            const unitTooltip = `${u.name} — HP ${u.hp}/${u.stats.maxHp}, Atk ${u.stats.atkMin}-${u.stats.atkMax}, Def ${u.stats.def}, Morale ${u.stats.morale}${upPlain ? ` • Upkeep ${upPlain}` : ''}`;
            return `
              <div class="unit-row ${sel ? 'selected' : ''} ${u.hasFought ? 'fought' : ''}" data-toggle-unit="${u.uid}" title="${this.esc(unitTooltip)}">
                <div class="card-unit-row">
                  <img class="unit-thumb" src="${getUnitIconPath(u.stats.symbol, u.factionId)}" alt="${this.esc(u.name)}" />
                  <div>
                    <strong>${this.esc(u.name)}${hwBadge}</strong>
                    <div style="font-size:10.5px;color:var(--ink-muted);">HP ${u.hp}/${u.stats.maxHp} • Atk ${u.stats.atkMin}-${u.stats.atkMax} • Def ${u.stats.def}${upCompact ? ` • <span style="color:#7c2d12;font-weight:700;">${upCompact}</span>` : ''}</div>
                  </div>
                </div>
                <span style="font-size:11px;font-weight:700;">${u.hasFought ? 'Rest' : sel ? '✓' : ''}</span>
              </div>
            `;
          })
          .join('')}
      </div>
      <div style="font-size:11px;color:var(--ink-muted);margin-top:4px;">Select units, then click an adjacent region to move/attack.</div>
    `;
  }

  private renderDockBuildings(rs: CampaignState['regions'][string]): string {
    const gov = rs.characters.find((c) => c.role === 'governor');
    const formatBonus = (cardId: string): string => {
      const pb = CARD_MAP[cardId]?.productionBonus;
      if (!pb) return '';
      const parts: string[] = [];
      if (pb.gold) parts.push(`<span class="cost-chip">${renderResourceIcon('gold', 12)}+${pb.gold}/yr</span>`);
      if (pb.food) parts.push(`<span class="cost-chip">${renderResourceIcon('food', 12)}+${pb.food}/yr</span>`);
      if (pb.wood) parts.push(`<span class="cost-chip">${renderResourceIcon('wood', 12)}+${pb.wood}/yr</span>`);
      if (pb.iron) parts.push(`<span class="cost-chip">${renderResourceIcon('iron', 12)}+${pb.iron}/yr</span>`);
      if (pb.publicOrderPerTurn) parts.push(`+${pb.publicOrderPerTurn}% PO/yr`);
      return parts.join(' • ');
    };
    return `
      <div>
        ${
          rs.buildings.length === 0
            ? '<div style="font-size:12px;color:var(--ink-muted);">No infrastructure yet. Play Development cards while selecting this region.</div>'
            : rs.buildings
                .map((b) => {
                  const lv = b.level ?? CARD_MAP[b.cardId]?.buildingLevel ?? 1;
                  const bonusText = formatBonus(b.cardId);
                  return `<div style="padding:4px 6px;margin-bottom:4px;background:rgba(255,250,235,0.7);border:1px solid #8c6c43;border-radius:4px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <strong>${this.esc(b.name)}</strong>
                      <span class="card-level-badge ${lv === 3 ? 'lv3' : ''}">Lv.${lv}</span>
                    </div>
                    ${bonusText ? `<div style="font-size:10.5px;color:#166534;display:flex;flex-wrap:wrap;align-items:center;gap:4px;">${bonusText}</div>` : ''}
                  </div>`;
                })
                .join('')
        }
        ${
          rs.characters.length > 0
            ? `<div style="margin-top:6px;border-top:1px solid #9c7e54;padding-top:6px;">
                <strong>Characters:</strong>
                ${rs.characters.map((c) => `<div style="font-size:12px;">• ${this.esc(c.name)} (${c.role})</div>`).join('')}
              </div>`
            : ''
        }
        ${
          gov
            ? `<div style="margin-top:6px;background:rgba(212,175,55,0.18);padding:6px;border-radius:4px;">
                <div style="font-size:11.5px;font-weight:700;margin-bottom:4px;">Governor Tax Policy:</div>
                <div style="display:flex;gap:4px;">
                  <button class="med-btn sm ${gov.taxMode === 'low' ? 'active' : ''}" data-gov-tax="${rs.id}:low">-25% Gold</button>
                  <button class="med-btn sm ${gov.taxMode === 'normal' ? 'active' : ''}" data-gov-tax="${rs.id}:normal">Normal</button>
                  <button class="med-btn sm ${gov.taxMode === 'high' ? 'active' : ''}" data-gov-tax="${rs.id}:high">+25% Gold</button>
                </div>
              </div>`
            : ''
        }
      </div>
    `;
  }

  private renderDeckModal(state: CampaignState): string {
    const pf = state.factions[state.playerFactionId];
    const counts = new Map<string, number>();
    for (const cid of pf.deck) {
      counts.set(cid, (counts.get(cid) ?? 0) + 1);
    }

    const entries = Array.from(counts.entries())
      .map(([cid, qty]) => ({ card: CARD_MAP[cid], qty }))
      .filter((e): e is { card: CardDef; qty: number } => Boolean(e.card))
      .filter((e) => this.deckFilter === 'all' || e.card.category === this.deckFilter)
      .sort((a, b) => a.card.category.localeCompare(b.card.category) || a.card.name.localeCompare(b.card.name));

    const filters: { key: 'all' | CardCategory; label: string }[] = [
      { key: 'all', label: `All (${pf.deck.length})` },
      { key: 'military', label: 'Military' },
      { key: 'development', label: 'Development' },
      { key: 'command', label: 'Command' },
      { key: 'character', label: 'Character' },
      { key: 'intrigue', label: 'Intrigue' },
    ];

    return `
      <div class="modal-backdrop interactive">
        <div class="parchment-panel modal-box">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h2>Royal Deck (${pf.deck.length} Cards)</h2>
            <button class="med-btn sm" data-act="close-modal">Close</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
            ${filters
              .map(
                (flt) =>
                  `<button class="med-btn sm ${this.deckFilter === flt.key ? 'active' : ''}" data-deck-filter="${flt.key}">${flt.label}</button>`
              )
              .join('')}
          </div>
          <div class="deck-grid">
            ${entries
              .map(({ card, qty }) => {
                const rarityClass =
                  card.rarity === 'epic'
                    ? 'card-rarity-epic'
                    : card.rarity === 'rare'
                      ? 'card-rarity-rare'
                      : '';
                const factionLabel = card.factions
                  ? FACTION_MAP[card.factions[0]]?.name ?? card.factions[0]
                  : undefined;
                return `
                  <div class="parchment-panel deck-card ${rarityClass}">
                    ${this.renderCardBody(card, {
                      factionId: pf.id,
                      qty,
                      showEra: true,
                      factionLabel,
                    })}
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  private renderSaveLoadModal(state: CampaignState | null, saveSlots: SaveSlotMeta[]): string {
    const canSave = this.saveLoadMode === 'save' && state !== null;
    const fDef = state ? FACTION_MAP[state.playerFactionId] : null;
    const defaultName = state
      ? `${fDef?.name ?? state.playerFactionId} — ${state.year} CE (Turn ${state.turn})`
      : '';
    const sorted = [...saveSlots].sort((a, b) => b.savedAt - a.savedAt);

    return `
      <div class="modal-backdrop interactive">
        <div class="parchment-panel modal-box" style="width:min(620px,95vw);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h2>${canSave ? 'Save & Load Chronicles' : 'Load Saved Campaign'}</h2>
            <button class="med-btn sm" data-act="close-modal">Close</button>
          </div>

          ${
            canSave
              ? `
              <div style="display:flex;gap:8px;align-items:center;margin:8px 0 14px 0;flex-wrap:wrap;background:rgba(212,175,55,0.16);padding:10px;border-radius:5px;">
                <input id="new-save-name" class="save-input" type="text" maxlength="48" value="${this.esc(defaultName)}" placeholder="Enter chronicle name..." />
                <button class="med-btn emerald" data-act="create-new-save">Create New Save</button>
              </div>
            `
              : ''
          }

          ${
            sorted.length === 0
              ? `<p style="font-size:14px;color:var(--ink-muted);text-align:center;padding:18px 0;">
                  No saved campaigns found in the Royal Archives yet. Start a campaign and click Save / Load to record your chronicle.
                </p>`
              : `
              <div style="max-height:360px;overflow-y:auto;">
                ${sorted
                  .map((slot) => {
                    const sf = FACTION_MAP[slot.factionId];
                    const dt = new Date(slot.savedAt);
                    const dateStr = Number.isFinite(slot.savedAt)
                      ? dt.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                      : '';
                    return `
                      <div class="save-slot-row">
                        <div style="display:flex;align-items:center;gap:10px;">
                          ${sf ? `<img src="${sf.flagPath}" style="width:34px;height:24px;object-fit:contain;" />` : ''}
                          <div>
                            <strong style="font-size:14.5px;">${this.esc(slot.name)}</strong>
                            <div style="font-size:11.5px;color:var(--ink-muted);">
                              ${this.esc(slot.factionName)} • ${slot.year} CE (Turn ${slot.turn}) • ${slot.regionCount} Region(s) ${dateStr ? `• ${dateStr}` : ''}
                            </div>
                          </div>
                        </div>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;">
                          <button class="med-btn sm emerald" data-load-slot="${this.esc(slot.id)}">Load</button>
                          ${canSave ? `<button class="med-btn sm" data-overwrite-slot="${this.esc(slot.id)}">Overwrite</button>` : ''}
                          <button class="med-btn sm primary" data-delete-slot="${this.esc(slot.id)}">Delete</button>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            `
          }
        </div>
      </div>
    `;
  }

  private renderDiplomacyModal(state: CampaignState): string {
    const pid = state.playerFactionId;
    const pf = state.factions[pid];
    const discoveredIds = Object.keys(pf.discoveredFactions).filter(
      (fid) => fid !== pid && state.factions[fid]?.alive
    );
    if (!this.diploTargetId || !discoveredIds.includes(this.diploTargetId)) {
      this.diploTargetId = discoveredIds[0] ?? null;
    }

    const targetId = this.diploTargetId;
    const targetDef = targetId ? FACTION_MAP[targetId] : null;
    const targetFaction = targetId ? state.factions[targetId] : null;
    const rel = targetId ? pf.relations[targetId] : null;
    const evalRes =
      targetId
        ? evaluateDiplomacyProposal(
            state,
            targetId,
            this.diploActions,
            this.diploOfferGold,
            this.diploDemandGold,
            this.diploOfferFood,
            this.diploDemandFood,
            this.diploOfferIron,
            this.diploDemandIron,
            this.diploOfferWood,
            this.diploDemandWood,
            this.diploReciprocal
          )
        : null;

    const allActions: DiplomacyAction[] = [
      'trade',
      'map_info',
      'military_access',
      'alliance',
      'give_settlement',
      'vassal',
      'attack_faction',
    ];

    const selectedSummary =
      this.diploActions.length > 0
        ? this.diploActions
            .map((a) => `${DIPLOMACY_ACTION_LABELS[a]} (${DIPLOMACY_ACTION_POINTS[a]})`)
            .join(' + ')
        : 'None (Resource Exchange Only)';

    const hasPapalTab = Boolean(state.religionMode && state.religionState && isCatholicFaction(pid));
    if (!hasPapalTab && this.diploTab === 'papal') {
      this.diploTab = 'realms';
    }

    return `
      <div class="modal-backdrop interactive">
        <div class="parchment-panel modal-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <h2>Royal Diplomacy (Reputation: ${pf.reputation >= 0 ? '+' : ''}${pf.reputation})</h2>
            <div style="display:flex;gap:6px;align-items:center;">
              ${
                hasPapalTab
                  ? `
                    <button class="med-btn sm ${this.diploTab === 'realms' ? 'active' : ''}" data-diplo-tab="realms">Foreign Realms</button>
                    <button class="med-btn sm ${this.diploTab === 'papal' ? 'active' : ''}" data-diplo-tab="papal">✝️ Papal Ranking</button>
                  `
                  : ''
              }
              <button class="med-btn sm" data-act="close-modal">Close</button>
            </div>
          </div>
          ${
            this.diploTab === 'papal' && hasPapalTab
              ? this.renderPapalRankingTab(state)
              : discoveredIds.length === 0
              ? '<p>No foreign realms discovered yet. Expand your borders or send scouts/spies to meet neighbouring monarchs.</p>'
              : `
            <div style="display:grid;grid-template-columns:190px 1fr;gap:14px;">
              <div style="display:flex;flex-direction:column;gap:6px;max-height:380px;overflow-y:auto;">
                ${discoveredIds
                  .map((fid) => {
                    const fd = FACTION_MAP[fid];
                    const r = pf.relations[fid];
                    return `
                      <div class="unit-row ${fid === targetId ? 'selected' : ''}" data-diplo-target="${fid}">
                        <div style="display:flex;align-items:center;gap:6px;">
                          <img src="${fd.flagPath}" style="width:24px;height:18px;object-fit:contain;" />
                          <span style="font-size:12.5px;font-weight:700;">${fd.name}</span>
                        </div>
                        <span style="font-size:10.5px;text-transform:uppercase;">${r?.status ?? 'neutral'}</span>
                      </div>
                    `;
                  })
                  .join('')}
              </div>

              ${
                targetDef && targetFaction && rel && evalRes
                  ? `
                <div>
                  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <img src="${targetDef.flagPath}" style="width:36px;height:26px;object-fit:contain;" />
                      <div>
                        <strong style="font-size:16px;">${targetDef.name}</strong>
                        <div style="font-size:12px;color:var(--ink-muted);">${RELIGION_ICONS[targetDef.religion]} ${RELIGION_LABELS[targetDef.religion]} • Status: <strong>${rel.status.toUpperCase()}</strong> • Trade: ${rel.tradeRights ? 'Active' : 'None'}</div>
                      </div>
                    </div>
                    ${
                      rel.status === 'war'
                        ? `<button class="med-btn sm emerald" data-diplo-quick="peace">Propose Peace</button>`
                        : `<button class="med-btn sm primary" data-diplo-quick="war">Declare War</button>`
                    }
                  </div>

                  <div style="font-size:11.5px;color:var(--ink-muted);margin-bottom:4px;">
                    Select one or more diplomatic clauses to bundle into a single proposal:
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
                    ${allActions
                      .map((key) => {
                        const selected = this.diploActions.includes(key);
                        return `<button class="med-btn sm ${selected ? 'active' : ''}" data-diplo-action="${key}">${selected ? '✓ ' : ''}${DIPLOMACY_ACTION_LABELS[key]} (${DIPLOMACY_ACTION_POINTS[key]}+)</button>`;
                      })
                      .join('')}
                  </div>

                  <div style="font-size:12px;margin-bottom:8px;padding:5px 8px;background:rgba(212,175,55,0.16);border-radius:4px;">
                    <strong>Proposal Package (${this.diploActions.length} clause${this.diploActions.length === 1 ? '' : 's'}):</strong> ${this.esc(selectedSummary)}
                  </div>

                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px;margin-bottom:10px;background:rgba(92,58,33,0.08);padding:8px;border-radius:4px;">
                    <label>Offer Gold: <strong>${this.diploOfferGold}</strong><br/><input type="range" min="0" max="${Math.min(400, pf.gold)}" step="25" value="${this.diploOfferGold}" data-diplo-slider="offerGold" style="width:100%" /></label>
                    <label>Demand Gold: <strong>${this.diploDemandGold}</strong><br/><input type="range" min="0" max="${Math.min(400, targetFaction.gold)}" step="25" value="${this.diploDemandGold}" data-diplo-slider="demandGold" style="width:100%" /></label>
                    <label>Offer Food: <strong>${this.diploOfferFood}</strong><br/><input type="range" min="0" max="${Math.min(350, pf.food)}" step="35" value="${this.diploOfferFood}" data-diplo-slider="offerFood" style="width:100%" /></label>
                    <label>Demand Food: <strong>${this.diploDemandFood}</strong><br/><input type="range" min="0" max="${Math.min(350, targetFaction.food)}" step="35" value="${this.diploDemandFood}" data-diplo-slider="demandFood" style="width:100%" /></label>
                    <label>Offer Wood: <strong>${this.diploOfferWood}</strong><br/><input type="range" min="0" max="${Math.min(300, pf.wood)}" step="25" value="${this.diploOfferWood}" data-diplo-slider="offerWood" style="width:100%" /></label>
                    <label>Demand Wood: <strong>${this.diploDemandWood}</strong><br/><input type="range" min="0" max="${Math.min(300, targetFaction.wood)}" step="25" value="${this.diploDemandWood}" data-diplo-slider="demandWood" style="width:100%" /></label>
                    <label>Offer Iron: <strong>${this.diploOfferIron}</strong><br/><input type="range" min="0" max="${Math.min(200, pf.iron)}" step="20" value="${this.diploOfferIron}" data-diplo-slider="offerIron" style="width:100%" /></label>
                    <label>Demand Iron: <strong>${this.diploDemandIron}</strong><br/><input type="range" min="0" max="${Math.min(200, targetFaction.iron)}" step="20" value="${this.diploDemandIron}" data-diplo-slider="demandIron" style="width:100%" /></label>
                    <label style="grid-column:1/-1;"><input type="checkbox" ${this.diploReciprocal ? 'checked' : ''} data-diplo-recip /> Offer reciprocal mutual treaties (Trade, Map Info, Army Access, Alliance)</label>
                  </div>

                  <div style="font-size:12.5px;margin-bottom:10px;">
                    <strong>Combined Evaluation:</strong> ${evalRes.points} / ${evalRes.required} pts —
                    <strong style="color:${evalRes.accepted ? '#166534' : '#991b1b'}">${evalRes.accepted ? 'WILL ACCEPT' : 'WILL REJECT'}</strong>
                    <div style="font-size:11.5px;color:var(--ink-muted);margin-top:3px;">${evalRes.breakdown.join(' • ') || 'Select clauses or adjust offers/demands'}</div>
                  </div>

                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button class="med-btn emerald" data-act="send-diplo-proposal">Send Royal Proposal</button>
                    <button class="med-btn sm" data-act="clear-diplo-proposal">Reset Terms</button>
                  </div>
                </div>
              `
                  : ''
              }
            </div>
          `
          }
        </div>
      </div>
    `;
  }

  private renderPapalRankingTab(state: CampaignState): string {
    const pid = state.playerFactionId;
    const pf = state.factions[pid];
    const rs = state.religionState!;
    const rank = pf.papalRanking ?? 50;
    const tier = getPapalRankingTier(pf);
    const popeOriginDef = FACTION_MAP[rs.currentPopeFactionId] ?? FACTION_MAP['papacy'];
    const priests = getPriestCount(state, pid);
    const warnings = Object.values(rs.catholicWarWarnings);
    const isOwnPope = rs.currentPopeFactionId === pid;

    const catholicRealms = FACTIONS.filter(
      (f) => f.religion === 'catholic' && state.factions[f.id]?.alive
    ).sort((a, b) => (state.factions[b.id].papalRanking ?? 50) - (state.factions[a.id].papalRanking ?? 50));

    return `
      <div style="margin-top:8px;">
        <div class="papal-card-box" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:10px;">
            <img src="assets/flags/papacy.png" alt="The Papacy" style="width:46px;height:34px;object-fit:contain;" />
            <div>
              <strong style="font-family:'MedievalSharp',serif;font-size:17px;">${this.esc(rs.currentPopeName)}</strong>
              <div style="font-size:12px;color:var(--ink-muted);">
                Origin: <strong>${this.esc(popeOriginDef?.name ?? 'Rome')}</strong>${isOwnPope ? ' <span style="color:#166534;font-weight:700;">(Your Faction! Penalties halved)</span>' : ''} • Next Papal Election in <strong>${rs.turnsUntilElection}</strong> turn(s)
              </div>
            </div>
          </div>
          <div style="font-size:12px;text-align:right;">
            <strong>Your Ordained Priests:</strong> ${priests}<br/>
            <span style="color:var(--ink-muted);">Election Voting Power: <strong>${1 + priests} vote(s)</strong></span>
          </div>
        </div>

        <div class="papal-card-box">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>Your Papal Standing: <span style="color:${tier.color};">${rank} / 100 — ${tier.label}</span></strong>
            <span style="font-size:12px;color:var(--ink-muted);">
              Public Order: <strong>${tier.poDelta >= 0 ? '+' : ''}${tier.poDelta}/yr</strong> • Catholic Diplomacy: <strong>${tier.diploDelta >= 0 ? '+' : ''}${tier.diploDelta} pts</strong>
            </span>
          </div>
          <div class="papal-meter-track">
            <div class="papal-meter-fill" style="width:${rank}%;background:${tier.color};"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--ink-muted);">
            <span>0: Excommunicated</span>
            <span>&lt;35: Low</span>
            <span>35–65: Neutral</span>
            <span>&gt;65: High Favor</span>
          </div>
          <div style="font-size:11.5px;color:var(--ink-muted);margin-top:6px;">
            Improve standing by building <strong>Parish Churches / Cathedrals</strong>, ordaining <strong>Priests</strong>, completing <strong>Papal Missions</strong>, and winning <strong>Crusades</strong>. Avoid attacking fellow Catholic realms!
          </div>
          ${
            pf.excommunicated
              ? `
                <div style="margin-top:8px;padding:8px;background:rgba(153,27,27,0.14);border:1.5px solid #991b1b;border-radius:4px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <div style="font-size:12px;color:#7f1d1d;"><strong>EXCOMMUNICATED!</strong> Severe Public Order penalties (-8/yr) and Catholic realms have turned hostile.</div>
                  <button class="med-btn sm emerald" data-act="papal-reconcile" ${pf.gold >= 150 ? '' : 'disabled'}>Pay 150 Gold Penance</button>
                </div>
              `
              : ''
          }
        </div>

        ${
          warnings.length > 0
            ? `
              <div class="papal-card-box" style="border-color:#991b1b;background:rgba(153,27,27,0.1);">
                <strong style="color:#991b1b;">⚠ Papal Ultimatums (Make Peace or Face Excommunication!):</strong>
                ${warnings
                  .map(
                    (w) =>
                      `<div style="font-size:12px;margin-top:4px;">• End war with <strong>${this.esc(FACTION_MAP[w.targetFactionId]?.name ?? w.targetFactionId)}</strong> within <strong>${w.turnsLeft} turn(s)</strong> (Warning ${w.warningsGiven}/2).</div>`
                  )
                  .join('')}
              </div>
            `
            : ''
        }

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div class="papal-card-box" style="margin-bottom:0;">
            <strong style="font-family:'MedievalSharp',serif;font-size:15px;">📜 Active Papal Mission</strong>
            ${
              rs.activeMission
                ? `
                  <div style="margin-top:5px;font-size:12.5px;">
                    <strong>${this.esc(rs.activeMission.title)}</strong> (${rs.activeMission.turnsLeft} turns left)<br/>
                    <span style="color:var(--ink-muted);">${this.esc(rs.activeMission.description)}</span><br/>
                    <span style="font-size:11.5px;color:#166534;">Reward: +${rs.activeMission.rewardRanking}</span> •
                    <span style="font-size:11.5px;color:#991b1b;">Failure: -${rs.activeMission.penaltyRanking}</span>
                    ${
                      rs.activeMission.type === 'send_gold'
                        ? `<div style="margin-top:6px;"><button class="med-btn sm emerald" data-act="papal-send-tithe" ${pf.gold >= (rs.activeMission.goldAmount ?? 80) ? '' : 'disabled'}>Send ${rs.activeMission.goldAmount ?? 80} Gold Tithe</button></div>`
                        : ''
                    }
                  </div>
                `
                : `<div style="margin-top:6px;font-size:12px;color:var(--ink-muted);">No active mission from Rome at this time.</div>`
            }
          </div>

          <div class="papal-card-box" style="margin-bottom:0;">
            <strong style="font-family:'MedievalSharp',serif;font-size:15px;">⚔️ Holy Crusade Status</strong>
            ${
              rs.activeCrusade
                ? `
                  <div style="margin-top:5px;font-size:12.5px;">
                    Target: <strong>${this.esc(REGION_MAP[rs.activeCrusade.targetRegionId]?.name ?? rs.activeCrusade.targetRegionId)}</strong><br/>
                    Time Remaining: <strong>${rs.activeCrusade.turnsRemaining} turns</strong><br/>
                    Status: <strong style="color:${rs.activeCrusade.participants[pid]?.joined ? '#166534' : '#991b1b'};">${rs.activeCrusade.participants[pid]?.joined ? 'Joined Crusade' : 'Not Yet Joined'}</strong>
                  </div>
                `
                : `<div style="margin-top:6px;font-size:12px;color:var(--ink-muted);">No Crusade currently active. Next papal call expected around turn ${rs.nextCrusadeTurn}.</div>`
            }
          </div>
        </div>

        <div class="papal-card-box" style="margin-top:8px;margin-bottom:0;">
          <strong style="font-family:'MedievalSharp',serif;font-size:14.5px;">Catholic Realms Standing</strong>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:5px;margin-top:6px;">
            ${catholicRealms
              .map((f) => {
                const fr = state.factions[f.id];
                const t = getPapalRankingTier(fr);
                return `
                  <div style="display:flex;align-items:center;justify-content:space-between;padding:3px 6px;background:rgba(255,255,255,0.55);border:1px solid #b59b6d;border-radius:4px;font-size:11.5px;">
                    <span style="display:flex;align-items:center;gap:5px;"><img src="${f.flagPath}" style="width:18px;height:13px;object-fit:contain;" />${f.id === pid ? `<strong>${f.name}</strong>` : f.name}</span>
                    <strong style="color:${t.color};">${fr.excommunicated ? 'EX' : fr.papalRanking ?? 50}</strong>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  private renderPapalElectionModal(state: CampaignState): string {
    const rs = state.religionState!;
    const elec = rs.pendingElection!;
    const pid = state.playerFactionId;
    const winner = elec.winnerId ? elec.candidates.find((c) => c.id === elec.winnerId) : null;

    return `
      <div class="modal-backdrop interactive" role="dialog" aria-modal="true" aria-label="Papal Election">
        <div class="parchment-panel modal-box" style="width:min(620px,94vw);">
          <div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid var(--wood-light);padding-bottom:8px;margin-bottom:10px;">
            <img src="assets/flags/papacy.png" alt="Papacy" style="width:52px;height:38px;object-fit:contain;" />
            <div>
              <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.2px;color:#78350f;">Papal Conclave • ${elec.year} CE</div>
              <h2 style="margin:0;border:none;padding:0;">The Pope Has Passed — Elect a New Pontiff</h2>
            </div>
          </div>

          <p style="font-size:13.5px;margin:0 0 10px 0;">
            ${
              elec.resolved && winner
                ? `<strong>${this.esc(rs.currentPopeName)}</strong> (${this.esc(FACTION_MAP[winner.factionId]?.name ?? winner.factionId)}) has been elected Pope with <strong>${winner.votes}</strong> vote(s)!${winner.factionId === pid ? ' Your realm gains +20 Papal Ranking and reduced Papal penalties!' : ''}`
                : `The College of Cardinals convenes in Rome. More Ordained Priests grant more votes! Your realm commands <strong>${elec.playerVotes} vote(s)</strong> (1 base + ${elec.playerVotes - 1} Priest${elec.playerVotes - 1 === 1 ? '' : 's'}). Cast your votes for a candidate:`
            }
          </p>

          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
            ${elec.candidates
              .map((c) => {
                const fDef = FACTION_MAP[c.factionId];
                const isWinner = elec.resolved && elec.winnerId === c.id;
                const isPlayerCand = c.factionId === pid;
                return `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;border-radius:5px;border:2px solid ${isWinner ? '#166534' : isPlayerCand ? '#ca8a04' : '#8c6c43'};background:${isWinner ? 'rgba(34,197,94,0.16)' : 'rgba(255,250,235,0.82)'};">
                    <div style="display:flex;align-items:center;gap:10px;">
                      ${fDef ? `<img src="${fDef.flagPath}" style="width:34px;height:24px;object-fit:contain;" />` : ''}
                      <div>
                        <strong style="font-size:14.5px;">${this.esc(c.name)}${isPlayerCand ? ' (Your Nominee)' : ''}</strong>
                        <div style="font-size:12px;color:var(--ink-muted);">Prestige: ${c.prestige}${elec.resolved ? ` • Final Votes: <strong>${c.votes}</strong>` : ''}</div>
                      </div>
                    </div>
                    ${
                      elec.resolved
                        ? `<strong style="color:${isWinner ? '#166534' : 'var(--ink-muted)'};">${isWinner ? '👑 ELECTED POPE' : `${c.votes} votes`}</strong>`
                        : `<button class="med-btn sm ${isPlayerCand ? 'emerald' : ''}" data-vote-pope="${c.id}">Vote (+${elec.playerVotes})</button>`
                    }
                  </div>
                `;
              })
              .join('')}
          </div>

          ${
            elec.resolved
              ? `<div style="text-align:center;"><button class="med-btn primary" data-act="close-papal-election">Continue Campaign</button></div>`
              : ''
          }
        </div>
      </div>
    `;
  }

  private renderShopModal(state: CampaignState): string {
    const pf = state.factions[state.playerFactionId];

    let revealHtml = '';
    if (this.lastRolledCard) {
      const rc = this.lastRolledCard.card;
      const revealClass =
        rc.rarity === 'epic' ? 'reveal-epic' : rc.rarity === 'rare' ? 'reveal-rare' : '';
      const heading =
        rc.rarity === 'epic'
          ? '✨ EPIC CARD REVEALED!'
          : rc.rarity === 'rare'
            ? '★ RARE CARD DRAWN!'
            : 'Card Drawn';
      const revealRarityClass =
        rc.rarity === 'epic'
          ? 'card-rarity-epic'
          : rc.rarity === 'rare'
            ? 'card-rarity-rare'
            : '';
      revealHtml = `
        <div class="roll-reveal-stage ${revealClass}" data-roll-seq="${this.lastRolledCard.seq}">
          <div style="display:flex;align-items:center;justify-content:center;gap:6px;margin-bottom:8px;">
            <strong style="font-family:'MedievalSharp',serif;font-size:15px;color:${rc.rarity === 'epic' ? '#6b21a8' : rc.rarity === 'rare' ? '#1d4ed8' : 'var(--ink)'};">${heading}</strong>
          </div>
          <div class="parchment-panel deck-card ${revealRarityClass}" style="max-width:210px;margin:0 auto;">
            ${this.renderCardBody(rc, { factionId: pf.id, showEra: true })}
          </div>
        </div>
      `;
    }

    return `
      <div class="modal-backdrop interactive">
        <div class="parchment-panel modal-box">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h2>Royal Card Vault &amp; Gem Shop (💎 ${pf.gems} Gems)</h2>
            <button class="med-btn sm" data-act="close-modal">Close</button>
          </div>
          <p style="font-size:13px;margin:4px 0 10px 0;">
            Earn Gems by conquering new regions (+1 Gem; +2 for capitals &amp; sacred cities). Rarity costs: ${this.renderRarityBadge('common')} <strong>Common (1 💎)</strong> • ${this.renderRarityBadge('rare')} <strong style="color:#1d4ed8;">Rare (2 💎)</strong> • ${this.renderRarityBadge('epic')} <strong style="color:#7e22ce;">Epic (3 💎)</strong>.
          </p>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;background:rgba(212,175,55,0.18);padding:10px 12px;border-radius:5px;margin-bottom:12px;flex-wrap:wrap;">
            <div>
              <strong>Random Era Card Roll</strong>
              <div style="font-size:12px;color:var(--ink-muted);">
                Adds a random ${state.era.toUpperCase()} era card: <strong>60% Common</strong> • <strong style="color:#1d4ed8;">30% Rare</strong> • <strong style="color:#7e22ce;">10% Epic</strong>
              </div>
            </div>
            <button class="med-btn primary" data-act="gem-roll">Roll (💎 1)</button>
          </div>
          ${revealHtml}
          <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;margin:0 0 8px 0;">
            <h3 style="font-family:'MedievalSharp',serif;margin:0;">Yearly Shop Selection (Refreshes Every Year)</h3>
            <span style="font-size:11.5px;color:var(--ink-muted);">Each slot: 60% Common • 30% Rare • 10% Epic (all card types)</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;">
            ${pf.shopCards
              .map((item, idx) => {
                const c = CARD_MAP[item.cardId];
                if (!c) return '';
                const rarityClass =
                  c.rarity === 'epic'
                    ? 'card-rarity-epic'
                    : c.rarity === 'rare'
                      ? 'card-rarity-rare'
                      : '';
                return `
                  <div class="parchment-panel deck-card ${rarityClass}">
                    <div style="display:flex;flex-direction:column;gap:5px;flex:1;">
                      ${this.renderCardBody(c, { factionId: pf.id, showEra: true })}
                    </div>
                    <button class="med-btn sm ${item.bought ? '' : 'emerald'}" style="margin-top:4px;" ${item.bought ? 'disabled' : ''} data-buy-shop="${idx}">
                      ${item.bought ? 'Purchased' : `Buy (💎 ${item.gemCost})`}
                    </button>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  private renderObjectivesModal(state: CampaignState): string {
    const pid = state.playerFactionId;
    const fDef = FACTION_MAP[pid];
    const owned = Object.values(state.regions).filter((r) => r.ownerId === pid).length;
    const total = Object.keys(state.regions).length;
    const goal80 = Math.ceil(total * 0.8);
    const conquestDone = owned >= goal80;
    const evals = fDef.objectives.map((obj) => ({ obj, res: evaluateObjective(state, pid, obj) }));
    const completedCount = evals.filter((e) => e.res.completed).length;

    return `
      <div class="modal-backdrop interactive">
        <div class="parchment-panel modal-box">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h2>Victory Objectives — ${fDef.name} (${completedCount}/${fDef.objectives.length})</h2>
            <button class="med-btn sm" data-act="close-modal">Close</button>
          </div>
          <div style="margin-bottom:12px;padding:8px 10px;background:${conquestDone ? 'rgba(34,197,94,0.14)' : 'rgba(92,58,33,0.1)'};border:1.5px solid ${conquestDone ? '#166534' : 'transparent'};border-radius:4px;">
            <div class="obj-row-head">
              <div class="obj-title-wrap" style="font-size:15px;">
                <span class="obj-check-icon ${conquestDone ? 'done' : 'pending'}">${conquestDone ? '✓' : '○'}</span>
                <strong>Grand Conquest (80% of Europe): ${owned} / ${goal80} regions (${Math.round((owned / total) * 100)}%)</strong>
              </div>
              ${conquestDone ? '<span style="font-size:11.5px;font-weight:700;color:#166534;">COMPLETED</span>' : ''}
            </div>
            <div style="font-size:12px;color:var(--ink-muted);margin-top:3px;">Active Mode: ${state.victoryMode === 'objectives' ? 'Complete All Faction Victory Objectives (or 80% Conquest)' : 'Conquer 80% of Map'}</div>
          </div>
          ${evals
            .map(({ obj, res }) => {
              return `
                <div style="padding:9px 11px;margin-bottom:8px;border:1.5px solid ${res.completed ? '#166534' : '#8c6c43'};background:${res.completed ? 'rgba(34,197,94,0.16)' : 'rgba(255,250,235,0.65)'};border-radius:5px;">
                  <div class="obj-row-head">
                    <div class="obj-title-wrap">
                      <span class="obj-check-icon ${res.completed ? 'done' : 'pending'}">${res.completed ? '✓' : '○'}</span>
                      <span>${this.esc(obj.title)}</span>
                    </div>
                    <span style="font-size:11.5px;font-weight:700;color:${res.completed ? '#166534' : 'var(--ink-muted)'};">${res.completed ? '✓ Complete' : 'In Progress'}</span>
                  </div>
                  <div style="font-size:12.5px;margin-top:4px;padding-left:30px;">${this.esc(obj.description)}</div>
                  <div style="font-size:11.5px;color:var(--ink-muted);margin-top:3px;padding-left:30px;">Progress: ${this.esc(res.progressText)}</div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  private renderSettingsModal(settings: SettingsState): string {
    return `
      <div class="modal-backdrop interactive">
        <div class="parchment-panel modal-box" style="width:min(460px,92vw);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h2>Settings</h2>
            <button class="med-btn sm" data-act="close-modal">Close</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px;font-size:14px;">
            <label>Master Volume: <strong>${Math.round(settings.masterVolume * 100)}%</strong><br/>
              <input type="range" min="0" max="1" step="0.05" value="${settings.masterVolume}" data-setting="masterVolume" style="width:100%" />
            </label>
            <label>Music Volume: <strong>${Math.round(settings.musicVolume * 100)}%</strong><br/>
              <input type="range" min="0" max="1" step="0.05" value="${settings.musicVolume}" data-setting="musicVolume" style="width:100%" />
            </label>
            <label>SFX Volume: <strong>${Math.round(settings.sfxVolume * 100)}%</strong><br/>
              <input type="range" min="0" max="1" step="0.05" value="${settings.sfxVolume}" data-setting="sfxVolume" style="width:100%" />
            </label>
            <label><input type="checkbox" ${settings.muted ? 'checked' : ''} data-setting-bool="muted" /> Mute All Audio (Music &amp; SFX)</label>
            <div>
              <strong>AI Difficulty:</strong>
              <div style="display:flex;gap:8px;margin-top:4px;">
                ${(['easy', 'medium', 'hard'] as Difficulty[])
                  .map(
                    (d) =>
                      `<button class="med-btn sm ${settings.difficulty === d ? 'active' : ''}" data-set-diff="${d}">${d.toUpperCase()}</button>`
                  )
                  .join('')}
              </div>
            </div>
            <label><input type="checkbox" ${settings.showRegionNames ? 'checked' : ''} data-setting-bool="showRegionNames" /> Show Region Names on Map</label>
            <label><input type="checkbox" ${settings.autoPauseBattle ? 'checked' : ''} data-setting-bool="autoPauseBattle" /> Auto-Pause Tactical Battles at Start</label>
            <div style="border-top:1px solid #9c7e54;padding-top:10px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <div style="display:flex;gap:6px;">
                <button class="med-btn sm primary" data-act="return-title">Main Menu</button>
                <button class="med-btn sm" data-act="open-dev-mode" title="Password-protected Developer Console (F9)">🛠 Dev</button>
              </div>
              <button class="med-btn sm emerald" data-act="close-modal">Done</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderDevAuthModal(): string {
    return `
      <div class="modal-backdrop interactive">
        <div class="parchment-panel modal-box" style="width:min(400px,92vw);text-align:center;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h2>🛠 Dev Mode Access</h2>
            <button class="med-btn sm" data-act="close-modal">Close</button>
          </div>
          <p style="font-size:13.5px;margin:8px 0 12px 0;color:var(--ink-muted);">
            Enter the developer passphrase to unlock campaign &amp; card inspection tools.
          </p>
          <div style="display:flex;gap:8px;justify-content:center;align-items:center;margin-bottom:8px;">
            <input id="dev-password-input" class="save-input" type="password" placeholder="Enter passphrase..." autocomplete="off" />
            <button class="med-btn primary" data-act="dev-auth-submit">Unlock</button>
          </div>
          ${
            this.devAuthError
              ? `<div style="color:#991b1b;font-size:12.5px;font-weight:700;margin-top:4px;">${this.esc(this.devAuthError)}</div>`
              : ''
          }
        </div>
      </div>
    `;
  }

  private renderDevModeModal(state: CampaignState | null): string {
    const filters: { key: 'all' | CardCategory; label: string }[] = [
      { key: 'all', label: `All (${CARDS.length})` },
      { key: 'development', label: 'Development' },
      { key: 'military', label: 'Military' },
      { key: 'command', label: 'Command' },
      { key: 'character', label: 'Character' },
      { key: 'intrigue', label: 'Intrigue' },
    ];

    const filteredCards = CARDS.filter((c) => {
      if (this.devCardFilter !== 'all' && c.category !== this.devCardFilter) return false;
      if (this.devFactionFilter === 'shared') return !c.factions || c.factions.length === 0;
      if (this.devFactionFilter !== 'all') {
        return Boolean(c.factions && c.factions.includes(this.devFactionFilter));
      }
      return true;
    });

    const toolsTabHtml = state
      ? `
        <div style="display:flex;flex-direction:column;gap:12px;margin-top:10px;">
          <!-- 1. Time Travel (Turn / Year) -->
          <div style="background:rgba(92,58,33,0.1);padding:10px 12px;border-radius:6px;border:1px solid #9c7e54;">
            <div style="font-weight:700;margin-bottom:6px;">1. Travel to Any Turn / Year (Current: Turn ${state.turn} • ${state.year} CE • ${state.era.toUpperCase()} Era)</div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <label style="font-size:13px;">Turn #:
                <input id="dev-turn-input" class="save-input" type="number" min="1" max="500" value="${state.turn}" style="width:92px;min-width:80px;display:inline-block;margin-left:4px;" />
              </label>
              <button class="med-btn sm emerald" data-act="dev-jump-turn">Jump to Turn</button>
              <button class="med-btn sm" data-dev-quick-turn="1">Early (1100)</button>
              <button class="med-btn sm" data-dev-quick-turn="101">Mid (1200)</button>
              <button class="med-btn sm" data-dev-quick-turn="201">Late (1300)</button>
            </div>
          </div>

          <!-- 2. Switch Faction -->
          <div style="background:rgba(92,58,33,0.1);padding:10px 12px;border-radius:6px;border:1px solid #9c7e54;">
            <div style="font-weight:700;margin-bottom:6px;">2. Switch Active Faction (Current: ${this.esc(FACTION_MAP[state.playerFactionId]?.name ?? state.playerFactionId)})</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:6px;">
              ${FACTIONS.map(
                (fac) => `
                  <button class="med-btn sm ${fac.id === state.playerFactionId ? 'active' : ''}" data-dev-switch-faction="${fac.id}" style="display:flex;align-items:center;gap:6px;justify-content:flex-start;">
                    <img src="${fac.flagPath}" alt="" style="width:20px;height:14px;object-fit:contain;" />
                    <span style="overflow:hidden;text-overflow:ellipsis;">${this.esc(fac.name)}</span>
                  </button>
                `
              ).join('')}
            </div>
          </div>

          <!-- 3. Map Reveal & Quick Tools -->
          <div style="background:rgba(92,58,33,0.1);padding:10px 12px;border-radius:6px;border:1px solid #9c7e54;">
            <div style="font-weight:700;margin-bottom:6px;">3. Map Fog of War, Treasury &amp; Battle Testing</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="med-btn sm ${state.devRevealMap ? 'active' : 'emerald'}" data-act="dev-toggle-map">
                ${state.devRevealMap ? '👁 Map Revealed (ON)' : '🌫 Reveal Entire Map'}
              </button>
              <button class="med-btn sm" data-act="dev-add-resources">+500 All Resources</button>
              <button class="med-btn sm" data-act="dev-add-gems">+20 💎 Gems</button>
              <button class="med-btn sm" data-act="dev-reset-actions">Reset Actions &amp; Plays</button>
              <button class="med-btn sm primary" data-act="dev-siege-test">⚔ Launch Castle Siege Test</button>
            </div>
          </div>
          ${
            state.religionMode
              ? `
                <div style="background:rgba(92,58,33,0.1);padding:10px 12px;border-radius:6px;border:1px solid #9c7e54;">
                  <div style="font-weight:700;margin-bottom:6px;">4. Religion Update Tools</div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button class="med-btn sm primary" data-act="dev-trigger-crusade">✝️ Call Crusade</button>
                    <button class="med-btn sm emerald" data-act="dev-trigger-jihad">☪️ Call Jihad</button>
                    <button class="med-btn sm" data-act="dev-trigger-election">👑 Papal Election</button>
                    <button class="med-btn sm" data-act="dev-papal-plus">Papal +25</button>
                    <button class="med-btn sm" data-act="dev-papal-minus">Papal -25</button>
                  </div>
                </div>
              `
              : ''
          }
        </div>
      `
      : `
        <div style="padding:16px;text-align:center;color:var(--ink-muted);">
          Start or load a campaign to use Turn Travel, Faction Switching, Map Reveal, and Treasury cheats. You can still browse the <strong>All Cards</strong> catalog tab right now!
        </div>
      `;

    const cardsTabHtml = `
      <div style="margin-top:8px;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${filters
              .map(
                (flt) =>
                  `<button class="med-btn sm ${this.devCardFilter === flt.key ? 'active' : ''}" data-dev-card-filter="${flt.key}">${flt.label}</button>`
              )
              .join('')}
          </div>
          <label style="font-size:12px;font-weight:700;display:flex;align-items:center;gap:6px;">
            Faction:
            <select id="dev-faction-filter" class="save-input" style="min-width:140px;padding:3px 8px;font-size:12px;">
              <option value="all" ${this.devFactionFilter === 'all' ? 'selected' : ''}>All (${filteredCards.length})</option>
              <option value="shared" ${this.devFactionFilter === 'shared' ? 'selected' : ''}>Shared Only</option>
              ${FACTIONS.map(
                (fac) =>
                  `<option value="${fac.id}" ${this.devFactionFilter === fac.id ? 'selected' : ''}>${this.esc(fac.name)}</option>`
              ).join('')}
            </select>
          </label>
        </div>
        <div class="deck-grid" style="max-height:420px;overflow-y:auto;">
          ${filteredCards
            .map((card) => {
              const rarityClass =
                card.rarity === 'epic'
                  ? 'card-rarity-epic'
                  : card.rarity === 'rare'
                    ? 'card-rarity-rare'
                    : '';
              const factionLabel = card.factions
                ? card.factions.map((fid) => FACTION_MAP[fid]?.name ?? fid).join(', ')
                : 'Shared';
              return `
                <div class="parchment-panel deck-card ${rarityClass}">
                  <div style="display:flex;flex-direction:column;gap:4px;flex:1;">
                    ${this.renderCardBody(card, {
                      factionId: card.factions?.[0] ?? state?.playerFactionId ?? null,
                      showEra: true,
                      factionLabel,
                    })}
                  </div>
                  ${
                    state
                      ? `<div style="display:flex;gap:4px;margin-top:4px;">
                          <button class="med-btn sm emerald" style="flex:1;font-size:11px;padding:2px 6px;min-height:26px;" data-dev-add-hand="${card.id}">+ Hand</button>
                          <button class="med-btn sm" style="flex:1;font-size:11px;padding:2px 6px;min-height:26px;" data-dev-add-deck="${card.id}">+ Deck</button>
                        </div>`
                      : ''
                  }
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    return `
      <div class="modal-backdrop interactive">
        <div class="parchment-panel modal-box" style="width:min(820px,96vw);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <h2>🛠 Developer Mode</h2>
            <div style="display:flex;gap:6px;align-items:center;">
              <button class="med-btn sm ${this.devTab === 'tools' ? 'active' : ''}" data-dev-tab="tools">Campaign Tools</button>
              <button class="med-btn sm ${this.devTab === 'cards' ? 'active' : ''}" data-dev-tab="cards">All Cards (${CARDS.length})</button>
              <button class="med-btn sm" data-act="close-modal">Close</button>
            </div>
          </div>
          ${this.devTab === 'tools' ? toolsTabHtml : cardsTabHtml}
        </div>
      </div>
    `;
  }

  private renderExitModal(): string {
    return `
      <div class="modal-backdrop interactive">
        <div class="parchment-panel modal-box" style="width:min(400px,90vw);text-align:center;">
          <h2>Farewell, Your Majesty</h2>
          <p>Your chronicle rests safely in the royal archives. You may close this tab or return to the throne room.</p>
          <button class="med-btn primary" data-act="close-modal">Return to Title</button>
        </div>
      </div>
    `;
  }

  private renderInstallModal(): string {
    const pwa = getPWAInstallState();
    let steps: string[];
    let note = 'Installing lets Crowns &amp; Cards launch in its own window and play completely offline.';

    if (pwa.platform === 'ios') {
      steps = [
        'Open this page in <strong>Safari</strong> on your iPhone or iPad.',
        'Tap the <strong>Share</strong> button in the browser toolbar.',
        'Choose <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.',
      ];
      note = 'Crowns &amp; Cards will launch full screen from your Home Screen, just like an app from the App Store.';
    } else if (pwa.platform === 'android') {
      if (pwa.browser === 'firefox') {
        steps = [
          'Open the browser menu (<strong>⋮</strong>).',
          'Tap <strong>Install</strong> (or <strong>Add to Home screen</strong>).',
          'Confirm to add Crowns &amp; Cards to your home screen.',
        ];
      } else if (pwa.browser === 'samsung') {
        steps = [
          'Tap the <strong>☰</strong> menu at the bottom of Samsung Internet.',
          'Choose <strong>Add page to</strong> → <strong>Home screen</strong>.',
          'Tap <strong>Add</strong> to install Crowns &amp; Cards.',
        ];
      } else {
        steps = [
          'Open the browser menu (<strong>⋮</strong>).',
          'Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>).',
          'Confirm to install Crowns &amp; Cards on your device.',
        ];
      }
      note = 'Once installed, the game opens full screen and every map, card, and soundtrack works offline.';
    } else {
      if (pwa.browser === 'firefox') {
        steps = [
          'Firefox does not offer app installation — open this page in <strong>Chrome</strong> or <strong>Edge</strong> for the full app experience.',
          'In Chrome or Edge, click the <strong>install icon</strong> in the address bar (a monitor with a down arrow).',
          'Or open the browser menu and choose <strong>Install Crowns &amp; Cards</strong>.',
        ];
      } else if (pwa.browser === 'safari') {
        steps = [
          'In Safari, open the <strong>File</strong> menu and choose <strong>Add to Dock…</strong> (macOS Sonoma or later).',
          'Click <strong>Add</strong> to install Crowns &amp; Cards.',
          'Or open this page in <strong>Chrome</strong> / <strong>Edge</strong> and use the install icon in the address bar.',
        ];
      } else {
        steps = [
          'Look for the <strong>install icon</strong> in the address bar (a monitor with a down arrow).',
          'Or open the browser menu (<strong>⋮</strong> / <strong>…</strong>) and choose <strong>Install Crowns &amp; Cards</strong> or <strong>Apps → Install this site as an app</strong>.',
          'Click <strong>Install</strong> to add the game to your device.',
        ];
      }
    }

    return `
      <div class="modal-backdrop interactive" role="dialog" aria-modal="true" aria-label="Install Crowns and Cards">
        <div class="parchment-panel modal-box install-modal-box">
          <div class="install-head">
            <img src="assets/icons/icon-192.png" alt="" />
            <h2>Install Crowns &amp; Cards</h2>
          </div>
          <p class="install-lead">Keep the realm one tap away — install the game on this device:</p>
          <ol class="install-steps">${steps.map((step) => `<li>${step}</li>`).join('')}</ol>
          <p class="install-note">${note}</p>
          <div class="install-actions">
            <button class="med-btn primary" data-act="close-modal">Got It</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderConfirmMainMenuModal(state: CampaignState | null): string {
    const isTut = Boolean(state?.isTutorial);
    return `
      <div class="modal-backdrop interactive" role="dialog" aria-modal="true" aria-label="Return to Main Menu">
        <div class="parchment-panel modal-box" style="width:min(420px,92vw);text-align:center;">
          <h2>Return to Main Menu?</h2>
          <p style="font-size:14px;margin:8px 0 16px 0;">
            ${
              isTut
                ? 'Leave the tutorial and return to the main menu?'
                : 'Return to Main Menu? Unsaved progress will be lost.'
            }
          </p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button class="med-btn primary" data-act="return-title">Return to Main Menu</button>
            ${
              !isTut
                ? '<button class="med-btn emerald" data-act="open-save-menu">Save First</button>'
                : ''
            }
            <button class="med-btn" data-act="close-modal">Cancel</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderMoveChoiceModal(state: CampaignState): string {
    const p = this.pendingMovePrompt!;
    const targetDef = REGION_MAP[p.toId];
    const targetState = state.regions[p.toId];
    const isOwned = targetState.ownerId === state.playerFactionId;
    const ownerName = targetState.ownerId ? FACTION_MAP[targetState.ownerId].name : 'Independent';
    const isShip = Boolean(p.shipUid);
    const title = isShip ? `Disembark into ${targetDef.name}` : `March into ${targetDef.name}`;
    const bodyText = isShip
      ? isOwned
        ? `Unload ${p.unitCount} unit(s) from your ship in <strong>${this.esc(p.seaZoneName ?? 'the sea')}</strong> into your territory of <strong>${targetDef.name}</strong>?`
        : `${targetDef.name} is held by <strong>${ownerName}</strong>. Choose whether to unload ${p.unitCount} unit(s) from your ship in <strong>${this.esc(p.seaZoneName ?? 'the sea')}</strong> peacefully, attack the region, or cancel.`
      : `${targetDef.name} is held by <strong>${ownerName}</strong>. Choose whether to march peacefully into the territory or launch an assault with ${p.unitCount} unit(s).`;

    const terrainIcon =
      targetDef.terrain === 'hilly'
        ? '⛰️'
        : targetDef.terrain === 'forest'
          ? '🌲'
          : targetDef.terrain === 'marshy'
            ? '💧'
            : '🌿';
    const terrainLabel = REGION_TERRAIN_LABELS[targetDef.terrain];
    const terrainDesc = REGION_TERRAIN_DESCRIPTIONS[targetDef.terrain];

    return `
      <div class="modal-backdrop interactive">
        <div class="parchment-panel modal-box" style="width:min(460px,92vw);text-align:center;">
          <h2>${title}</h2>
          <p style="font-size:14px;">
            ${bodyText}
          </p>
          <div style="font-size:12.5px;color:var(--ink-muted);margin-bottom:12px;">
            Battlefield Terrain: <strong style="color:var(--ink);">${terrainIcon} ${terrainLabel}</strong> (${terrainDesc})
          </div>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button class="med-btn emerald" data-move-choice="move">Move Peacefully</button>
            ${!isOwned ? '<button class="med-btn primary" data-move-choice="attack">Attack Region!</button>' : ''}
            <button class="med-btn" data-act="cancel-move-choice">Cancel</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderEventModal(state: CampaignState): string {
    const ev = state.pendingEvent!;
    const toneColor =
      ev.tone === 'good'
        ? '#166534'
        : ev.tone === 'neutral'
          ? '#475569'
          : ev.tone === 'bad'
            ? '#b45309'
            : '#991b1b';

    if (ev.isHistorical) {
      const year = ev.historicalYear ?? state.year;
      const eraLabel =
        ev.historicalEra === 'early'
          ? 'Early Era'
          : ev.historicalEra === 'mid'
            ? 'Mid Era'
            : 'Late Era';
      const effectsHtml =
        ev.effectsSummary && ev.effectsSummary.length > 0
          ? `
          <div class="hist-effects-box">
            <div class="hist-effects-heading">Gameplay Effects</div>
            <ul class="hist-effects-list">
              ${ev.effectsSummary.map((line) => `<li>${this.esc(line)}</li>`).join('')}
            </ul>
          </div>
        `
          : '';
      return `
        <div class="modal-backdrop interactive">
          <div class="parchment-panel modal-box historical-event-modal tone-${ev.tone}">
            <div class="hist-banner-row">
              <span class="hist-badge">📜 Historical Event</span>
              <span class="hist-year-pill">${year} CE • ${eraLabel}</span>
            </div>
            <h2 class="hist-title" style="color:${toneColor};">${this.esc(ev.title)}</h2>
            <p class="hist-desc">${this.esc(ev.description)}</p>
            ${effectsHtml}
            <button class="med-btn primary" data-act="close-event">Continue Campaign</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="modal-backdrop interactive">
        <div class="parchment-panel modal-box" style="width:min(440px,92vw);text-align:center;border-color:${toneColor};">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.2px;color:${toneColor};">
            End-of-Turn Chronicle • Year ${state.year} CE
          </div>
          <h2 style="color:${toneColor};border-color:${toneColor};">${this.esc(ev.title)}</h2>
          <p style="font-size:14.5px;margin:10px 0 16px 0;">${this.esc(ev.description)}</p>
          <button class="med-btn primary" data-act="close-event">Continue Campaign</button>
        </div>
      </div>
    `;
  }

  private renderEraTransitionModal(state: CampaignState): string {
    const info = state.pendingEraTransition!;
    const pid = state.playerFactionId;
    const fDef = FACTION_MAP[pid];
    const isMid = info.toEra === 'mid';

    const eraKicker = isMid
      ? 'A New Historical Era Dawns • Mid Era'
      : 'A New Historical Era Dawns • Late Era';
    const eraTitle = isMid
      ? `The High Middle Ages — ${info.year} CE`
      : `The Late Middle Ages — ${info.year} CE`;
    const flavorText = isMid
      ? 'Across Christendom and the Mediterranean, stone fortresses rise higher and feudal levies give way to disciplined professional armies. Heavy mail, crossbow corps, and chivalric knightly orders reshape the art of war as trade guilds and royal crowns consolidate their power.'
      : 'Forged steel plate armor, disciplined pike formations, and the thunder of early black-powder artillery herald a decisive transformation on the battlefield. Rising monarchies command vast standing hosts as the medieval world enters its final, most lethal century.';
    const retiredEraLabel =
      info.fromEra === 'early'
        ? 'Early Era'
        : info.fromEra === 'mid'
          ? 'Mid Era'
          : 'previous era';

    const starterCards = getStarterMilitaryRosterForEra(info.toEra, pid);
    const shopCards = getShopOnlyMilitaryRosterForEra(info.toEra, pid);

    const renderUnitPill = (card: CardDef, isShopUnlock: boolean): string => {
      const isFactionSpecific = Boolean(card.factions && card.factions.includes(pid));
      const iconHtml = card.unitStats
        ? `<img class="unit-thumb" src="${getUnitIconPath(card.unitStats.symbol, pid)}" alt="${this.esc(card.name)}" />`
        : '';
      const rarityClass =
        card.rarity === 'epic'
          ? 'card-rarity-epic'
          : card.rarity === 'rare'
            ? 'card-rarity-rare'
            : '';
      const statStr = card.unitStats
        ? `Atk ${card.unitStats.atkMin}-${card.unitStats.atkMax} • Def ${card.unitStats.def} • HP ${card.unitStats.maxHp}`
        : '';
      const originLabel = isFactionSpecific ? fDef.name : 'Generic';
      const gemCost = getGemCostForRarity(card.rarity);

      return `
        <div class="era-unit-pill ${isShopUnlock ? 'shop-unlock' : ''} ${rarityClass}">
          ${iconHtml}
          <div class="era-unit-info">
            <div class="era-unit-name-row">
              <span class="era-unit-name">${this.esc(card.name)}</span>
              ${this.renderRarityBadge(card.rarity)}
            </div>
            <div class="era-unit-meta">
              <span class="era-origin-tag ${isFactionSpecific ? 'faction' : ''}">${this.esc(originLabel)}</span>
              ${isShopUnlock ? `<span class="era-gem-tag">💎 ${gemCost}</span>` : ''}
            </div>
            ${statStr ? `<div style="font-size:10.5px;color:var(--ink-muted);font-weight:700;">${statStr}</div>` : ''}
          </div>
        </div>
      `;
    };

    return `
      <div class="modal-backdrop era-modal-backdrop interactive" role="dialog" aria-modal="true" aria-label="${this.esc(eraTitle)}">
        <div class="parchment-panel era-transition-box">
          <div class="era-banner-header">
            <div class="era-crest-wrap">
              <img src="${fDef.flagPath}" alt="${this.esc(fDef.name)} Banner" />
            </div>
            <div class="era-header-text">
              <div class="era-kicker">${eraKicker}</div>
              <h2 class="era-title">${this.esc(eraTitle)}</h2>
              <div class="era-submeta">${this.esc(fDef.name)} • Turn ${state.turn} • Military Roster Advancement</div>
            </div>
          </div>

          <div class="era-body">
            <p class="era-flavor">${this.esc(flavorText)}</p>

            <div class="era-retired-notice">
              <span style="font-size:18px;flex-shrink:0;" aria-hidden="true">📜</span>
              <div>
                <strong>Previous Era Units Retired:</strong> All ${this.esc(retiredEraLabel)} military cards have been retired from your Royal Deck and hand. Your realm now musters ${isMid ? 'Mid Era' : 'Late Era'} forces.
              </div>
            </div>

            <div>
              <div class="era-section-head">
                <h3>⚔ Added to Your Royal Deck</h3>
                <span class="era-section-sub">${starterCards.length} New Military Cards (3 Generic + 3 ${this.esc(fDef.name)})</span>
              </div>
              <div class="era-roster-grid">
                ${starterCards.map((c) => renderUnitPill(c, false)).join('')}
              </div>
            </div>

            <div>
              <div class="era-section-head">
                <h3>💎 Unlocked in the Gem Shop</h3>
                <span class="era-section-sub">${shopCards.length} New Military Cards (1 Generic + 2 ${this.esc(fDef.name)})</span>
              </div>
              <div class="era-roster-grid">
                ${shopCards.map((c) => renderUnitPill(c, true)).join('')}
              </div>
            </div>
          </div>

          <div class="era-footer">
            <button class="med-btn primary" data-act="close-era-transition">Continue Campaign</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderBattleHUD(battle: TacticalBattleEngine): string {
    const atkDef = FACTION_MAP[battle.setup.attackerFactionId];
    const defDef = battle.setup.defenderFactionId
      ? FACTION_MAP[battle.setup.defenderFactionId]
      : null;
    const regName = REGION_MAP[battle.setup.regionId]?.name ?? 'Battlefield';

    const atkAlive = battle.units.filter((u) => u.side === 'attacker' && !u.dead && !u.routing && !u.escaped).length;
    const defAlive = battle.units.filter((u) => u.side === 'defender' && !u.dead && !u.routing && !u.escaped).length;
    const selInfo = battle.getSelectedControlInfo();
    const roleTag = battle.playerSide === 'attacker' ? 'Attacking' : 'Defending';

    const stanceControlsHtml =
      selInfo.count > 0
        ? `
          <div class="battle-stance-bar">
            <button class="med-btn sm ${selInfo.commonStance === 'normal' ? 'active' : ''}" data-battle-stance="normal" title="Default Attack & Defense">Normal</button>
            <button class="med-btn sm stance-guard ${selInfo.commonStance === 'guard' ? 'active' : ''}" data-battle-stance="guard" title="-25% Attack, +25% Defense">🛡 Guard (-25% Atk / +25% Def)</button>
            <button class="med-btn sm stance-charge ${selInfo.commonStance === 'charge' ? 'active' : ''}" data-battle-stance="charge" title="+25% Attack, -25% Defense">⚔ Charge (+25% Atk / -25% Def)</button>
            ${
              selInfo.hasGeneral
                ? `<button class="med-btn sm rally-btn" data-act="battle-rally" ${selInfo.rallyReady ? '' : 'disabled'} title="Boosts morale of all friendly units within General's aura radius">
                    🎺 Rally${battle.phase !== 'fighting' ? ' (Battle)' : selInfo.rallyCooldownLeft > 0 ? ` (${selInfo.rallyCooldownLeft}s)` : ''}
                  </button>`
                : ''
            }
          </div>
        `
        : `<div style="font-size:12px;color:#d6c59d;">Green Bar: Your HP • Red Bar: Enemy HP • Blue Bar: Morale • ${battle.terrain.length > 0 ? 'Hover terrain for effects' : 'Open Flatland — clear grass & plains'}</div>`;

    return `
      <div class="battle-top interactive">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <img src="${atkDef.flagPath}" style="width:32px;height:24px;object-fit:contain;" />
          <strong>${atkDef.name}: ${atkAlive}/${battle.setup.attackerUnits.length}</strong>
          <span style="color:var(--gold);">VS</span>
          ${defDef ? `<img src="${defDef.flagPath}" style="width:32px;height:24px;object-fit:contain;" />` : ''}
          <strong>${defDef ? defDef.name : 'Independent'}: ${defAlive}/${battle.setup.defenderUnits.length}</strong>
          <span style="color:#d6c59d;font-size:13px;">• Battle of ${regName} (${this.esc(battle.biomeLabel)} • ${roleTag})${battle.setup.hasCastle ? ' • Castle Siege' : ''}</span>
        </div>

        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          ${
            battle.phase === 'deploy'
              ? `<button class="med-btn emerald ${this.tutorialStep === 'battle_deploy' ? 'tut-pulse' : ''}" data-act="battle-start">Start Battle ⚔</button>
                 <button class="med-btn" data-act="battle-autoresolve">Auto-Resolve</button>`
              : `<button class="med-btn sm" data-act="battle-pause">${battle.paused ? '▶ Resume' : '⏸ Pause'}</button>
                 <button class="med-btn sm" data-act="battle-speed">${battle.speedMult}x Speed</button>
                 <button class="med-btn sm" data-act="battle-autoresolve">Auto-Resolve</button>`
          }
          <button class="med-btn sm primary" data-act="battle-retreat">Retreat</button>
        </div>
      </div>

      <div class="battle-bottom interactive">
        <div>
          <strong>Selected: ${selInfo.count} unit(s)</strong> •
          ${
            battle.phase === 'deploy'
              ? 'Drag & drop your units inside the Deployment Zone, then press Start Battle or Auto-Resolve.'
              : 'Click/Drag to Select • Click ground to Move • Right-click (or click) enemy/wall to Attack • Hover terrain/units'
          }
        </div>
        ${stanceControlsHtml}
      </div>
    `;
  }

  private renderFactionGuideModal(): string {
    const fDef = FACTION_MAP[this.guideFactionId] ?? FACTIONS[0];
    const slides = FACTION_GUIDES[fDef.id] ?? FACTION_GUIDES['england'];
    const total = slides.length;
    const idx = Math.max(0, Math.min(this.guideSlideIndex, total - 1));
    const slide = slides[idx];
    const isFirst = idx === 0;
    const isLast = idx === total - 1;
    const vis = slide.visual;

    const imgCount = vis.tertiaryImage ? 3 : vis.secondaryImage ? 2 : 1;
    const listTag = slide.numbered ? 'ol' : 'ul';
    const listHtml = slide.points
      .map((pt) =>
        pt.lead
          ? `<li><strong>${this.esc(pt.lead)}</strong> ${this.esc(pt.text)}</li>`
          : `<li>${this.esc(pt.text)}</li>`
      )
      .join('');

    return `
      <div class="modal-backdrop interactive" role="dialog" aria-modal="true" aria-label="${this.esc(fDef.name)} Starting Guide">
        <div class="parchment-panel modal-box guide-modal-box">
          <div class="guide-header">
            <div class="guide-faction-id">
              <img class="guide-faction-flag" src="${fDef.flagPath}" alt="${this.esc(fDef.name)} Flag" />
              <div>
                <div class="guide-kicker">Campaign Starting Guide</div>
                <h2 class="guide-faction-name">${this.esc(fDef.name)}</h2>
              </div>
            </div>
            <div class="guide-counter-pill">Slide ${idx + 1} of ${total}</div>
          </div>

          <div class="guide-body">
            <div class="guide-visual-card tone-${vis.tone}">
              <span class="guide-visual-badge tone-${vis.tone}">${this.esc(vis.badge)}</span>
              <div class="guide-artwork-stage count-${imgCount}">
                <img class="guide-art-primary" src="${vis.primaryImage}" alt="${this.esc(vis.primaryAlt)}" />
                ${
                  vis.secondaryImage
                    ? `<img class="guide-art-secondary" src="${vis.secondaryImage}" alt="${this.esc(vis.secondaryAlt ?? '')}" />`
                    : ''
                }
                ${
                  vis.tertiaryImage
                    ? `<img class="guide-art-tertiary" src="${vis.tertiaryImage}" alt="${this.esc(vis.tertiaryAlt ?? '')}" />`
                    : ''
                }
              </div>
              <div class="guide-visual-caption">${this.esc(vis.caption)}</div>
            </div>

            <div class="guide-content-col">
              <h3 class="guide-slide-title">${this.esc(slide.title)}</h3>
              <${listTag} class="guide-points ${slide.numbered ? 'numbered' : 'bulleted'}">
                ${listHtml}
              </${listTag}>
            </div>
          </div>

          <div class="guide-footer">
            <button class="med-btn sm" data-act="guide-skip">Skip</button>
            <div class="guide-step-pills" aria-label="Slide navigation">
              ${slides
                .map(
                  (_s, i) =>
                    `<button class="guide-step-pill ${i === idx ? 'active' : ''}" data-guide-step="${i}" title="Go to Slide ${i + 1}">${i + 1}</button>`
                )
                .join('')}
            </div>
            <div class="guide-nav-btns">
              <button class="med-btn" data-act="guide-prev" ${isFirst ? 'disabled' : ''}>◀ Previous</button>
              <button class="med-btn ${isLast ? 'emerald' : 'primary'}" data-act="${isLast ? 'guide-finish' : 'guide-next'}">
                ${isLast ? 'Begin Campaign ▶' : 'Next ▶'}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderTutorialBanner(screen: ScreenMode): string {
    if (!this.tutorialStep) return '';
    const step = TUTORIAL_STEPS[this.tutorialStep];
    if (!step) return '';
    const posClass = screen === 'battle' ? 'tut-banner-battle' : 'tut-banner-campaign';
    const rarityLegendHtml =
      this.tutorialStep === 'play_card'
        ? `
          <div class="tut-rarity-legend">
            <span class="tut-rarity-item">${this.renderRarityBadge('common')} <span>Common</span></span>
            <span class="tut-rarity-item">${this.renderRarityBadge('rare')} <span style="color:#1d4ed8;">Rare</span></span>
            <span class="tut-rarity-item">${this.renderRarityBadge('epic')} <span style="color:#7e22ce;">Epic</span></span>
          </div>
        `
        : '';
    return `
      <div class="parchment-panel tut-banner ${posClass} interactive">
        <div class="tut-banner-head">
          <span class="tut-step-badge">Tutorial • Step ${step.stepNumber} of ${step.totalSteps}</span>
          <button class="med-btn sm" data-act="exit-tutorial">Exit Tutorial</button>
        </div>
        <h4 class="tut-banner-title">${this.esc(step.title)}</h4>
        <p class="tut-banner-text">${this.esc(step.instruction)}</p>
        ${rarityLegendHtml}
        <div class="tut-banner-hint">Tip: ${this.esc(step.hint)}</div>
      </div>
    `;
  }

  private renderTutorialCompleteModal(): string {
    return `
      <div class="modal-backdrop interactive">
        <div class="parchment-panel modal-box" style="width:min(480px,92vw);text-align:center;">
          <img src="assets/flags/england.png" alt="Royal Banner" style="width:68px;height:50px;object-fit:contain;margin-bottom:6px;" />
          <h2 style="color:#166534;">Tutorial Complete — Ready to Rule!</h2>
          <p style="font-size:14.5px;margin:8px 0 14px 0;">
            You have learned how to inspect regions and buildings, play cards, march armies, command 2D tactical battles, and collect yearly income.
          </p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button class="med-btn primary" data-act="open-faction-select">Choose a Faction</button>
            <button class="med-btn" data-act="exit-tutorial">Main Menu</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderBattleSummaryModal(res: BattleResult, playerFactionId: string | null): string {
    const regName = REGION_MAP[res.regionId]?.name ?? res.regionId;
    const playerWasAttacker = !playerFactionId || res.attackerFactionId === playerFactionId;
    const isWin = playerWasAttacker ? res.winner === 'attacker' : res.winner === 'defender';
    const yourSurvivors = playerWasAttacker ? res.attackerSurvivors.length : res.defenderSurvivors.length;
    const yourCasualties = playerWasAttacker ? res.attackerCasualties : res.defenderCasualties;
    const enemySurvivors = playerWasAttacker ? res.defenderSurvivors.length : res.attackerSurvivors.length;
    const enemyCasualties = playerWasAttacker ? res.defenderCasualties : res.attackerCasualties;

    return `
      <div class="modal-backdrop interactive">
        <div class="parchment-panel modal-box" style="width:min(440px,92vw);text-align:center;">
          <h2 style="color:${isWin ? '#166534' : '#991b1b'};">
            ${isWin ? 'GLORIOUS VICTORY!' : 'DEFEAT ON THE FIELD'}
          </h2>
          <p style="font-size:14.5px;">
            Battle of <strong>${regName}</strong> ${res.castleBreached ? '(Castle Breached!)' : ''}
          </p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0;font-size:13px;background:rgba(92,58,33,0.1);padding:10px;border-radius:5px;">
            <div>
              <strong>Your Forces</strong><br/>
              Survivors: ${yourSurvivors}<br/>
              Casualties: ${yourCasualties}
            </div>
            <div>
              <strong>Enemy Forces</strong><br/>
              Survivors: ${enemySurvivors}<br/>
              Casualties: ${enemyCasualties}
            </div>
          </div>
          <button class="med-btn primary" data-act="dismiss-battle-summary">Return to Europe Map</button>
        </div>
      </div>
    `;
  }

  private renderGameOver(state: CampaignState): string {
    const isWin = state.winnerFactionId === state.playerFactionId;
    const fDef = FACTION_MAP[state.playerFactionId];
    const objChecks = isWin
      ? fDef.objectives
          .map((obj) => {
            const done = evaluateObjective(state, state.playerFactionId, obj).completed;
            return `<div style="display:flex;align-items:center;gap:8px;justify-content:center;font-size:13.5px;margin:4px 0;">
              <span class="obj-check-icon ${done ? 'done' : 'pending'}" style="width:18px;height:18px;font-size:11px;">${done ? '✓' : '○'}</span>
              <span>${this.esc(obj.title)}</span>
            </div>`;
          })
          .join('')
      : '';

    return `
      <div class="modal-backdrop interactive">
        <div class="parchment-panel modal-box" style="width:min(510px,92vw);text-align:center;border-color:${isWin ? '#d4af37' : '#8b1e1e'};">
          <img src="${fDef.flagPath}" style="width:76px;height:56px;object-fit:contain;margin-bottom:8px;" />
          <h2 style="color:${isWin ? '#166534' : '#991b1b'};font-size:28px;letter-spacing:1.2px;">
            ${isWin ? 'VICTORY ACHIEVED' : 'DYNASTY FALLEN'}
          </h2>
          <p style="font-size:15px;font-weight:700;margin:6px 0;">${this.esc(state.victoryReason ?? '')}</p>
          ${objChecks ? `<div style="margin:10px 0;padding:8px;background:rgba(34,197,94,0.12);border:1px solid #166534;border-radius:6px;">${objChecks}</div>` : ''}
          <p style="font-size:13px;color:var(--ink-muted);">Final Year: ${state.year} CE (${state.turn} Turns)</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:14px;">
            ${
              isWin
                ? `<button class="med-btn emerald" data-act="continue-after-victory">Continue Campaign</button>
                   <button class="med-btn primary" data-act="return-title">End</button>`
                : `<button class="med-btn primary" data-act="open-faction-select">New Campaign</button>
                   <button class="med-btn" data-act="return-title">Main Menu</button>`
            }
          </div>
        </div>
      </div>
    `;
  }

  private bindEvents(
    _screen: ScreenMode,
    state: CampaignState | null,
    settings: SettingsState
  ): void {
    this.root.querySelectorAll('[data-act]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.unlock();
        audio.playClick();
        const act = (el as HTMLElement).dataset.act;
        if (act === 'open-faction-select') {
          this.activeModal = null;
          this.tutorialStep = null;
          this.cb.onReturnToTitle();
          window.dispatchEvent(new CustomEvent('cc:screen', { detail: 'faction_select' }));
        } else if (act === 'start-tutorial') {
          this.activeModal = null;
          this.cb.onStartTutorial();
        } else if (act === 'exit-tutorial') {
          this.activeModal = null;
          this.tutorialStep = null;
          this.cb.onExitTutorial();
        } else if (act === 'guide-prev') {
          this.stepFactionGuide(-1);
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'guide-next') {
          this.stepFactionGuide(1);
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'guide-finish' || act === 'guide-skip') {
          this.activeModal = null;
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'continue-save') {
          this.cb.onContinueCampaign();
        } else if (act === 'open-load-menu') {
          this.saveLoadMode = 'load';
          this.activeModal = 'save_load';
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'open-save-menu') {
          this.saveLoadMode = 'save';
          this.activeModal = 'save_load';
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'create-new-save') {
          const input = document.getElementById('new-save-name') as HTMLInputElement | null;
          this.cb.onSaveToSlot(null, input?.value ?? undefined);
        } else if (act === 'open-deck') {
          this.activeModal = 'deck';
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'open-settings') {
          this.activeModal = 'settings';
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'install-app') {
          const pwa = getPWAInstallState();
          if (pwa.installed) {
            this.showToast('Crowns & Cards is already installed.');
            window.dispatchEvent(new CustomEvent('cc:rerender'));
          } else if (pwa.canInstall) {
            this.cb.onInstallApp();
          } else {
            this.activeModal = 'install';
            window.dispatchEvent(new CustomEvent('cc:rerender'));
          }
        } else if (act === 'open-dev-mode') {
          this.openDevModePrompt();
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'dev-auth-submit') {
          const input = document.getElementById('dev-password-input') as HTMLInputElement | null;
          const val = (input?.value ?? '').trim();
          if (val === 'QWERTZ') {
            this.devUnlocked = true;
            this.devAuthError = null;
            this.activeModal = 'dev_mode';
            this.showToast('Developer Mode unlocked!');
          } else {
            this.devAuthError = 'Incorrect passphrase. Access denied.';
          }
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'dev-jump-turn' && state) {
          const input = document.getElementById('dev-turn-input') as HTMLInputElement | null;
          const target = Number(input?.value ?? state.turn);
          if (Number.isFinite(target)) {
            this.showToast(devTravelToTurn(state, target));
            if (state.pendingEraTransition) {
              this.activeModal = null;
              audio.playFanfare(true);
            }
          }
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'dev-toggle-map' && state) {
          this.showToast(devToggleRevealMap(state));
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'dev-add-resources' && state) {
          this.showToast(devGrantResources(state, { gold: 500, wood: 500, iron: 500, food: 500 }));
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'dev-add-gems' && state) {
          this.showToast(devGrantResources(state, { gems: 20 }));
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'dev-reset-actions' && state) {
          this.showToast(devResetActions(state));
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'dev-siege-test') {
          this.activeModal = null;
          this.cb.onDevLaunchSiegeTest();
        } else if (act === 'dev-trigger-crusade' && state) {
          const ev = launchCrusade(state);
          if (ev) state.pendingEvent = ev;
          this.activeModal = null;
          audio.playHolyWarCue('crusade');
          this.showToast('Crusade called!');
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'dev-trigger-jihad' && state) {
          const ev = launchJihad(state);
          if (ev) state.pendingEvent = ev;
          this.activeModal = null;
          audio.playHolyWarCue('jihad');
          this.showToast('Jihad proclaimed!');
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'dev-trigger-election' && state) {
          startPapalElection(state);
          this.activeModal = null;
          this.showToast('Papal Election convened!');
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'dev-papal-plus' && state) {
          adjustPapalRanking(state, state.playerFactionId, 25, '[DEV] Papal Favor');
          this.showToast('Papal Ranking +25');
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'dev-papal-minus' && state) {
          adjustPapalRanking(state, state.playerFactionId, -25, '[DEV] Papal Displeasure');
          this.showToast('Papal Ranking -25');
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'open-exit') {
          this.activeModal = 'exit';
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'confirm-main-menu') {
          this.activeModal = 'confirm_main_menu';
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'open-diplomacy') {
          this.diploTab = 'realms';
          this.activeModal = 'diplomacy';
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'open-papal-tab') {
          this.diploTab = 'papal';
          this.activeModal = 'diplomacy';
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'papal-send-tithe' && state) {
          const res = completeSendGoldMission(state);
          if (res.ok) audio.playCoins();
          this.showToast(res.message);
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'papal-reconcile' && state) {
          const res = seekPapalReconciliation(state, state.playerFactionId);
          if (res.ok) audio.playCoins();
          this.showToast(res.message);
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'close-papal-election' && state?.religionState) {
          state.religionState.pendingElection = null;
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'open-shop') {
          this.activeModal = 'shop';
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'open-objectives') {
          this.activeModal = 'objectives';
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'close-modal') {
          if (this.activeModal === 'shop') this.lastRolledCard = null;
          this.activeModal = null;
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'return-title') {
          this.activeModal = null;
          this.tutorialStep = null;
          this.cb.onReturnToTitle();
        } else if (act === 'continue-after-victory') {
          this.activeModal = null;
          this.cb.onContinueAfterVictory();
        } else if (act === 'start-campaign') {
          this.cb.onStartNewCampaign(
            this.selectedFactionId,
            this.selectedVictoryMode,
            this.selectedReligionMode
          );
        } else if (act === 'end-turn') {
          this.cb.onEndTurn();
        } else if (act === 'select-all-units') {
          this.cb.onSelectAllUnits();
        } else if (act === 'split-army') {
          this.cb.onSplitArmyHalf();
        } else if (act === 'cancel-move-choice') {
          this.cb.onCancelMoveChoice();
        } else if (act === 'close-event') {
          this.cb.onCloseEvent();
        } else if (act === 'close-era-transition') {
          this.cb.onCloseEraTransition();
        } else if (act === 'gem-roll' && state) {
          const res = spendGemRoll(state);
          if (res.ok && res.card) {
            this.lastRolledCard = { card: res.card, seq: ++this.rollSeq };
            if (res.card.rarity === 'epic') audio.playFanfare(true);
            else audio.playCoins();
          }
          this.showToast(res.message);
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'send-diplo-proposal' && state && this.diploTargetId) {
          this.handleSendDiplomacy(state);
        } else if (act === 'clear-diplo-proposal') {
          this.resetDiplomacyDraft();
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        } else if (act === 'battle-start') {
          this.cb.onBattleStartCombat();
        } else if (act === 'battle-autoresolve') {
          this.cb.onBattleAutoResolve();
        } else if (act === 'battle-pause') {
          this.cb.onBattleTogglePause();
        } else if (act === 'battle-speed') {
          this.cb.onBattleToggleSpeed();
        } else if (act === 'battle-rally') {
          this.cb.onBattleGeneralRally();
        } else if (act === 'battle-retreat') {
          this.cb.onBattleRetreat();
        } else if (act === 'dismiss-battle-summary') {
          this.pendingBattleSummary = null;
          this.cb.onBattleFinishDismiss();
        }
      });
    });

    this.root.querySelectorAll('[data-battle-stance]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        const stance = (el as HTMLElement).dataset.battleStance as UnitStance;
        this.cb.onBattleSetStance(stance);
      });
    });

    this.root.querySelectorAll('[data-guide-step]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        const stepIdx = Number((el as HTMLElement).dataset.guideStep);
        if (Number.isFinite(stepIdx)) {
          this.guideSlideIndex = stepIdx;
          window.dispatchEvent(new CustomEvent('cc:rerender'));
        }
      });
    });

    this.root.querySelectorAll('[data-deck-filter]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        this.deckFilter = (el as HTMLElement).dataset.deckFilter as 'all' | CardCategory;
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });

    this.root.querySelectorAll('[data-load-slot]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        this.cb.onLoadFromSlot((el as HTMLElement).dataset.loadSlot!);
      });
    });

    this.root.querySelectorAll('[data-overwrite-slot]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        const input = document.getElementById('new-save-name') as HTMLInputElement | null;
        this.cb.onSaveToSlot((el as HTMLElement).dataset.overwriteSlot!, input?.value ?? undefined);
      });
    });

    this.root.querySelectorAll('[data-delete-slot]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        this.cb.onDeleteSlot((el as HTMLElement).dataset.deleteSlot!);
      });
    });

    this.root.querySelectorAll('[data-select-faction]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.unlock();
        audio.playClick();
        this.selectedFactionId = (el as HTMLElement).dataset.selectFaction!;
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });

    this.root.querySelectorAll('[data-victory-mode]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        this.selectedVictoryMode = (el as HTMLElement).dataset.victoryMode as VictoryMode;
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });

    this.root.querySelectorAll('[data-religion-mode]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        this.selectedReligionMode = (el as HTMLElement).dataset.religionMode === 'on';
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });

    this.root.querySelectorAll('[data-diplo-tab]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        this.diploTab = (el as HTMLElement).dataset.diploTab as 'realms' | 'papal';
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });

    this.root.querySelectorAll('[data-join-holy-war]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!state) return;
        const [kind, rid] = (el as HTMLElement).dataset.joinHolyWar!.split(':') as ['crusade' | 'jihad', string];
        audio.playHolyWarCue(kind);
        const res = joinHolyWar(state, kind, rid);
        this.showToast(res.message);
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });

    this.root.querySelectorAll('[data-recruit-holy-war]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!state) return;
        audio.playCardSlide();
        const [kind, rid, cid] = (el as HTMLElement).dataset.recruitHolyWar!.split(':') as [
          'crusade' | 'jihad',
          string,
          string,
        ];
        const res = recruitHolyWarUnit(state, kind, rid, cid);
        this.showToast(res.message);
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });

    this.root.querySelectorAll('[data-vote-pope]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!state) return;
        audio.playFanfare(true);
        const candId = (el as HTMLElement).dataset.votePope!;
        const res = castPapalElectionVote(state, candId);
        this.showToast(res.message);
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });

    this.root.querySelectorAll('[data-play-card]').forEach((el) => {
      el.addEventListener('pointerdown', (e) => {
        const pe = e as PointerEvent;
        if (pe.button !== 0) return;
        audio.unlock();
        const idx = Number((el as HTMLElement).dataset.playCard);
        this.cb.onCardPointerDown(idx, pe);
      });
      el.addEventListener('click', () => {
        audio.unlock();
        const idx = Number((el as HTMLElement).dataset.playCard);
        this.cb.onPlayCard(idx);
      });
    });

    this.root.querySelectorAll('[data-dock-tab]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        const tab = (el as HTMLElement).dataset.dockTab as 'armies' | 'buildings';
        this.dockTab = tab;
        if (tab === 'buildings') {
          this.cb.onTutorialBuildingsTab();
        }
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });

    this.root.querySelectorAll('[data-toggle-unit]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        this.cb.onSelectUnitToggle((el as HTMLElement).dataset.toggleUnit!);
      });
    });

    this.root.querySelectorAll('[data-embark-ship]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        this.cb.onEmbarkSelected((el as HTMLElement).dataset.embarkShip!);
      });
    });

    this.root.querySelectorAll('[data-gov-tax]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        const [rid, mode] = (el as HTMLElement).dataset.govTax!.split(':');
        this.cb.onGovernorTaxChange(rid, mode as 'low' | 'normal' | 'high');
      });
    });

    this.root.querySelectorAll('[data-move-choice]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        this.cb.onResolveMoveChoice((el as HTMLElement).dataset.moveChoice as 'move' | 'attack');
      });
    });

    this.root.querySelectorAll('[data-buy-shop]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!state) return;
        const res = buyShopCard(state, Number((el as HTMLElement).dataset.buyShop));
        if (res.ok) audio.playCoins();
        this.showToast(res.message);
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });

    // Diplomacy bindings (multi-select actions + offer/demand sliders)
    this.root.querySelectorAll('[data-diplo-target]').forEach((el) => {
      el.addEventListener('click', () => {
        this.diploTargetId = (el as HTMLElement).dataset.diploTarget!;
        this.diploDemandGold = 0;
        this.diploDemandFood = 0;
        this.diploDemandWood = 0;
        this.diploDemandIron = 0;
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });
    this.root.querySelectorAll('[data-diplo-action]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        const actKey = (el as HTMLElement).dataset.diploAction as DiplomacyAction;
        const idx = this.diploActions.indexOf(actKey);
        if (idx >= 0) {
          this.diploActions.splice(idx, 1);
        } else {
          this.diploActions.push(actKey);
        }
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });
    this.root.querySelectorAll('[data-diplo-slider]').forEach((el) => {
      el.addEventListener('input', () => {
        const key = (el as HTMLElement).dataset.diploSlider;
        const val = Number((el as HTMLInputElement).value);
        if (key === 'offerGold') this.diploOfferGold = val;
        if (key === 'demandGold') this.diploDemandGold = val;
        if (key === 'offerFood') this.diploOfferFood = val;
        if (key === 'demandFood') this.diploDemandFood = val;
        if (key === 'offerWood') this.diploOfferWood = val;
        if (key === 'demandWood') this.diploDemandWood = val;
        if (key === 'offerIron') this.diploOfferIron = val;
        if (key === 'demandIron') this.diploDemandIron = val;
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });
    this.root.querySelector('[data-diplo-recip]')?.addEventListener('change', (e) => {
      this.diploReciprocal = (e.target as HTMLInputElement).checked;
      window.dispatchEvent(new CustomEvent('cc:rerender'));
    });
    this.root.querySelectorAll('[data-diplo-quick]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!state || !this.diploTargetId) return;
        const mode = (el as HTMLElement).dataset.diploQuick;
        if (mode === 'war') {
          setFactionRelation(state, state.playerFactionId, this.diploTargetId, 'war', -80);
          this.showToast(`War declared upon ${FACTION_MAP[this.diploTargetId].name}!`);
        } else {
          setFactionRelation(state, state.playerFactionId, this.diploTargetId, 'neutral', 0);
          this.showToast(`Peace treaty signed with ${FACTION_MAP[this.diploTargetId].name}.`);
        }
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });

    // Settings bindings
    this.root.querySelectorAll('[data-setting]').forEach((el) => {
      el.addEventListener('input', () => {
        const key = (el as HTMLElement).dataset.setting as 'masterVolume' | 'musicVolume' | 'sfxVolume';
        const updated = { ...settings, [key]: Number((el as HTMLInputElement).value) };
        this.cb.onSettingsChanged(updated);
      });
    });
    this.root.querySelectorAll('[data-set-diff]').forEach((el) => {
      el.addEventListener('click', () => {
        const diff = (el as HTMLElement).dataset.setDiff as Difficulty;
        this.cb.onSettingsChanged({ ...settings, difficulty: diff });
      });
    });
    this.root.querySelectorAll('[data-setting-bool]').forEach((el) => {
      el.addEventListener('change', () => {
        const key = (el as HTMLElement).dataset.settingBool as
          | 'showRegionNames'
          | 'autoPauseBattle'
          | 'muted';
        this.cb.onSettingsChanged({ ...settings, [key]: (el as HTMLInputElement).checked });
      });
    });

    // Dev Mode bindings
    const devPwInput = document.getElementById('dev-password-input') as HTMLInputElement | null;
    if (devPwInput) {
      devPwInput.focus();
      devPwInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const btn = this.root.querySelector('[data-act="dev-auth-submit"]') as HTMLElement | null;
          btn?.click();
        }
      });
    }
    this.root.querySelectorAll('[data-dev-tab]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        this.devTab = (el as HTMLElement).dataset.devTab as 'tools' | 'cards';
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });
    this.root.querySelectorAll('[data-dev-quick-turn]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!state) return;
        audio.playClick();
        const t = Number((el as HTMLElement).dataset.devQuickTurn);
        this.showToast(devTravelToTurn(state, t));
        if (state.pendingEraTransition) {
          this.activeModal = null;
          audio.playFanfare(true);
        }
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });
    this.root.querySelectorAll('[data-dev-switch-faction]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!state) return;
        audio.playClick();
        const fid = (el as HTMLElement).dataset.devSwitchFaction!;
        this.showToast(devSwitchFaction(state, fid));
        this.cb.onDevCenterFaction(fid);
      });
    });
    this.root.querySelectorAll('[data-dev-card-filter]').forEach((el) => {
      el.addEventListener('click', () => {
        audio.playClick();
        this.devCardFilter = (el as HTMLElement).dataset.devCardFilter as 'all' | CardCategory;
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });
    const devFactionSel = document.getElementById('dev-faction-filter') as HTMLSelectElement | null;
    if (devFactionSel) {
      devFactionSel.addEventListener('change', () => {
        audio.playClick();
        this.devFactionFilter = devFactionSel.value;
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    }
    this.root.querySelectorAll('[data-dev-add-hand]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!state) return;
        audio.playCardSlide();
        const cid = (el as HTMLElement).dataset.devAddHand!;
        this.showToast(devAddCard(state, cid, true));
        this.queueHandDraw('tail', 1);
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });
    this.root.querySelectorAll('[data-dev-add-deck]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!state) return;
        audio.playCardSlide();
        const cid = (el as HTMLElement).dataset.devAddDeck!;
        this.showToast(devAddCard(state, cid, false));
        window.dispatchEvent(new CustomEvent('cc:rerender'));
      });
    });
  }

  private resetDiplomacyDraft(): void {
    this.diploActions = [];
    this.diploOfferGold = 0;
    this.diploDemandGold = 0;
    this.diploOfferFood = 0;
    this.diploDemandFood = 0;
    this.diploOfferWood = 0;
    this.diploDemandWood = 0;
    this.diploOfferIron = 0;
    this.diploDemandIron = 0;
  }

  private handleSendDiplomacy(state: CampaignState): void {
    const pid = state.playerFactionId;
    const tid = this.diploTargetId!;
    const pf = state.factions[pid];
    const tf = state.factions[tid];
    const evalRes = evaluateDiplomacyProposal(
      state,
      tid,
      this.diploActions,
      this.diploOfferGold,
      this.diploDemandGold,
      this.diploOfferFood,
      this.diploDemandFood,
      this.diploOfferIron,
      this.diploDemandIron,
      this.diploOfferWood,
      this.diploDemandWood,
      this.diploReciprocal
    );
    if (!evalRes.accepted) {
      this.showToast(`${FACTION_MAP[tid].name} rejected your proposal (${evalRes.points}/${evalRes.required} pts).`);
      window.dispatchEvent(new CustomEvent('cc:rerender'));
      return;
    }

    // Transfer offered and demanded resources between player and target faction
    pf.gold = Math.max(0, pf.gold - this.diploOfferGold + this.diploDemandGold);
    tf.gold = Math.max(0, tf.gold + this.diploOfferGold - this.diploDemandGold);
    pf.food = Math.max(0, pf.food - this.diploOfferFood + this.diploDemandFood);
    tf.food = Math.max(0, tf.food + this.diploOfferFood - this.diploDemandFood);
    pf.wood = Math.max(0, pf.wood - this.diploOfferWood + this.diploDemandWood);
    tf.wood = Math.max(0, tf.wood + this.diploOfferWood - this.diploDemandWood);
    pf.iron = Math.max(0, pf.iron - this.diploOfferIron + this.diploDemandIron);
    tf.iron = Math.max(0, tf.iron + this.diploOfferIron - this.diploDemandIron);

    const rel = pf.relations[tid];
    const otherRel = tf.relations[pid];
    const appliedLabels: string[] = [];

    for (const act of Array.from(new Set(this.diploActions))) {
      if (act === 'alliance') {
        setFactionRelation(state, pid, tid, 'ally', 80);
        appliedLabels.push('Alliance');
      } else if (act === 'trade') {
        rel.tradeRights = true;
        otherRel.tradeRights = true;
        appliedLabels.push('Trade Rights');
      } else if (act === 'map_info') {
        rel.mapInfoShared = true;
        otherRel.mapInfoShared = true;
        for (const r of Object.values(state.regions)) {
          if (r.ownerId === tid) pf.discoveredRegions[r.id] = true;
        }
        appliedLabels.push('Map Info');
      } else if (act === 'military_access') {
        rel.militaryAccess = true;
        otherRel.militaryAccess = true;
        appliedLabels.push('Army Access');
      } else if (act === 'vassal') {
        otherRel.vassalOf = pid;
        setFactionRelation(state, pid, tid, 'ally', 90);
        appliedLabels.push('Vassalage');
      } else if (act === 'give_settlement') {
        const targetRegions = Object.values(state.regions).filter(
          (r) => r.ownerId === tid && r.id !== FACTION_MAP[tid].capitalId
        );
        if (targetRegions.length > 0) {
          const ceded = targetRegions[0];
          captureRegion(state, ceded.id, pid, []);
          appliedLabels.push(`Ceded ${REGION_MAP[ceded.id]?.name ?? ceded.id}`);
        }
      } else if (act === 'attack_faction') {
        const rival = FACTION_MAP[pid]?.rivalFactions.find(
          (rid) => rid !== tid && state.factions[rid]?.alive
        );
        if (rival) {
          setFactionRelation(state, tid, rival, 'war', -80);
          appliedLabels.push(`War on ${FACTION_MAP[rival].name}`);
        }
      }
    }

    this.resetDiplomacyDraft();
    audio.playCoins();
    const summary = appliedLabels.length > 0 ? appliedLabels.join(', ') : 'Resource Exchange';
    const msg = `${FACTION_MAP[tid].name} accepted your proposal: ${summary}!`;
    state.log.unshift(msg);
    this.showToast(msg);
    window.dispatchEvent(new CustomEvent('cc:rerender'));
  }

  private esc(s: string): string {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
