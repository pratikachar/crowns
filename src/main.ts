import {
  BattleResult,
  BattleSetup,
  CampaignState,
  SaveSlotMeta,
  ScreenMode,
  SettingsState,
  VictoryMode,
} from './types';
import { ALL_FACTIONS, FACTION_MAP } from './data/factions';
import { REGION_MAP, SEA_ZONE_MAP } from './data/mapData';
import { CARD_MAP, isGlobalInstantCard } from './data/cards';
import {
  applyBattleResult,
  canAfford,
  createNewCampaign,
  createTutorialCampaign,
  createUnitFromCard,
  devTravelToTurn,
  disembarkShipToRegion,
  embarkArmyToShip,
  endPlayerTurn,
  getEffectiveCardCost,
  getPlayerUnitsInRegion,
  moveArmy,
  moveShip,
  playCardFromHand,
} from './engine/campaign';
import { getFactionHistoricalMoraleBonus } from './engine/historicalEvents';
import { StrategicMapRenderer } from './engine/mapRenderer';
import { TacticalBattleEngine } from './engine/battle';
import { UIManager } from './ui/uiManager';
import { platformStorage } from './platform';
import { audio } from './audio';
import { initPWA, promptPWAInstall } from './pwa';
import { preloadGameAssets } from './loader';

const DEFAULT_SETTINGS: SettingsState = {
  masterVolume: 0.8,
  musicVolume: 0.45,
  sfxVolume: 0.75,
  muted: false,
  difficulty: 'medium',
  showRegionNames: true,
  autoPauseBattle: false,
};

const SAVE_INDEX_KEY = 'save_slots_index';
const MAX_SAVE_SLOTS = 8;

class CrownsAndCardsApp {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private uiRoot: HTMLElement;
  private screen: ScreenMode = 'title';
  private settings: SettingsState = { ...DEFAULT_SETTINGS };
  private campaign: CampaignState | null = null;
  private saveSlots: SaveSlotMeta[] = [];
  private battle: TacticalBattleEngine | null = null;
  private mapRenderer: StrategicMapRenderer;
  private ui: UIManager;
  private flagImages: Record<string, HTMLImageElement> = {};
  private shipImages: Record<string, HTMLImageElement> = {};

  private lastFrameTime = performance.now();
  private elapsedTime = 0;
  private paused = false;

  // Map pan/drag state
  private isPanning = false;
  private panMoved = false;
  private panStartX = 0;
  private panStartY = 0;
  private pendingMoveToId: string | null = null;
  private pendingDisembarkShipUid: string | null = null;

  // Card drag-and-drop state
  private cardDrag: {
    handIndex: number;
    cardId: string;
    startX: number;
    startY: number;
    active: boolean;
    ghostEl: HTMLDivElement | null;
    sourceEl: HTMLElement | null;
  } | null = null;
  private suppressNextCardClick = false;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.uiRoot = document.getElementById('ui-root') as HTMLElement;

    for (const f of ALL_FACTIONS) {
      const img = new Image();
      img.src = f.flagPath;
      this.flagImages[f.id] = img;

      const shipImg = new Image();
      shipImg.src = f.shipPath;
      this.shipImages[f.id] = shipImg;
    }

    this.mapRenderer = new StrategicMapRenderer(this.flagImages, this.shipImages);
    this.ui = new UIManager(this.uiRoot, {
      onStartNewCampaign: (fid, mode, religionMode) => this.startCampaign(fid, mode, true, religionMode),
      onInstallApp: () => {
        void this.handleInstallApp();
      },
      onStartTutorial: () => this.startTutorial(),
      onExitTutorial: () => this.exitTutorial(),
      onTutorialBuildingsTab: () => {
        if (this.campaign?.isTutorial && this.ui.tutorialStep === 'inspect_region') {
          this.ui.tutorialStep = 'play_card';
        }
      },
      onContinueCampaign: () => this.loadLatestSave(),
      onSaveToSlot: (slotId, customName) => this.saveCampaignToSlot(slotId, customName),
      onLoadFromSlot: (slotId) => this.loadCampaignFromSlot(slotId),
      onDeleteSlot: (slotId) => this.deleteSaveSlot(slotId),
      onPlayCard: (idx, targetRegionId) => this.handlePlayCard(idx, targetRegionId),
      onCardPointerDown: (idx, ev) => this.handleCardPointerDown(idx, ev),
      onEndTurn: () => this.handleEndTurn(),
      onSelectUnitToggle: (uid) => this.handleToggleUnit(uid),
      onSelectAllUnits: () => this.handleSelectAllUnits(),
      onSplitArmyHalf: () => this.handleSplitArmyHalf(),
      onEmbarkSelected: (shipUid) => this.handleEmbarkSelected(shipUid),
      onGovernorTaxChange: (rid, mode) => this.handleGovernorTax(rid, mode),
      onResolveMoveChoice: (intent) => this.resolvePendingMove(intent),
      onCancelMoveChoice: () => {
        this.pendingMoveToId = null;
        this.pendingDisembarkShipUid = null;
        this.ui.pendingMovePrompt = null;
        this.rerenderUI();
      },
      onCloseEvent: () => {
        if (this.campaign) {
          this.campaign.pendingEvent = null;
          if (this.campaign.isTutorial && this.ui.tutorialStep === 'end_turn') {
            this.ui.tutorialStep = 'complete';
          }
        }
        this.rerenderUI();
      },
      onCloseEraTransition: () => {
        if (this.campaign) {
          this.campaign.pendingEraTransition = null;
        }
        this.rerenderUI();
      },
      onSettingsChanged: (s) => {
        this.settings = s;
        audio.applySettings(s);
        platformStorage.set('settings', s);
        this.rerenderUI();
      },
      onReturnToTitle: () => {
        this.screen = 'title';
        this.campaign = null;
        this.battle = null;
        this.pendingMoveToId = null;
        this.pendingDisembarkShipUid = null;
        this.cancelCardDrag();
        this.ui.cancelCardDrawAnimations(true);
        this.ui.activeModal = null;
        this.ui.tutorialStep = null;
        this.ui.pendingMovePrompt = null;
        this.ui.pendingBattleSummary = null;
        this.ui.toastMessage = null;
        audio.stopMusic();
        this.rerenderUI();
      },
      onContinueAfterVictory: () => {
        if (this.campaign) {
          this.campaign.continuedAfterVictory = true;
          this.campaign.winnerFactionId = null;
          this.campaign.victoryReason = null;
        }
        this.screen = 'playing';
        audio.setMusicMode('campaign');
        this.ui.showToast('Continuing your medieval campaign! Conquer Europe at your leisure.');
        this.rerenderUI();
      },
      onBattleStartCombat: () => {
        this.battle?.startCombat();
        if (this.campaign?.isTutorial && this.ui.tutorialStep === 'battle_deploy') {
          this.ui.tutorialStep = 'battle_combat';
        }
        this.rerenderUI();
      },
      onBattleAutoResolve: () => {
        this.battle?.autoResolve();
        if (this.campaign?.isTutorial && this.ui.tutorialStep === 'battle_deploy') {
          this.ui.tutorialStep = 'battle_combat';
        }
        this.rerenderUI();
      },
      onBattleTogglePause: () => {
        if (this.battle) {
          this.battle.paused = !this.battle.paused;
          this.rerenderUI();
        }
      },
      onBattleToggleSpeed: () => {
        if (this.battle) {
          this.battle.speedMult = this.battle.speedMult === 1 ? 2 : 1;
          this.rerenderUI();
        }
      },
      onBattleSetStance: (stance) => {
        if (this.battle) {
          this.battle.setSelectedStance(stance);
          this.rerenderUI();
        }
      },
      onBattleGeneralRally: () => {
        if (this.battle) {
          this.battle.triggerGeneralRally();
          this.rerenderUI();
        }
      },
      onBattleRetreat: () => {
        this.battle?.retreat();
        this.rerenderUI();
      },
      onBattleFinishDismiss: () => {
        this.battle = null;
        audio.setMusicMode('campaign');
        if (this.campaign?.isTutorial) {
          this.screen = 'playing';
          if (this.ui.tutorialStep === 'battle_combat' || this.ui.tutorialStep === 'battle_deploy') {
            this.ui.tutorialStep = 'end_turn';
          }
        } else if (this.campaign?.winnerFactionId) {
          this.screen = 'gameover';
        } else {
          this.screen = 'playing';
        }
        this.rerenderUI();
      },
      onDevCenterFaction: (factionId) => {
        const capId = FACTION_MAP[factionId]?.capitalId;
        if (capId) this.mapRenderer.centerOnRegion(capId, 1.15);
        this.rerenderUI();
      },
      onDevLaunchSiegeTest: () => {
        window.game?.triggerTestBattle('attacker', undefined, true);
      },
    });

