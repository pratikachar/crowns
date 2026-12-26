import { RegionDef, RegionTerrain, SeaZoneDef, Subcontinent } from '../types';

export const MAP_WIDTH = 1152;
export const MAP_HEIGHT = 864;

export const REGION_TERRAIN_LABELS: Record<RegionTerrain, string> = {
  flatland: 'Flatland',
  hilly: 'Hilly',
  forest: 'Forest',
  marshy: 'Marshy',
};

export const REGION_TERRAIN_DESCRIPTIONS: Record<RegionTerrain, string> = {
  flatland: 'Open plains & grass',
  hilly: 'More high ground',
  forest: 'More dense forests',
  marshy: 'More boggy marshes',
};

export const SUBCONTINENT_LABELS: Record<Subcontinent, string> = {
  british_isles: 'British Isles',
  western_europe: 'Western Europe',
  central_europe: 'Central Europe',
  italian_peninsula: 'Italian Peninsula',
  eastern_europe: 'Eastern Europe',
  balkans: 'Balkans',
  scandinavia: 'Scandinavia',
  africa: 'Africa',
  iberia: 'Iberia',
  levant: 'Levant',
  middle_east: 'Middle East & Anatolia',
};

export const SUBCONTINENT_ICON_PATHS: Record<Subcontinent, string> = {
  british_isles: 'assets/cities/british_isles.png',
  western_europe: 'assets/cities/western_europe.png',
  central_europe: 'assets/cities/central_europe.png',
  italian_peninsula: 'assets/cities/italian_peninsula.png',
  eastern_europe: 'assets/cities/eastern_europe.png',
  balkans: 'assets/cities/balkans.png',
  scandinavia: 'assets/cities/scandinavia.png',
  africa: 'assets/cities/africa.png',
  iberia: 'assets/cities/iberia.png',
  levant: 'assets/cities/levant.png',
  middle_east: 'assets/cities/middle_east.png',
};

