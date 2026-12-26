export interface GuideSlidePoint {
  lead?: string;
  text: string;
}

export type GuideSlideTone =
  | 'threat'
  | 'opportunity'
  | 'strength'
  | 'weakness'
  | 'strategy';

export interface GuideSlideVisual {
  primaryImage: string;
  primaryAlt: string;
  secondaryImage?: string;
  secondaryAlt?: string;
  tertiaryImage?: string;
  tertiaryAlt?: string;
  badge: string;
  caption: string;
  tone: GuideSlideTone;
}

export interface FactionGuideSlide {
  title: string;
  numbered?: boolean;
  points: GuideSlidePoint[];
  visual: GuideSlideVisual;
}

export const FACTION_GUIDES: Record<string, FactionGuideSlide[]> = {
  england: [
    {
      title: 'Scotland Threatens the North',
      points: [
        { text: 'Scotland controls the Highlands.' },
        { text: 'It is smaller and weaker than England at the start.' },
        { text: 'Northumbria is an important region between the two kingdoms.' },
        { text: 'Scotland could become a problem if it expands south.' },
      ],
      visual: {
        primaryImage: 'assets/flags/scotland.png',
        primaryAlt: 'Scotland Banner',
        secondaryImage: 'assets/units/northern/swordsman.png',
        secondaryAlt: 'Highland Warrior',
        badge: 'Northern Threat',
        caption: 'Scotland holds the Highlands to your north',
        tone: 'threat',
      },
    },
    {
      title: 'France Threatens Normandy',
      points: [
        { text: "France is England's main rival on the continent." },
        { text: 'England controls Normandy, which is surrounded by French territory.' },
        { text: 'France may try to capture Normandy.' },
        { text: "Losing Normandy would weaken England's position in mainland Europe." },
      ],
      visual: {
        primaryImage: 'assets/flags/france.png',
        primaryAlt: 'France Banner',
        secondaryImage: 'assets/units/cavalry.png',
        secondaryAlt: 'French Heavy Cavalry',
        badge: 'Continental Rival',
        caption: 'France surrounds English Normandy',
        tone: 'threat',
      },
    },
    {
      title: "England's Strengths",
      points: [
        { text: 'England starts with three regions: Wessex, Mercia and Normandy.' },
        { text: 'It has territory in both Britain and mainland Europe.' },
        { text: 'Longbowmen can provide a strong ranged force.' },
        { text: 'Its coastal position creates opportunities for naval expansion.' },
      ],
      visual: {
        primaryImage: 'assets/units/archer.png',
        primaryAlt: 'English Longbowman',
        secondaryImage: 'assets/ships/england.png',
        secondaryAlt: 'English Fleet',
        badge: 'Strengths',
        caption: 'English Longbowmen & Channel Fleet',
        tone: 'strength',
      },
    },
    {
      title: "England's Weaknesses",
      points: [
        { text: 'England must defend territory on two fronts.' },
        { text: 'Scotland threatens the north.' },
        { text: 'France threatens Normandy.' },
        { text: 'Fighting both at once could stretch your army and economy.' },
      ],
      visual: {
        primaryImage: 'assets/flags/england.png',
        primaryAlt: 'England Banner',
        secondaryImage: 'assets/flags/scotland.png',
        secondaryAlt: 'Scotland Banner',
        tertiaryImage: 'assets/flags/france.png',
        tertiaryAlt: 'France Banner',
        badge: 'Weaknesses',
        caption: 'Pressured on two fronts across the Channel',
        tone: 'weakness',
      },
    },
    {
      title: 'Recommended First Moves',
      numbered: true,
      points: [
        {
          lead: 'Prepare to capture Northumbria:',
          text: "Secure the northern frontier and limit Scotland's expansion.",
        },
        {
          lead: 'Develop Wessex:',
          text: 'Improve your main economic base to support future wars.',
        },
        {
          lead: 'Improve relations with France:',
          text: 'Reduce the risk of an early war over Normandy.',
        },
      ],
      visual: {
        primaryImage: 'assets/cities/british_isles.png',
        primaryAlt: 'British Isles Stronghold',
        secondaryImage: 'assets/units/general.png',
        secondaryAlt: 'English Commander',
        badge: 'First Moves',
        caption: 'Build up Wessex and secure the northern border',
        tone: 'strategy',
      },
    },
  ],

  france: [
    {
      title: 'England Is Your Main Rival',
      points: [
        { text: 'England controls Normandy, directly threatening French territory.' },
        { text: 'Normandy is an important foothold for England on the continent.' },
        { text: 'France may eventually need to challenge English control there.' },
      ],
      visual: {
        primaryImage: 'assets/flags/england.png',
        primaryAlt: 'England Banner',
        secondaryImage: 'assets/units/archer.png',
        secondaryAlt: 'English Archers',
        badge: 'Main Rival',
        caption: 'English Normandy threatens northern France',
        tone: 'threat',
      },
    },
    {
      title: 'The HRE Threatens the East',
      points: [
        { text: 'The Holy Roman Empire controls several regions east of France.' },
        { text: 'It is a large and powerful neighbour.' },
        { text: 'A conflict with the HRE could distract France from its western ambitions.' },
      ],
      visual: {
        primaryImage: 'assets/flags/hre.png',
        primaryAlt: 'Holy Roman Empire Banner',
        secondaryImage: 'assets/cities/central_europe.png',
        secondaryAlt: 'Imperial Fortress',
        badge: 'Eastern Threat',
        caption: 'The Holy Roman Empire looms to the east',
        tone: 'threat',
      },
    },
    {
      title: "France's Strengths",
      points: [
        { text: 'Paris and Southern France provide a useful starting base.' },
        { text: 'France has access to several wealthy regions.' },
        { text: 'Heavy cavalry can become an important part of its army.' },
        { text: 'Royal Vineyards can improve both Food and Gold production.' },
      ],
      visual: {
        primaryImage: 'assets/units/cavalry.png',
        primaryAlt: 'French Heavy Cavalry',
        secondaryImage: 'assets/cities/western_europe.png',
        secondaryAlt: 'French City',
        badge: 'Strengths',
        caption: 'Elite Heavy Cavalry & Wealthy Heartland',
        tone: 'strength',
      },
    },
    {
      title: "France's Weaknesses",
      points: [
        { text: 'France starts with only two regions.' },
        { text: 'England controls nearby Normandy.' },
        { text: 'The HRE can threaten the eastern frontier.' },
        { text: 'Expanding in several directions could become expensive.' },
      ],
      visual: {
        primaryImage: 'assets/flags/france.png',
        primaryAlt: 'France Banner',
        secondaryImage: 'assets/flags/england.png',
        secondaryAlt: 'England Banner',
        tertiaryImage: 'assets/flags/hre.png',
        tertiaryAlt: 'HRE Banner',
        badge: 'Weaknesses',
        caption: 'Rivals press from both west and east',
        tone: 'weakness',
      },
    },
    {
      title: 'Recommended First Moves',
      numbered: true,
      points: [
        {
          lead: 'Develop Paris:',
          text: 'Improve your economic base before starting a major war.',
        },
        {
          lead: 'Prepare to capture Normandy:',
          text: "Remove England's continental foothold and secure your northern frontier.",
        },
        {
          lead: 'Improve relations with the HRE:',
          text: 'Avoid a second major enemy while dealing with England.',
        },
      ],
      visual: {
        primaryImage: 'assets/cities/western_europe.png',
        primaryAlt: 'Paris Citadel',
        secondaryImage: 'assets/units/general.png',
        secondaryAlt: 'French Commander',
        badge: 'First Moves',
        caption: 'Strengthen Paris before marching on Normandy',
        tone: 'strategy',
      },
    },
  ],

  castille: [
    {
      title: 'The Almoravids Control the South',
      points: [
        { text: 'The Almoravids control Granada and Cordoba.' },
        { text: 'These regions stand between Castille and southern Iberia.' },
        { text: 'They are your main rivals in the Reconquista.' },
      ],
      visual: {
        primaryImage: 'assets/flags/almoravid.png',
        primaryAlt: 'Almoravid Dynasty Banner',
        secondaryImage: 'assets/units/islamic/cavalry.png',
        secondaryAlt: 'Almoravid Cavalry',
        badge: 'Southern Rival',
        caption: 'The Almoravids hold Granada and Cordoba',
        tone: 'threat',
      },
    },
    {
      title: 'Portugal Controls the West',
      points: [
        { text: 'Portugal starts with Porto and Lisbon.' },
        { text: 'It controls valuable coastal regions.' },
        { text: 'A conflict with Portugal could distract you from the Almoravids.' },
      ],
      visual: {
        primaryImage: 'assets/flags/portugal.png',
        primaryAlt: 'Portugal Banner',
        secondaryImage: 'assets/ships/portugal.png',
        secondaryAlt: 'Portuguese Ship',
        badge: 'Western Neighbour',
        caption: 'Portugal commands the Atlantic coast',
        tone: 'threat',
      },
    },
    {
      title: "Castille's Strengths",
      points: [
        { text: 'Toledo and Leon provide a useful starting base.' },
        { text: 'Castille has access to productive agricultural regions.' },
        { text: 'Royal Sheep Pastures can improve Food production.' },
        { text: 'The Royal Mint can increase Gold income.' },
      ],
      visual: {
        primaryImage: 'assets/cities/iberia.png',
        primaryAlt: 'Iberian Stronghold',
        secondaryImage: 'assets/units/swordsman.png',
        secondaryAlt: 'Castillian Infantry',
        badge: 'Strengths',
        caption: 'Strong Iberian Economy & Infantry',
        tone: 'strength',
      },
    },
    {
      title: "Castille's Weaknesses",
      points: [
        { text: 'You start with only two regions.' },
        { text: 'The Almoravids control much of southern Iberia.' },
        { text: 'Portugal blocks expansion towards the west.' },
        { text: 'Fighting both neighbours could be dangerous.' },
      ],
      visual: {
        primaryImage: 'assets/flags/castille.png',
        primaryAlt: 'Castille Banner',
        secondaryImage: 'assets/flags/almoravid.png',
        secondaryAlt: 'Almoravid Banner',
        tertiaryImage: 'assets/flags/portugal.png',
        tertiaryAlt: 'Portugal Banner',
        badge: 'Weaknesses',
        caption: 'Avoid fighting both Iberian neighbours at once',
        tone: 'weakness',
      },
    },
    {
      title: 'Recommended First Moves',
      numbered: true,
      points: [
        {
          lead: 'Develop Toledo:',
          text: 'Improve your economy and prepare for recruitment.',
        },
        {
          lead: 'Secure relations with Portugal:',
          text: 'Avoid opening another front.',
        },
        {
          lead: 'Prepare for expansion into Granada:',
          text: 'Begin building the army needed for the Reconquista.',
        },
      ],
      visual: {
        primaryImage: 'assets/cities/iberia.png',
        primaryAlt: 'Toledo Citadel',
        secondaryImage: 'assets/units/general.png',
        secondaryAlt: 'Castillian Commander',
        badge: 'First Moves',
        caption: 'Prepare Toledo for the Reconquista south',
        tone: 'strategy',
      },
    },
  ],

  portugal: [
    {
      title: 'Castille Blocks the East',
      points: [
        { text: 'Castille controls Toledo and Leon.' },
        { text: 'It is your main land neighbour.' },
        { text: 'Castille may expand towards your territory if relations become hostile.' },
      ],
      visual: {
        primaryImage: 'assets/flags/castille.png',
        primaryAlt: 'Castille Banner',
        secondaryImage: 'assets/units/swordsman.png',
        secondaryAlt: 'Castillian Swordsman',
        badge: 'Eastern Neighbour',
        caption: 'Castille borders your eastern frontier',
        tone: 'threat',
      },
    },
    {
      title: 'The Almoravids Threaten the South',
      points: [
        { text: 'The Almoravids control Granada and Cordoba.' },
        { text: 'They are another powerful neighbour.' },
        { text: 'Portugal must avoid becoming trapped between two stronger kingdoms.' },
      ],
      visual: {
        primaryImage: 'assets/flags/almoravid.png',
        primaryAlt: 'Almoravid Banner',
        secondaryImage: 'assets/units/islamic/cavalry.png',
        secondaryAlt: 'Almoravid Cavalry',
        badge: 'Southern Threat',
        caption: 'Almoravid forces lie to the south',
        tone: 'threat',
      },
    },
    {
      title: "Portugal's Strengths",
      points: [
        { text: 'Porto and Lisbon are both coastal regions.' },
        { text: 'Atlantic Trading Ports can improve Gold production.' },
        { text: 'Royal Shipyards support naval expansion.' },
        { text: 'Trade can help compensate for your small territory.' },
      ],
      visual: {
        primaryImage: 'assets/ships/portugal.png',
        primaryAlt: 'Portuguese Warship',
        secondaryImage: 'assets/cities/iberia.png',
        secondaryAlt: 'Coastal Iberian Port',
        badge: 'Strengths',
        caption: 'Atlantic Trade & Naval Expansion',
        tone: 'strength',
      },
    },
    {
      title: "Portugal's Weaknesses",
      points: [
        { text: 'You start with only two regions.' },
        { text: 'Both neighbouring powers have more room for expansion.' },
        { text: 'A long land war could quickly drain your resources.' },
        { text: 'Your small territory limits your recruitment capacity.' },
      ],
      visual: {
        primaryImage: 'assets/flags/portugal.png',
        primaryAlt: 'Portugal Banner',
        secondaryImage: 'assets/flags/castille.png',
        secondaryAlt: 'Castille Banner',
        tertiaryImage: 'assets/flags/almoravid.png',
        tertiaryAlt: 'Almoravid Banner',
        badge: 'Weaknesses',
        caption: 'Hemmed in between Castille and the Almoravids',
        tone: 'weakness',
      },
    },
    {
      title: 'Recommended First Moves',
      numbered: true,
      points: [
        {
          lead: 'Build an Atlantic Trading Port:',
          text: 'Increase Gold income to support your economy.',
        },
        {
          lead: 'Strengthen Lisbon:',
          text: 'Develop an important coastal region and protect your southern position.',
        },
        {
          lead: 'Seek peaceful relations with Castille:',
          text: 'Avoid an early war with your larger neighbour.',
        },
      ],
      visual: {
        primaryImage: 'assets/cities/iberia.png',
        primaryAlt: 'Lisbon Harbour',
        secondaryImage: 'assets/units/general.png',
        secondaryAlt: 'Portuguese Commander',
        badge: 'First Moves',
        caption: 'Grow Lisbon through trade and steady diplomacy',
        tone: 'strategy',
      },
    },
  ],

  almoravid: [
    {
      title: 'Castille Threatens Al-Andalus',
      points: [
        { text: 'Castille controls Toledo and Leon.' },
        { text: 'It may try to expand south into Granada and Cordoba.' },
        { text: 'Protecting your Iberian territories should be a priority.' },
      ],
      visual: {
        primaryImage: 'assets/flags/castille.png',
        primaryAlt: 'Castille Banner',
        secondaryImage: 'assets/units/swordsman.png',
        secondaryAlt: 'Castillian Knights',
        badge: 'Northern Threat',
        caption: 'Castille eyes Granada and Cordoba',
        tone: 'threat',
      },
    },
    {
      title: 'North Africa Offers Expansion',
      points: [
        { text: 'You already control Maghreb.' },
        { text: 'Algiers and Tunis are potential expansion targets.' },
        { text: 'Expanding in North Africa can give you more territory away from the Iberian front.' },
      ],
      visual: {
        primaryImage: 'assets/cities/africa.png',
        primaryAlt: 'North African Citadel',
        secondaryImage: 'assets/units/islamic/cavalry.png',
        secondaryAlt: 'Maghreb Cavalry',
        badge: 'Opportunity',
        caption: 'Algiers and Tunis offer rich expansion',
        tone: 'opportunity',
      },
    },
    {
      title: 'Almoravid Strengths',
      points: [
        { text: 'You start with three regions.' },
        { text: 'Your territories connect Iberia and North Africa.' },
        { text: 'Desert Irrigation Works can improve Food production.' },
        { text: 'Desert Fortresses can strengthen important defensive positions.' },
      ],
      visual: {
        primaryImage: 'assets/units/islamic/archer.png',
        primaryAlt: 'Almoravid Skirmishers',
        secondaryImage: 'assets/ships/almoravid.png',
        secondaryAlt: 'Almoravid Fleet',
        badge: 'Strengths',
        caption: 'Bridge between Iberia and North Africa',
        tone: 'strength',
      },
    },
    {
      title: 'Almoravid Weaknesses',
      points: [
        { text: 'Granada and Cordoba are exposed to Castille.' },
        { text: 'Your territories are separated by the Strait of Gibraltar.' },
        { text: 'Defending both Iberia and North Africa requires careful planning.' },
      ],
      visual: {
        primaryImage: 'assets/flags/almoravid.png',
        primaryAlt: 'Almoravid Banner',
        secondaryImage: 'assets/flags/castille.png',
        secondaryAlt: 'Castille Banner',
        tertiaryImage: 'assets/flags/portugal.png',
        tertiaryAlt: 'Portugal Banner',
        badge: 'Weaknesses',
        caption: 'Realm divided across the Strait of Gibraltar',
        tone: 'weakness',
      },
    },
    {
      title: 'Recommended First Moves',
      numbered: true,
      points: [
        {
          lead: 'Strengthen Granada:',
          text: 'Protect your most exposed Iberian territory.',
        },
        {
          lead: 'Develop Cordoba:',
          text: 'Improve your economy and prepare for war.',
        },
        {
          lead: 'Expand towards Algiers:',
          text: 'Build a stronger North African position and reduce dependence on Iberia.',
        },
      ],
      visual: {
        primaryImage: 'assets/cities/africa.png',
        primaryAlt: 'Almoravid Stronghold',
        secondaryImage: 'assets/units/islamic/general.png',
        secondaryAlt: 'Almoravid Commander',
        badge: 'First Moves',
        caption: 'Fortify Granada and expand into Algiers',
        tone: 'strategy',
      },
    },
  ],

  scotland: [
    {
      title: 'England Is Much Stronger',
      points: [
        { text: 'England starts with three regions.' },
        { text: 'Scotland starts with only the Highlands.' },
        { text: 'England controls Northumbria, which is an important expansion target.' },
        { text: 'A direct war against England could be difficult.' },
      ],
      visual: {
        primaryImage: 'assets/flags/england.png',
        primaryAlt: 'England Banner',
        secondaryImage: 'assets/units/archer.png',
        secondaryAlt: 'English Longbowman',
        badge: 'Southern Threat',
        caption: 'A stronger England dominates southern Britain',
        tone: 'threat',
      },
    },
    {
      title: 'Northumbria Is Your Main Opportunity',
      points: [
        { text: 'Northumbria connects Scotland to central England.' },
        { text: 'Capturing it would improve your position in Britain.' },
        { text: 'However, England is likely to defend this important frontier.' },
      ],
      visual: {
        primaryImage: 'assets/cities/british_isles.png',
        primaryAlt: 'Northern Frontier Castle',
        secondaryImage: 'assets/units/northern/spearman.png',
        secondaryAlt: 'Scottish Spearmen',
        badge: 'Opportunity',
        caption: 'Northumbria is the gateway south',
        tone: 'opportunity',
      },
    },
    {
      title: "Scotland's Strengths",
      points: [
        { text: 'Highland Strongholds provide defensive advantages in mountainous regions.' },
        { text: 'Clan Muster Grounds unlock specialised Highland infantry.' },
        { text: 'Difficult terrain can make enemy attacks harder.' },
      ],
      visual: {
        primaryImage: 'assets/units/northern/swordsman.png',
        primaryAlt: 'Highland Infantry',
        secondaryImage: 'assets/cities/british_isles.png',
        secondaryAlt: 'Highland Stronghold',
        badge: 'Strengths',
        caption: 'Resilient Highland Infantry & Mountain Defense',
        tone: 'strength',
      },
    },
    {
      title: "Scotland's Weaknesses",
      points: [
        { text: 'You start with only one region.' },
        { text: 'England has a much larger starting economy.' },
        { text: 'Losing the Highlands would be disastrous.' },
        { text: 'You have limited room for military mistakes.' },
      ],
      visual: {
        primaryImage: 'assets/flags/scotland.png',
        primaryAlt: 'Scotland Banner',
        secondaryImage: 'assets/flags/england.png',
        secondaryAlt: 'England Banner',
        badge: 'Weaknesses',
        caption: 'Single starting region facing a larger rival',
        tone: 'weakness',
      },
    },
    {
      title: 'Recommended First Moves',
      numbered: true,
      points: [
        {
          lead: 'Build a Clan Muster Ground:',
          text: 'Unlock specialised infantry for your army.',
        },
        {
          lead: 'Develop the Highlands:',
          text: 'Improve your economy before expanding.',
        },
        {
          lead: 'Prepare to capture Northumbria:',
          text: 'Expand south and create a stronger position against England.',
        },
      ],
      visual: {
        primaryImage: 'assets/cities/british_isles.png',
        primaryAlt: 'Highlands Capital',
        secondaryImage: 'assets/units/northern/general.png',
        secondaryAlt: 'Scottish Commander',
        badge: 'First Moves',
        caption: 'Muster the clans before marching south',
        tone: 'strategy',
      },
    },
  ],

  hre: [
    {
      title: 'Denmark Threatens the North',
      points: [
        { text: 'Denmark lies north of your territories.' },
        { text: 'It may try to expand into northern Germany.' },
        { text: 'Protecting Hamburg is important.' },
      ],
      visual: {
        primaryImage: 'assets/flags/denmark.png',
        primaryAlt: 'Denmark Banner',
        secondaryImage: 'assets/ships/denmark.png',
        secondaryAlt: 'Danish Longship',
        badge: 'Northern Threat',
        caption: 'Denmark threatens Hamburg from the north',
        tone: 'threat',
      },
    },
    {
      title: 'France and Italy Threaten Other Frontiers',
      points: [
        { text: 'France is your western neighbour.' },
        { text: 'Italian States lie to the south.' },
        { text: 'Poland can become a rival in the east.' },
        { text: 'You may face pressure from several directions.' },
      ],
      visual: {
        primaryImage: 'assets/flags/france.png',
        primaryAlt: 'France Banner',
        secondaryImage: 'assets/flags/italians.png',
        secondaryAlt: 'Italian States Banner',
        tertiaryImage: 'assets/flags/poland.png',
        tertiaryAlt: 'Poland Banner',
        badge: 'Multiple Frontiers',
        caption: 'Powerful neighbours surround the Empire',
        tone: 'threat',
      },
    },
    {
      title: 'HRE Strengths',
      points: [
        { text: 'You start with five regions.' },
        { text: 'Your territory covers a large part of Central Europe.' },
        { text: 'Imperial Workshops improve resource production.' },
        { text: 'Imperial Armouries unlock advanced military recruitment.' },
      ],
      visual: {
        primaryImage: 'assets/cities/central_europe.png',
        primaryAlt: 'Imperial City',
        secondaryImage: 'assets/units/northern/cavalry.png',
        secondaryAlt: 'Imperial Knights',
        badge: 'Strengths',
        caption: 'Vast Central European Heartland & Armouries',
        tone: 'strength',
      },
    },
    {
      title: 'HRE Weaknesses',
      points: [
        { text: 'You have several neighbouring rivals.' },
        { text: 'A large territory requires more resources to defend.' },
        { text: 'Your command cards are more limited.' },
        { text: 'Fighting on multiple fronts could weaken the Empire.' },
      ],
      visual: {
        primaryImage: 'assets/flags/hre.png',
        primaryAlt: 'HRE Banner',
        secondaryImage: 'assets/flags/france.png',
        secondaryAlt: 'France Banner',
        tertiaryImage: 'assets/flags/denmark.png',
        tertiaryAlt: 'Denmark Banner',
        badge: 'Weaknesses',
        caption: 'Wide borders require careful multi-front defense',
        tone: 'weakness',
      },
    },
    {
      title: 'Recommended First Moves',
      numbered: true,
      points: [
        {
          lead: 'Develop Frankfurt or Cologne:',
          text: 'Strengthen your economic base.',
        },
        {
          lead: 'Secure relations with France:',
          text: 'Reduce the risk of a western war.',
        },
        {
          lead: 'Prepare the northern frontier:',
          text: 'Protect Hamburg against possible Danish expansion.',
        },
      ],
      visual: {
        primaryImage: 'assets/cities/central_europe.png',
        primaryAlt: 'Frankfurt Imperial Seat',
        secondaryImage: 'assets/units/northern/general.png',
        secondaryAlt: 'Imperial Commander',
        badge: 'First Moves',
        caption: 'Consolidate Frankfurt and guard Hamburg',
        tone: 'strategy',
      },
    },
  ],

  italians: [
    {
      title: 'The HRE Threatens the North',
      points: [
        { text: 'The Holy Roman Empire controls territories north of Italy.' },
        { text: 'It is a powerful neighbour.' },
        { text: 'It may try to expand into northern Italian regions.' },
      ],
      visual: {
        primaryImage: 'assets/flags/hre.png',
        primaryAlt: 'Holy Roman Empire Banner',
        secondaryImage: 'assets/units/northern/cavalry.png',
        secondaryAlt: 'Imperial Cavalry',
        badge: 'Northern Threat',
        caption: 'The Empire commands the Alpine passes',
        tone: 'threat',
      },
    },
    {
      title: 'Sicily Controls the South',
      points: [
        { text: 'Sicily controls Naples and Sicily.' },
        { text: 'It blocks your expansion into southern Italy.' },
        { text: 'A conflict with Sicily may eventually become necessary for Italian unification.' },
      ],
      visual: {
        primaryImage: 'assets/flags/sicily.png',
        primaryAlt: 'Sicily Banner',
        secondaryImage: 'assets/ships/sicily.png',
        secondaryAlt: 'Sicilian Fleet',
        badge: 'Southern Rival',
        caption: 'Sicily holds Naples and the southern peninsula',
        tone: 'threat',
      },
    },
    {
      title: "Italian States' Strengths",
      points: [
        { text: 'Milan, Venice and Piedmont provide a strong starting base.' },
        { text: 'Italian regions have valuable commercial potential.' },
        { text: 'Merchant Guildhalls improve Gold income.' },
        { text: 'Grand Arsenals unlock specialised military recruitment.' },
      ],
      visual: {
        primaryImage: 'assets/cities/italian_peninsula.png',
        primaryAlt: 'Italian Merchant City',
        secondaryImage: 'assets/units/archer.png',
        secondaryAlt: 'Genoese Crossbowmen',
        badge: 'Strengths',
        caption: 'Wealthy Merchant Cities & Crossbowmen',
        tone: 'strength',
      },
    },
    {
      title: "Italian States' Weaknesses",
      points: [
        { text: 'Your starting territory is in the north.' },
        { text: 'Sicily controls important southern regions.' },
        { text: 'The HRE can threaten your northern frontier.' },
        { text: 'Fighting both factions could become expensive.' },
      ],
      visual: {
        primaryImage: 'assets/flags/italians.png',
        primaryAlt: 'Italian States Banner',
        secondaryImage: 'assets/flags/hre.png',
        secondaryAlt: 'HRE Banner',
        tertiaryImage: 'assets/flags/sicily.png',
        tertiaryAlt: 'Sicily Banner',
        badge: 'Weaknesses',
        caption: 'Caught between the HRE and Sicily',
        tone: 'weakness',
      },
    },
    {
      title: 'Recommended First Moves',
      numbered: true,
      points: [
        {
          lead: 'Build a Merchant Guildhall in Milan:',
          text: 'Increase income to finance expansion.',
        },
        {
          lead: 'Strengthen your army:',
          text: 'Prepare for future conflicts in Italy.',
        },
        {
          lead: 'Maintain peaceful relations with the HRE:',
          text: 'Avoid a northern war while expanding south.',
        },
      ],
      visual: {
        primaryImage: 'assets/cities/italian_peninsula.png',
        primaryAlt: 'Milan Citadel',
        secondaryImage: 'assets/units/general.png',
        secondaryAlt: 'Italian Commander',
        badge: 'First Moves',
        caption: 'Grow Milan trade and unify the peninsula',
        tone: 'strategy',
      },
    },
  ],

  poland: [
    {
      title: 'The HRE Threatens the West',
      points: [
        { text: 'The HRE controls several regions west of Poland.' },
        { text: 'It is much larger than your starting kingdom.' },
        { text: 'Avoid provoking it before you are ready.' },
      ],
      visual: {
        primaryImage: 'assets/flags/hre.png',
        primaryAlt: 'Holy Roman Empire Banner',
        secondaryImage: 'assets/units/northern/cavalry.png',
        secondaryAlt: 'Imperial Cavalry',
        badge: 'Western Threat',
        caption: 'The Holy Roman Empire dominates the west',
        tone: 'threat',
      },
    },
    {
      title: 'Kievan Rus Controls the East',
      points: [
        { text: 'Kievan Rus begins in Kiev.' },
        { text: 'It may expand towards Polish territories.' },
        { text: 'Lithuania and Prussia are also important expansion targets.' },
      ],
      visual: {
        primaryImage: 'assets/flags/kievan_rus.png',
        primaryAlt: 'Kievan Rus Banner',
        secondaryImage: 'assets/cities/eastern_europe.png',
        secondaryAlt: 'Eastern Frontier',
        badge: 'Eastern Frontier',
        caption: 'Kievan Rus, Lithuania & Prussia to the east',
        tone: 'opportunity',
      },
    },
    {
      title: "Poland's Strengths",
      points: [
        { text: 'Royal Stud Farms unlock specialised cavalry.' },
        { text: 'Eastern Timber Estates improve Wood production.' },
        { text: 'Lithuania and Prussia offer expansion opportunities.' },
        { text: 'Your central position gives you access to several regions.' },
      ],
      visual: {
        primaryImage: 'assets/units/northern/cavalry.png',
        primaryAlt: 'Polish Heavy Cavalry',
        secondaryImage: 'assets/cities/eastern_europe.png',
        secondaryAlt: 'Polish Stronghold',
        badge: 'Strengths',
        caption: 'Renowned Cavalry & Timber Wealth',
        tone: 'strength',
      },
    },
    {
      title: "Poland's Weaknesses",
      points: [
        { text: 'You start with only Warsaw.' },
        { text: 'Both the HRE and Kievan Rus are potential threats.' },
        { text: 'Your economy is initially limited.' },
        { text: 'Early wars could leave you exposed.' },
      ],
      visual: {
        primaryImage: 'assets/flags/poland.png',
        primaryAlt: 'Poland Banner',
        secondaryImage: 'assets/flags/hre.png',
        secondaryAlt: 'HRE Banner',
        tertiaryImage: 'assets/flags/kievan_rus.png',
        tertiaryAlt: 'Kievan Rus Banner',
        badge: 'Weaknesses',
        caption: 'Starting with Warsaw between two major powers',
        tone: 'weakness',
      },
    },
    {
      title: 'Recommended First Moves',
      numbered: true,
      points: [
        {
          lead: 'Develop Warsaw:',
          text: 'Build a stronger economic base.',
        },
        {
          lead: 'Prepare to expand into Lithuania:',
          text: 'Increase your territory without immediately challenging the HRE.',
        },
        {
          lead: 'Seek peaceful relations with Kievan Rus:',
          text: 'Avoid an unnecessary eastern war.',
        },
      ],
      visual: {
        primaryImage: 'assets/cities/eastern_europe.png',
        primaryAlt: 'Warsaw Citadel',
        secondaryImage: 'assets/units/northern/general.png',
        secondaryAlt: 'Polish Commander',
        badge: 'First Moves',
        caption: 'Develop Warsaw and move toward Lithuania',
        tone: 'strategy',
      },
    },
  ],

  kievan_rus: [
    {
      title: 'Poland Threatens the West',
      points: [
        { text: 'Poland controls Warsaw.' },
        { text: 'It may expand east towards Kiev and surrounding regions.' },
        { text: 'Protecting your western frontier is important.' },
      ],
      visual: {
        primaryImage: 'assets/flags/poland.png',
        primaryAlt: 'Poland Banner',
        secondaryImage: 'assets/units/northern/cavalry.png',
        secondaryAlt: 'Polish Cavalry',
        badge: 'Western Threat',
        caption: 'Poland sits across your western border',
        tone: 'threat',
      },
    },
    {
      title: 'The Northern Territories Offer Expansion',
      points: [
        { text: 'Novgorod, Smolensk and Chernigov are important regions.' },
        { text: 'Expanding north and west can strengthen your position.' },
        { text: 'These regions can also improve your economic base.' },
      ],
      visual: {
        primaryImage: 'assets/cities/eastern_europe.png',
        primaryAlt: 'Northern Rus City',
        secondaryImage: 'assets/units/eastern/horse_archer.png',
        secondaryAlt: 'Rus Horse Archers',
        badge: 'Opportunity',
        caption: 'Rich northern principalities await unification',
        tone: 'opportunity',
      },
    },
    {
      title: 'Kievan Rus Strengths',
      points: [
        { text: 'River Trading Posts improve Gold production.' },
        { text: 'Northern Timber Complexes increase Wood production.' },
        { text: 'Eastern territories offer room for expansion.' },
        { text: 'River routes provide useful trade opportunities.' },
      ],
      visual: {
        primaryImage: 'assets/units/eastern/cavalry.png',
        primaryAlt: 'Rus Druzhina Cavalry',
        secondaryImage: 'assets/ships/kievan_rus.png',
        secondaryAlt: 'River Trade Vessel',
        badge: 'Strengths',
        caption: 'River Trade Routes & Vast Expansion Room',
        tone: 'strength',
      },
    },
    {
      title: 'Kievan Rus Weaknesses',
      points: [
        { text: 'You start with only Kiev.' },
        { text: 'Poland can threaten the west.' },
        { text: 'Your territories may become widely spread.' },
        { text: 'Long-distance military movement could be difficult.' },
      ],
      visual: {
        primaryImage: 'assets/flags/kievan_rus.png',
        primaryAlt: 'Kievan Rus Banner',
        secondaryImage: 'assets/flags/poland.png',
        secondaryAlt: 'Poland Banner',
        badge: 'Weaknesses',
        caption: 'Small starting realm with vast distances ahead',
        tone: 'weakness',
      },
    },
    {
      title: 'Recommended First Moves',
      numbered: true,
      points: [
        {
          lead: 'Build a River Trading Post in Kiev:',
          text: 'Improve your Gold income.',
        },
        {
          lead: 'Prepare to capture Chernigov:',
          text: 'Expand into a nearby region.',
        },
        {
          lead: 'Maintain peaceful relations with Poland:',
          text: 'Avoid a war while your kingdom is still small.',
        },
      ],
      visual: {
        primaryImage: 'assets/cities/eastern_europe.png',
        primaryAlt: 'Kiev Stronghold',
        secondaryImage: 'assets/units/eastern/general.png',
        secondaryAlt: 'Rus Prince',
        badge: 'First Moves',
        caption: 'Grow Kiev trade and claim Chernigov',
        tone: 'strategy',
      },
    },
  ],

  byzantium: [
    {
      title: 'The Seljuks Threaten Anatolia',
      points: [
        { text: 'The Seljuks control Anatolia.' },
        { text: 'They are your main military rival.' },
        { text: 'Losing Anatolia could expose Nicaea and Constantinople.' },
      ],
      visual: {
        primaryImage: 'assets/flags/seljuk.png',
        primaryAlt: 'Seljuk Turks Banner',
        secondaryImage: 'assets/units/islamic/horse_archer.png',
        secondaryAlt: 'Seljuk Horse Archers',
        badge: 'Eastern Threat',
        caption: 'Seljuk armies press from Anatolia',
        tone: 'threat',
      },
    },
    {
      title: 'The Levant Offers Expansion',
      points: [
        { text: 'Antioch and Jerusalem are important eastern regions.' },
        { text: 'They could help restore Byzantine influence.' },
        { text: 'However, expanding east may expose your other frontiers.' },
      ],
      visual: {
        primaryImage: 'assets/cities/levant.png',
        primaryAlt: 'Levant Citadel',
        secondaryImage: 'assets/ships/byzantium.png',
        secondaryAlt: 'Byzantine Dromon',
        badge: 'Opportunity',
        caption: 'Antioch and Jerusalem beckon in the east',
        tone: 'opportunity',
      },
    },
    {
      title: 'Byzantine Strengths',
      points: [
        { text: 'You start with five regions.' },
        { text: 'Constantinople is a valuable strategic centre.' },
        { text: 'Theodosian Walls provide strong defensive protection.' },
        { text: 'Imperial Universities improve Public Order and recruitment costs.' },
      ],
      visual: {
        primaryImage: 'assets/cities/balkans.png',
        primaryAlt: 'Constantinople',
        secondaryImage: 'assets/units/eastern/archer.png',
        secondaryAlt: 'Byzantine Archers',
        badge: 'Strengths',
        caption: 'Constantinople & Theodosian Defenses',
        tone: 'strength',
      },
    },
    {
      title: 'Byzantine Weaknesses',
      points: [
        { text: 'The Seljuks are a serious eastern threat.' },
        { text: 'Your territories are spread across several areas.' },
        { text: 'Defending the empire can require a large army.' },
        { text: 'Losing Constantinople would be a major setback.' },
      ],
      visual: {
        primaryImage: 'assets/flags/byzantium.png',
        primaryAlt: 'Byzantium Banner',
        secondaryImage: 'assets/flags/seljuk.png',
        secondaryAlt: 'Seljuk Banner',
        tertiaryImage: 'assets/flags/hungary.png',
        tertiaryAlt: 'Hungary Banner',
        badge: 'Weaknesses',
        caption: 'Wide imperial borders under heavy pressure',
        tone: 'weakness',
      },
    },
    {
      title: 'Recommended First Moves',
      numbered: true,
      points: [
        {
          lead: 'Strengthen Constantinople:',
          text: 'Protect your most important city.',
        },
        {
          lead: 'Prepare your army near Nicaea:',
          text: 'Secure the frontier against the Seljuks.',
        },
        {
          lead: 'Develop your economy:',
          text: 'Make sure you can afford a long defensive war.',
        },
      ],
      visual: {
        primaryImage: 'assets/cities/balkans.png',
        primaryAlt: 'Imperial Capital',
        secondaryImage: 'assets/units/eastern/general.png',
        secondaryAlt: 'Byzantine Strategos',
        badge: 'First Moves',
        caption: 'Guard Constantinople and hold Nicaea',
        tone: 'strategy',
      },
    },
  ],

  sicily: [
    {
      title: 'Italian States Threaten the North',
      points: [
        { text: 'Italian States control Milan, Venice and Piedmont.' },
        { text: 'They may expand south towards Naples.' },
        { text: 'They are your main rival on the Italian Peninsula.' },
      ],
      visual: {
        primaryImage: 'assets/flags/italians.png',
        primaryAlt: 'Italian States Banner',
        secondaryImage: 'assets/units/archer.png',
        secondaryAlt: 'Italian Crossbowmen',
        badge: 'Northern Rival',
        caption: 'Northern Italian States eye Naples',
        tone: 'threat',
      },
    },
    {
      title: 'The Mediterranean Offers Opportunities',
      points: [
        { text: 'Tunis and other North African regions are potential targets.' },
        { text: 'Your island position gives you access to sea routes.' },
        { text: 'Expansion across the Mediterranean could increase your influence.' },
      ],
      visual: {
        primaryImage: 'assets/ships/sicily.png',
        primaryAlt: 'Sicilian Fleet',
        secondaryImage: 'assets/cities/africa.png',
        secondaryAlt: 'Mediterranean Coast',
        badge: 'Opportunity',
        caption: 'Sea routes open toward Tunis and Africa',
        tone: 'opportunity',
      },
    },
    {
      title: "Sicily's Strengths",
      points: [
        { text: 'You start with Sicily and Naples.' },
        { text: 'Mediterranean Trade Harbours increase Gold production.' },
        { text: 'Norman Keeps improve defensive protection.' },
        { text: 'Your coastal position supports naval expansion.' },
      ],
      visual: {
        primaryImage: 'assets/cities/italian_peninsula.png',
        primaryAlt: 'Norman Keep',
        secondaryImage: 'assets/units/cavalry.png',
        secondaryAlt: 'Norman Knights',
        badge: 'Strengths',
        caption: 'Trade Harbours, Norman Keeps & Naval Reach',
        tone: 'strength',
      },
    },
    {
      title: "Sicily's Weaknesses",
      points: [
        { text: 'You start with only two regions.' },
        { text: 'Italian States can threaten Naples.' },
        { text: 'Your island position can make land expansion difficult.' },
        { text: 'Fighting overseas could leave your home territories exposed.' },
      ],
      visual: {
        primaryImage: 'assets/flags/sicily.png',
        primaryAlt: 'Sicily Banner',
        secondaryImage: 'assets/flags/italians.png',
        secondaryAlt: 'Italian States Banner',
        badge: 'Weaknesses',
        caption: 'Defending Naples while expanding by sea',
        tone: 'weakness',
      },
    },
    {
      title: 'Recommended First Moves',
      numbered: true,
      points: [
        {
          lead: 'Build a Mediterranean Trade Harbour:',
          text: 'Increase income from coastal trade.',
        },
        {
          lead: 'Strengthen Naples:',
          text: 'Protect your mainland territory.',
        },
        {
          lead: 'Prepare to expand into southern Italy:',
          text: 'Increase your territory before challenging stronger powers.',
        },
      ],
      visual: {
        primaryImage: 'assets/cities/italian_peninsula.png',
        primaryAlt: 'Naples Fortress',
        secondaryImage: 'assets/units/general.png',
        secondaryAlt: 'Sicilian Commander',
        badge: 'First Moves',
        caption: 'Fortify Naples and grow coastal trade',
        tone: 'strategy',
      },
    },
  ],

  seljuk: [
    {
      title: 'Byzantium Is Your Main Rival',
      points: [
        { text: 'Byzantium controls Constantinople and several surrounding regions.' },
        { text: 'It blocks your expansion into Europe.' },
        { text: 'Constantinople is an important long-term target.' },
      ],
      visual: {
        primaryImage: 'assets/flags/byzantium.png',
        primaryAlt: 'Byzantium Banner',
        secondaryImage: 'assets/cities/balkans.png',
        secondaryAlt: 'Constantinople',
        badge: 'Main Rival',
        caption: 'Byzantium guards the gateway to Europe',
        tone: 'threat',
      },
    },
    {
      title: 'The Middle East Offers Another Expansion Route',
      points: [
        { text: 'Syria, Edessa and Armenia are potential targets.' },
        { text: 'Expanding south and east can strengthen your kingdom.' },
        { text: 'However, fighting Byzantium and expanding elsewhere at the same time may stretch your army.' },
      ],
      visual: {
        primaryImage: 'assets/cities/middle_east.png',
        primaryAlt: 'Middle Eastern Fortress',
        secondaryImage: 'assets/units/islamic/cavalry.png',
        secondaryAlt: 'Seljuk Cavalry',
        badge: 'Opportunity',
        caption: 'Syria, Edessa and Armenia lie to the east',
        tone: 'opportunity',
      },
    },
    {
      title: 'Seljuk Strengths',
      points: [
        { text: 'Mounted Training Grounds unlock advanced mounted archers and light cavalry.' },
        { text: 'Caravanserais improve Gold production.' },
        { text: 'Anatolia gives you access to Europe and the Middle East.' },
        { text: 'Your cavalry can provide a mobile fighting force.' },
      ],
      visual: {
        primaryImage: 'assets/units/islamic/horse_archer.png',
        primaryAlt: 'Seljuk Horse Archers',
        secondaryImage: 'assets/cities/middle_east.png',
        secondaryAlt: 'Anatolian Stronghold',
        badge: 'Strengths',
        caption: 'Swift Horse Archers & Anatolian Crossroads',
        tone: 'strength',
      },
    },
    {
      title: 'Seljuk Weaknesses',
      points: [
        { text: 'You start with only Anatolia.' },
        { text: 'Byzantium is a powerful neighbour.' },
        { text: 'Your economy needs development.' },
        { text: 'Attacking Constantinople too early could be costly.' },
      ],
      visual: {
        primaryImage: 'assets/flags/seljuk.png',
        primaryAlt: 'Seljuk Banner',
        secondaryImage: 'assets/flags/byzantium.png',
        secondaryAlt: 'Byzantium Banner',
        tertiaryImage: 'assets/flags/egypt.png',
        tertiaryAlt: 'Egyptian Caliphate Banner',
        badge: 'Weaknesses',
        caption: 'Single starting region facing strong neighbours',
        tone: 'weakness',
      },
    },
    {
      title: 'Recommended First Moves',
      numbered: true,
      points: [
        {
          lead: 'Build a Caravanserai:',
          text: 'Improve your Gold income.',
        },
        {
          lead: 'Build Mounted Training Grounds:',
          text: 'Unlock specialised cavalry.',
        },
        {
          lead: 'Prepare to expand into Nicaea:',
          text: 'Establish a stronger position against Byzantium.',
        },
      ],
      visual: {
        primaryImage: 'assets/cities/middle_east.png',
        primaryAlt: 'Anatolia Capital',
        secondaryImage: 'assets/units/islamic/general.png',
        secondaryAlt: 'Seljuk Sultan',
        badge: 'First Moves',
        caption: 'Build trade and cavalry before marching on Nicaea',
        tone: 'strategy',
      },
    },
  ],

  egypt: [
    {
      title: 'The Levant Offers Expansion',
      points: [
        { text: 'Jerusalem, Syria and Edessa are important nearby regions.' },
        { text: 'Expanding north can increase your influence.' },
        { text: 'These regions may also bring you closer to Byzantine interests.' },
      ],
      visual: {
        primaryImage: 'assets/cities/levant.png',
        primaryAlt: 'Levant Stronghold',
        secondaryImage: 'assets/units/islamic/cavalry.png',
        secondaryAlt: 'Mamluk Cavalry',
        badge: 'Opportunity',
        caption: 'Jerusalem, Syria and Edessa lie to the north',
        tone: 'opportunity',
      },
    },
    {
      title: 'North Africa Offers Another Route',
      points: [
        { text: 'Libya, Tunis and Algiers offer opportunities for western expansion.' },
        { text: 'Expanding west can give you more territory and resources.' },
        { text: 'However, it may take attention away from the Levant.' },
      ],
      visual: {
        primaryImage: 'assets/cities/africa.png',
        primaryAlt: 'North African City',
        secondaryImage: 'assets/ships/egypt.png',
        secondaryAlt: 'Egyptian Fleet',
        badge: 'Western Route',
        caption: 'Libya, Tunis and Algiers open to the west',
        tone: 'opportunity',
      },
    },
    {
      title: 'Egyptian Strengths',
      points: [
        { text: 'You start with three regions.' },
        { text: 'Cairo and Alexandria provide a strong economic base.' },
        { text: 'Nile Irrigation Networks improve Food production.' },
        { text: 'Grand Madrasas improve Public Order.' },
      ],
      visual: {
        primaryImage: 'assets/cities/africa.png',
        primaryAlt: 'Cairo & Alexandria',
        secondaryImage: 'assets/units/islamic/cavalry.png',
        secondaryAlt: 'Mamluk Horsemen',
        badge: 'Strengths',
        caption: 'Wealthy Nile Delta & Powerful Cavalry',
        tone: 'strength',
      },
    },
    {
      title: 'Egyptian Weaknesses',
      points: [
        { text: 'You must protect both the Levant and North African frontiers.' },
        { text: 'Expansion in several directions could stretch your army.' },
        { text: 'Byzantium may become a powerful rival.' },
        { text: 'Losing Cairo would seriously weaken your kingdom.' },
      ],
      visual: {
        primaryImage: 'assets/flags/egypt.png',
        primaryAlt: 'Egyptian Caliphate Banner',
        secondaryImage: 'assets/flags/byzantium.png',
        secondaryAlt: 'Byzantium Banner',
        tertiaryImage: 'assets/flags/seljuk.png',
        tertiaryAlt: 'Seljuk Banner',
        badge: 'Weaknesses',
        caption: 'Guard Cairo while balancing two wide frontiers',
        tone: 'weakness',
      },
    },
    {
      title: 'Recommended First Moves',
      numbered: true,
      points: [
        {
          lead: 'Build a Nile Irrigation Network:',
          text: 'Improve Food production.',
        },
        {
          lead: 'Develop Cairo:',
          text: 'Strengthen your economic base.',
        },
        {
          lead: 'Prepare to expand into Jerusalem:',
          text: 'Gain an important strategic position in the Levant.',
        },
      ],
      visual: {
        primaryImage: 'assets/cities/levant.png',
        primaryAlt: 'Jerusalem Target',
        secondaryImage: 'assets/units/islamic/general.png',
        secondaryAlt: 'Egyptian Commander',
        badge: 'First Moves',
        caption: 'Develop Cairo and prepare for Jerusalem',
        tone: 'strategy',
      },
    },
  ],

  denmark: [
    {
      title: 'Sweden and Norway Are Your Northern Rivals',
      points: [
        { text: 'Sweden and Norway are important Scandinavian powers.' },
        { text: 'They offer opportunities for expansion.' },
        { text: 'However, they may also become dangerous rivals.' },
      ],
      visual: {
        primaryImage: 'assets/cities/scandinavia.png',
        primaryAlt: 'Scandinavian Settlement',
        secondaryImage: 'assets/units/northern/swordsman.png',
        secondaryAlt: 'Nordic Warriors',
        badge: 'Northern Frontier',
        caption: 'Norway and Sweden command the northern seas',
        tone: 'opportunity',
      },
    },
    {
      title: 'The HRE Threatens the South',
      points: [
        { text: 'The Holy Roman Empire lies south of Denmark.' },
        { text: 'It controls several powerful Central European regions.' },
        { text: 'A conflict with the HRE could be difficult for your small kingdom.' },
      ],
      visual: {
        primaryImage: 'assets/flags/hre.png',
        primaryAlt: 'Holy Roman Empire Banner',
        secondaryImage: 'assets/units/northern/cavalry.png',
        secondaryAlt: 'Imperial Cavalry',
        badge: 'Southern Threat',
        caption: 'The Holy Roman Empire guards the southern border',
        tone: 'threat',
      },
    },
    {
      title: "Denmark's Strengths",
      points: [
        { text: 'Viking Shipyards unlock specialised longships.' },
        { text: 'Northern Timber Camps improve Wood production.' },
        { text: 'Your position provides access to the Baltic and North Sea.' },
        { text: 'Naval mobility can help you expand along the coast.' },
      ],
      visual: {
        primaryImage: 'assets/ships/denmark.png',
        primaryAlt: 'Danish Longship',
        secondaryImage: 'assets/units/northern/spearman.png',
        secondaryAlt: 'Danish Infantry',
        badge: 'Strengths',
        caption: 'Viking Longships & Baltic Sea Dominance',
        tone: 'strength',
      },
    },
    {
      title: "Denmark's Weaknesses",
      points: [
        { text: 'You start with only one region.' },
        { text: 'Sweden and Norway may compete with you.' },
        { text: 'The HRE is a powerful southern neighbour.' },
        { text: 'Your economy is initially limited.' },
      ],
      visual: {
        primaryImage: 'assets/flags/denmark.png',
        primaryAlt: 'Denmark Banner',
        secondaryImage: 'assets/flags/hre.png',
        secondaryAlt: 'HRE Banner',
        badge: 'Weaknesses',
        caption: 'Small starting economy beside the Empire',
        tone: 'weakness',
      },
    },
    {
      title: 'Recommended First Moves',
      numbered: true,
      points: [
        {
          lead: 'Build a Viking Shipyard:',
          text: 'Improve your naval capabilities.',
        },
        {
          lead: 'Develop Denmark:',
          text: 'Strengthen your economy.',
        },
        {
          lead: 'Prepare to expand into Norway or Sweden:',
          text: 'Increase your territory and secure your northern position.',
        },
      ],
      visual: {
        primaryImage: 'assets/cities/scandinavia.png',
        primaryAlt: 'Danish Stronghold',
        secondaryImage: 'assets/units/northern/general.png',
        secondaryAlt: 'Danish Commander',
        badge: 'First Moves',
        caption: 'Launch longships and claim Scandinavia',
        tone: 'strategy',
      },
    },
  ],

  hungary: [
    {
      title: 'The HRE Threatens the West',
      points: [
        { text: 'The Holy Roman Empire controls several regions west of Hungary.' },
        { text: 'It is a large and powerful neighbour.' },
        { text: 'Avoid a conflict until your position is secure.' },
      ],
      visual: {
        primaryImage: 'assets/flags/hre.png',
        primaryAlt: 'Holy Roman Empire Banner',
        secondaryImage: 'assets/units/northern/cavalry.png',
        secondaryAlt: 'Imperial Cavalry',
        badge: 'Western Threat',
        caption: 'The Empire borders Hungary to the west',
        tone: 'threat',
      },
    },
    {
      title: 'The Balkans Offer Expansion',
      points: [
        { text: 'Serbia and Bulgaria are potential expansion targets.' },
        { text: 'Constantinople is an important strategic city further south.' },
        { text: 'Expansion into the Balkans could make Hungary a regional power.' },
      ],
      visual: {
        primaryImage: 'assets/cities/balkans.png',
        primaryAlt: 'Balkan Fortress',
        secondaryImage: 'assets/units/northern/horse_archer.png',
        secondaryAlt: 'Hungarian Horse Archers',
        badge: 'Opportunity',
        caption: 'Serbia and Bulgaria open the road south',
        tone: 'opportunity',
      },
    },
    {
      title: "Hungary's Strengths",
      points: [
        { text: 'You start with Hungary and Croatia.' },
        { text: 'Croatia gives you access to the Adriatic Sea.' },
        { text: 'Royal Horse Breeding Grounds unlock specialised cavalry.' },
        { text: 'Your position connects Central Europe and the Balkans.' },
      ],
      visual: {
        primaryImage: 'assets/units/northern/cavalry.png',
        primaryAlt: 'Hungarian Cavalry',
        secondaryImage: 'assets/ships/hungary.png',
        secondaryAlt: 'Adriatic Fleet',
        badge: 'Strengths',
        caption: 'Elite Cavalry & Adriatic Coast Access',
        tone: 'strength',
      },
    },
    {
      title: "Hungary's Weaknesses",
      points: [
        { text: 'Your territory is exposed to several neighbours.' },
        { text: 'The HRE may threaten your western frontier.' },
        { text: 'Byzantium may oppose expansion towards Constantinople.' },
        { text: 'You must protect both Hungary and Croatia.' },
      ],
      visual: {
        primaryImage: 'assets/flags/hungary.png',
        primaryAlt: 'Hungary Banner',
        secondaryImage: 'assets/flags/hre.png',
        secondaryAlt: 'HRE Banner',
        tertiaryImage: 'assets/flags/byzantium.png',
        tertiaryAlt: 'Byzantium Banner',
        badge: 'Weaknesses',
        caption: 'Central crossroads surrounded by major realms',
        tone: 'weakness',
      },
    },
    {
      title: 'Recommended First Moves',
      numbered: true,
      points: [
        {
          lead: 'Build Royal Horse Breeding Grounds:',
          text: 'Unlock specialised cavalry.',
        },
        {
          lead: 'Strengthen Croatia:',
          text: 'Protect your Adriatic position.',
        },
        {
          lead: 'Prepare to expand into Serbia:',
          text: 'Increase your influence in the Balkans.',
        },
      ],
      visual: {
        primaryImage: 'assets/cities/balkans.png',
        primaryAlt: 'Hungarian Citadel',
        secondaryImage: 'assets/units/northern/general.png',
        secondaryAlt: 'Hungarian Commander',
        badge: 'First Moves',
        caption: 'Raise cavalry and expand into Serbia',
        tone: 'strategy',
      },
    },
  ],
};