    this.setupListeners();
    this.hydrateStorage();
    this.registerWindowHandle();
    this.resizeCanvas();
    this.rerenderUI();

    requestAnimationFrame((t) => this.loop(t));
  }

  private async hydrateStorage(): Promise<void> {
    const savedSettings = await platformStorage.get<SettingsState>('settings', null);
    if (savedSettings) {
      this.settings = { ...DEFAULT_SETTINGS, ...savedSettings };
      audio.applySettings(this.settings);
    }

    const index = await platformStorage.get<SaveSlotMeta[]>(SAVE_INDEX_KEY, null);
    if (Array.isArray(index)) {
      this.saveSlots = index.filter((s) => s && typeof s.id === 'string');
    }

    // Migrate legacy single-slot 'campaign_save' if present and no slots exist yet
    if (this.saveSlots.length === 0) {
      const legacy = await platformStorage.get<CampaignState>('campaign_save', null);
      if (legacy && legacy.playerFactionId && legacy.regions) {
        const fDef = FACTION_MAP[legacy.playerFactionId];
        const owned = Object.values(legacy.regions).filter((r) => r.ownerId === legacy.playerFactionId).length;
        const meta: SaveSlotMeta = {
          id: 'legacy_autosave',
          name: `${fDef?.name ?? legacy.playerFactionId} — ${legacy.year} CE`,
          factionId: legacy.playerFactionId,
          factionName: fDef?.name ?? legacy.playerFactionId,
          year: legacy.year ?? 1100,
          turn: legacy.turn ?? 1,
          regionCount: owned,
          savedAt: Date.now(),
        };
        await platformStorage.set(`save_slot_${meta.id}`, legacy);
        this.saveSlots = [meta];
        await platformStorage.set(SAVE_INDEX_KEY, this.saveSlots);
      }
    }

    if (this.screen === 'title') this.rerenderUI();

    platformStorage.onAutoSave(() => {
      if (this.campaign && !this.campaign.isTutorial && this.screen === 'playing') {
        const meta = this.buildMetaFromCampaign(this.campaign, 'autosave', 'Auto-Save');
        const nextIndex = [
          meta,
          ...this.saveSlots.filter((s) => s.id !== 'autosave'),
        ].slice(0, MAX_SAVE_SLOTS + 1);
        this.saveSlots = nextIndex;
        return {
          [SAVE_INDEX_KEY]: nextIndex,
          save_slot_autosave: this.campaign,
        };
      }
      return undefined;
    }, 20000);
  }

  private buildMetaFromCampaign(c: CampaignState, id: string, customName?: string): SaveSlotMeta {
    const fDef = FACTION_MAP[c.playerFactionId];
    const owned = Object.values(c.regions).filter((r) => r.ownerId === c.playerFactionId).length;
    const defaultName = `${fDef?.name ?? c.playerFactionId} — ${c.year} CE (Turn ${c.turn})`;
    return {
      id,
      name: customName && customName.trim().length > 0 ? customName.trim().slice(0, 48) : defaultName,
      factionId: c.playerFactionId,
      factionName: fDef?.name ?? c.playerFactionId,
      year: c.year,
      turn: c.turn,
      regionCount: owned,
      savedAt: Date.now(),
    };
  }

  public startCampaign(
    factionId = 'england',
    victoryMode: VictoryMode = 'objectives',
    showGuide = true,
    religionMode = true
  ): void {
    audio.unlock();
    this.campaign = createNewCampaign(factionId, victoryMode, religionMode);
    this.battle = null;
    this.screen = 'playing';
    this.ui.tutorialStep = null;
    this.ui.pendingMovePrompt = null;
    this.ui.pendingBattleSummary = null;
    if (showGuide) {
      this.ui.openFactionGuide(factionId);
    } else {
      this.ui.activeModal = null;
    }
    this.ui.queueHandDraw('all');
    this.mapRenderer.centerOnRegion(FACTION_MAP[factionId]?.capitalId ?? 'wessex', 1.15);
    audio.playHorn();
    this.rerenderUI();
  }

  public startTutorial(): void {
    audio.unlock();
    this.campaign = createTutorialCampaign();
    this.battle = null;
    this.screen = 'playing';
    this.ui.activeModal = null;
    this.ui.dockTab = 'armies';
    this.ui.tutorialStep = 'inspect_region';
    this.ui.pendingMovePrompt = null;
    this.ui.pendingBattleSummary = null;
    this.ui.queueHandDraw('all');
    this.mapRenderer.centerOnRegion('mercia', 2.0);
    audio.playHorn();
    this.rerenderUI();
  }

  public exitTutorial(): void {
    this.campaign = null;
    this.battle = null;
    this.pendingMoveToId = null;
    this.screen = 'title';
    this.ui.cancelCardDrawAnimations(true);
    this.ui.activeModal = null;
    this.ui.tutorialStep = null;
    this.ui.pendingMovePrompt = null;
    this.ui.pendingBattleSummary = null;
    this.ui.toastMessage = null;
    audio.stopMusic();
    this.rerenderUI();
  }

  private async saveCampaignToSlot(slotId: string | null, customName?: string): Promise<void> {
    if (!this.campaign) return;
    if (this.campaign.isTutorial) {
      this.ui.showToast('Tutorial progress cannot be saved. Start a full campaign to save.');
      this.rerenderUI();
      return;
    }
    const id = slotId ?? `slot_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    if (!slotId && this.saveSlots.filter((s) => s.id !== 'autosave').length >= MAX_SAVE_SLOTS) {
      this.ui.showToast(`Maximum ${MAX_SAVE_SLOTS} manual saves reached. Overwrite or delete an existing save.`);
      this.rerenderUI();
      return;
    }
    const meta = this.buildMetaFromCampaign(this.campaign, id, customName);
    await platformStorage.set(`save_slot_${id}`, this.campaign);
    this.saveSlots = [meta, ...this.saveSlots.filter((s) => s.id !== id)];
    await platformStorage.set(SAVE_INDEX_KEY, this.saveSlots);
    audio.playCoins();
    this.ui.showToast(`Saved "${meta.name}"!`);
    this.rerenderUI();
  }

  private async loadCampaignFromSlot(slotId: string): Promise<void> {
    const save = await platformStorage.get<CampaignState>(`save_slot_${slotId}`, null);
    if (!save || !save.playerFactionId || !save.regions) {
      this.ui.showToast('Could not load this saved chronicle.');
      this.rerenderUI();
      return;
    }
    audio.unlock();
    if (save.religionMode === undefined) {
      save.religionMode = false;
      save.religionState = null;
    }
    if (!save.historicalModifiers) save.historicalModifiers = [];
    if (!save.triggeredHistoricalYears) save.triggeredHistoricalYears = [];
    this.campaign = save;
    this.battle = null;
    this.screen = 'playing';
    this.ui.cancelCardDrawAnimations(true);
    this.ui.activeModal = null;
    this.ui.tutorialStep = null;
    this.ui.pendingMovePrompt = null;
    this.ui.pendingBattleSummary = null;
    this.mapRenderer.centerOnRegion(
      save.selectedRegionId ?? FACTION_MAP[save.playerFactionId]?.capitalId ?? 'wessex',
      1.15
    );
    this.ui.showToast('Campaign restored from the Royal Archives.');
    this.rerenderUI();
  }

  private async loadLatestSave(): Promise<void> {
    if (this.saveSlots.length === 0) return;
    const latest = [...this.saveSlots].sort((a, b) => b.savedAt - a.savedAt)[0];
    await this.loadCampaignFromSlot(latest.id);
  }

  private async deleteSaveSlot(slotId: string): Promise<void> {
    await platformStorage.delete(`save_slot_${slotId}`);
    this.saveSlots = this.saveSlots.filter((s) => s.id !== slotId);
    await platformStorage.set(SAVE_INDEX_KEY, this.saveSlots);
    this.ui.showToast('Saved chronicle deleted.');
    this.rerenderUI();
  }

  private handlePlayCard(handIndex: number, targetRegionId?: string): void {
    if (!this.campaign) return;
    if (!targetRegionId && this.suppressNextCardClick) {
      this.suppressNextCardClick = false;
      return;
    }
    this.ui.cancelCardDrawAnimations(false);
    const pf = this.campaign.factions[this.campaign.playerFactionId];
    const cardId = pf?.hand[handIndex];
    const card = cardId ? CARD_MAP[cardId] : null;
    let targetFactionId: string | undefined;
    if (card?.characterRole === 'princess' && targetRegionId) {
      const ownerId = this.campaign.regions[targetRegionId]?.ownerId;
      if (ownerId && ownerId !== this.campaign.playerFactionId) {
        targetFactionId = ownerId;
      }
    }
    const res = playCardFromHand(this.campaign, handIndex, targetRegionId, targetFactionId);
    if (res.ok) {
      audio.playCardSlide();
      if (res.drawnCount && res.drawnCount > 0) {
        this.ui.queueHandDraw('tail', res.drawnCount);
      }
      if (targetRegionId) {
        this.campaign.selectedRegionId = targetRegionId;
        this.campaign.selectedUnitUids = [];
      }
      if (
        this.campaign.isTutorial &&
        this.ui.tutorialStep === 'play_card' &&
        (card?.category === 'development' || card?.category === 'military')
      ) {
        this.ui.tutorialStep = 'move_army';
        this.ui.dockTab = 'armies';
      }
    }
    this.ui.showToast(res.message);
    this.rerenderUI();
  }

  private isGlobalCommandCard(cardId: string): boolean {
    return isGlobalInstantCard(CARD_MAP[cardId]);
  }

  private handleCardPointerDown(handIndex: number, e: PointerEvent): void {
    if (!this.campaign || this.screen !== 'playing') return;
    this.ui.cancelCardDrawAnimations(false);
    const pf = this.campaign.factions[this.campaign.playerFactionId];
    const cardId = pf?.hand[handIndex];
    if (!cardId) return;
    // Global command cards apply immediately on click (no map target needed)
    if (this.isGlobalCommandCard(cardId)) return;

    this.cancelCardDrag();
    this.cardDrag = {
      handIndex,
      cardId,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      ghostEl: null,
      sourceEl: e.currentTarget as HTMLElement | null,
    };
  }

  private evaluateCardDropTarget(
    cardId: string,
    regionId: string | null
  ): { valid: boolean; label: string } {
    if (!this.campaign) return { valid: false, label: 'Drop on region' };
    const card = CARD_MAP[cardId];
    const pf = this.campaign.factions[this.campaign.playerFactionId];
    if (!card || !pf) return { valid: false, label: 'Invalid card' };
    if (pf.playedCardsThisTurn >= 3) return { valid: false, label: 'Card limit reached (3/3)' };
    const effectiveCost = getEffectiveCardCost(this.campaign, pf.id, card);
    if (!canAfford(pf, effectiveCost)) return { valid: false, label: 'Not enough resources' };
    if (!regionId) return { valid: false, label: 'Drag onto a region' };

    const rdef = REGION_MAP[regionId];
    const rs = this.campaign.regions[regionId];
    if (!rdef || !rs) return { valid: false, label: 'Drag onto a region' };

    if (card.characterRole === 'spy') {
      return { valid: true, label: `Infiltrate ${rdef.name}` };
    }
    if (card.characterRole === 'princess') {
      if (rs.ownerId && rs.ownerId !== pf.id && pf.discoveredFactions[rs.ownerId]) {
        return { valid: true, label: `Propose to ${FACTION_MAP[rs.ownerId].name}` };
      }
      return { valid: true, label: 'Propose Royal Marriage' };
    }
    if (card.intriguePayload) {
      const p = card.intriguePayload;
      if (p.target === 'any_region') {
        return { valid: true, label: `Scout ${rdef.name}` };
      }
      if (p.target === 'foreign_region') {
        if (rs.ownerId === pf.id) {
          return { valid: false, label: `${rdef.name} (Target foreign region)` };
        }
        const verb =
          p.kind === 'diplomatic_charm'
            ? 'Charm'
            : p.kind === 'bribe_garrison'
              ? 'Bribe in'
              : p.kind === 'siphon_treasury'
                ? 'Raid'
                : p.kind === 'sabotage_garrison'
                  ? 'Sabotage'
                  : 'Disrupt';
        return { valid: true, label: `${verb} ${rdef.name}` };
      }
      if (p.target === 'owned_region') {
        if (rs.ownerId !== pf.id) {
          return { valid: false, label: `${rdef.name} (Not owned)` };
        }
        return { valid: true, label: `Secure ${rdef.name}` };
      }
    }
    if (rs.ownerId !== pf.id) {
      return { valid: false, label: `${rdef.name} (Not owned)` };
    }
    if (card.buildingType === 'port' && rdef.seaZones.length === 0) {
      return { valid: false, label: `${rdef.name} (Coastal only)` };
    }
    if (card.buildingType === 'castle' && !card.upgradesCardId && rs.buildings.some((b) => b.type === 'castle')) {
      return { valid: false, label: `${rdef.name} (Has Castle)` };
    }
    if (card.upgradesCardId) {
      const hasPrev = rs.buildings.some(
        (b) =>
          b.cardId === card.upgradesCardId ||
          (card.buildingLevel === 2 && b.type === card.buildingType && (b.level ?? 1) === 1)
      );
      if (!hasPrev) {
        return { valid: false, label: `Needs ${CARD_MAP[card.upgradesCardId]?.name ?? 'Lv.1'}` };
      }
    }
    const verb =
      card.category === 'military'
        ? 'Recruit in'
        : card.category === 'development'
          ? card.upgradesCardId
            ? 'Upgrade in'
            : 'Build in'
          : card.category === 'command'
            ? 'Enact in'
            : 'Play on';
    return { valid: true, label: `${verb} ${rdef.name}` };
  }

  private hitTestCanvasRegionFromClient(clientX: number, clientY: number): string | null {
    if (!this.campaign) return null;
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const raw = this.mapRenderer.hitTestRegion(sx, sy, rect.width, rect.height);
    if (
      raw &&
      this.campaign.isTutorial &&
      this.campaign.tutorialRegionIds &&
      !this.campaign.tutorialRegionIds.includes(raw)
    ) {
      return null;
    }
    return raw;
  }

  private updateCardDrag(e: PointerEvent): void {
    if (!this.cardDrag || !this.campaign || this.screen !== 'playing') return;
    const dist = Math.hypot(e.clientX - this.cardDrag.startX, e.clientY - this.cardDrag.startY);
    if (!this.cardDrag.active) {
      if (dist < 8) return;
      this.cardDrag.active = true;
      this.suppressNextCardClick = true;
      this.cardDrag.sourceEl?.classList.add('dragging');
      const card = CARD_MAP[this.cardDrag.cardId];
      const ghost = document.createElement('div');
      ghost.className = 'card-drag-ghost';
      const rarityLetter = card?.rarity === 'epic' ? 'E' : card?.rarity === 'rare' ? 'R' : 'C';
      ghost.innerHTML = `
        <div class="card-header">
          <div class="card-title">${card?.name ?? ''}</div>
          <span class="rarity-circle rarity-${card?.rarity ?? 'common'}">${rarityLetter}</span>
        </div>
        <div class="card-divider"></div>
        <div class="card-cat cat-${card?.category ?? 'military'}">${card?.category ?? ''}</div>
        <div class="drag-drop-badge">Drag onto a region</div>
      `;
      document.body.appendChild(ghost);
      this.cardDrag.ghostEl = ghost;
    }

    if (this.cardDrag.ghostEl) {
      this.cardDrag.ghostEl.style.left = `${e.clientX}px`;
      this.cardDrag.ghostEl.style.top = `${e.clientY}px`;
      const hitRegion = this.hitTestCanvasRegionFromClient(e.clientX, e.clientY);
      this.mapRenderer.hoveredRegionId = hitRegion;
      const evalDrop = this.evaluateCardDropTarget(this.cardDrag.cardId, hitRegion);
      const badge = this.cardDrag.ghostEl.querySelector('.drag-drop-badge') as HTMLElement | null;
      if (badge) {
        badge.textContent = evalDrop.label;
        badge.className = `drag-drop-badge ${hitRegion ? (evalDrop.valid ? 'valid' : 'invalid') : ''}`;
      }
    }
  }

  private finishCardDrag(e: PointerEvent): void {
    if (!this.cardDrag) return;
    const drag = this.cardDrag;
    this.cancelCardDrag();
    if (!drag.active) return;

    // Ignore drop if released back inside the hand tray
    const handTray = document.querySelector('.hand-tray');
    if (handTray) {
      const hr = handTray.getBoundingClientRect();
      if (e.clientX >= hr.left && e.clientX <= hr.right && e.clientY >= hr.top && e.clientY <= hr.bottom) {
        setTimeout(() => {
          this.suppressNextCardClick = false;
        }, 60);
        return;
      }
    }

    const hitRegion = this.hitTestCanvasRegionFromClient(e.clientX, e.clientY);
    setTimeout(() => {
      this.suppressNextCardClick = false;
    }, 60);

    if (hitRegion) {
      this.handlePlayCard(drag.handIndex, hitRegion);
    }
  }

  private cancelCardDrag(): void {
    if (!this.cardDrag) return;
    this.cardDrag.sourceEl?.classList.remove('dragging');
    this.cardDrag.ghostEl?.remove();
    this.cardDrag = null;
  }

  public handleEndTurn(): void {
    if (!this.campaign || this.screen !== 'playing') return;
    audio.playCoins();
    endPlayerTurn(this.campaign, this.settings.difficulty);
    this.ui.queueHandDraw('all');
    if (this.campaign.pendingDefensiveBattle) {
      const defBattle = this.campaign.pendingDefensiveBattle;
      this.campaign.pendingDefensiveBattle = null;
      this.launchBattle(defBattle);
      return;
    }
    if (this.campaign.pendingEraTransition) {
      audio.playFanfare(true);
    } else if (this.campaign.pendingEvent?.id === 'crusade_called') {
      audio.playHolyWarCue('crusade');
    } else if (this.campaign.pendingEvent?.id === 'jihad_called') {
      audio.playHolyWarCue('jihad');
    } else if (this.campaign.pendingEvent?.isHistorical) {
      const rs = this.campaign.religionState;
      if (rs?.activeCrusade && rs.activeCrusade.calledTurn === this.campaign.turn) {
        audio.playHolyWarCue('crusade');
      } else if (rs?.activeJihad && rs.activeJihad.calledTurn === this.campaign.turn) {
        audio.playHolyWarCue('jihad');
      } else {
        audio.playHorn();
      }
    }
    if (this.campaign.winnerFactionId) {
      this.screen = 'gameover';
    }
    this.rerenderUI();
  }

  private handleToggleUnit(uid: string): void {
    if (!this.campaign) return;
    const idx = this.campaign.selectedUnitUids.indexOf(uid);
    if (idx >= 0) this.campaign.selectedUnitUids.splice(idx, 1);
    else this.campaign.selectedUnitUids.push(uid);
    this.rerenderUI();
  }

  private handleSelectAllUnits(): void {
    if (!this.campaign || !this.campaign.selectedRegionId) return;
    const units = getPlayerUnitsInRegion(this.campaign, this.campaign.selectedRegionId).filter(
      (u) => !u.hasFought
    );
    this.campaign.selectedUnitUids = units.map((u) => u.uid);
    this.rerenderUI();
  }

  private handleSplitArmyHalf(): void {
    if (!this.campaign || !this.campaign.selectedRegionId) return;
    const units = getPlayerUnitsInRegion(this.campaign, this.campaign.selectedRegionId).filter(
      (u) => !u.hasFought
    );
    const half = Math.max(1, Math.floor(units.length / 2));
    this.campaign.selectedUnitUids = units.slice(0, half).map((u) => u.uid);
    this.ui.showToast(`Selected ${half} unit(s) to split from the army.`);
    this.rerenderUI();
  }

  private handleEmbarkSelected(shipUid: string): void {
    if (!this.campaign || !this.campaign.selectedRegionId) return;
    const res = embarkArmyToShip(
      this.campaign,
      this.campaign.selectedRegionId,
      this.campaign.selectedUnitUids,
      shipUid
    );
    this.campaign.selectedUnitUids = [];
    this.ui.showToast(res.message);
    this.rerenderUI();
  }

  private handleGovernorTax(regionId: string, mode: 'low' | 'normal' | 'high'): void {
    if (!this.campaign) return;
    const rs = this.campaign.regions[regionId];
    const gov = rs?.characters.find((c) => c.role === 'governor');
    if (gov) {
      gov.taxMode = mode;
      if (mode === 'high') rs.publicOrder = Math.max(0, rs.publicOrder - 10);
      this.ui.showToast(`Governor tax rate set to ${mode.toUpperCase()}.`);
      this.rerenderUI();
    }
  }

  private resolvePendingMove(intent: 'move' | 'attack'): void {
    if (!this.campaign || !this.pendingMoveToId) return;

    if (this.pendingDisembarkShipUid) {
      const shipUid = this.pendingDisembarkShipUid;
      const targetId = this.pendingMoveToId;
      const res = disembarkShipToRegion(this.campaign, shipUid, targetId, intent);
      this.pendingDisembarkShipUid = null;
      this.pendingMoveToId = null;
      this.ui.pendingMovePrompt = null;
      this.campaign.selectedShipUid = null;
      this.ui.showToast(res.message);
      if (res.battleSetup) {
        this.launchBattle(res.battleSetup);
      } else {
        if (this.campaign.winnerFactionId) this.screen = 'gameover';
        this.rerenderUI();
      }
      return;
    }

    if (!this.campaign.selectedRegionId) return;
    const res = moveArmy(
      this.campaign,
      this.campaign.selectedRegionId,
      this.pendingMoveToId,
      this.campaign.selectedUnitUids,
      intent
    );
    this.pendingMoveToId = null;
    this.ui.pendingMovePrompt = null;
    this.campaign.selectedUnitUids = [];
    this.ui.showToast(res.message);
    if (res.battleSetup) {
      this.launchBattle(res.battleSetup);
    } else {
      if (this.campaign.isTutorial && this.ui.tutorialStep === 'move_army' && res.ok) {
        this.ui.tutorialStep = 'launch_battle';
      }
      if (this.campaign.winnerFactionId) this.screen = 'gameover';
      this.rerenderUI();
    }
  }

  public launchBattle(setup: BattleSetup): void {
    this.screen = 'battle';
    this.ui.activeModal = null;
    this.ui.toastMessage = null;
    audio.setMusicMode('battle');
    if (
      this.campaign?.isTutorial &&
      (this.ui.tutorialStep === 'launch_battle' ||
        this.ui.tutorialStep === 'move_army' ||
        this.ui.tutorialStep === 'play_card' ||
        this.ui.tutorialStep === 'inspect_region')
    ) {
      this.ui.tutorialStep = 'battle_deploy';
    }
    const enrichedSetup: BattleSetup = this.campaign
      ? {
          ...setup,
          attackerMoraleBonus: getFactionHistoricalMoraleBonus(this.campaign, setup.attackerFactionId),
          defenderMoraleBonus: getFactionHistoricalMoraleBonus(this.campaign, setup.defenderFactionId),
        }
      : setup;
    this.battle = new TacticalBattleEngine(enrichedSetup, this.settings.autoPauseBattle, (res: BattleResult) => {
      if (this.campaign) {
        applyBattleResult(this.campaign, res);
      }
      this.ui.pendingBattleSummary = res;
      this.rerenderUI();
    });
    audio.playHorn();
    this.rerenderUI();
  }

  private async handleInstallApp(): Promise<void> {
    const outcome = await promptPWAInstall();
    if (outcome === 'accepted') {
      this.ui.activeModal = null;
      this.ui.showToast('Crowns & Cards installed! Launch it from your home screen or app menu.');
    } else if (outcome === 'dismissed') {
      this.ui.showToast('Installation cancelled. You can install any time from the main menu.');
    } else {
      this.ui.activeModal = 'install';
    }
    this.rerenderUI();
  }

  private setupListeners(): void {
    window.addEventListener('resize', () => this.resizeCanvas());
    window.addEventListener('cc:rerender', () => this.rerenderUI());
    window.addEventListener('crowns:install-changed', () => {
      if (this.screen === 'title') this.rerenderUI();
    });
    window.addEventListener('cc:screen', (e) => {
      const next = (e as CustomEvent).detail as ScreenMode;
      this.screen = next;
      if (next !== 'battle') audio.setMusicMode('campaign');
      this.rerenderUI();
    });

    window.addEventListener('keydown', (e) => {
      // Dev Mode shortcut: F9 or Ctrl+Shift+D
      if (e.code === 'F9' || (e.ctrlKey && e.shiftKey && e.code === 'KeyD')) {
        e.preventDefault();
        this.ui.openDevModePrompt();
        this.rerenderUI();
        return;
      }

      // Don't hijack Space/Escape while typing in save name / dev password input
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.code === 'Escape' && this.ui.activeModal) {
          this.ui.activeModal = null;
          this.rerenderUI();
        }
        return;
      }

      if (this.ui.activeModal === 'faction_guide') {
        if (e.code === 'ArrowRight') {
          e.preventDefault();
          this.ui.stepFactionGuide(1);
          this.rerenderUI();
          return;
        } else if (e.code === 'ArrowLeft') {
          e.preventDefault();
          this.ui.stepFactionGuide(-1);
          this.rerenderUI();
          return;
        }
      }

      if (e.code === 'Space' && this.screen === 'battle' && this.battle) {
        e.preventDefault();
        if (this.battle.phase === 'deploy') {
          this.battle.startCombat();
          if (this.campaign?.isTutorial && this.ui.tutorialStep === 'battle_deploy') {
            this.ui.tutorialStep = 'battle_combat';
          }
        } else {
          this.battle.paused = !this.battle.paused;
        }
        this.rerenderUI();
      } else if (e.code === 'Escape') {
        if (this.ui.activeModal) {
          this.ui.activeModal = null;
          this.rerenderUI();
        } else if (this.campaign && this.screen === 'playing') {
          this.campaign.selectedRegionId = null;
          this.campaign.selectedUnitUids = [];
          this.campaign.selectedShipUid = null;
          this.rerenderUI();
        }
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      if (this.screen === 'playing' && this.campaign) {
        this.campaign.selectedRegionId = null;
        this.campaign.selectedUnitUids = [];
        this.campaign.selectedShipUid = null;
        this.rerenderUI();
      } else if (this.screen === 'battle' && this.battle) {
        const w = this.battle.screenToWorld(sx, sy, rect.width, rect.height);
        this.battle.handleRightClick(w.x, w.y);
      }
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      audio.unlock();
      if (e.button !== 0) return;
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      if (this.screen === 'playing') {
        this.isPanning = true;
        this.panMoved = false;
        this.panStartX = sx;
        this.panStartY = sy;
      } else if (this.screen === 'battle' && this.battle) {
        const w = this.battle.screenToWorld(sx, sy, rect.width, rect.height);
        this.battle.handleLeftDown(w.x, w.y);
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      if (this.screen === 'playing') {
        if (this.isPanning) {
          const dx = sx - this.panStartX;
          const dy = sy - this.panStartY;
          if (Math.hypot(dx, dy) > 5) this.panMoved = true;
          this.mapRenderer.panBy(dx, dy);
          this.panStartX = sx;
          this.panStartY = sy;
        } else {
          const hovered = this.mapRenderer.hitTestRegion(sx, sy, rect.width, rect.height);
          const allowedHover =
            hovered &&
            this.campaign?.isTutorial &&
            this.campaign.tutorialRegionIds &&
            !this.campaign.tutorialRegionIds.includes(hovered)
              ? null
              : hovered;
          this.mapRenderer.hoveredRegionId = allowedHover;
          this.mapRenderer.hoveredSeaZoneId = allowedHover
            ? null
            : this.mapRenderer.hitTestSeaZone(sx, sy, rect.width, rect.height);
        }
      } else if (this.screen === 'battle' && this.battle) {
        const w = this.battle.screenToWorld(sx, sy, rect.width, rect.height);
        this.battle.handlePointerMove(w.x, w.y);
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (this.cardDrag) {
        this.updateCardDrag(e);
      }
    });
    window.addEventListener('pointerup', (e) => {
      if (this.cardDrag) {
        this.finishCardDrag(e);
      }
    });
    window.addEventListener('pointercancel', () => {
      if (this.cardDrag) {
        this.cancelCardDrag();
      }
    });

    this.canvas.addEventListener('pointerup', (e) => {
      if (e.button !== 0) return;
      if (this.cardDrag) return;
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      if (this.screen === 'playing' && this.campaign) {
        const wasPan = this.panMoved;
        this.isPanning = false;
        this.panMoved = false;
        if (!wasPan) {
          this.handleMapClick(sx, sy, rect.width, rect.height);
        }
      } else if (this.screen === 'battle' && this.battle) {
        const w = this.battle.screenToWorld(sx, sy, rect.width, rect.height);
        this.battle.handleLeftUp(w.x, w.y);
        this.rerenderUI();
      }
    });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.screen !== 'playing') return;
        e.preventDefault();
        this.mapRenderer.zoomBy(e.deltaY < 0 ? 1.1 : 0.91);
      },
      { passive: false }
    );
  }

  private handleMapClick(sx: number, sy: number, cw: number, ch: number): void {
    if (!this.campaign) return;
    const rawHitRegion = this.mapRenderer.hitTestRegion(sx, sy, cw, ch);
    const hitRegion =
      rawHitRegion &&
      this.campaign.isTutorial &&
      this.campaign.tutorialRegionIds &&
      !this.campaign.tutorialRegionIds.includes(rawHitRegion)
        ? null
        : rawHitRegion;
    const hitSea = hitRegion ? null : this.mapRenderer.hitTestSeaZone(sx, sy, cw, ch);
    const pid = this.campaign.playerFactionId;

    if (hitRegion) {
      audio.playClick();
      if (this.campaign.selectedShipUid) {
        const ship = this.campaign.ships.find((s) => s.uid === this.campaign!.selectedShipUid);
        const rdef = REGION_MAP[hitRegion];
        if (ship && ship.cargoUnits.length > 0 && rdef.seaZones.includes(ship.seaZoneId)) {
          this.pendingMoveToId = hitRegion;
          this.pendingDisembarkShipUid = ship.uid;
          this.ui.pendingMovePrompt = {
            fromId: ship.seaZoneId,
            toId: hitRegion,
            unitCount: ship.cargoUnits.length,
            shipUid: ship.uid,
            seaZoneName: SEA_ZONE_MAP[ship.seaZoneId]?.name ?? 'Sea Zone',
          };
          this.rerenderUI();
          return;
        }
      }

      if (
        this.campaign.selectedRegionId &&
        this.campaign.selectedUnitUids.length > 0 &&
        REGION_MAP[this.campaign.selectedRegionId]?.neighbors.includes(hitRegion)
      ) {
        const targetState = this.campaign.regions[hitRegion];
        const rel = targetState.ownerId ? this.campaign.factions[pid].relations[targetState.ownerId] : null;
        if (targetState.ownerId === pid) {
          const res = moveArmy(
            this.campaign,
            this.campaign.selectedRegionId,
            hitRegion,
            this.campaign.selectedUnitUids,
            'move'
          );
          this.campaign.selectedUnitUids = [];
          this.campaign.selectedRegionId = hitRegion;
          if (this.campaign.isTutorial && this.ui.tutorialStep === 'move_army' && res.ok) {
            this.ui.tutorialStep = 'launch_battle';
          }
          this.ui.showToast(res.message);
          this.rerenderUI();
          return;
        } else if (rel?.status === 'war') {
          const res = moveArmy(
            this.campaign,
            this.campaign.selectedRegionId,
            hitRegion,
            this.campaign.selectedUnitUids,
            'attack'
          );
          this.campaign.selectedUnitUids = [];
          this.ui.showToast(res.message);
          if (res.battleSetup) this.launchBattle(res.battleSetup);
          else this.rerenderUI();
          return;
        } else {
          this.pendingMoveToId = hitRegion;
          this.ui.pendingMovePrompt = {
            fromId: this.campaign.selectedRegionId,
            toId: hitRegion,
            unitCount: this.campaign.selectedUnitUids.length,
          };
          this.rerenderUI();
          return;
        }
      }

      this.campaign.selectedRegionId = hitRegion;
      this.campaign.selectedUnitUids = [];
      this.campaign.selectedShipUid = null;
      this.rerenderUI();
      return;
    }

    if (hitSea) {
      audio.playClick();
      const playerShipHere = this.campaign.ships.find(
        (s) => s.factionId === pid && s.seaZoneId === hitSea
      );
      if (this.campaign.selectedShipUid && !playerShipHere) {
        const res = moveShip(this.campaign, this.campaign.selectedShipUid, hitSea);
        this.ui.showToast(res.message);
        this.rerenderUI();
        return;
      }
      if (playerShipHere) {
        this.campaign.selectedShipUid = playerShipHere.uid;
        this.campaign.selectedUnitUids = [];
        this.ui.showToast(
          `Selected Fleet (${playerShipHere.cargoUnits.length} embarked). Click adjacent sea zone to sail or coastal region to disembark.`
        );
        this.rerenderUI();
      }
    }
  }

  private resizeCanvas(): void {
    this.ui.cancelCardDrawAnimations(false);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private rerenderUI(): void {
    this.ui.render(this.screen, this.campaign, this.settings, this.saveSlots, this.battle);
    this.syncWindowState();
  }

  private lastBattleHudCooldown = -1;

  private stepSimulation(dt: number): void {
    this.elapsedTime += dt;
    if (this.ui.tickToast(dt)) {
      this.rerenderUI();
    }
    if (this.screen === 'battle' && this.battle && !this.paused) {
      this.battle.update(dt);
      const info = this.battle.getSelectedControlInfo();
      if (info.hasGeneral && info.rallyCooldownLeft !== this.lastBattleHudCooldown) {
        this.lastBattleHudCooldown = info.rallyCooldownLeft;
        this.rerenderUI();
      }
    }
  }

  private renderCanvas(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (this.screen === 'playing' && this.campaign) {
      this.mapRenderer.render(this.ctx, w, h, this.campaign, this.settings, this.elapsedTime);
    } else if (this.screen === 'battle' && this.battle) {
      this.battle.render(this.ctx, w, h, this.elapsedTime);
    } else {
      this.ctx.fillStyle = '#1c130a';
      this.ctx.fillRect(0, 0, w, h);
    }
  }

  private loop(now: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;
    this.stepSimulation(dt);
    this.renderCanvas();
    this.syncWindowState();
    requestAnimationFrame((t) => this.loop(t));
  }

  private syncWindowState(): void {
    if (!window.game) return;
    const pf = this.campaign ? this.campaign.factions[this.campaign.playerFactionId] : null;
    const ownedCount = this.campaign
      ? Object.values(this.campaign.regions).filter((r) => r.ownerId === this.campaign!.playerFactionId).length
      : 0;
    window.game.state = {
      screen: this.screen === 'title' ? 'title' : this.screen === 'gameover' ? 'gameover' : 'playing',
      internalScreen: this.screen,
      score: ownedCount * 100 + (pf?.gold ?? 0),
      lives: Math.max(0, ownedCount),
      year: this.campaign?.year ?? 1100,
      turn: this.campaign?.turn ?? 1,
      era: this.campaign?.era ?? 'early',
      religionMode: Boolean(this.campaign?.religionMode),
      papalRanking: pf?.papalRanking ?? null,
      excommunicated: Boolean(pf?.excommunicated),
      activeCrusade: this.campaign?.religionState?.activeCrusade?.targetRegionId ?? null,
      activeJihad: this.campaign?.religionState?.activeJihad?.targetRegionId ?? null,
      pendingElection: Boolean(this.campaign?.religionState?.pendingElection),
      pendingEraTransition: this.campaign?.pendingEraTransition ?? null,
      pendingEvent: this.campaign?.pendingEvent ?? null,
      historicalModifiers: (this.campaign?.historicalModifiers ?? []).map((m) => ({
        id: m.id,
        title: m.title,
        turnsRemaining: m.turnsRemaining,
      })),
      playerFactionId: this.campaign?.playerFactionId ?? this.ui.selectedFactionId,
      player: {
        gold: pf?.gold ?? 0,
        wood: pf?.wood ?? 0,
        iron: pf?.iron ?? 0,
        food: pf?.food ?? 0,
        gems: pf?.gems ?? 0,
        regions: ownedCount,
        actions: pf?.actionsRemaining ?? 0,
      },
      battleActive: this.screen === 'battle',
      battlePhase: this.battle?.phase ?? null,
      activeModal: this.ui.activeModal,
      guideSlide: this.ui.activeModal === 'faction_guide' ? this.ui.guideSlideIndex + 1 : null,
      isTutorial: Boolean(this.campaign?.isTutorial),
      tutorialStep: this.ui.tutorialStep,
      saveCount: this.saveSlots.length,
    };
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: 'title',
        score: 0,
        lives: 3,
        year: 1100,
        turn: 1,
        era: 'early',
        pendingEraTransition: null,
        playerFactionId: 'england',
        player: { gold: 0, wood: 0, iron: 0, food: 0, gems: 0, regions: 0, actions: 0 },
        battleActive: false,
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) this.stepSimulation(dt);
        this.renderCanvas();
        this.syncWindowState();
      },
      pause: () => {
        this.paused = true;
        if (this.battle) this.battle.paused = true;
      },
      resume: () => {
        this.paused = false;
        if (this.battle) this.battle.paused = false;
      },
      startCampaign: (fid?: string, mode?: VictoryMode, religionMode?: boolean) => {
        this.startCampaign(fid ?? 'england', mode ?? 'objectives', true, religionMode ?? true);
      },
      startTutorial: () => {
        this.startTutorial();
      },
      triggerTestBattle: (
        playerSide: 'attacker' | 'defender' = 'attacker',
        regionId?: string,
        hasCastle = false
      ) => {
        if (!this.campaign) this.startCampaign('england', 'objectives', false);
        const c = this.campaign!;
        const capId = FACTION_MAP[c.playerFactionId]?.capitalId ?? 'wessex';
        const cap = c.regions[capId];
        const capDef = REGION_MAP[capId];
        const targetId =
          regionId ??
          capDef?.neighbors.find((nid) => c.regions[nid]?.ownerId !== c.playerFactionId) ??
          'highlands';
        const target = c.regions[targetId] ?? c.regions['wales'];
        const playerUnits = [...cap.garrison];
        if (hasCastle) {
          playerUnits.push(createUnitFromCard('trebuchet', c.playerFactionId));
          playerUnits.push(createUnitFromCard('battering_ram', c.playerFactionId));
        }
        const enemyUnits = target.garrison.length > 0 ? [...target.garrison] : [...cap.garrison.slice(0, 2)];
        if (playerSide === 'attacker') {
          this.launchBattle({
            regionId: target.id,
            attackerFactionId: c.playerFactionId,
            defenderFactionId: target.ownerId,
            attackerUnits: playerUnits,
            defenderUnits: enemyUnits,
            hasCastle,
            sourceRegionId: capId,
            playerSide: 'attacker',
          });
        } else {
          this.launchBattle({
            regionId: target.id,
            attackerFactionId: target.ownerId ?? 'france',
            defenderFactionId: c.playerFactionId,
            attackerUnits: enemyUnits,
            defenderUnits: playerUnits,
            hasCastle,
            sourceRegionId: capId,
            playerSide: 'defender',
          });
        }
      },
      autoResolveBattle: () => {
        this.battle?.autoResolve();
        this.rerenderUI();
      },
      endTurn: () => this.handleEndTurn(),
      jumpToTurn: (turn: number) => {
        if (!this.campaign) return;
        devTravelToTurn(this.campaign, turn);
        if (this.campaign.pendingEraTransition) {
          this.ui.activeModal = null;
          audio.playFanfare(true);
        }
        this.rerenderUI();
      },
    };
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function preloadStatusFor(ratio: number): string {
  if (ratio < 0.12) return 'Unrolling the map of medieval Europe…';
  if (ratio < 0.36) return 'Raising the banners of the realms…';
  if (ratio < 0.62) return 'Marshalling fleets along the coastlines…';
  if (ratio < 0.86) return 'Summoning knights, levies, and card masters…';
  return 'Gathering ancient chronicles and royal charters…';
}

async function bootGame(): Promise<void> {
  initPWA();

  const loader = window.CrownsLoader;

  const preload = preloadGameAssets((ratio) => {
    loader?.setProgress(ratio * 0.94, preloadStatusFor(ratio));
  });

  const minLoaderTime = wait(950);
  const fontsReady = document.fonts
    ? Promise.race([document.fonts.ready.then(() => undefined).catch(() => undefined), wait(2500)])
    : Promise.resolve(undefined);

  try {
    await Promise.all([preload, minLoaderTime, fontsReady]);
    loader?.setProgress(0.98, 'Summoning the royal court…');

    new CrownsAndCardsApp();

    // Let the first title-screen frame paint before the curtain lifts.
    await Promise.race([
      new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve())),
      wait(350),
    ]);
    loader?.finish('The realm awaits your command…');
  } catch (err) {
    console.error('Crowns & Cards failed to start.', err);
    loader?.finish('The realm awaits your command…');
  }
}

void bootGame();
