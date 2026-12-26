export type TutorialStepId =
  | 'inspect_region'
  | 'play_card'
  | 'move_army'
  | 'launch_battle'
  | 'battle_deploy'
  | 'battle_combat'
  | 'end_turn'
  | 'complete';

export interface TutorialStepDef {
  id: TutorialStepId;
  stepNumber: number;
  totalSteps: number;
  title: string;
  instruction: string;
  hint: string;
}

export const TUTORIAL_REGION_IDS: string[] = [
  'wessex',
  'mercia',
  'wales',
  'northumbria',
];

export const TUTORIAL_STEPS: Record<TutorialStepId, TutorialStepDef> = {
  inspect_region: {
    id: 'inspect_region',
    stepNumber: 1,
    totalSteps: 7,
    title: 'Inspect Regions, Armies & Buildings',
    instruction:
      'Wessex is selected on the left panel. Click the Buildings tab to inspect your Stone Castle, then feel free to click Mercia on the map to compare regions.',
    hint: 'Click the highlighted Buildings tab in the Region Inspector on the left.',
  },
  play_card: {
    id: 'play_card',
    stepNumber: 2,
    totalSteps: 7,
    title: 'Play a Card & Learn Rarity Symbols',
    instruction:
      'With Wessex or Mercia selected, click a Development (Farms) or Military card in your hand below. Each card shows a circular rarity symbol next to its title: grey C = Common, blue R = Rare, and purple E = Epic.',
    hint: 'Grey C (Common), Blue R (Rare), Purple E (Epic). You can play up to 3 cards per turn if you can afford their cost.',
  },
  move_army: {
    id: 'move_army',
    stepNumber: 3,
    totalSteps: 7,
    title: 'Move an Army (Costs 1 Action)',
    instruction:
      'Switch to the Armies tab in Wessex, click Select All (or pick units), then click adjacent Mercia to march your forces north. Each move spends 1 Action.',
    hint: 'You can also march straight into Wales to begin your first battle right away.',
  },
  launch_battle: {
    id: 'launch_battle',
    stepNumber: 4,
    totalSteps: 7,
    title: 'Launch a Campaign Assault',
    instruction:
      'Select your army in Mercia (or Wessex), then click adjacent Wales (Independent) or Northumbria (Scotland) and choose Attack Region! to enter a 2D Tactical Battle.',
    hint: 'Click Select All in your army panel, then click Wales or Northumbria on the map.',
  },
  battle_deploy: {
    id: 'battle_deploy',
    stepNumber: 5,
    totalSteps: 7,
    title: 'Battle — Pre-Battle Deployment',
    instruction:
      'Drag your units inside the left Deployment Zone to form your line: place infantry in front and Archers behind to fire from range. Then click Start Battle ⚔.',
    hint: 'You can also test Auto-Resolve anytime, or click Start Battle ⚔ for live tactical command.',
  },
  battle_combat: {
    id: 'battle_combat',
    stepNumber: 6,
    totalSteps: 7,
    title: 'Battle — Command, Archers & Morale',
    instruction:
      'Click or drag to select units, click ground to Move, and right-click (or click) enemies to Attack. Archers shoot from afar; flanking and losses drain enemy Morale (blue bar) until they rout!',
    hint: 'Use Pause (Space) or 2x Speed anytime. Defeat the enemy force and return to the map.',
  },
  end_turn: {
    id: 'end_turn',
    stepNumber: 7,
    totalSteps: 7,
    title: 'End Turn & Yearly Income',
    instruction:
      'Victory! Now click End Turn ▶ at the bottom-right to collect yearly Wood, Iron, Food, and Gold income, refresh your Actions and Hand, and view an End-of-Turn Chronicle event.',
    hint: 'Click End Turn ▶, then read and close the End-of-Turn Chronicle event.',
  },
  complete: {
    id: 'complete',
    stepNumber: 7,
    totalSteps: 7,
    title: 'Tutorial Complete',
    instruction:
      'You have mastered the core campaign and tactical battle mechanics of Crowns and Cards!',
    hint: 'Choose any of the 16 medieval kingdoms to begin your grand campaign.',
  },
};
