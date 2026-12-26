import { CardDef } from '../types';
import { getUnitIconPath } from '../data/cards';
import { FACTION_MAP } from '../data/factions';

export type ResourceKind = 'wood' | 'iron' | 'food' | 'gold';

const RESOURCE_META: Record<ResourceKind, { label: string; svg?: string; emoji?: string }> = {
  wood: {
    label: 'Wood',
    svg: `<svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="11" width="14" height="8" rx="3" fill="#7c4a21" stroke="#2d180a" stroke-width="1.6"/>
      <ellipse cx="17" cy="15" rx="3.2" ry="4" fill="#d9a66c" stroke="#2d180a" stroke-width="1.5"/>
      <ellipse cx="17" cy="15" rx="1.3" ry="1.8" fill="none" stroke="#8b5a2b" stroke-width="1.1"/>
      <rect x="6" y="5" width="13" height="7" rx="2.8" fill="#8f5628" stroke="#2d180a" stroke-width="1.6"/>
      <ellipse cx="19" cy="8.5" rx="2.7" ry="3.5" fill="#e6bb84" stroke="#2d180a" stroke-width="1.5"/>
      <circle cx="19" cy="8.5" r="0.9" fill="#8b5a2b"/>
      <path d="M5.5 14.5h8.5M8.5 8.5h7.5" stroke="#5a3314" stroke-width="1.1" stroke-linecap="round"/>
    </svg>`,
  },
  iron: {
    label: 'Iron',
    svg: `<svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 9.5 H19.5 L22 7.5 V10.5 L18 14 H16 L17.5 19.5 H6.5 L8 14 H5.5 C3.8 14 2.5 12.2 3 9.5 Z" fill="#64748b" stroke="#0f172a" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M5.5 9.5 H18.5 L16.5 12 H6.5 Z" fill="#cbd5e1"/>
      <rect x="5" y="18.5" width="14" height="2.6" rx="1" fill="#334155" stroke="#0f172a" stroke-width="1.4"/>
      <path d="M7 10.6 H16" stroke="#f8fafc" stroke-width="1.2" stroke-linecap="round"/>
    </svg>`,
  },
  food: {
    label: 'Food',
    svg: `<svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21 V7" stroke="#15803d" stroke-width="2" stroke-linecap="round"/>
      <path d="M12 17 C7.5 16.5 4.5 13.5 4 9.5 C7.8 9.8 10.6 12.2 12 15.8 Z" fill="#22c55e" stroke="#14532d" stroke-width="1.35" stroke-linejoin="round"/>
      <path d="M12 17 C16.5 16.5 19.5 13.5 20 9.5 C16.2 9.8 13.4 12.2 12 15.8 Z" fill="#16a34a" stroke="#14532d" stroke-width="1.35" stroke-linejoin="round"/>
      <path d="M12 12.5 C8.8 11.2 6.8 8.3 7 4.8 C10 5.6 11.8 8 12 11.4 Z" fill="#4ade80" stroke="#14532d" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M12 12.5 C15.2 11.2 17.2 8.3 17 4.8 C14 5.6 12.2 8 12 11.4 Z" fill="#22c55e" stroke="#14532d" stroke-width="1.3" stroke-linejoin="round"/>
      <ellipse cx="12" cy="4.6" rx="2" ry="2.8" fill="#86efac" stroke="#14532d" stroke-width="1.3"/>
      <path d="M7.5 20.5 H16.5" stroke="#14532d" stroke-width="1.7" stroke-linecap="round"/>
    </svg>`,
  },
  gold: {
    label: 'Gold',
    emoji: '🪙',
  },
};

export function renderResourceIcon(kind: ResourceKind, size = 14): string {
  const meta = RESOURCE_META[kind];
  if (meta.emoji) {
    return `<span class="res-svg res-${kind} res-emoji" style="width:${size}px;height:${size}px;font-size:${Math.max(11, Math.round(size * 0.92))}px;line-height:1;" role="img" aria-label="${meta.label}" title="${meta.label}">${meta.emoji}</span>`;
  }
  return `<span class="res-svg res-${kind}" style="width:${size}px;height:${size}px;" role="img" aria-label="${meta.label}" title="${meta.label}">${meta.svg ?? ''}</span>`;
}

function renderCardSvg(inner: string, label: string): string {
  return `<svg class="card-art-svg" viewBox="0 0 64 48" role="img" aria-label="${label}">${inner}</svg>`;
}

