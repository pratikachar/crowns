import { CampaignState, SettingsState, Subcontinent } from '../types';
import { FACTION_MAP } from '../data/factions';
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  REGIONS,
  REGION_MAP,
  SEA_ZONES,
  SEA_ZONE_MAP,
  SUBCONTINENT_ICON_PATHS,
} from '../data/mapData';
import { getPlayerUnitsInRegion, isSeaZoneVisibleToPlayer } from './campaign';

export interface MapCamera {
  x: number; // world center x
  y: number; // world center y
  zoom: number;
}

function pointInPolygon(x: number, y: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

const sharedMapBg = new Image();
sharedMapBg.src = 'assets/europe_map.png';

export class StrategicMapRenderer {
  public camera: MapCamera = { x: MAP_WIDTH * 0.45, y: MAP_HEIGHT * 0.5, zoom: 1.05 };
  public hoveredRegionId: string | null = null;
  public hoveredSeaZoneId: string | null = null;
  private flagImages: Record<string, HTMLImageElement> = {};
  private shipImages: Record<string, HTMLImageElement> = {};
  private cityImages: Partial<Record<Subcontinent, HTMLImageElement>> = {};
  private mapBgImg: HTMLImageElement;
  private mapW = MAP_WIDTH;
  private mapH = MAP_HEIGHT;

  constructor(
    flagImages: Record<string, HTMLImageElement>,
    shipImages: Record<string, HTMLImageElement> = {}
  ) {
    this.flagImages = flagImages;
    this.shipImages = shipImages;
    this.mapBgImg = sharedMapBg;

    for (const [sub, path] of Object.entries(SUBCONTINENT_ICON_PATHS) as [Subcontinent, string][]) {
      const img = new Image();
      img.src = path;
      this.cityImages[sub] = img;
    }
  }

  public centerOnRegion(regionId: string, zoom = 1.25): void {
    const r = REGION_MAP[regionId];
    if (!r) return;
    this.camera.x = r.x;
    this.camera.y = r.y;
    this.camera.zoom = zoom;
  }

  public screenToWorld(
    sx: number,
    sy: number,
    canvasW: number,
    canvasH: number
  ): { x: number; y: number } {
    const wx = (sx - canvasW / 2) / this.camera.zoom + this.camera.x;
    const wy = (sy - canvasH / 2) / this.camera.zoom + this.camera.y;
    return { x: wx, y: wy };
  }

  public hitTestRegion(
    sx: number,
    sy: number,
    canvasW: number,
    canvasH: number
  ): string | null {
    const { x, y } = this.screenToWorld(sx, sy, canvasW, canvasH);
    let bestId: string | null = null;
    let bestDist = Infinity;
    for (const r of REGIONS) {
      const d = Math.hypot(x - r.x, y - r.y);
      if (d <= r.radius + 7 && d < bestDist) {
        bestDist = d;
        bestId = r.id;
      }
    }
    return bestId;
  }

  public hitTestSeaZone(
    sx: number,
    sy: number,
    canvasW: number,
    canvasH: number
  ): string | null {
    const { x, y } = this.screenToWorld(sx, sy, canvasW, canvasH);
    // Test sea zone polygons
    for (const s of SEA_ZONES) {
      if (s.polygon && s.polygon.length >= 3 && pointInPolygon(x, y, s.polygon)) {
        return s.id;
      }
    }
    // Fallback to nearest sea zone center
    let bestId: string | null = null;
    let bestDist = Infinity;
    for (const s of SEA_ZONES) {
      const d = Math.hypot(x - s.x, y - s.y);
      if (d <= 40 && d < bestDist) {
        bestDist = d;
        bestId = s.id;
      }
    }
    return bestId;
  }

  public panBy(dx: number, dy: number): void {
    this.camera.x -= dx / this.camera.zoom;
    this.camera.y -= dy / this.camera.zoom;
    this.camera.x = Math.max(60, Math.min(this.mapW - 60, this.camera.x));
    this.camera.y = Math.max(60, Math.min(this.mapH - 40, this.camera.y));
  }

  public zoomBy(factor: number): void {
    this.camera.zoom = Math.max(0.65, Math.min(2.5, this.camera.zoom * factor));
  }

  public render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    state: CampaignState,
    settings: SettingsState,
    timeSec: number
  ): void {
    ctx.save();
    // Warm antique parchment-wood outer backdrop beyond map edges
    ctx.fillStyle = '#2a1d11';
    ctx.fillRect(0, 0, w, h);

    // World transform
    ctx.translate(w / 2, h / 2);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x, -this.camera.y);

    // 1. Draw real historical Europe parchment map background (map.png)
    if (this.mapBgImg.complete && this.mapBgImg.naturalWidth > 0) {
      ctx.drawImage(this.mapBgImg, 0, 0, this.mapW, this.mapH);
    } else {
      ctx.fillStyle = '#e4d5b0';
      ctx.fillRect(0, 0, this.mapW, this.mapH);
    }

    const player = state.factions[state.playerFactionId];
    const selRegion = state.selectedRegionId ? REGION_MAP[state.selectedRegionId] : null;
    const hasSelectedUnits = state.selectedUnitUids.length > 0;
    const selectedShip = state.selectedShipUid
      ? state.ships.find((s) => s.uid === state.selectedShipUid) ?? null
      : null;

    // 2. Subtle Sea Zone overlays (only highlighted when hovered, selected, or valid ship move)
    for (const sz of SEA_ZONES) {
      if (!sz.polygon || sz.polygon.length < 3) continue;
      const isHovered = this.hoveredSeaZoneId === sz.id;
      const isValidShipMove =
        selectedShip &&
        !selectedShip.movedThisTurn &&
        SEA_ZONE_MAP[selectedShip.seaZoneId]?.neighbors.includes(sz.id);
      const isSelectedShipZone = selectedShip && selectedShip.seaZoneId === sz.id;

      if (isHovered || isValidShipMove || isSelectedShipZone) {
        ctx.save();
        ctx.beginPath();
        sz.polygon.forEach(([px, py], i) => {
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();

        if (isValidShipMove) {
          const pulse = 0.24 + 0.14 * Math.sin(timeSec * 5.5);
          ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
          ctx.strokeStyle = 'rgba(14, 165, 233, 0.85)';
          ctx.lineWidth = 2.0;
        } else if (isSelectedShipZone) {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.2)';
          ctx.strokeStyle = 'rgba(217, 119, 6, 0.75)';
          ctx.lineWidth = 1.6;
        } else {
          ctx.fillStyle = 'rgba(56, 128, 168, 0.14)';
          ctx.strokeStyle = 'rgba(30, 64, 96, 0.45)';
          ctx.lineWidth = 1.2;
        }
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    const tutorialSet =
      state.isTutorial && state.tutorialRegionIds
        ? new Set(state.tutorialRegionIds)
        : null;

    // 3. Draw subtle medieval roads between adjacent regions
    ctx.save();
    ctx.strokeStyle = 'rgba(92, 62, 30, 0.32)';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([4, 3]);
    const drawnLandPairs = new Set<string>();
    for (const r of REGIONS) {
      if (tutorialSet && !tutorialSet.has(r.id)) continue;
      for (const nid of r.neighbors) {
        if (tutorialSet && !tutorialSet.has(nid)) continue;
        const key = r.id < nid ? `${r.id}_${nid}` : `${nid}_${r.id}`;
        if (drawnLandPairs.has(key)) continue;
        drawnLandPairs.add(key);
        const nr = REGION_MAP[nid];
        if (!nr) continue;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(nr.x, nr.y);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();

    // 4. Draw Sea Zone Names & Ships
    for (const sz of SEA_ZONES) {
      const visible = isSeaZoneVisibleToPlayer(state, sz.id);
      const isHovered = this.hoveredSeaZoneId === sz.id;
      const isValidShipMove =
        selectedShip &&
        !selectedShip.movedThisTurn &&
        SEA_ZONE_MAP[selectedShip.seaZoneId]?.neighbors.includes(sz.id);

      const zoneShips = visible ? state.ships.filter((s) => s.seaZoneId === sz.id) : [];
      const hasVisibleShips = zoneShips.length > 0;

      ctx.save();
      ctx.font =
        isHovered || isValidShipMove
          ? 'italic bold 9.5px "Spectral", Georgia, serif'
          : 'italic 8.5px "Spectral", Georgia, serif';
      ctx.fillStyle =
        isHovered || isValidShipMove
          ? 'rgba(18, 42, 62, 0.96)'
          : 'rgba(54, 72, 86, 0.65)';
      ctx.textAlign = 'center';
      ctx.fillText(sz.name, sz.x, hasVisibleShips ? sz.y + 15 : sz.y + 4);

      if (hasVisibleShips) {
        zoneShips.forEach((ship, idx) => {
          const sx = sz.x + (idx - (zoneShips.length - 1) / 2) * 30;
          const bob = Math.sin(timeSec * 2.4 + idx * 1.3) * 1.1;
          const sy = sz.y - 4 + bob;
          const fDef = FACTION_MAP[ship.factionId];
          const isSelShip = ship.uid === state.selectedShipUid;
          const shipImg = this.shipImages[ship.factionId];

          const targetW = isSelShip ? 40 : isHovered ? 37 : 34;
          let drawW = targetW;
          let drawH = targetW * 0.88;

          if (isSelShip) {
            const pulse = 0.65 + 0.35 * Math.sin(timeSec * 6);
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(sx, sy + drawH * 0.36, drawW * 0.56, drawH * 0.22, 0, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(250, 204, 21, ${0.22 * pulse})`;
            ctx.fill();
            ctx.strokeStyle = `rgba(250, 204, 21, ${0.85 * pulse})`;
            ctx.lineWidth = 2.2;
            ctx.stroke();
            ctx.restore();
          }

          if (shipImg && shipImg.complete && shipImg.naturalWidth > 0) {
            const aspect = shipImg.naturalWidth / shipImg.naturalHeight;
            drawW = targetW;
            drawH = targetW / aspect;
            ctx.save();
            if (isSelShip) {
              ctx.shadowColor = 'rgba(250, 204, 21, 0.75)';
              ctx.shadowBlur = 6;
            }
            ctx.drawImage(shipImg, sx - drawW / 2, sy - drawH / 2, drawW, drawH);
            ctx.restore();
          } else {
            ctx.beginPath();
            ctx.moveTo(sx - 10, sy + 2);
            ctx.lineTo(sx + 10, sy + 2);
            ctx.lineTo(sx + 6, sy + 7);
            ctx.lineTo(sx - 6, sy + 7);
            ctx.closePath();
            ctx.fillStyle = '#5c3a21';
            ctx.fill();
            ctx.strokeStyle = '#1c130a';
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(sx, sy - 11);
            ctx.lineTo(sx + 8, sy);
            ctx.lineTo(sx, sy);
            ctx.closePath();
            ctx.fillStyle = fDef?.color ?? '#ffffff';
            ctx.fill();
            ctx.strokeStyle = isSelShip ? '#facc15' : '#1e1b18';
            ctx.lineWidth = isSelShip ? 2.2 : 1;
            ctx.stroke();
          }

          if (ship.cargoUnits.length > 0) {
            const bx = sx + drawW * 0.36;
            const by = sy - drawH * 0.32;
            ctx.beginPath();
            ctx.arc(bx, by, 6.5, 0, Math.PI * 2);
            ctx.fillStyle = '#1c1917';
            ctx.fill();
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.1;
            ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = 'bold 8px "Spectral", serif';
            ctx.textAlign = 'center';
            ctx.fillText(String(ship.cargoUnits.length), bx, by + 2.8);
          }
        });
      }
      ctx.restore();
    }

    // 5. Draw Regions with Subcontinent City Icons & Clear Faction Ownership Rings/Flags!
    for (const r of REGIONS) {
      if (tutorialSet && !tutorialSet.has(r.id)) continue;
      const rs = state.regions[r.id];
      const discovered = Boolean(player.discoveredRegions[r.id]);
      const ownerDef = rs.ownerId ? FACTION_MAP[rs.ownerId] : null;
      const isSelected = state.selectedRegionId === r.id;
      const isHovered = this.hoveredRegionId === r.id;
      const isValidMoveTarget =
        hasSelectedUnits && selRegion && selRegion.neighbors.includes(r.id);
      const isValidDisembark =
        selectedShip &&
        selectedShip.cargoUnits.length > 0 &&
        r.seaZones.includes(selectedShip.seaZoneId);

      ctx.save();

      // Ground faction territory ring / baseplate beneath city icon
      const baseRx = isSelected || isHovered ? 20 : 17.5;
      const baseRy = isSelected || isHovered ? 10.5 : 9;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y + 8, baseRx, baseRy, 0, 0, Math.PI * 2);
      if (!discovered) {
        ctx.fillStyle = 'rgba(120, 102, 74, 0.45)';
      } else if (ownerDef) {
        ctx.fillStyle = ownerDef.color;
        ctx.globalAlpha = 0.88;
      } else {
        ctx.fillStyle = 'rgba(182, 162, 124, 0.72)';
      }
      ctx.fill();
      ctx.globalAlpha = 1;

      if (isSelected) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3.0;
      } else if (isValidMoveTarget || isValidDisembark) {
        const pulse = 0.65 + 0.35 * Math.sin(timeSec * 6);
        ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
        ctx.lineWidth = 2.8;
      } else if (isHovered) {
        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 2.2;
      } else if (discovered && ownerDef) {
        ctx.strokeStyle = '#1c130a';
        ctx.lineWidth = 1.6;
      } else {
        ctx.strokeStyle = 'rgba(64, 46, 24, 0.65)';
        ctx.lineWidth = 1.2;
      }
      ctx.stroke();

      // Draw matching Subcontinent City Icon
      const cityImg = this.cityImages[r.subcontinent];
      const iconSize = isSelected ? 36 : isHovered ? 34 : 31;
      if (cityImg && cityImg.complete && cityImg.naturalWidth > 0) {
        const aspect = cityImg.naturalWidth / cityImg.naturalHeight;
        const drawW = aspect >= 1 ? iconSize : iconSize * aspect;
        const drawH = aspect >= 1 ? iconSize / aspect : iconSize;
        ctx.save();
        if (!discovered) {
          ctx.globalAlpha = 0.42;
        }
        ctx.drawImage(cityImg, r.x - drawW / 2, r.y - drawH / 2 - 4, drawW, drawH);
        ctx.restore();
      }

      // Faction ownership flag pennant beside city icon (discovered & owned)
      if (discovered && ownerDef) {
        const img = this.flagImages[ownerDef.id];
        if (img && img.complete && img.naturalWidth > 0) {
          const fw = 17;
          const fh = 12;
          const fx = r.x - 19;
          const fy = r.y - 16;
          ctx.fillStyle = '#1c130a';
          ctx.fillRect(fx - 1, fy - 1, fw + 2, fh + 2);
          ctx.drawImage(img, fx, fy, fw, fh);
        }
        // Capital crown above city
        if (ownerDef.capitalId === r.id) {
          ctx.font = 'bold 11px serif';
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#1c1917';
          ctx.lineWidth = 2.6;
          ctx.textAlign = 'center';
          ctx.strokeText('♛', r.x, r.y - 18);
          ctx.fillText('♛', r.x, r.y - 18);
        }
      } else if (!discovered) {
        ctx.beginPath();
        ctx.arc(r.x, r.y - 2, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(42, 30, 16, 0.72)';
        ctx.fill();
        ctx.font = 'bold 10px "Spectral", serif';
        ctx.fillStyle = '#f5e6c4';
        ctx.textAlign = 'center';
        ctx.fillText('?', r.x, r.y + 1.5);
      }

      // Castle fortification badge (owned or spied)
      const intelVisible = rs.ownerId === state.playerFactionId || rs.spiedByPlayerTurns > 0;
      if (intelVisible) {
        const hasCastle = rs.buildings.some((b) => b.type === 'castle');
        if (hasCastle) {
          ctx.fillStyle = '#292524';
          ctx.fillRect(r.x - 19, r.y - 2, 10, 10);
          ctx.strokeStyle = '#d4af37';
          ctx.lineWidth = 0.8;
          ctx.strokeRect(r.x - 19, r.y - 2, 10, 10);
          ctx.fillStyle = '#fef3c7';
          ctx.font = 'bold 8.5px serif';
          ctx.textAlign = 'center';
          ctx.fillText('♜', r.x - 14, r.y + 6);
        }
      }

      // Army count badge
      const playerUnits = getPlayerUnitsInRegion(state, r.id);
      const showGarrisonCount =
        rs.ownerId === state.playerFactionId
          ? rs.garrison.length
          : rs.spiedByPlayerTurns > 0
            ? rs.garrison.length
            : 0;
      const badgeCount =
        rs.ownerId === state.playerFactionId
          ? showGarrisonCount
          : playerUnits.length > 0
            ? playerUnits.length
            : showGarrisonCount;

      if (badgeCount > 0) {
        const bx = r.x + 15;
        const by = r.y - 13;
        ctx.beginPath();
        ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = playerUnits.length > 0 ? '#1c1917' : '#7f1d1d';
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.fillStyle = '#fef9c3';
        ctx.font = 'bold 8.5px "Spectral", serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(badgeCount), bx, by + 2.8);
      }

      // Region name label
      if (settings.showRegionNames || isSelected || isHovered) {
        ctx.font =
          isSelected || isHovered
            ? 'bold 10px "Spectral", Georgia, serif'
            : '600 8.5px "Spectral", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = 'rgba(248, 240, 220, 0.94)';
        ctx.strokeText(r.name, r.x, r.y + 23);
        ctx.fillStyle = '#24160a';
        ctx.fillText(r.name, r.x, r.y + 23);
      }
      ctx.restore();
    }

    // Movement arrow
    if (
      hasSelectedUnits &&
      selRegion &&
      this.hoveredRegionId &&
      selRegion.neighbors.includes(this.hoveredRegionId)
    ) {
      const target = REGION_MAP[this.hoveredRegionId];
      if (target) {
        this.drawArrow(ctx, selRegion.x, selRegion.y, target.x, target.y, '#facc15');
      }
    }

    ctx.restore();
  }

  private drawArrow(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string
  ): void {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const sx = x1 + Math.cos(ang) * 16;
    const sy = y1 + Math.sin(ang) * 16;
    const ex = x2 - Math.cos(ang) * 18;
    const ey = y2 - Math.sin(ang) * 18;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - Math.cos(ang - 0.45) * 10, ey - Math.sin(ang - 0.45) * 10);
    ctx.lineTo(ex - Math.cos(ang + 0.45) * 10, ey - Math.sin(ang + 0.45) * 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function renderFactionMiniMap(
  canvas: HTMLCanvasElement,
  factionId: string
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const fDef = FACTION_MAP[factionId];
  if (!fDef) return;

  ctx.clearRect(0, 0, w, h);

  if (sharedMapBg.complete && sharedMapBg.naturalWidth > 0) {
    ctx.drawImage(sharedMapBg, 0, 0, w, h);
  } else {
    ctx.fillStyle = '#d9c8a0';
    ctx.fillRect(0, 0, w, h);
    sharedMapBg.addEventListener(
      'load',
      () => renderFactionMiniMap(canvas, factionId),
      { once: true }
    );
  }

  const scaleX = w / MAP_WIDTH;
  const scaleY = h / MAP_HEIGHT;

  for (const r of REGIONS) {
    const isStart = fDef.startingRegions.includes(r.id);
    const isCap = fDef.capitalId === r.id;
    const rx = r.x * scaleX;
    const ry = r.y * scaleY;
    ctx.beginPath();
    ctx.arc(rx, ry, isCap ? 5.5 : isStart ? 4.2 : 1.9, 0, Math.PI * 2);
    ctx.fillStyle = isStart ? fDef.color : 'rgba(72, 52, 28, 0.45)';
    ctx.fill();
    if (isStart) {
      ctx.strokeStyle = isCap ? '#fde047' : '#1c1917';
      ctx.lineWidth = isCap ? 1.8 : 1.1;
      ctx.stroke();
    }
  }
}
