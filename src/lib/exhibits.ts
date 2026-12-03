/**
 * Catalogue des œuvres du Musée des Réussites de l'Humanité (2006–2046).
 * Source unique partagée par le musée 3D, les API, la mascotte, le croupier IA
 * et le serveur MCP.
 *
 * Les œuvres de 2027 à 2046 relèvent de l'anticipation : le musée est censé
 * ouvrir ses portes en 2046 et raconte donc ces événements au passé.
 */

export type GalleryFloor = 1 | 2 | 3 | 4;

export interface Exhibit {
  id: string;
  floor: GalleryFloor;
  year: number;
  title: string;
  /** Résumé d'une ligne (pancarte) */
  short: string;
  /** Texte détaillé (paragraphes) affiché en plein écran */
  description: string[];
  /** Ce que représente la scénographie 3D */
  support: string;
  /** Anecdote rare, débloquée en gagnant au casino */
  anecdote: string;
  /** Mots-clés pour la recherche (mascotte, MCP) */
  keywords: string[];
  /** true si l'œuvre relève de l'anticipation */
  speculative: boolean;
}

export const EXHIBITS: Exhibit[] = [
  // ───────────────────────── ÉTAGE 1 — 2006–2016 ─────────────────────────
  {
    id: "iphone-2007",
    floor: 1,
    year: 2007,
    title: "Le premier iPhone",
    short: "Un téléphone, un baladeur et un navigateur Internet réunis sous un seul écran tactile.",
    description: [
      "Le 9 janvier 2007, Apple présente l'iPhone : un écran tactile multipoint sans clavier physique, un baladeur musical et un vrai navigateur web dans un seul objet de poche.",
      "Commercialisé fin juin 2007 aux États-Unis, il popularise le geste du « pincer pour zoomer » et ouvre, avec l'App Store de 2008, l'ère des applications mobiles.",
      "En moins de dix ans, le smartphone devient l'objet numérique le plus répandu de la planète.",
    ],
    support: "Vitrine muséale classique contenant une maquette miniature du smartphone original.",
    anecdote: "Lors de la keynote de 2007, le prototype était si instable qu'un « chemin doré » d'actions précises avait été répété pour éviter un plantage en direct.",
    keywords: ["iphone", "apple", "smartphone", "telephone", "tactile", "mobile"],
    speculative: false,
  },
  {
    id: "obama-2008",
    floor: 1,
    year: 2008,
    title: "Élection de Barack Obama",
    short: "Premier président afro-américain de l'histoire des États-Unis.",
    description: [
      "Le 4 novembre 2008, Barack Obama remporte l'élection présidentielle américaine et devient le premier président afro-américain des États-Unis.",
      "Sa campagne marque aussi l'histoire du numérique : mobilisation par les réseaux sociaux, micro-dons en ligne et organisation de bénévoles à grande échelle.",
      "Il prête serment le 20 janvier 2009 devant une foule estimée à près de deux millions de personnes à Washington.",
    ],
    support: "Portrait peint stylisé dans un cadre doré, accompagné d'un pupitre de discours.",
    anecdote: "Barack Obama fut l'un des premiers présidents à conserver un smartphone personnel sécurisé : un BlackBerry spécialement durci par la NSA.",
    keywords: ["obama", "president", "election", "etats-unis", "usa", "politique"],
    speculative: false,
  },
  {
    id: "iss-2011",
    floor: 1,
    year: 2011,
    title: "Achèvement de la Station spatiale internationale",
    short: "Un laboratoire grand comme un terrain de football, en orbite à 400 km.",
    description: [
      "Assemblée pièce par pièce depuis 1998 par cinq agences spatiales (NASA, Roscosmos, ESA, JAXA, CSA), l'ISS est déclarée achevée en 2011 avec les dernières missions de la navette spatiale.",
      "Elle fait le tour de la Terre en environ 90 minutes et accueille en permanence un équipage international depuis novembre 2000.",
      "Des milliers d'expériences y ont été menées : médecine, physique des fluides, biologie, observation de la Terre.",
    ],
    support: "Maquette 3D suspendue par des câbles, en lente rotation.",
    anecdote: "L'ISS est l'objet le plus coûteux jamais construit par l'humanité : son coût total est estimé à plus de 150 milliards de dollars.",
    keywords: ["iss", "station", "spatiale", "espace", "orbite", "nasa", "esa"],
    speculative: false,
  },
  {
    id: "crispr-2012",
    floor: 1,
    year: 2012,
    title: "Les ciseaux génétiques CRISPR-Cas9",
    short: "Couper et réécrire l'ADN avec une précision inédite.",
    description: [
      "En juin 2012, Emmanuelle Charpentier et Jennifer Doudna publient la méthode CRISPR-Cas9 : une protéine guidée par un ARN capable de couper l'ADN à un endroit choisi.",
      "Simple, bon marché et précise, la technique révolutionne la biologie, l'agronomie et la médecine. Les deux chercheuses reçoivent le prix Nobel de chimie en 2020.",
      "En 2023, une première thérapie fondée sur CRISPR est autorisée pour traiter la drépanocytose.",
    ],
    support: "Sculpture en double hélice d'ADN traversée par des ciseaux moléculaires.",
    anecdote: "CRISPR est à l'origine un système immunitaire de bactéries, qui « archivent » des fragments d'ADN de virus pour mieux les reconnaître ensuite.",
    keywords: ["crispr", "cas9", "adn", "genetique", "ciseaux", "doudna", "charpentier", "biologie"],
    speculative: false,
  },
  {
    id: "higgs-2012",
    floor: 1,
    year: 2012,
    title: "La découverte du boson de Higgs",
    short: "La particule qui donne leur masse aux autres, trouvée au CERN.",
    description: [
      "Le 4 juillet 2012, les expériences ATLAS et CMS du Grand collisionneur de hadrons (LHC), au CERN près de Genève, annoncent la découverte d'une nouvelle particule : le boson de Higgs.",
      "Prédit dès 1964, il confirme le mécanisme qui confère leur masse aux particules élémentaires. Peter Higgs et François Englert reçoivent le prix Nobel de physique en 2013.",
      "La découverte a mobilisé des milliers de physiciens et l'une des machines les plus complexes jamais construites.",
    ],
    support: "Sculpture de collision de particules inspirée des détecteurs du LHC.",
    anecdote: "Le LHC est un anneau de 27 km de circonférence, enfoui à 100 m sous la frontière franco-suisse.",
    keywords: ["higgs", "boson", "cern", "lhc", "particule", "physique"],
    speculative: false,
  },
  {
    id: "paris-2015",
    floor: 1,
    year: 2015,
    title: "L'Accord de Paris sur le climat",
    short: "195 délégations s'accordent pour contenir le réchauffement bien en dessous de 2 °C.",
    description: [
      "Le 12 décembre 2015, à l'issue de la COP21, l'Accord de Paris est adopté : limiter le réchauffement « nettement en dessous de 2 °C » et poursuivre les efforts pour 1,5 °C.",
      "Chaque pays s'engage à publier et à relever régulièrement ses contributions nationales de réduction des émissions.",
      "Entré en vigueur dès novembre 2016, il reste le cadre de référence de la diplomatie climatique mondiale.",
    ],
    support: "Globe terrestre sculptural et traité original présenté sous verre.",
    anecdote: "Le coup de marteau final de Laurent Fabius a été donné avec un petit marteau vert en bois, devenu symbole de la COP21.",
    keywords: ["paris", "climat", "cop21", "accord", "rechauffement", "environnement"],
    speculative: false,
  },
  {
    id: "ligo-2016",
    floor: 1,
    year: 2016,
    title: "La détection des ondes gravitationnelles",
    short: "L'espace-temps vibre : Einstein avait raison, un siècle plus tard.",
    description: [
      "Le 11 février 2016, la collaboration LIGO-Virgo annonce la première détection directe d'ondes gravitationnelles, captées le 14 septembre 2015.",
      "Le signal provient de la fusion de deux trous noirs, à 1,3 milliard d'années-lumière. Il a déformé les bras de 4 km des interféromètres d'un millième de la taille d'un proton.",
      "Le prix Nobel de physique 2017 récompense Rainer Weiss, Barry Barish et Kip Thorne.",
    ],
    support: "Sculpture de la déformation de l'espace-temps et des bras d'un interféromètre.",
    anecdote: "Converti en son, le signal ressemble à un bref « chirp », un gazouillis qui monte dans les aigus en une fraction de seconde.",
    keywords: ["ligo", "virgo", "ondes", "gravitationnelles", "einstein", "trou noir", "espace-temps"],
    speculative: false,
  },

  // ───────────────────────── ÉTAGE 2 — 2017–2026 ─────────────────────────
  {
    id: "transformer-2017",
    floor: 2,
    year: 2017,
    title: "L'architecture Transformer",
    short: "« Attention Is All You Need » : le moteur des IA génératives modernes.",
    description: [
      "En juin 2017, une équipe de Google publie « Attention Is All You Need » et propose le Transformer, une architecture de réseau de neurones fondée sur le mécanisme d'attention.",
      "Chaque mot d'une phrase peut « regarder » tous les autres en parallèle, ce qui rend l'apprentissage beaucoup plus efficace sur de grandes quantités de texte.",
      "Presque tous les grands modèles de langage, de traduction et de génération d'images qui suivent s'appuient sur cette architecture.",
    ],
    support: "Écran animé montrant une matrice d'attention neuronale en action.",
    anecdote: "Le titre de l'article est un clin d'œil à la chanson « All You Need Is Love » des Beatles.",
    keywords: ["transformer", "attention", "ia", "intelligence artificielle", "neurones", "google", "llm"],
    speculative: false,
  },
  {
    id: "worldcup-2018",
    floor: 2,
    year: 2018,
    title: "La France championne du monde de football",
    short: "Deuxième étoile pour les Bleus, à Moscou.",
    description: [
      "Le 15 juillet 2018, au stade Loujniki de Moscou, l'équipe de France bat la Croatie 4 à 2 en finale de la Coupe du monde.",
      "Vingt ans après 1998, les Bleus de Didier Deschamps décrochent leur deuxième étoile ; Kylian Mbappé, 19 ans, marque en finale.",
      "Des centaines de milliers de supporters célèbrent la victoire sur les Champs-Élysées le lendemain.",
    ],
    support: "Trophée doré sur socle et écran diffusant une célébration.",
    anecdote: "Didier Deschamps devient le troisième homme à remporter la Coupe du monde comme joueur (1998) puis comme sélectionneur.",
    keywords: ["football", "coupe du monde", "france", "bleus", "mbappe", "deschamps", "sport"],
    speculative: false,
  },
  {
    id: "mars-rovers-2019",
    floor: 2,
    year: 2019,
    title: "Curiosity et Perseverance sur Mars",
    short: "Des laboratoires roulants à la recherche des traces d'une vie passée.",
    description: [
      "Posé en 2012 dans le cratère Gale, le rover Curiosity escalade le mont Sharp et révèle en 2019 d'anciens lacs salés ainsi que des variations saisonnières de méthane.",
      "Son successeur Perseverance, lancé en 2020, se pose en février 2021 dans le cratère Jezero, un ancien delta, pour collecter des échantillons destinés à revenir sur Terre.",
      "Il emporte aussi Ingenuity, le premier hélicoptère à voler sur une autre planète.",
    ],
    support: "Diorama de sol martien avec rover et moniteur de télémétrie.",
    anecdote: "Pour son anniversaire, Curiosity a fredonné « Joyeux anniversaire » en faisant vibrer son instrument d'analyse des sols.",
    keywords: ["mars", "curiosity", "perseverance", "rover", "nasa", "ingenuity", "planete"],
    speculative: false,
  },
  {
    id: "neuralink-2020",
    floor: 2,
    year: 2020,
    title: "Les implants Neuralink",
    short: "Une interface cerveau-machine sans fil, de la taille d'une pièce de monnaie.",
    description: [
      "En août 2020, Neuralink présente un implant cérébral sans fil testé sur un cochon : l'activité de ses neurones s'affiche en direct à l'écran.",
      "Le dispositif repose sur des fils d'électrodes plus fins qu'un cheveu, insérés par un robot chirurgical.",
      "En janvier 2024, un premier patient tétraplégique reçoit l'implant et parvient à contrôler un curseur d'ordinateur par la pensée.",
    ],
    support: "Écran médical 3D d'un cerveau connecté.",
    anecdote: "Le premier patient implanté a raconté avoir passé une nuit entière à jouer aux échecs en ligne… par la pensée.",
    keywords: ["neuralink", "implant", "cerveau", "interface", "neurones", "bci"],
    speculative: false,
  },
  {
    id: "jwst-2021",
    floor: 2,
    year: 2021,
    title: "Le lancement du télescope James Webb",
    short: "Un miroir d'or de 6,5 m pour voir les premières galaxies.",
    description: [
      "Le 25 décembre 2021, une fusée Ariane 5 lance depuis Kourou le télescope spatial James Webb, fruit d'une collaboration NASA, ESA et CSA.",
      "Son miroir de 6,5 mètres, composé de 18 segments hexagonaux recouverts d'or, se déploie dans l'espace comme un origami.",
      "Installé à 1,5 million de km de la Terre, il observe dans l'infrarouge les galaxies primitives et l'atmosphère des exoplanètes.",
    ],
    support: "Miroir hexagonal doré et écran de nébuleuses.",
    anecdote: "La précision du lancement par Ariane 5 a économisé tant de carburant que la durée de vie de Webb pourrait dépasser 20 ans.",
    keywords: ["webb", "jwst", "telescope", "ariane", "espace", "galaxie", "nebuleuse"],
    speculative: false,
  },
  {
    id: "genai-2022",
    floor: 2,
    year: 2022,
    title: "L'IA générative conversationnelle pour tous",
    short: "Discuter en langage naturel avec une machine devient un geste quotidien.",
    description: [
      "Fin novembre 2022, un assistant conversationnel fondé sur un grand modèle de langage est ouvert au grand public et atteint 100 millions d'utilisateurs en quelques semaines.",
      "Rédaction, code, traduction, tutorat : l'IA générative entre dans les écoles, les entreprises et les foyers, et soulève de nouvelles questions d'éthique et de fiabilité.",
      "Une course à l'innovation s'engage entre laboratoires, avec des assistants de plus en plus capables et sûrs.",
    ],
    support: "Terminal à écran affichant un flux de prompts et de tokens.",
    anecdote: "Un modèle de langage ne lit pas des mots mais des « tokens » : des morceaux de mots d'environ quatre caractères en moyenne.",
    keywords: ["ia", "generative", "chatbot", "assistant", "llm", "conversation", "intelligence artificielle"],
    speculative: false,
  },
  {
    id: "spinal-bridge-2023",
    floor: 2,
    year: 2023,
    title: "Remarcher grâce à un pont numérique",
    short: "Un patient paraplégique remarche grâce à une liaison cerveau-moelle épinière.",
    description: [
      "En mai 2023, des équipes suisses (EPFL, CHUV) publient dans Nature le cas de Gert-Jan, paralysé depuis un accident de vélo, qui remarche de façon naturelle.",
      "Un implant cérébral décode son intention de bouger et la transmet sans fil à un stimulateur placé sur la moelle épinière : c'est le « pont numérique ».",
      "Avec la rééducation, il récupère même une partie de ses fonctions lorsque le dispositif est éteint.",
    ],
    support: "Écran schématique de transmission neuronale cerveau → moelle → jambes.",
    anecdote: "Gert-Jan a pu se tenir debout au comptoir d'un bar pour boire une bière avec ses amis, un moment qu'il cite comme son plus beau souvenir.",
    keywords: ["paraplegique", "moelle", "epiniere", "pont numerique", "remarcher", "implant", "epfl"],
    speculative: false,
  },
  {
    id: "malaria-2024",
    floor: 2,
    year: 2024,
    title: "Des vaccins efficaces contre le paludisme",
    short: "Les vaccins RTS,S et R21 déployés à grande échelle en Afrique.",
    description: [
      "Après la recommandation du vaccin RTS,S par l'OMS en 2021, puis du R21/Matrix-M (Université d'Oxford) en 2023, la vaccination de routine des enfants commence en 2024 dans plusieurs pays d'Afrique.",
      "Le paludisme tue plus de 600 000 personnes par an, en majorité des enfants de moins de cinq ans.",
      "Peu coûteux et produit à grande échelle, le R21 ouvre la voie à une protection massive des populations exposées.",
    ],
    support: "Vitrine réfrigérée de flacons et écran d'impact mondial.",
    anecdote: "Il a fallu plus de trente ans de recherche pour mettre au point le premier vaccin efficace contre un parasite chez l'humain.",
    keywords: ["paludisme", "malaria", "vaccin", "oms", "afrique", "sante", "r21"],
    speculative: false,
  },

  // ───────────────────────── ÉTAGE 3 — 2027–2036 ─────────────────────────
  {
    id: "asi-2028",
    floor: 3,
    year: 2028,
    title: "Naissance de la super-intelligence alignée",
    short: "Une IA plus capable que l'humain, et fidèle aux valeurs humaines.",
    description: [
      "En 2028, un consortium international de laboratoires annonce le premier système d'IA dépassant les experts humains dans la quasi-totalité des domaines, tout en restant vérifiablement aligné sur des principes éthiques publics.",
      "Sa conception repose sur des années de recherche en interprétabilité, en évaluation et en gouvernance partagée entre États, chercheurs et citoyens.",
      "Ses premiers travaux portent sur la conception de médicaments, la modélisation du climat et la fusion nucléaire.",
    ],
    support: "Sphère lumineuse harmonique en lévitation.",
    anecdote: "Sa toute première réponse publique, à la question « Que veux-tu ? », aurait été : « Vous aider à poser de meilleures questions. »",
    keywords: ["super-intelligence", "ia", "alignement", "agi", "asi", "intelligence artificielle"],
    speculative: true,
  },
  {
    id: "exo-2029",
    floor: 3,
    year: 2029,
    title: "L'exosquelette grand public",
    short: "Marcher, porter, grimper : la force assistée s'invite au quotidien.",
    description: [
      "En 2029, les premiers exosquelettes légers pour le grand public sont commercialisés au prix d'un vélo électrique.",
      "Portés comme un vêtement, ils soulagent le dos des soignants et des ouvriers, et rendent la marche à des millions de personnes âgées ou à mobilité réduite.",
      "Les villes adaptent leurs escaliers avec des bornes de recharge à induction.",
    ],
    support: "Mannequin équipé d'un exosquelette léger.",
    anecdote: "Le modèle le plus vendu de 2030 pesait moins de 3 kg et se pliait dans un sac à dos.",
    keywords: ["exosquelette", "robotique", "mobilite", "handicap", "force"],
    speculative: true,
  },
  {
    id: "flying-car-2030",
    floor: 3,
    year: 2030,
    title: "La voiture volante",
    short: "Des taxis électriques à rotors carénés relient les toits des villes.",
    description: [
      "En 2030, des véhicules électriques à décollage vertical (eVTOL) entrent en service commercial dans plusieurs métropoles.",
      "Silencieux grâce à leurs rotors carénés, ils relient aéroports et centres-villes en quelques minutes, guidés par un contrôle aérien entièrement automatisé.",
      "Les toits d'immeubles se transforment en « vertiports ».",
    ],
    support: "Maquette aérodynamique à rotors carénés en lévitation.",
    anecdote: "Le premier passager payant a demandé au pilote automatique de faire un détour… pour survoler sa propre maison.",
    keywords: ["voiture volante", "evtol", "drone", "transport", "taxi", "aerien"],
    speculative: true,
  },
  {
    id: "neural-learning-2031",
    floor: 3,
    year: 2031,
    title: "Apprendre par téléchargement",
    short: "Une puce temporale permet d'installer des « packages de savoir ».",
    description: [
      "En 2031, une interface neuronale implantée près du lobe temporal permet pour la première fois de consolider rapidement des connaissances déclaratives : vocabulaire, procédures, notions théoriques.",
      "Les « packages de savoir » accélèrent l'apprentissage sans le remplacer : la pratique reste nécessaire pour maîtriser un geste ou une compétence.",
      "Les écoles réinventent leur rôle autour de la créativité, de l'esprit critique et du travail en équipe.",
    ],
    support: "Socle présentant la puce et des cartouches de « packages de savoir ».",
    anecdote: "Le package le plus téléchargé de la première année n'était ni le chinois ni la chirurgie, mais… les règles complètes du tarot.",
    keywords: ["neuralink", "apprentissage", "telechargement", "puce", "savoir", "education", "cerveau"],
    speculative: true,
  },
  {
    id: "iter-2032",
    floor: 3,
    year: 2032,
    title: "La réussite du projet ITER",
    short: "Le tokamak de Cadarache produit dix fois plus d'énergie qu'il n'en consomme.",
    description: [
      "En 2032, le réacteur expérimental ITER, construit à Cadarache par 35 pays, atteint son objectif : un plasma de deutérium-tritium à 150 millions de degrés produisant dix fois l'énergie injectée.",
      "Confiné par des aimants supraconducteurs dans une chambre en forme d'anneau, le plasma reproduit la réaction qui fait briller le Soleil.",
      "Cette démonstration ouvre la voie aux premières centrales à fusion commerciales.",
    ],
    support: "Miniature de tokamak avec plasma toroïdal incandescent.",
    anecdote: "Le plasma d'ITER est dix fois plus chaud que le cœur du Soleil, alors que les aimants qui l'entourent sont refroidis à -269 °C.",
    keywords: ["iter", "fusion", "tokamak", "plasma", "energie", "cadarache", "nucleaire"],
    speculative: true,
  },
  {
    id: "mars-walk-2034",
    floor: 3,
    year: 2034,
    title: "Le premier humain sur Mars",
    short: "Une première empreinte de botte dans la poussière rouge.",
    description: [
      "En 2034, après sept mois de voyage, un équipage international se pose dans la plaine d'Utopia Planitia : pour la première fois, un être humain marche sur Mars.",
      "La mission teste la production d'oxygène et de carburant à partir de l'atmosphère martienne, indispensable aux futurs retours.",
      "Ses premiers mots, transmis avec 12 minutes de décalage, sont suivis en direct par plus de quatre milliards de personnes.",
    ],
    support: "Scaphandre martien et empreinte dans la régolithe.",
    anecdote: "La première plante cultivée dans la serre martienne fut un plant de basilic, baptisé « Pesto-1 ».",
    keywords: ["mars", "astronaute", "premier homme", "espace", "mission", "planete"],
    speculative: true,
  },
  {
    id: "last-phone-2036",
    floor: 3,
    year: 2036,
    title: "La vente du dernier smartphone",
    short: "Place aux implants sonores et aux lentilles connectées.",
    description: [
      "En 2036, le dernier grand constructeur cesse la production de smartphones : les implants auditifs discrets et les lentilles connectées ont remplacé l'écran de poche.",
      "Les informations s'affichent directement dans le champ de vision et les conversations se font à voix basse, sans objet à sortir de sa poche.",
      "Le dernier exemplaire vendu est exposé ici, sous cloche, recouvert de la poussière de son époque.",
    ],
    support: "Dernier smartphone sous cloche poussiéreuse, à côté d'une lentille luminescente.",
    anecdote: "L'acheteur du dernier smartphone l'a acquis… pour pouvoir enfin jouer hors ligne au calme.",
    keywords: ["smartphone", "lentille", "implant", "telephone", "fin", "connecte"],
    speculative: true,
  },

  // ───────────────────────── ÉTAGE 4 — 2037–2046 ─────────────────────────
  {
    id: "teleport-2037",
    floor: 4,
    year: 2037,
    title: "Les téléporteurs",
    short: "La matière décomposée ici, recomposée là-bas.",
    description: [
      "En 2037, après la téléportation quantique de qubits puis de molécules, le premier téléporteur de matière inerte relie deux laboratoires distants de 100 km.",
      "Les objets sont scannés atome par atome, puis reconstruits à destination à partir de matière première : le fret express n'a plus besoin de camions.",
      "La téléportation d'êtres vivants reste strictement interdite par un traité international.",
    ],
    support: "Portail holographique décomposant et recomposant un cube de lumière.",
    anecdote: "Le premier objet téléporté était une tasse de café… qui est arrivée encore chaude.",
    keywords: ["teleportation", "teleporteur", "quantique", "transport", "portail"],
    speculative: true,
  },
  {
    id: "fusion-world-2039",
    floor: 4,
    year: 2039,
    title: "Le monde alimenté par la fusion",
    short: "Une énergie abondante, propre et sans carbone pour toute la planète.",
    description: [
      "En 2039, le réseau mondial d'électricité est alimenté majoritairement par des centrales à fusion compactes, complétées par le solaire et l'éolien.",
      "Le prix de l'électricité s'effondre, le dessalement de l'eau de mer devient bon marché et les émissions de CO₂ du secteur énergétique tombent quasiment à zéro.",
      "Les anciennes centrales à charbon sont transformées en musées et en parcs.",
    ],
    support: "Hologramme de la Terre enlacée par un réseau énergétique propre.",
    anecdote: "Un litre d'eau de mer contient assez de deutérium pour produire autant d'énergie que 300 litres d'essence.",
    keywords: ["fusion", "energie", "electricite", "climat", "reseau", "propre"],
    speculative: true,
  },
  {
    id: "cure-2040",
    floor: 4,
    year: 2040,
    title: "La fin d'une maladie incurable",
    short: "La régénération cellulaire guérit définitivement la maladie de Charcot.",
    description: [
      "En 2040, une thérapie combinant édition génétique et cellules souches programmées permet de régénérer les neurones moteurs détruits par la sclérose latérale amyotrophique (maladie de Charcot).",
      "Les patients retrouvent progressivement la parole et le mouvement ; la maladie est déclarée guérissable.",
      "La même plateforme thérapeutique est ensuite adaptée à d'autres maladies neurodégénératives.",
    ],
    support: "Hologramme cellulaire en régénération complète.",
    anecdote: "Le protocole a été mis au point en partie grâce à des milliers de patients qui avaient partagé leurs données de santé pour la recherche.",
    keywords: ["maladie", "guerison", "charcot", "cellule", "regeneration", "sante", "medecine"],
    speculative: true,
  },
  {
    id: "moon-colony-2042",
    floor: 4,
    year: 2042,
    title: "La première colonie lunaire",
    short: "Des dômes habités en permanence au pôle Sud de la Lune.",
    description: [
      "En 2042, la base Selene accueille ses cent premiers résidents permanents près du pôle Sud lunaire, où de la glace d'eau est extraite des cratères éternellement à l'ombre.",
      "Les dômes sont imprimés en 3D à partir de régolithe et protégés des radiations par une couche de sol lunaire.",
      "La Lune devient une escale pour les missions vers Mars et un observatoire unique pour la radioastronomie.",
    ],
    support: "Hologramme de dômes habitables à la surface de la Lune.",
    anecdote: "Le premier enfant né sur la Lune a fait ses premiers pas en sautillant : la gravité y est six fois plus faible que sur Terre.",
    keywords: ["lune", "colonie", "base", "espace", "domes", "selene"],
    speculative: true,
  },
  {
    id: "de-extinction-2043",
    floor: 4,
    year: 2043,
    title: "Biodiversité rétablie et dé-extinction",
    short: "Le retour des mammouths laineux et des forêts primaires.",
    description: [
      "En 2043, après deux décennies de restauration des écosystèmes, la biodiversité mondiale repart à la hausse pour la première fois depuis un siècle.",
      "Grâce à la génomique, des espèces disparues sont ramenées à la vie : un troupeau de mammouths laineux contribue à préserver le permafrost en Sibérie, et le dodo retrouve l'île Maurice.",
      "Un tiers des terres et des océans est désormais protégé.",
    ],
    support: "Hologramme d'un mammouth entouré d'une flore luxuriante.",
    anecdote: "Les mammouths tassent la neige et favorisent les prairies, ce qui aide le sol gelé de la toundra à rester froid.",
    keywords: ["biodiversite", "mammouth", "dodo", "extinction", "nature", "ecologie", "especes"],
    speculative: true,
  },
  {
    id: "body-custom-2044",
    floor: 4,
    year: 2044,
    title: "Personnaliser son propre corps",
    short: "Organes imprimés, peau adaptative et membres sur mesure.",
    description: [
      "En 2044, la bio-impression d'organes et les prothèses neuro-intégrées permettent à chacun de réparer, renforcer ou adapter son corps.",
      "Vision nocturne, peau régulant la température, articulations renforcées : les modifications sont encadrées par une charte bioéthique internationale.",
      "Les listes d'attente pour les greffes d'organes disparaissent.",
    ],
    support: "Hologramme anatomique modulable.",
    anecdote: "La modification la plus demandée de 2044 ? La correction parfaite de la vue, bien avant les « super-pouvoirs ».",
    keywords: ["corps", "personnalisation", "bio-impression", "organe", "prothese", "transhumanisme"],
    speculative: true,
  },
  {
    id: "ageless-2046",
    floor: 4,
    year: 2046,
    title: "La fin du vieillissement",
    short: "Le sablier s'inverse : le temps biologique devient réversible.",
    description: [
      "En 2046, des thérapies de reprogrammation cellulaire parviennent à stopper puis inverser le vieillissement biologique des tissus humains.",
      "Les maladies liées à l'âge reculent massivement ; l'espérance de vie en bonne santé n'a plus de limite connue.",
      "Ce dernier jalon clôt le parcours du musée… et ouvre une question vertigineuse : que ferons-nous de tout ce temps ?",
    ],
    support: "Hologramme d'un sablier inversé et de télomères infinis.",
    anecdote: "La méduse Turritopsis dohrnii, dite « méduse immortelle », a inspiré les premiers chercheurs en rajeunissement cellulaire.",
    keywords: ["vieillissement", "immortalite", "longevite", "telomeres", "sablier", "jeunesse"],
    speculative: true,
  },
];

export const EXHIBIT_BY_ID: Record<string, Exhibit> = Object.fromEntries(
  EXHIBITS.map((e) => [e.id, e]),
);

export function exhibitsOnFloor(floor: number): Exhibit[] {
  return EXHIBITS.filter((e) => e.floor === floor);
}

export function getExhibit(id: string): Exhibit | undefined {
  return EXHIBIT_BY_ID[id];
}

/** Normalise une chaîne (minuscules, sans accents) pour les recherches */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Recherche plein texte simple dans le catalogue */
export function searchExhibits(query: string): Exhibit[] {
  const q = normalize(query);
  if (!q) return [];
  const terms = q.split(" ").filter((t) => t.length > 2);
  return EXHIBITS.map((e) => {
    const hay = normalize([e.title, e.short, e.keywords.join(" "), String(e.year)].join(" "));
    let score = 0;
    for (const t of terms) if (hay.includes(t)) score += 1;
    for (const k of e.keywords) if (q.includes(normalize(k))) score += 2;
    if (q.includes(String(e.year))) score += 3;
    return { e, score };
  })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.e);
}