function getBuildingSvg(buildingType: NonNullable<CardDef['buildingType']>, label: string): string {
  switch (buildingType) {
    case 'castle':
      return renderCardSvg(
        `<rect x="10" y="20" width="44" height="22" fill="#94a3b8" stroke="#1e293b" stroke-width="2"/>
         <rect x="8" y="12" width="12" height="30" fill="#cbd5e1" stroke="#1e293b" stroke-width="2"/>
         <rect x="44" y="12" width="12" height="30" fill="#cbd5e1" stroke="#1e293b" stroke-width="2"/>
         <rect x="24" y="8" width="16" height="34" fill="#b0b8c4" stroke="#1e293b" stroke-width="2"/>
         <path d="M8 12h4v-3h4v3h4M24 8h4v-3h4v3h4v-3h4v3M44 12h4v-3h4v3h4" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.5"/>
         <path d="M27 42v-10a5 5 0 0 1 10 0v10z" fill="#451a03" stroke="#1e293b" stroke-width="1.8"/>
         <line x1="32" y1="5" x2="32" y2="1" stroke="#451a03" stroke-width="1.6"/>
         <polygon points="32,1 41,3.5 32,6" fill="#dc2626"/>`,
        label
      );
    case 'village':
      return renderCardSvg(
        `<polygon points="10,25 22,14 34,25" fill="#b45309" stroke="#2d180a" stroke-width="1.8" stroke-linejoin="round"/>
         <rect x="13" y="25" width="18" height="16" fill="#f5e6c4" stroke="#2d180a" stroke-width="1.8"/>
         <rect x="19" y="32" width="6" height="9" fill="#6b3e1b" stroke="#2d180a" stroke-width="1.4"/>
         <polygon points="30,27 42,17 54,27" fill="#9a3412" stroke="#2d180a" stroke-width="1.8" stroke-linejoin="round"/>
         <rect x="33" y="27" width="18" height="14" fill="#ede0c0" stroke="#2d180a" stroke-width="1.8"/>
         <rect x="39" y="33" width="5" height="8" fill="#6b3e1b" stroke="#2d180a" stroke-width="1.4"/>
         <rect x="45" y="30" width="4" height="4" fill="#fbbf24" stroke="#2d180a" stroke-width="1.1"/>`,
        label
      );
    case 'farms':
      return renderCardSvg(
        `<path d="M6 38 Q32 28 58 38 L58 44 L6 44 Z" fill="#65a30d" stroke="#2d180a" stroke-width="1.6"/>
         <path d="M10 35 Q32 26 54 35" fill="none" stroke="#3f6212" stroke-width="1.5"/>
         <g transform="translate(18,8)">
           <path d="M6 25V6" stroke="#854d0e" stroke-width="2" stroke-linecap="round"/>
           <ellipse cx="3" cy="11" rx="2.4" ry="4" transform="rotate(-25 3 11)" fill="#facc15" stroke="#713f12" stroke-width="1.2"/>
           <ellipse cx="9" cy="11" rx="2.4" ry="4" transform="rotate(25 9 11)" fill="#eab308" stroke="#713f12" stroke-width="1.2"/>
           <ellipse cx="3" cy="17" rx="2.4" ry="4" transform="rotate(-28 3 17)" fill="#facc15" stroke="#713f12" stroke-width="1.2"/>
           <ellipse cx="9" cy="17" rx="2.4" ry="4" transform="rotate(28 9 17)" fill="#eab308" stroke="#713f12" stroke-width="1.2"/>
         </g>
         <g transform="translate(34,10)">
           <path d="M6 24V6" stroke="#854d0e" stroke-width="2" stroke-linecap="round"/>
           <ellipse cx="3" cy="11" rx="2.2" ry="3.8" transform="rotate(-25 3 11)" fill="#facc15" stroke="#713f12" stroke-width="1.2"/>
           <ellipse cx="9" cy="11" rx="2.2" ry="3.8" transform="rotate(25 9 11)" fill="#eab308" stroke="#713f12" stroke-width="1.2"/>
           <ellipse cx="3" cy="16.5" rx="2.2" ry="3.8" transform="rotate(-28 3 16.5)" fill="#facc15" stroke="#713f12" stroke-width="1.2"/>
           <ellipse cx="9" cy="16.5" rx="2.2" ry="3.8" transform="rotate(28 9 16.5)" fill="#eab308" stroke="#713f12" stroke-width="1.2"/>
         </g>`,
        label
      );
    case 'iron_mine':
      return renderCardSvg(
        `<path d="M8 42 L20 12 L44 12 L56 42 Z" fill="#64748b" stroke="#1e293b" stroke-width="2" stroke-linejoin="round"/>
         <path d="M22 42 V24 A10 10 0 0 1 42 24 V42 Z" fill="#1e293b"/>
         <path d="M22 42 V24 A10 10 0 0 1 42 24 V42" fill="none" stroke="#78350f" stroke-width="3"/>
         <path d="M38 14 L52 28" stroke="#78350f" stroke-width="2.5" stroke-linecap="round"/>
         <path d="M34 18 Q40 10 47 13" fill="none" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>`,
        label
      );
    case 'timber_mill':
      return renderCardSvg(
        `<polygon points="18,10 10,27 26,27" fill="#15803d" stroke="#14532d" stroke-width="1.8" stroke-linejoin="round"/>
         <polygon points="18,17 9,34 27,34" fill="#166534" stroke="#14532d" stroke-width="1.8" stroke-linejoin="round"/>
         <rect x="16" y="34" width="4" height="8" fill="#6b3e1b" stroke="#2d180a" stroke-width="1.4"/>
         <rect x="30" y="29" width="22" height="10" rx="4" fill="#8f5628" stroke="#2d180a" stroke-width="1.8"/>
         <ellipse cx="52" cy="34" rx="4" ry="5" fill="#e6bb84" stroke="#2d180a" stroke-width="1.6"/>
         <rect x="34" y="21" width="18" height="9" rx="3.5" fill="#7c4a21" stroke="#2d180a" stroke-width="1.8"/>
         <ellipse cx="52" cy="25.5" rx="3.5" ry="4.5" fill="#d9a66c" stroke="#2d180a" stroke-width="1.6"/>`,
        label
      );
    case 'tavern':
      return renderCardSvg(
        `<rect x="18" y="16" width="22" height="24" rx="3" fill="#b45309" stroke="#2d180a" stroke-width="2"/>
         <path d="M40 20 h6 a4 4 0 0 1 0 12 h-6" fill="none" stroke="#2d180a" stroke-width="3"/>
         <path d="M16 17 Q22 8 29 13 Q36 8 42 17 Z" fill="#fef3c7" stroke="#78350f" stroke-width="1.6"/>
         <line x1="18" y1="24" x2="40" y2="24" stroke="#78350f" stroke-width="2"/>
         <line x1="18" y1="33" x2="40" y2="33" stroke="#78350f" stroke-width="2"/>`,
        label
      );
    case 'church':
      return renderCardSvg(
        `<rect x="20" y="22" width="24" height="20" fill="#e2e8f0" stroke="#1e293b" stroke-width="2"/>
         <polygon points="18,22 32,11 46,22" fill="#991b1b" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"/>
         <line x1="32" y1="3" x2="32" y2="12" stroke="#d97706" stroke-width="2.4" stroke-linecap="round"/>
         <line x1="28" y1="6.5" x2="36" y2="6.5" stroke="#d97706" stroke-width="2.4" stroke-linecap="round"/>
         <circle cx="32" cy="27" r="3.2" fill="#38bdf8" stroke="#1e293b" stroke-width="1.3"/>
         <path d="M28 42v-7a4 4 0 0 1 8 0v7z" fill="#6b3e1b" stroke="#1e293b" stroke-width="1.5"/>`,
        label
      );
    case 'port':
      return renderCardSvg(
        `<path d="M10 34 Q32 42 54 34 L48 41 L16 41 Z" fill="#7c4a21" stroke="#2d180a" stroke-width="1.8"/>
         <line x1="32" y1="10" x2="32" y2="35" stroke="#451a03" stroke-width="2.4"/>
         <path d="M32 12 Q47 20 32 30 Z" fill="#fef3c7" stroke="#78350f" stroke-width="1.6"/>
         <path d="M8 43 Q16 39 24 43 T40 43 T56 43" fill="none" stroke="#0284c7" stroke-width="2.2" stroke-linecap="round"/>`,
        label
      );
    case 'workshop':
      return renderCardSvg(
        `<path d="M12 34 H52 L48 41 H16 Z" fill="#475569" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"/>
         <path d="M14 26 H44 L52 21 V26 L44 34 H20 Z" fill="#64748b" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"/>
         <path d="M26 19 L40 7" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>
         <rect x="36" y="4" width="11" height="6" rx="1.5" transform="rotate(40 41 7)" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.6"/>
         <circle cx="22" cy="18" r="2.2" fill="#facc15"/>
         <circle cx="17" cy="13" r="1.5" fill="#fb923c"/>`,
        label
      );
    case 'barracks':
      return renderCardSvg(
        `<path d="M14 40 L50 8" stroke="#cbd5e1" stroke-width="3.2" stroke-linecap="round"/>
         <path d="M50 40 L14 8" stroke="#e2e8f0" stroke-width="3.2" stroke-linecap="round"/>
         <path d="M22 14 H42 V28 C42 35 32 41 32 41 C32 41 22 35 22 28 Z" fill="#991b1b" stroke="#2d180a" stroke-width="2" stroke-linejoin="round"/>
         <path d="M32 18 V35 M25 25 H39" stroke="#facc15" stroke-width="2.4" stroke-linecap="round"/>`,
        label
      );
  }
}