// Coordinates aligned to assets/europe_map.png (1152x864)
// Specialized regional resource production (with Highlands, Alexandria, Denmark, Piedmont balance tweaks)
export const REGIONS: RegionDef[] = [
  // 1. British Isles
  { id: 'wessex', name: 'Wessex', subcontinent: 'british_isles', terrain: 'flatland', x: 276, y: 342, radius: 19, wood: 8, iron: 0, food: 18, gold: 14, neighbors: ['mercia', 'wales'], seaZones: ['english_channel', 'north_sea'], religion: 'catholic' },
  { id: 'mercia', name: 'Mercia', subcontinent: 'british_isles', terrain: 'flatland', x: 272, y: 296, radius: 19, wood: 10, iron: 4, food: 16, gold: 12, neighbors: ['wessex', 'wales', 'northumbria'], seaZones: ['north_sea', 'irish_sea'], religion: 'catholic' },
  { id: 'wales', name: 'Wales', subcontinent: 'british_isles', terrain: 'hilly', x: 236, y: 318, radius: 18, wood: 10, iron: 5, food: 10, gold: 8, neighbors: ['wessex', 'mercia'], seaZones: ['irish_sea', 'english_channel'], religion: 'catholic' },
  { id: 'northumbria', name: 'Northumbria', subcontinent: 'british_isles', terrain: 'hilly', x: 266, y: 250, radius: 19, wood: 8, iron: 0, food: 12, gold: 10, neighbors: ['mercia', 'highlands'], seaZones: ['north_sea', 'irish_sea'], religion: 'catholic' },
  { id: 'highlands', name: 'Highlands', subcontinent: 'british_isles', terrain: 'hilly', x: 254, y: 198, radius: 20, wood: 14, iron: 0, food: 10, gold: 5, neighbors: ['northumbria'], seaZones: ['north_sea', 'north_atlantic', 'irish_sea'], religion: 'catholic' },
  { id: 'belfast', name: 'Belfast', subcontinent: 'british_isles', terrain: 'hilly', x: 196, y: 250, radius: 18, wood: 10, iron: 0, food: 12, gold: 8, neighbors: ['dublin'], seaZones: ['irish_sea', 'north_atlantic'], religion: 'catholic' },
  { id: 'dublin', name: 'Dublin', subcontinent: 'british_isles', terrain: 'marshy', x: 184, y: 292, radius: 18, wood: 8, iron: 0, food: 14, gold: 14, neighbors: ['belfast'], seaZones: ['irish_sea', 'north_atlantic'], religion: 'catholic' },

  // 2. Western Europe
  { id: 'normandy', name: 'Normandy', subcontinent: 'western_europe', terrain: 'flatland', x: 286, y: 412, radius: 20, wood: 8, iron: 0, food: 22, gold: 14, neighbors: ['brittany', 'paris', 'benelux'], seaZones: ['english_channel'], religion: 'catholic' },
  { id: 'brittany', name: 'Brittany', subcontinent: 'western_europe', terrain: 'hilly', x: 238, y: 432, radius: 20, wood: 10, iron: 0, food: 12, gold: 10, neighbors: ['normandy', 'paris', 'aquitaine'], seaZones: ['english_channel', 'bay_of_biscay'], religion: 'catholic' },
  { id: 'paris', name: 'Paris', subcontinent: 'western_europe', terrain: 'flatland', x: 326, y: 436, radius: 21, wood: 6, iron: 0, food: 18, gold: 22, neighbors: ['normandy', 'brittany', 'aquitaine', 'burgundy', 'champagne', 'benelux'], seaZones: [], religion: 'catholic' },
  { id: 'aquitaine', name: 'Aquitaine', subcontinent: 'western_europe', terrain: 'flatland', x: 280, y: 492, radius: 21, wood: 8, iron: 0, food: 18, gold: 14, neighbors: ['brittany', 'paris', 'southern_france', 'pamplona'], seaZones: ['bay_of_biscay'], religion: 'catholic' },
  { id: 'southern_france', name: 'Southern France', subcontinent: 'western_europe', terrain: 'hilly', x: 344, y: 524, radius: 21, wood: 6, iron: 0, food: 16, gold: 16, neighbors: ['aquitaine', 'burgundy', 'catalonia', 'piedmont', 'genoa'], seaZones: ['gulf_of_lions'], religion: 'catholic' },
  { id: 'burgundy', name: 'Burgundy', subcontinent: 'western_europe', terrain: 'hilly', x: 376, y: 476, radius: 20, wood: 8, iron: 0, food: 16, gold: 16, neighbors: ['paris', 'champagne', 'lorraine', 'switzerland', 'piedmont', 'southern_france'], seaZones: [], religion: 'catholic' },
  { id: 'champagne', name: 'Champagne', subcontinent: 'western_europe', terrain: 'flatland', x: 368, y: 428, radius: 19, wood: 6, iron: 0, food: 16, gold: 18, neighbors: ['paris', 'benelux', 'lorraine', 'burgundy'], seaZones: [], religion: 'catholic' },
  { id: 'benelux', name: 'Benelux', subcontinent: 'western_europe', terrain: 'marshy', x: 366, y: 368, radius: 20, wood: 6, iron: 0, food: 14, gold: 20, neighbors: ['normandy', 'paris', 'champagne', 'lorraine', 'cologne', 'hamburg'], seaZones: ['north_sea', 'english_channel'], religion: 'catholic' },
  { id: 'lorraine', name: 'Lorraine', subcontinent: 'western_europe', terrain: 'forest', x: 408, y: 428, radius: 19, wood: 10, iron: 9, food: 14, gold: 12, neighbors: ['benelux', 'champagne', 'burgundy', 'cologne', 'frankfurt', 'switzerland'], seaZones: [], religion: 'catholic' },

  // 3. Central Europe
  { id: 'hamburg', name: 'Hamburg', subcontinent: 'central_europe', terrain: 'marshy', x: 454, y: 326, radius: 20, wood: 8, iron: 0, food: 12, gold: 18, neighbors: ['benelux', 'cologne', 'saxony', 'denmark'], seaZones: ['north_sea', 'baltic_sea'], religion: 'catholic' },
  { id: 'cologne', name: 'Cologne', subcontinent: 'central_europe', terrain: 'flatland', x: 426, y: 378, radius: 19, wood: 6, iron: 4, food: 14, gold: 18, neighbors: ['benelux', 'lorraine', 'hamburg', 'saxony', 'frankfurt'], seaZones: [], religion: 'catholic' },
  { id: 'frankfurt', name: 'Frankfurt', subcontinent: 'central_europe', terrain: 'flatland', x: 466, y: 416, radius: 20, wood: 8, iron: 0, food: 14, gold: 16, neighbors: ['cologne', 'lorraine', 'saxony', 'bohemia', 'switzerland'], seaZones: [], religion: 'catholic' },
  { id: 'saxony', name: 'Saxony', subcontinent: 'central_europe', terrain: 'hilly', x: 508, y: 368, radius: 21, wood: 10, iron: 6, food: 14, gold: 16, neighbors: ['hamburg', 'cologne', 'frankfurt', 'bohemia', 'prussia', 'warsaw'], seaZones: ['baltic_sea'], religion: 'catholic' },
  { id: 'bohemia', name: 'Bohemia', subcontinent: 'central_europe', terrain: 'hilly', x: 534, y: 434, radius: 20, wood: 10, iron: 9, food: 16, gold: 14, neighbors: ['frankfurt', 'saxony', 'warsaw', 'hungary', 'trieste', 'switzerland'], seaZones: [], religion: 'catholic' },
  { id: 'switzerland', name: 'Switzerland', subcontinent: 'central_europe', terrain: 'hilly', x: 438, y: 482, radius: 19, wood: 12, iron: 0, food: 10, gold: 12, neighbors: ['burgundy', 'lorraine', 'frankfurt', 'bohemia', 'piedmont', 'milan', 'venice'], seaZones: [], religion: 'catholic' },
  { id: 'prussia', name: 'Prussia', subcontinent: 'central_europe', terrain: 'forest', x: 586, y: 326, radius: 21, wood: 12, iron: 0, food: 14, gold: 12, neighbors: ['saxony', 'warsaw', 'lithuania'], seaZones: ['baltic_sea'], religion: 'catholic' },

  // 4. Italian Peninsula
  { id: 'piedmont', name: 'Piedmont', subcontinent: 'italian_peninsula', terrain: 'hilly', x: 424, y: 526, radius: 18, wood: 8, iron: 4, food: 14, gold: 14, neighbors: ['southern_france', 'burgundy', 'switzerland', 'milan', 'genoa'], seaZones: [], religion: 'catholic' },
  { id: 'genoa', name: 'Genoa', subcontinent: 'italian_peninsula', terrain: 'hilly', x: 446, y: 552, radius: 17, wood: 8, iron: 0, food: 10, gold: 20, neighbors: ['southern_france', 'piedmont', 'milan', 'tuscany'], seaZones: ['ligurian_sea'], religion: 'catholic' },
  { id: 'milan', name: 'Milan', subcontinent: 'italian_peninsula', terrain: 'flatland', x: 468, y: 518, radius: 19, wood: 6, iron: 6, food: 18, gold: 18, neighbors: ['switzerland', 'piedmont', 'genoa', 'tuscany', 'venice'], seaZones: [], religion: 'catholic' },
  { id: 'venice', name: 'Venice', subcontinent: 'italian_peninsula', terrain: 'marshy', x: 508, y: 526, radius: 18, wood: 8, iron: 0, food: 12, gold: 22, neighbors: ['switzerland', 'milan', 'tuscany', 'trieste'], seaZones: ['adriatic_sea'], religion: 'catholic' },
  { id: 'trieste', name: 'Trieste', subcontinent: 'italian_peninsula', terrain: 'hilly', x: 544, y: 514, radius: 18, wood: 10, iron: 0, food: 10, gold: 14, neighbors: ['bohemia', 'venice', 'croatia', 'hungary'], seaZones: ['adriatic_sea'], religion: 'catholic' },
  { id: 'tuscany', name: 'Tuscany', subcontinent: 'italian_peninsula', terrain: 'hilly', x: 484, y: 566, radius: 18, wood: 8, iron: 0, food: 14, gold: 16, neighbors: ['genoa', 'milan', 'venice', 'rome'], seaZones: ['ligurian_sea', 'tyrrhenian_sea'], religion: 'catholic' },
  { id: 'rome', name: 'Rome', subcontinent: 'italian_peninsula', terrain: 'flatland', x: 508, y: 602, radius: 19, wood: 6, iron: 0, food: 14, gold: 18, neighbors: ['tuscany', 'naples'], seaZones: ['tyrrhenian_sea', 'adriatic_sea'], religion: 'catholic' },
  { id: 'naples', name: 'Naples', subcontinent: 'italian_peninsula', terrain: 'hilly', x: 546, y: 636, radius: 19, wood: 6, iron: 0, food: 18, gold: 14, neighbors: ['rome', 'sicily'], seaZones: ['tyrrhenian_sea', 'adriatic_sea', 'ionian_sea'], religion: 'catholic' },
  { id: 'sicily', name: 'Sicily', subcontinent: 'italian_peninsula', terrain: 'hilly', x: 534, y: 684, radius: 19, wood: 0, iron: 0, food: 20, gold: 14, neighbors: ['naples'], seaZones: ['tyrrhenian_sea', 'strait_of_sicily', 'ionian_sea'], religion: 'catholic' },
  { id: 'sardinia', name: 'Sardinia', subcontinent: 'italian_peninsula', terrain: 'hilly', x: 430, y: 626, radius: 18, wood: 6, iron: 4, food: 10, gold: 10, neighbors: [], seaZones: ['ligurian_sea', 'tyrrhenian_sea', 'western_mediterranean'], religion: 'catholic' },

  // 5. Eastern Europe
  { id: 'estonia', name: 'Estonia', subcontinent: 'eastern_europe', terrain: 'marshy', x: 686, y: 198, radius: 20, wood: 12, iron: 0, food: 12, gold: 10, neighbors: ['livonia', 'novgorod'], seaZones: ['baltic_sea'], religion: 'catholic' },
  { id: 'livonia', name: 'Livonia', subcontinent: 'eastern_europe', terrain: 'forest', x: 676, y: 246, radius: 20, wood: 12, iron: 0, food: 12, gold: 12, neighbors: ['estonia', 'lithuania', 'novgorod', 'smolensk'], seaZones: ['baltic_sea'], religion: 'catholic' },
  { id: 'lithuania', name: 'Lithuania', subcontinent: 'eastern_europe', terrain: 'forest', x: 662, y: 296, radius: 21, wood: 15, iron: 0, food: 14, gold: 8, neighbors: ['prussia', 'livonia', 'warsaw', 'smolensk', 'kiev'], seaZones: ['baltic_sea'], religion: 'catholic' },
  { id: 'warsaw', name: 'Warsaw', subcontinent: 'eastern_europe', terrain: 'flatland', x: 614, y: 376, radius: 21, wood: 10, iron: 0, food: 18, gold: 12, neighbors: ['saxony', 'bohemia', 'prussia', 'lithuania', 'kiev', 'hungary'], seaZones: [], religion: 'catholic' },
  { id: 'novgorod', name: 'Novgorod', subcontinent: 'eastern_europe', terrain: 'marshy', x: 772, y: 186, radius: 22, wood: 14, iron: 0, food: 12, gold: 16, neighbors: ['estonia', 'livonia', 'smolensk', 'moscow'], seaZones: ['baltic_sea'], religion: 'orthodox' },
  { id: 'smolensk', name: 'Smolensk', subcontinent: 'eastern_europe', terrain: 'forest', x: 756, y: 282, radius: 21, wood: 14, iron: 0, food: 14, gold: 10, neighbors: ['livonia', 'lithuania', 'novgorod', 'moscow', 'chernigov', 'kiev'], seaZones: [], religion: 'orthodox' },
  { id: 'moscow', name: 'Moscow', subcontinent: 'eastern_europe', terrain: 'forest', x: 858, y: 254, radius: 22, wood: 12, iron: 0, food: 14, gold: 14, neighbors: ['novgorod', 'smolensk', 'chernigov', 'volga', 'western_siberia'], seaZones: [], religion: 'orthodox' },
  { id: 'kiev', name: 'Kiev', subcontinent: 'eastern_europe', terrain: 'flatland', x: 738, y: 386, radius: 22, wood: 8, iron: 0, food: 24, gold: 14, neighbors: ['warsaw', 'lithuania', 'smolensk', 'chernigov', 'wallachia', 'crimea'], seaZones: [], religion: 'orthodox' },
  { id: 'chernigov', name: 'Chernigov', subcontinent: 'eastern_europe', terrain: 'flatland', x: 816, y: 358, radius: 21, wood: 10, iron: 0, food: 18, gold: 10, neighbors: ['smolensk', 'moscow', 'kiev', 'volga', 'crimea'], seaZones: [], religion: 'orthodox' },
  { id: 'volga', name: 'Volga', subcontinent: 'eastern_europe', terrain: 'flatland', x: 956, y: 324, radius: 23, wood: 0, iron: 0, food: 16, gold: 12, neighbors: ['moscow', 'chernigov', 'western_siberia', 'caucasus', 'crimea'], seaZones: [], religion: 'orthodox' },
  { id: 'western_siberia', name: 'Western Siberia', subcontinent: 'eastern_europe', terrain: 'forest', x: 1026, y: 200, radius: 24, wood: 12, iron: 4, food: 10, gold: 8, neighbors: ['moscow', 'volga'], seaZones: [], religion: 'orthodox' },

  // 6. Balkans
  { id: 'hungary', name: 'Hungary', subcontinent: 'balkans', terrain: 'flatland', x: 612, y: 476, radius: 21, wood: 8, iron: 0, food: 24, gold: 14, neighbors: ['bohemia', 'warsaw', 'trieste', 'croatia', 'serbia', 'wallachia'], seaZones: [], religion: 'catholic' },
  { id: 'croatia', name: 'Croatia', subcontinent: 'balkans', terrain: 'hilly', x: 582, y: 540, radius: 19, wood: 12, iron: 0, food: 12, gold: 10, neighbors: ['trieste', 'hungary', 'serbia'], seaZones: ['adriatic_sea'], religion: 'catholic' },
  { id: 'serbia', name: 'Serbia', subcontinent: 'balkans', terrain: 'hilly', x: 638, y: 566, radius: 20, wood: 10, iron: 8, food: 12, gold: 12, neighbors: ['hungary', 'croatia', 'wallachia', 'bulgaria', 'greece'], seaZones: ['adriatic_sea'], religion: 'orthodox' },
  { id: 'wallachia', name: 'Wallachia', subcontinent: 'balkans', terrain: 'flatland', x: 708, y: 514, radius: 21, wood: 10, iron: 0, food: 18, gold: 10, neighbors: ['hungary', 'kiev', 'serbia', 'bulgaria', 'crimea'], seaZones: ['black_sea'], religion: 'orthodox' },
  { id: 'bulgaria', name: 'Bulgaria', subcontinent: 'balkans', terrain: 'hilly', x: 712, y: 574, radius: 20, wood: 10, iron: 0, food: 18, gold: 12, neighbors: ['wallachia', 'serbia', 'greece', 'constantinople'], seaZones: ['black_sea'], religion: 'orthodox' },
  { id: 'greece', name: 'Greece', subcontinent: 'balkans', terrain: 'hilly', x: 682, y: 654, radius: 20, wood: 6, iron: 0, food: 12, gold: 14, neighbors: ['serbia', 'bulgaria', 'constantinople'], seaZones: ['ionian_sea', 'aegean_sea'], religion: 'orthodox' },
  { id: 'constantinople', name: 'Constantinople', subcontinent: 'balkans', terrain: 'hilly', x: 774, y: 602, radius: 20, wood: 6, iron: 0, food: 14, gold: 22, neighbors: ['bulgaria', 'greece', 'nicaea'], seaZones: ['black_sea', 'aegean_sea'], religion: 'orthodox' },
  { id: 'nicaea', name: 'Nicaea', subcontinent: 'balkans', terrain: 'hilly', x: 818, y: 636, radius: 19, wood: 8, iron: 0, food: 16, gold: 14, neighbors: ['constantinople', 'anatolia', 'trebizond'], seaZones: ['aegean_sea', 'black_sea'], religion: 'orthodox' },
  { id: 'trebizond', name: 'Trebizond', subcontinent: 'balkans', terrain: 'hilly', x: 946, y: 588, radius: 20, wood: 8, iron: 4, food: 12, gold: 16, neighbors: ['nicaea', 'anatolia', 'armenia', 'caucasus'], seaZones: ['black_sea'], religion: 'orthodox' },

  // 7. Scandinavia
  { id: 'denmark', name: 'Denmark', subcontinent: 'scandinavia', terrain: 'flatland', x: 472, y: 260, radius: 19, wood: 10, iron: 0, food: 12, gold: 10, neighbors: ['hamburg', 'sweden'], seaZones: ['north_sea', 'danish_sea', 'baltic_sea'], religion: 'catholic' },
  { id: 'norway', name: 'Norway', subcontinent: 'scandinavia', terrain: 'hilly', x: 456, y: 146, radius: 22, wood: 14, iron: 4, food: 10, gold: 10, neighbors: ['sweden'], seaZones: ['norwegian_sea', 'north_sea', 'danish_sea'], religion: 'catholic' },
  { id: 'sweden', name: 'Sweden', subcontinent: 'scandinavia', terrain: 'forest', x: 546, y: 174, radius: 22, wood: 15, iron: 9, food: 12, gold: 10, neighbors: ['norway', 'denmark'], seaZones: ['danish_sea', 'baltic_sea'], religion: 'catholic' },

  // 8. Africa
  { id: 'maghreb', name: 'Maghreb', subcontinent: 'africa', terrain: 'hilly', x: 168, y: 744, radius: 22, wood: 6, iron: 4, food: 14, gold: 16, neighbors: ['algiers', 'granada'], seaZones: ['strait_of_gibraltar', 'african_sea', 'north_atlantic'], religion: 'sunni' },
  { id: 'algiers', name: 'Algiers', subcontinent: 'africa', terrain: 'hilly', x: 308, y: 728, radius: 21, wood: 6, iron: 0, food: 14, gold: 14, neighbors: ['maghreb', 'tunis'], seaZones: ['african_sea', 'western_mediterranean'], religion: 'sunni' },
  { id: 'tunis', name: 'Tunis', subcontinent: 'africa', terrain: 'flatland', x: 426, y: 728, radius: 21, wood: 0, iron: 0, food: 16, gold: 16, neighbors: ['algiers', 'libya'], seaZones: ['western_mediterranean', 'strait_of_sicily', 'gulf_of_libya'], religion: 'sunni' },
  { id: 'libya', name: 'Libya', subcontinent: 'africa', terrain: 'flatland', x: 598, y: 796, radius: 22, wood: 0, iron: 0, food: 10, gold: 10, neighbors: ['tunis', 'alexandria'], seaZones: ['gulf_of_libya'], religion: 'sunni' },
  { id: 'alexandria', name: 'Alexandria', subcontinent: 'africa', terrain: 'marshy', x: 858, y: 782, radius: 20, wood: 6, iron: 0, food: 16, gold: 22, neighbors: ['libya', 'cairo'], seaZones: ['gulf_of_libya', 'levantine_sea'], religion: 'sunni' },
  { id: 'cairo', name: 'Cairo', subcontinent: 'africa', terrain: 'flatland', x: 916, y: 818, radius: 20, wood: 0, iron: 0, food: 25, gold: 18, neighbors: ['alexandria', 'sinai_peninsula'], seaZones: ['levantine_sea'], religion: 'sunni' },

  // 9. Iberia
  { id: 'pamplona', name: 'Pamplona', subcontinent: 'iberia', terrain: 'hilly', x: 216, y: 530, radius: 18, wood: 10, iron: 5, food: 12, gold: 8, neighbors: ['aquitaine', 'catalonia', 'leon', 'toledo'], seaZones: ['bay_of_biscay'], religion: 'catholic' },
  { id: 'catalonia', name: 'Catalonia', subcontinent: 'iberia', terrain: 'hilly', x: 274, y: 558, radius: 19, wood: 8, iron: 8, food: 14, gold: 16, neighbors: ['southern_france', 'pamplona', 'valencia', 'toledo'], seaZones: ['gulf_of_lions', 'gulf_of_valencia'], religion: 'catholic' },
  { id: 'leon', name: 'Leon', subcontinent: 'iberia', terrain: 'hilly', x: 156, y: 536, radius: 19, wood: 8, iron: 4, food: 14, gold: 10, neighbors: ['pamplona', 'toledo', 'porto'], seaZones: ['bay_of_biscay', 'western_spanish_sea'], religion: 'catholic' },
  { id: 'porto', name: 'Porto', subcontinent: 'iberia', terrain: 'flatland', x: 110, y: 562, radius: 18, wood: 8, iron: 0, food: 14, gold: 14, neighbors: ['leon', 'lisbon', 'toledo'], seaZones: ['western_spanish_sea'], religion: 'catholic' },
  { id: 'lisbon', name: 'Lisbon', subcontinent: 'iberia', terrain: 'flatland', x: 104, y: 616, radius: 18, wood: 6, iron: 0, food: 14, gold: 16, neighbors: ['porto', 'toledo', 'cordoba'], seaZones: ['western_spanish_sea', 'strait_of_gibraltar'], religion: 'catholic' },
  { id: 'toledo', name: 'Toledo', subcontinent: 'iberia', terrain: 'flatland', x: 182, y: 588, radius: 20, wood: 6, iron: 6, food: 14, gold: 12, neighbors: ['pamplona', 'catalonia', 'leon', 'porto', 'lisbon', 'cordoba', 'valencia'], seaZones: [], religion: 'catholic' },
  { id: 'valencia', name: 'Valencia', subcontinent: 'iberia', terrain: 'flatland', x: 242, y: 604, radius: 19, wood: 0, iron: 0, food: 18, gold: 16, neighbors: ['catalonia', 'toledo', 'granada', 'cordoba'], seaZones: ['gulf_of_valencia'], religion: 'sunni' },
  { id: 'cordoba', name: 'Cordoba', subcontinent: 'iberia', terrain: 'flatland', x: 164, y: 640, radius: 19, wood: 0, iron: 0, food: 18, gold: 14, neighbors: ['lisbon', 'toledo', 'valencia', 'granada'], seaZones: ['strait_of_gibraltar'], religion: 'sunni' },
  { id: 'granada', name: 'Granada', subcontinent: 'iberia', terrain: 'hilly', x: 206, y: 658, radius: 19, wood: 0, iron: 0, food: 14, gold: 16, neighbors: ['cordoba', 'valencia', 'maghreb'], seaZones: ['strait_of_gibraltar', 'african_sea'], religion: 'sunni' },

  // 10. Levant
  { id: 'antioch', name: 'Antioch', subcontinent: 'levant', terrain: 'flatland', x: 968, y: 678, radius: 19, wood: 8, iron: 0, food: 16, gold: 16, neighbors: ['anatolia', 'edessa', 'syria', 'jerusalem'], seaZones: ['levantine_sea'], sacred: true, religion: 'sunni' },
  { id: 'cyprus', name: 'Cyprus', subcontinent: 'levant', terrain: 'hilly', x: 898, y: 682, radius: 17, wood: 8, iron: 0, food: 14, gold: 14, neighbors: [], seaZones: ['levantine_sea', 'aegean_sea'], religion: 'orthodox' },
  { id: 'jerusalem', name: 'Jerusalem', subcontinent: 'levant', terrain: 'hilly', x: 958, y: 756, radius: 19, wood: 0, iron: 0, food: 14, gold: 16, neighbors: ['antioch', 'syria', 'sinai_peninsula', 'arabia'], seaZones: ['levantine_sea'], sacred: true, religion: 'sunni' },

  // 11. Middle East & Anatolia
  { id: 'anatolia', name: 'Anatolia', subcontinent: 'middle_east', terrain: 'flatland', x: 884, y: 636, radius: 21, wood: 8, iron: 0, food: 16, gold: 12, neighbors: ['nicaea', 'trebizond', 'armenia', 'edessa', 'antioch'], seaZones: ['levantine_sea', 'aegean_sea'], religion: 'sunni' },
  { id: 'armenia', name: 'Armenia', subcontinent: 'middle_east', terrain: 'hilly', x: 1026, y: 604, radius: 21, wood: 8, iron: 9, food: 12, gold: 12, neighbors: ['trebizond', 'anatolia', 'caucasus', 'edessa'], seaZones: [], religion: 'orthodox' },
  { id: 'edessa', name: 'Edessa', subcontinent: 'middle_east', terrain: 'flatland', x: 1024, y: 666, radius: 20, wood: 0, iron: 0, food: 14, gold: 10, neighbors: ['anatolia', 'armenia', 'antioch', 'syria'], seaZones: [], religion: 'sunni' },
  { id: 'syria', name: 'Syria', subcontinent: 'middle_east', terrain: 'flatland', x: 1024, y: 726, radius: 21, wood: 0, iron: 0, food: 14, gold: 18, neighbors: ['antioch', 'edessa', 'jerusalem', 'arabia'], seaZones: [], religion: 'sunni' },
  { id: 'sinai_peninsula', name: 'Sinai Peninsula', subcontinent: 'middle_east', terrain: 'flatland', x: 960, y: 814, radius: 19, wood: 0, iron: 0, food: 10, gold: 8, neighbors: ['cairo', 'jerusalem', 'arabia'], seaZones: ['levantine_sea'], religion: 'sunni' },
  { id: 'arabia', name: 'Arabia', subcontinent: 'middle_east', terrain: 'flatland', x: 1048, y: 804, radius: 22, wood: 0, iron: 0, food: 10, gold: 12, neighbors: ['jerusalem', 'syria', 'sinai_peninsula'], seaZones: [], religion: 'sunni' },
  { id: 'caucasus', name: 'Caucasus', subcontinent: 'middle_east', terrain: 'hilly', x: 1014, y: 520, radius: 22, wood: 10, iron: 4, food: 12, gold: 8, neighbors: ['volga', 'crimea', 'trebizond', 'armenia'], seaZones: ['black_sea'], religion: 'orthodox' },
  { id: 'crimea', name: 'Crimea', subcontinent: 'middle_east', terrain: 'flatland', x: 868, y: 462, radius: 20, wood: 0, iron: 0, food: 16, gold: 14, neighbors: ['kiev', 'chernigov', 'volga', 'wallachia', 'caucasus'], seaZones: ['black_sea'], religion: 'orthodox' },
];

