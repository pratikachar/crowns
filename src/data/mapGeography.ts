// Historical European & Mediterranean parchment map geography
// Aligned precisely to REGIONS coordinates in mapData.ts (1420 x 1040 world space)

export interface LandmassDef {
  id: string;
  points: [number, number][];
}

export interface MountainRangeDef {
  name: string;
  peaks: [number, number, number][]; // [x, y, size]
}

export interface ForestClusterDef {
  name: string;
  trees: [number, number, number][]; // [x, y, size]
}

export interface RiverDef {
  name: string;
  points: [number, number][];
}

export const LANDMASSES: LandmassDef[] = [
  // Great Britain
  {
    id: 'great_britain',
    points: [
      [310, 192], [344, 198], [362, 232], [358, 266], [372, 294],
      [378, 336], [392, 376], [388, 408], [352, 422], [306, 422],
      [274, 408], [268, 380], [282, 354], [304, 338], [306, 304],
      [294, 268], [288, 232], [296, 206],
    ],
  },
  // Ireland
  {
    id: 'ireland',
    points: [
      [226, 256], [260, 264], [268, 296], [264, 336], [250, 366],
      [216, 368], [202, 342], [204, 302], [212, 272],
    ],
  },
  // Scandinavia (Norway + Sweden + Finland edge)
  {
    id: 'scandinavia',
    points: [
      [538, 80], [608, 72], [684, 88], [748, 126], [776, 178],
      [756, 224], [724, 244], [692, 256], [658, 258], [628, 222],
      [598, 214], [566, 228], [526, 218], [504, 186], [508, 138],
      [520, 102],
    ],
  },
  // Denmark Jutland + Isles
  {
    id: 'denmark_peninsula',
    points: [
      [564, 256], [602, 258], [620, 286], [614, 316], [592, 336],
      [564, 334], [554, 302], [556, 274],
    ],
  },
  // Continental Europe + Iberia + Italy + Balkans + Eastern Europe + Anatolia + Middle East
  {
    id: 'mainland_eurasia',
    points: [
      // Start at Iberian Atlantic northwest
      [152, 616], [198, 598], [256, 600], [312, 598],
      // Bay of Biscay up to Brittany & Normandy
      [338, 574], [332, 534], [286, 502], [284, 468], [326, 452],
      [368, 438], [412, 436], [442, 412], [468, 386], [516, 376],
      // Northern German coast & Baltic
      [548, 346], [592, 336], [636, 356], [682, 354], [726, 340],
      [774, 334], [798, 296], [804, 250], [834, 214], [892, 206],
      [964, 184], [1064, 166], [1220, 178], [1345, 220],
      // Eastern edge of map (Siberia, Volga, Caucasus, Persia, Arabia)
      [1385, 360], [1385, 560], [1385, 760], [1385, 985],
      [1185, 995], [1110, 992],
      // Sinai & Levantine coast northward
      [1086, 944], [1114, 902], [1116, 850], [1116, 796],
      // Southern Anatolia coast westward
      [1082, 774], [1024, 774], [972, 764], [948, 728], [954, 696],
      // Black Sea southern, eastern, northern, western shores
      [996, 678], [1062, 668], [1124, 646], [1174, 612],
      [1156, 564], [1096, 538], [1048, 558], [1006, 552],
      [958, 556], [912, 588], [902, 636], [916, 674],
      // Constantinople & Aegean / Greece
      [898, 692], [872, 712], [866, 756], [836, 782], [802, 762],
      [796, 716], [768, 678],
      // Adriatic eastern coast up to Trieste & Venice
      [742, 636], [712, 594], [678, 548], [648, 552], [628, 586],
      // Italian Peninsula (boot)
      [646, 626], [676, 672], [708, 712], [700, 748], [674, 766],
      [656, 744], [634, 714], [602, 678], [576, 646], [548, 634],
      // Ligurian & French Riviera
      [512, 624], [474, 614], [430, 618],
      // Iberian Mediterranean coast down to Gibraltar
      [402, 648], [382, 686], [362, 732], [326, 784], [282, 796],
      [234, 788], [198, 768], [156, 750], [148, 706], [152, 656],
    ],
  },
  // Sicily
  {
    id: 'sicily',
    points: [
      [626, 770], [674, 768], [680, 796], [656, 814], [622, 798],
    ],
  },
  // Sardinia & Corsica
  {
    id: 'sardinia',
    points: [
      [534, 684], [556, 688], [562, 720], [558, 754], [534, 756],
      [524, 728], [526, 700],
    ],
  },
  // Cyprus
  {
    id: 'cyprus',
    points: [
      [1044, 818], [1072, 808], [1096, 816], [1082, 834], [1050, 832],
    ],
  },
  // Crete (visual flavor island)
  {
    id: 'crete',
    points: [
      [856, 814], [918, 816], [922, 828], [860, 828],
    ],
  },
  // North Africa (Maghreb, Algiers, Tunis, Libya, Egypt)
  {
    id: 'north_africa',
    points: [
      [70, 845], [164, 824], [234, 818], [298, 828], [374, 836],
      [454, 836], [534, 832], [588, 838], [608, 868], [658, 892],
      [738, 896], [824, 896], [906, 892], [976, 894], [1036, 906],
      [1086, 922], [1110, 992], [1065, 1020], [70, 1020],
    ],
  },
];