function getCommandSvg(card: CardDef, label: string): string {
  const effect = card.commandEffect;
  const payload = card.commandPayload;
  if (effect === 'royal_taxes' || effect === 'war_chest' || (payload && (payload.gold ?? 0) >= 60)) {
    return renderCardSvg(
      `<rect x="14" y="18" width="36" height="22" rx="4" fill="#92400e" stroke="#2d180a" stroke-width="2"/>
       <path d="M14 25h36" stroke="#facc15" stroke-width="2.4"/>
       <rect x="28" y="21" width="8" height="9" rx="1.5" fill="#facc15" stroke="#713f12" stroke-width="1.5"/>
       <circle cx="24" cy="14" r="5" fill="#facc15" stroke="#713f12" stroke-width="1.5"/>
       <circle cx="34" cy="12" r="5.5" fill="#fde047" stroke="#713f12" stroke-width="1.5"/>
       <circle cx="43" cy="15" r="4.5" fill="#eab308" stroke="#713f12" stroke-width="1.5"/>`,
      label
    );
  }
  if (effect === 'war_levy' || payload?.spawnUnits) {
    return renderCardSvg(
      `<path d="M16 38 L44 10" stroke="#cbd5e1" stroke-width="3.5" stroke-linecap="round"/>
       <path d="M48 38 L20 10" stroke="#e2e8f0" stroke-width="3.5" stroke-linecap="round"/>
       <path d="M14 32 L22 40 M50 32 L42 40" stroke="#92400e" stroke-width="3" stroke-linecap="round"/>
       <circle cx="32" cy="24" r="7" fill="#dc2626" stroke="#fef08a" stroke-width="2"/>`,
      label
    );
  }
  if (payload?.healOwnedArmiesPct) {
    return renderCardSvg(
      `<path d="M18 10 H46 V26 C46 35 32 42 32 42 C32 42 18 35 18 26 Z" fill="#fef3c7" stroke="#78350f" stroke-width="2"/>
       <rect x="29" y="16" width="6" height="18" rx="1" fill="#16a34a"/>
       <rect x="23" y="22" width="18" height="6" rx="1" fill="#16a34a"/>`,
      label
    );
  }
  if (effect === 'forced_march' || (payload && (payload.actions ?? 0) > 0)) {
    return renderCardSvg(
      `<path d="M12 36 L26 14 L38 14 L28 36 Z" fill="#1d4ed8" stroke="#1e293b" stroke-width="2" stroke-linejoin="round"/>
       <path d="M34 10 L54 24 L34 38 L39 24 Z" fill="#facc15" stroke="#713f12" stroke-width="1.8" stroke-linejoin="round"/>`,
      label
    );
  }
  if (effect === 'harvest_feast' || (payload && ((payload.allRegionsPo ?? 0) > 0 || payload.reduceRiotPenalty))) {
    return renderCardSvg(
      `<ellipse cx="32" cy="34" rx="20" ry="7" fill="#d97706" stroke="#451a03" stroke-width="2"/>
       <circle cx="24" cy="24" r="7" fill="#facc15" stroke="#713f12" stroke-width="1.6"/>
       <circle cx="38" cy="24" r="7" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.6"/>
       <circle cx="31" cy="18" r="7" fill="#65a30d" stroke="#365314" stroke-width="1.6"/>`,
      label
    );
  }
  if (effect === 'supply_train' || (payload && ((payload.wood ?? 0) > 0 || (payload.iron ?? 0) > 0))) {
    return renderCardSvg(
      `<rect x="14" y="16" width="32" height="16" rx="2" fill="#a16207" stroke="#2d180a" stroke-width="2"/>
       <path d="M14 16 Q30 6 46 16" fill="#fef3c7" stroke="#78350f" stroke-width="1.8"/>
       <circle cx="22" cy="36" r="6" fill="#78350f" stroke="#2d180a" stroke-width="2"/>
       <circle cx="40" cy="36" r="6" fill="#78350f" stroke="#2d180a" stroke-width="2"/>
       <circle cx="22" cy="36" r="2" fill="#facc15"/>
       <circle cx="40" cy="36" r="2" fill="#facc15"/>`,
      label
    );
  }
  return renderCardSvg(
    `<rect x="15" y="10" width="34" height="28" rx="3" fill="#fef3c7" stroke="#78350f" stroke-width="2"/>
     <line x1="21" y1="18" x2="43" y2="18" stroke="#92400e" stroke-width="2"/>
     <line x1="21" y1="24" x2="40" y2="24" stroke="#92400e" stroke-width="2"/>
     <circle cx="42" cy="32" r="6" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.6"/>
     <circle cx="42" cy="32" r="2.2" fill="#fde047"/>`,
    label
  );
}