export const REGION_MAP: Record<string, RegionDef> = Object.fromEntries(
  REGIONS.map((r) => [r.id, r])
);

export const SEA_ZONES: SeaZoneDef[] = [
  {
    id: 'north_atlantic', name: 'North Atlantic', x: 98, y: 260,
    neighbors: ['norwegian_sea', 'irish_sea', 'bay_of_biscay', 'western_spanish_sea'],
    adjacentRegions: ['highlands', 'belfast', 'dublin', 'maghreb'],
    polygon: [[24, 30], [260, 30], [240, 175], [160, 225], [136, 325], [190, 365], [130, 440], [24, 480]],
  },
  {
    id: 'norwegian_sea', name: 'Norwegian Sea', x: 352, y: 108,
    neighbors: ['north_atlantic', 'north_sea'],
    adjacentRegions: ['norway'],
    polygon: [[260, 30], [450, 30], [420, 115], [405, 195], [295, 195], [240, 175]],
  },
  {
    id: 'north_sea', name: 'North Sea', x: 366, y: 268,
    neighbors: ['norwegian_sea', 'english_channel', 'danish_sea'],
    adjacentRegions: ['highlands', 'northumbria', 'mercia', 'wessex', 'benelux', 'hamburg', 'denmark', 'norway'],
    polygon: [[295, 195], [415, 195], [455, 225], [440, 305], [375, 340], [320, 345], [300, 260]],
  },
  {
    id: 'danish_sea', name: 'Danish Sea', x: 484, y: 214,
    neighbors: ['north_sea', 'baltic_sea'],
    adjacentRegions: ['denmark', 'norway', 'sweden'],
    polygon: [[430, 190], [515, 190], [540, 235], [495, 250], [450, 235]],
  },
  {
    id: 'baltic_sea', name: 'Baltic Sea', x: 592, y: 246,
    neighbors: ['danish_sea'],
    adjacentRegions: ['denmark', 'sweden', 'hamburg', 'saxony', 'prussia', 'lithuania', 'livonia', 'estonia', 'novgorod'],
    polygon: [[505, 245], [565, 200], [635, 165], [705, 170], [665, 235], [640, 295], [535, 305], [495, 285]],
  },
  {
    id: 'irish_sea', name: 'Irish Sea', x: 226, y: 278,
    neighbors: ['north_atlantic', 'english_channel'],
    adjacentRegions: ['highlands', 'northumbria', 'mercia', 'wales', 'belfast', 'dublin'],
    polygon: [[202, 218], [248, 220], [246, 295], [232, 340], [195, 335], [202, 265]],
  },
  {
    id: 'english_channel', name: 'English Channel', x: 264, y: 376,
    neighbors: ['north_sea', 'irish_sea', 'bay_of_biscay'],
    adjacentRegions: ['wessex', 'wales', 'benelux', 'normandy', 'brittany'],
    polygon: [[195, 352], [315, 355], [355, 365], [325, 395], [230, 405], [190, 385]],
  },
  {
    id: 'bay_of_biscay', name: 'Bay of Biscay', x: 188, y: 466,
    neighbors: ['english_channel', 'north_atlantic', 'western_spanish_sea'],
    adjacentRegions: ['brittany', 'aquitaine', 'pamplona', 'leon'],
    polygon: [[110, 420], [225, 420], [260, 470], [250, 515], [135, 515], [100, 495]],
  },
  {
    id: 'western_spanish_sea', name: 'Western Spanish Sea', x: 56, y: 610,
    neighbors: ['north_atlantic', 'bay_of_biscay', 'strait_of_gibraltar'],
    adjacentRegions: ['leon', 'porto', 'lisbon'],
    polygon: [[24, 480], [115, 505], [90, 645], [110, 685], [24, 710]],
  },
  {
    id: 'strait_of_gibraltar', name: 'Strait of Gibraltar', x: 158, y: 684,
    neighbors: ['western_spanish_sea', 'african_sea'],
    adjacentRegions: ['lisbon', 'cordoba', 'granada', 'maghreb'],
    polygon: [[95, 650], [200, 665], [215, 705], [95, 708]],
  },
  {
    id: 'african_sea', name: 'African Sea', x: 268, y: 684,
    neighbors: ['strait_of_gibraltar', 'gulf_of_valencia', 'western_mediterranean'],
    adjacentRegions: ['granada', 'maghreb', 'algiers'],
    polygon: [[205, 665], [310, 655], [335, 675], [330, 708], [215, 708]],
  },
  {
    id: 'gulf_of_valencia', name: 'Gulf of Valencia', x: 318, y: 616,
    neighbors: ['african_sea', 'gulf_of_lions', 'western_mediterranean'],
    adjacentRegions: ['catalonia', 'valencia'],
    polygon: [[265, 580], [345, 575], [360, 635], [330, 665], [265, 645]],
  },
  {
    id: 'gulf_of_lions', name: 'Gulf of Lions', x: 366, y: 566,
    neighbors: ['gulf_of_valencia', 'ligurian_sea', 'western_mediterranean'],
    adjacentRegions: ['southern_france', 'catalonia'],
    polygon: [[305, 535], [405, 535], [405, 610], [360, 625], [320, 585]],
  },
  {
    id: 'ligurian_sea', name: 'Ligurian Sea', x: 428, y: 578,
    neighbors: ['gulf_of_lions', 'tyrrhenian_sea', 'western_mediterranean'],
    adjacentRegions: ['genoa', 'tuscany', 'sardinia'],
    polygon: [[402, 545], [468, 558], [468, 602], [435, 612], [402, 608]],
  },
  {
    id: 'western_mediterranean', name: 'Western Mediterranean', x: 376, y: 668,
    neighbors: ['african_sea', 'gulf_of_valencia', 'gulf_of_lions', 'ligurian_sea', 'strait_of_sicily', 'tyrrhenian_sea'],
    adjacentRegions: ['algiers', 'tunis', 'sardinia'],
    polygon: [[330, 635], [415, 625], [450, 665], [445, 708], [330, 708]],
  },
  {
    id: 'tyrrhenian_sea', name: 'Tyrrhenian Sea', x: 486, y: 638,
    neighbors: ['ligurian_sea', 'western_mediterranean', 'strait_of_sicily', 'ionian_sea'],
    adjacentRegions: ['tuscany', 'rome', 'naples', 'sicily', 'sardinia'],
    polygon: [[450, 600], [500, 595], [538, 650], [520, 678], [452, 675]],
  },
  {
    id: 'strait_of_sicily', name: 'Strait of Sicily', x: 486, y: 718,
    neighbors: ['western_mediterranean', 'tyrrhenian_sea', 'gulf_of_libya', 'ionian_sea'],
    adjacentRegions: ['sicily', 'tunis'],
    polygon: [[445, 680], [530, 688], [545, 745], [480, 755], [445, 715]],
  },
  {
    id: 'gulf_of_libya', name: 'Gulf of Libya', x: 638, y: 742,
    neighbors: ['strait_of_sicily', 'ionian_sea', 'levantine_sea'],
    adjacentRegions: ['tunis', 'libya', 'alexandria'],
    polygon: [[540, 710], [720, 712], [800, 735], [790, 785], [545, 780]],
  },
  {
    id: 'adriatic_sea', name: 'Adriatic Sea', x: 566, y: 586,
    neighbors: ['ionian_sea'],
    adjacentRegions: ['venice', 'trieste', 'croatia', 'serbia', 'rome', 'naples'],
    polygon: [[510, 526], [560, 525], [625, 610], [635, 645], [585, 650], [528, 580]],
  },
  {
    id: 'ionian_sea', name: 'Ionian Sea', x: 616, y: 684,
    neighbors: ['adriatic_sea', 'tyrrhenian_sea', 'strait_of_sicily', 'gulf_of_libya', 'aegean_sea'],
    adjacentRegions: ['naples', 'sicily', 'greece'],
    polygon: [[548, 650], [655, 645], [685, 705], [670, 720], [545, 715]],
  },
  {
    id: 'aegean_sea', name: 'Aegean Sea', x: 742, y: 664,
    neighbors: ['ionian_sea', 'black_sea', 'levantine_sea'],
    adjacentRegions: ['greece', 'constantinople', 'nicaea', 'anatolia', 'cyprus'],
    polygon: [[690, 618], [785, 612], [805, 695], [785, 718], [695, 715]],
  },
  {
    id: 'levantine_sea', name: 'Levantine Sea', x: 848, y: 732,
    neighbors: ['gulf_of_libya', 'aegean_sea'],
    adjacentRegions: ['alexandria', 'cairo', 'sinai_peninsula', 'jerusalem', 'antioch', 'cyprus', 'anatolia'],
    polygon: [[792, 695], [845, 672], [945, 680], [942, 775], [795, 772]],
  },
  {
    id: 'black_sea', name: 'Black Sea', x: 854, y: 538,
    neighbors: ['aegean_sea'],
    adjacentRegions: ['wallachia', 'bulgaria', 'constantinople', 'nicaea', 'trebizond', 'caucasus', 'crimea'],
    polygon: [[765, 500], [840, 480], [945, 495], [980, 545], [925, 582], [790, 590], [762, 550]],
  },
];

export const SEA_ZONE_MAP: Record<string, SeaZoneDef> = Object.fromEntries(
  SEA_ZONES.map((s) => [s.id, s])
);