// Classic medieval parchment mountain ranges (visual flavor)
export const MOUNTAIN_RANGES: MountainRangeDef[] = [
  {
    name: 'Alps',
    peaks: [
      [514, 554, 12], [536, 546, 15], [558, 544, 16], [582, 540, 16],
      [608, 544, 15], [634, 538, 14], [656, 534, 12], [546, 560, 11],
      [574, 556, 12], [602, 556, 11],
    ],
  },
  {
    name: 'Pyrenees',
    peaks: [
      [318, 608, 11], [340, 614, 13], [362, 620, 13], [384, 624, 11],
    ],
  },
  {
    name: 'Carpathians',
    peaks: [
      [732, 488, 11], [760, 486, 13], [790, 496, 13], [816, 514, 13],
      [826, 542, 12], [812, 568, 11],
    ],
  },
  {
    name: 'Apennines',
    peaks: [
      [584, 616, 10], [608, 646, 10], [634, 672, 10], [658, 704, 10],
    ],
  },
  {
    name: 'Balkans',
    peaks: [
      [764, 604, 11], [796, 618, 12], [830, 626, 12], [860, 644, 11],
      [818, 668, 11],
    ],
  },
  {
    name: 'Caucasus',
    peaks: [
      [1156, 578, 14], [1182, 594, 16], [1212, 610, 16], [1244, 624, 14],
      [1194, 624, 12],
    ],
  },
  {
    name: 'Taurus & Anatolia',
    peaks: [
      [1018, 750, 12], [1048, 754, 13], [1082, 750, 13], [1114, 738, 12],
      [1168, 712, 13], [1198, 722, 12],
    ],
  },
  {
    name: 'Scandinavian',
    peaks: [
      [540, 126, 12], [552, 152, 13], [546, 180, 13], [574, 138, 11],
    ],
  },
  {
    name: 'Highlands',
    peaks: [
      [312, 214, 10], [334, 218, 11], [322, 240, 10],
    ],
  },
  {
    name: 'Atlas',
    peaks: [
      [182, 872, 12], [216, 876, 13], [256, 878, 13], [298, 876, 12],
      [342, 874, 11],
    ],
  },
];

// Miniature medieval forest clusters (visual flavor)
export const FOREST_CLUSTERS: ForestClusterDef[] = [
  {
    name: 'Black Forest & Ardennes',
    trees: [
      [502, 448, 7], [516, 456, 8], [528, 444, 7], [552, 488, 8],
      [564, 496, 7], [542, 498, 7], [608, 440, 8], [622, 448, 7],
    ],
  },
  {
    name: 'Central & Polish Woods',
    trees: [
      [698, 404, 8], [712, 412, 7], [748, 392, 8], [772, 384, 8],
      [786, 396, 7], [790, 448, 8], [804, 456, 7],
    ],
  },
  {
    name: 'Rus & Baltic Taiga',
    trees: [
      [856, 274, 8], [872, 282, 8], [886, 268, 7], [902, 294, 8],
      [948, 286, 8], [964, 298, 8], [978, 276, 8], [1054, 272, 9],
      [1072, 282, 8], [1088, 266, 8], [1124, 314, 8], [1142, 324, 8],
    ],
  },
  {
    name: 'French & British Woods',
    trees: [
      [352, 320, 7], [364, 330, 6], [396, 520, 7], [412, 528, 7],
      [444, 518, 7], [464, 558, 7], [398, 574, 7],
    ],
  },
  {
    name: 'Scandinavian Pines',
    trees: [
      [632, 146, 8], [648, 158, 8], [662, 142, 7], [696, 152, 8],
      [712, 166, 8], [650, 212, 7],
    ],
  },
];

// Major historical rivers (visual flavor)
export const MAP_RIVERS: RiverDef[] = [
  { name: 'Rhine', points: [[564, 526], [546, 488], [536, 448], [516, 416], [478, 402]] },
  { name: 'Seine', points: [[482, 514], [456, 496], [424, 488], [388, 464], [372, 446]] },
  { name: 'Loire', points: [[442, 566], [414, 536], [372, 516], [330, 512]] },
  { name: 'Danube', points: [[578, 492], [634, 502], [696, 514], [752, 526], [798, 572], [858, 588], [904, 594]] },
  { name: 'Elbe', points: [[668, 468], [638, 424], [596, 386], [556, 358]] },
  { name: 'Vistula', points: [[724, 472], [752, 434], [744, 392], [728, 352]] },
  { name: 'Dnieper', points: [[912, 332], [894, 390], [882, 448], [916, 496], [954, 548]] },
  { name: 'Volga', points: [[966, 266], [1028, 296], [1092, 342], [1124, 412], [1154, 492]] },
  { name: 'Po', points: [[528, 584], [568, 586], [612, 588], [638, 588]] },
  { name: 'Nile', points: [[1046, 1014], [1044, 962], [1032, 926], [1004, 902]] },
  { name: 'Euphrates', points: [[1174, 718], [1206, 764], [1238, 820], [1282, 878]] },
];