function getCharacterSvg(role: CardDef['characterRole'], label: string): string {
  switch (role) {
    case 'governor':
      return renderCardSvg(
        `<path d="M16 36 L20 18 L28 24 L32 12 L36 24 L44 18 L48 36 Z" fill="#facc15" stroke="#713f12" stroke-width="2" stroke-linejoin="round"/>
         <rect x="16" y="34" width="32" height="6" rx="2" fill="#991b1b" stroke="#450a0a" stroke-width="1.6"/>
         <circle cx="32" cy="27" r="2.5" fill="#dc2626"/>`,
        label
      );
    case 'merchant':
      return renderCardSvg(
        `<line x1="32" y1="10" x2="32" y2="38" stroke="#713f12" stroke-width="2.4"/>
         <line x1="16" y1="16" x2="48" y2="16" stroke="#713f12" stroke-width="2.4"/>
         <path d="M16 16 L11 28 L21 28 Z" fill="none" stroke="#a16207" stroke-width="1.6"/>
         <path d="M48 16 L43 28 L53 28 Z" fill="none" stroke="#a16207" stroke-width="1.6"/>
         <path d="M10 28 Q16 33 22 28 Z" fill="#facc15" stroke="#713f12" stroke-width="1.4"/>
         <path d="M42 28 Q48 33 54 28 Z" fill="#facc15" stroke="#713f12" stroke-width="1.4"/>
         <rect x="24" y="37" width="16" height="4" rx="1.5" fill="#713f12"/>`,
        label
      );
    case 'princess':
      return renderCardSvg(
        `<circle cx="32" cy="22" r="10" fill="#fce7f3" stroke="#831843" stroke-width="1.8"/>
         <path d="M20 15 L24 7 L32 12 L40 7 L44 15 Z" fill="#facc15" stroke="#854d0e" stroke-width="1.6" stroke-linejoin="round"/>
         <path d="M16 42 Q32 30 48 42 Z" fill="#be185d" stroke="#831843" stroke-width="1.8"/>`,
        label
      );
    case 'spy':
      return renderCardSvg(
        `<path d="M18 40 Q32 8 46 40 Z" fill="#334155" stroke="#0f172a" stroke-width="2"/>
         <circle cx="28" cy="24" r="2" fill="#f8fafc"/>
         <circle cx="36" cy="24" r="2" fill="#f8fafc"/>
         <path d="M42 36 L54 14" stroke="#cbd5e1" stroke-width="2.6" stroke-linecap="round"/>
         <path d="M40 32 L46 37" stroke="#78350f" stroke-width="2.5" stroke-linecap="round"/>`,
        label
      );
    case 'priest':
      return renderCardSvg(
        `<rect x="28" y="8" width="8" height="32" rx="1.5" fill="#facc15" stroke="#713f12" stroke-width="2"/>
         <rect x="18" y="16" width="28" height="8" rx="1.5" fill="#facc15" stroke="#713f12" stroke-width="2"/>
         <circle cx="32" cy="20" r="2.2" fill="#dc2626"/>`,
        label
      );
    default:
      return renderCardSvg(
        `<circle cx="32" cy="18" r="8" fill="#fde68a" stroke="#78350f" stroke-width="2"/>
         <path d="M16 42 Q32 28 48 42 Z" fill="#7e22ce" stroke="#3b0764" stroke-width="2"/>`,
        label
      );
  }
}

function getIntrigueSvg(card: CardDef, label: string): string {
  const kind = card.intriguePayload?.kind;
  switch (kind) {
    case 'bribe_garrison':
    case 'siphon_treasury':
      return renderCardSvg(
        `<path d="M22 18 Q32 12 42 18 L46 36 Q32 43 18 36 Z" fill="#92400e" stroke="#2d180a" stroke-width="2"/>
         <path d="M25 16 L22 10 L32 13 L42 10 L39 16 Z" fill="#b45309" stroke="#2d180a" stroke-width="1.6"/>
         <circle cx="32" cy="28" r="6" fill="#facc15" stroke="#713f12" stroke-width="1.6"/>
         <path d="M44 14 L54 24" stroke="#cbd5e1" stroke-width="2.4" stroke-linecap="round"/>`,
        label
      );
    case 'diplomatic_charm':
      return renderCardSvg(
        `<rect x="14" y="11" width="36" height="26" rx="3" fill="#fef3c7" stroke="#78350f" stroke-width="2"/>
         <path d="M14 14 L32 26 L50 14" fill="none" stroke="#b45309" stroke-width="1.8"/>
         <circle cx="32" cy="27" r="6" fill="#be185d" stroke="#831843" stroke-width="1.6"/>
         <circle cx="32" cy="27" r="2.2" fill="#fce7f3"/>`,
        label
      );
    case 'incite_unrest':
    case 'sow_discord':
      return renderCardSvg(
        `<path d="M32 7 C38 15 44 21 42 31 C40 38 36 42 32 42 C26 42 21 37 22 29 C23 23 27 19 29 14 C30 18 33 19 32 7 Z" fill="#ea580c" stroke="#7c2d12" stroke-width="2" stroke-linejoin="round"/>
         <path d="M32 21 C35 26 37 30 35 35 C34 38 30 38 29 34 C28 30 30 26 32 21 Z" fill="#fde047"/>`,
        label
      );
    case 'scout_network':
      return renderCardSvg(
        `<path d="M10 24 Q32 8 54 24 Q32 40 10 24 Z" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
         <circle cx="32" cy="24" r="8" fill="#0284c7" stroke="#0f172a" stroke-width="1.8"/>
         <circle cx="32" cy="24" r="3.5" fill="#0f172a"/>
         <circle cx="34.5" cy="21.5" r="1.4" fill="#ffffff"/>`,
        label
      );
    case 'counter_espionage':
      return renderCardSvg(
        `<path d="M18 10 H46 V26 C46 35 32 42 32 42 C32 42 18 35 18 26 Z" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>
         <path d="M23 24 Q32 16 41 24 Q32 32 23 24 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="1.4"/>
         <circle cx="32" cy="24" r="3" fill="#facc15"/>`,
        label
      );
    default:
      return renderCardSvg(
        `<path d="M14 38 L46 10" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
         <path d="M46 10 L38 12 L44 18 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.4"/>
         <path d="M18 28 L26 36" stroke="#78350f" stroke-width="3.5" stroke-linecap="round"/>
         <path d="M12 40 L20 32" stroke="#451a03" stroke-width="4" stroke-linecap="round"/>
         <circle cx="44" cy="34" r="8" fill="#1e293b" stroke="#94a3b8" stroke-width="1.6"/>
         <path d="M40 34 Q44 30 48 34 Q44 38 40 34 Z" fill="#f87171"/>`,
        label
      );
  }
}

export function renderCardIllustration(card: CardDef, factionId?: string | null): string {
  const safeAlt = card.name.replace(/"/g, '&quot;');
  if (card.unitStats) {
    return `<img class="card-art-img" src="${getUnitIconPath(card.unitStats.symbol, factionId)}" alt="${safeAlt}" />`;
  }
  if (card.buildingType === 'port') {
    const shipPath = factionId ? FACTION_MAP[factionId]?.shipPath : undefined;
    if (shipPath) {
      return `<img class="card-art-img" src="${shipPath}" alt="${safeAlt}" />`;
    }
  }
  if (card.buildingType) {
    return getBuildingSvg(card.buildingType, safeAlt);
  }
  if (card.characterRole) {
    return getCharacterSvg(card.characterRole, safeAlt);
  }
  if (card.category === 'command') {
    return getCommandSvg(card, safeAlt);
  }
  if (card.category === 'intrigue') {
    return getIntrigueSvg(card, safeAlt);
  }
  return getCommandSvg(card, safeAlt);
}
