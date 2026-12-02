// Zones du club — positions en mètres dans la maquette (x vers l'est, z vers le sud).
// area : contour cliquable au sol [[x, z], ...] ; circle : [x, z, rayon].
// Pour modifier un texte ou ajouter un détail, il suffit d'éditer le bloc de la zone.
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

// Légende : Help en tête, puis l'ordre du chemin depuis l'entrée
export const LEGEND = [
  { key: 'help', name: 'Help', help: true, open: 'aide' },
  { key: 'entree', name: 'Entrée', ids: ['entree'], open: 'entree' },
  { key: 'vestiaire', name: 'Vestiaire', ids: ['vestiaire'], open: 'vestiaire' },
  { key: 'bar', name: 'Bar', ids: ['bar-cocktails', 'bar-central', 'bar-vip'], open: 'bars' },
  { key: 'scene', name: 'Scène', ids: ['scene', 'dancefloor'], open: 'scene' },
  { key: 'fumoir', name: 'Fumoir', ids: ['fumoir'], open: 'fumoir' },
  { key: 'toilettes', name: 'Toilettes', ids: ['toilettes', 'wc-h', 'wc-ng', 'wc-f'], open: 'toilettes' },
];

// Fiche « Les bars » (légende) : les trois bars et leurs cartes
export const BARS = {
  id: 'bars', name: 'Les bars', tag: 'Bars', sub: ['bar-cocktails', 'bar-central', 'bar-vip'],
  text: "Trois bars dans le club : le bar à cocktails en arrivant dans la salle, le bar central face à la scène et le bar VIP pour les carrés. Chaque bar est aussi un point d'aide.",
};

// Visite guidée : le chemin d'une première soirée, de la file d'attente au dancefloor
export const TOUR = [
  { id: 'entree', title: 'Devant le club', text: "Deux files mènent à la porte : Préventes Shotgun si tu as déjà ton billet, Fastline pour les carrés, les listes et le paiement sur place. À la porte, on contrôle ton billet, ta pièce d'identité et ton sac." },
  { id: 'vestiaire', title: 'Le vestiaire', text: "Juste après l'entrée, le local en face du couloir. 2 € par cintre ou par accessoire, capote de verre à 1 €. Garde bien ton ticket." },
  { id: 'scene', title: 'La scène', text: "Le podium des artistes, face au dancefloor, encadré par le système son L-Acoustics." },
  { id: 'vip', title: 'Le lounge', text: "L'espace VIP : cinq carrés le long des hublots, avec leur propre bar. Ils se réservent à l'avance." },
  { id: 'toilettes', title: 'Les toilettes', text: "Sur la gauche de la salle, en trois zones : hommes, non genrées et femmes." },
  { id: 'fumoir', title: 'Le fumoir', text: "Un fumoir intérieur au grand damier noir et blanc : pas besoin de sortir pour fumer." },
  { id: 'bar-central', title: 'Le bar central', text: "Le grand bar face à la scène, avec trois postes de service." },
  { id: 'bar-cocktails', title: 'Le bar à cocktails', text: "Le bar rond, à droite en arrivant dans la salle : bières, softs et cocktails. La carte est dans sa fiche." },
  { id: 'bar-vip', title: 'Le bar VIP', text: "Le bar du lounge, qui sert les carrés et les bouteilles. Même carte que le bar central." },
  { id: 'safe', title: 'La safe zone', text: "Le long couloir derrière la porte à côté des carrés : les safers y accueillent au calme les personnes qui ont besoin d'aide." },
  { id: 'fin', title: 'Bonne soirée !', text: "Tu connais le chemin. Il ne te manque plus que ton billet.", end: true },
];

// Catégories (utilisées pour regrouper les fiches)
export const CATS = {
  arrivee: { name: 'Arrivée', color: '#a78bfa' },
  fete: { name: 'Fête', color: '#2bd181' },
  bars: { name: 'Bars', color: '#ffb02e' },
  vip: { name: 'VIP', color: '#5a82ff' },
  care: { name: 'Bien-être', color: '#ff4f8b' },
  pause: { name: 'Pause', color: '#9aa3b5' },
};

// Ordre d'importance des étiquettes quand elles se chevauchent à l'écran
export const PRIORITY = ['entree', 'vestiaire', 'bar-cocktails', 'dancefloor', 'scene', 'bar-central', 'vip', 'fumoir', 'toilettes', 'safe', 'bar-vip', 'regie'];

export const ZONES = [
  {
    id: 'entree', name: 'Entrée', short: 'Entrée', x: 80.5, z: 0, groundAt: [74.6, -1.6], cat: 'arrivee', color: CATS.arrivee.color,
    area: [[72.9, -1.25], [93.7, -1.25], [93.7, 1.1], [72.9, 1.1]], tag: 'Arrivée',
    text: "Devant le club, deux files séparées par des barrières mènent à la porte. À la porte, l'équipe vérifie ton billet ou ta réservation, ta pièce d'identité et ton sac.",
    lanes: [
      ['Préventes Shotgun', "Tu as ton billet Shotgun : file côté façade. Le QR code Xpress Door est affiché sur la façade.", '#2bd181'],
      ['Fastline', "Carrés VIP, listes et paiement sur place : file côté rue, entrée au panneau VIP.", '#ffffff'],
    ],
    steps: [
      ['P', 'Physionomiste', "Scanne les préventes Shotgun et vérifie les pièces d'identité."],
      ['A', 'Agent scan', 'Fastline : billets VIP, listes, paiement sur place. Accompagne les VIP.'],
      ['S1', 'Sécurité', 'Fouille des sacs de la file Préventes.'],
      ['S2', 'Sécurité', 'Fouille des sacs de la Fastline, gère les sorties.'],
    ],
    facts: [['Adresse', '84 rue de Trévise, Lille'], ['Ouverture', 'de minuit à 6h'], ['À prévoir', "Billet + pièce d'identité"], ['Sur place', 'Borne éthylotest'], ['Point d\'aide', 'À la billetterie']],
  },
  {
    id: 'vestiaire', name: 'Vestiaire', short: 'Vestiaire', x: 78, z: -10, cat: 'arrivee', color: CATS.arrivee.color,
    area: [[76.4, -13.5], [79.6, -13.5], [79.6, -6.6], [76.4, -6.6]], tag: 'Arrivée',
    text: "Le vestiaire est le local en face du couloir d'entrée. Dépose ta veste en arrivant et garde ton ticket pour la récupérer. Tu y trouves aussi des capotes de verre pour protéger ta boisson.",
    facts: [['Cintre', '2 €'], ['Accessoire', '2 € par accessoire'], ['Capote de verre', '1 €'], ['Où', "Le local en face du couloir d'entrée"], ['Point d\'aide', 'Au comptoir du vestiaire']],
  },
  {
    id: 'dancefloor', name: 'Dancefloor', short: 'Dancefloor', x: 56.5, z: -28.5, cat: 'fete', color: CATS.fete.color,
    area: rect(44.6, -31.5, 64.6, -24.8), tag: 'Main room',
    text: "La grande zone entre le bar central et la scène. C'est ici que se monte la scénographie de chaque soirée, pensée autour de l'univers de l'orga.",
    facts: [['Ambiance', 'Scénographie différente à chaque soirée']],
  },
  {
    id: 'scene', name: 'Scène', short: 'Scène', x: 57.6, z: -23.4, cat: 'fete', color: CATS.fete.color,
    area: rect(54.6, -24.8, 60.6, -22.6), tag: 'Main room',
    text: "Le podium des artistes, entre les deux poteaux, face au dancefloor, encadré par le système son L-Acoustics.",
    facts: [['Son', 'L-Acoustics A15 Wide + subs KS21'], ['Repère', 'Entre les deux poteaux']],
  },
  {
    id: 'regie', name: 'Régie', short: 'Régie', x: 47.6, z: -32.4, cat: 'fete', color: CATS.fete.color,
    area: rect(46.7, -33.1, 48.5, -31.7), tag: 'Main room',
    text: "La régie son et lumière, à gauche du bar central, face à la scène. C'est aussi un point d'aide.",
    facts: [['Point d\'aide', 'À la régie']],
  },
  {
    id: 'bar-central', name: 'Bar central', short: 'Bar central', x: 54.1, z: -33.1, cat: 'bars', color: CATS.bars.color,
    area: rect(48.6, -34.3, 59.6, -31.9), tag: 'Bars',
    text: "Le grand bar, au fond de la main room, face à la scène. Trois postes de service, chacun avec un point d'aide.",
    menu: 'central',
    facts: [['Points d\'aide', '3, un à chaque poste']],
  },
  {
    id: 'bar-cocktails', name: 'Bar à cocktails', short: 'Bar à cocktails', x: 67, z: -23.7, cat: 'bars', color: CATS.bars.color,
    circle: [67, -23.7, 2.1], tag: 'Bars',
    text: "Le bar arrondi, côté droit de la main room, à l'arrivée de l'escalier : bières, softs, cocktails et la sélection premium fêfé Cocktails.",
    menu: 'rond',
    facts: [['Repère', 'À droite en entrant dans la salle'], ['Point d\'aide', 'Au comptoir']],
  },
  {
    id: 'bar-vip', name: 'Bar VIP', short: 'Bar VIP', x: 51.2, z: -37, cat: 'bars', color: CATS.bars.color,
    area: rect(48.9, -38, 53.6, -36.1), tag: 'Carrés',
    text: "Le bar de l'espace VIP, qui sert les carrés et les bouteilles. Même carte que le bar central.",
    menu: 'central',
    facts: [['Point d\'aide', 'Au comptoir']],
  },
  {
    id: 'vip', name: 'Espace VIP', short: 'Carrés VIP', x: 59.5, z: -38.6, cat: 'vip', color: CATS.vip.color,
    area: [[44.6, -41.3], [65.2, -42.6], [65.2, -35], [44.6, -35]], tag: 'Carrés',
    text: "L'espace des canapés, le long des hublots. Chaque carré réservé est accompagné toute la soirée par une personne de l'équipe bar.",
    carres: [
      ['Horizon', 'Grand carré · 15 pers.', '3 bouteilles min.'],
      ['Serenity', 'Grand carré · 15 pers.', '3 bouteilles min.'],
      ['Bella Vita', 'Carré central · 8 pers.', '2 bouteilles min.'],
      ['Rêverie', 'Petit carré · 6 pers.', '2 bouteilles min.'],
      ['Perle Noire', 'Petit carré · 6 pers.', '2 bouteilles min.'],
      ['Mange-debout', '4 pers.', '1 bouteille'],
    ],
  },
  {
    id: 'safe', name: 'Safe zone', short: 'Safe zone', x: 73.5, z: -41.6, level: 'vip', cat: 'care', color: CATS.care.color,
    area: [[65.3, -40.3], [82, -40.3], [82, -43.3], [65.3, -42.6]], tag: 'Bien-être',
    text: "Le long couloir qui part de la porte à côté des canapés. C'est ici que les safers prennent en charge les personnes qui ont besoin d'aide, au calme.",
    facts: [['Accès', 'Porte à côté des canapés VIP'], ['Qui', 'Équipe safers']],
  },
  {
    id: 'fumoir', name: 'Fumoir', short: 'Fumoir', x: 42.3, z: -35.2, cat: 'pause', color: CATS.pause.color,
    area: rect(40, -38.6, 44.4, -31.7), tag: 'Pause',
    text: "Le fumoir intérieur, reconnaissable à son grand carrelage noir et blanc. Pas besoin de sortir pour fumer.",
    facts: [['Repère', 'Grand damier noir et blanc']],
  },
  {
    id: 'toilettes', name: 'Toilettes', short: 'Toilettes', x: 41.7, z: -26.5, cat: 'pause', color: CATS.pause.color, noArea: true,
    tag: 'Pause',
    text: "Le bloc toilettes, sur le côté gauche de la main room, en trois zones : hommes, non genrées et femmes.",
    sub: ['wc-h', 'wc-ng', 'wc-f'],
    facts: [['Point d\'aide', 'À l\'entrée du bloc']],
  },
  {
    id: 'wc-h', groundAt: [41.6, -29.6], name: 'Toilettes hommes', short: 'Hommes', x: 41.6, z: -29.6, cat: 'pause', color: '#4d8dff', mini: true,
    area: rect(40, -31.6, 43.4, -27.75), tag: 'Toilettes', parent: 'toilettes',
    text: "La zone hommes : les urinoirs et les deux WC du haut du bloc.",
    facts: [['Équipement', '5 urinoirs · 2 WC']],
  },
  {
    id: 'wc-ng', groundAt: [41.6, -29.6], name: 'Toilettes non genrées', short: 'Non genrées', x: 41.6, z: -26.1, cat: 'pause', color: '#b77dff', mini: true,
    area: rect(40, -27.75, 43.4, -24.45), tag: 'Toilettes', parent: 'toilettes',
    text: "La zone non genrée : les deux WC au milieu du bloc, ouverts à tout le monde.",
    facts: [['Équipement', '2 WC']],
  },
  {
    id: 'wc-f', groundAt: [41.6, -29.6], name: 'Toilettes femmes', short: 'Femmes', x: 41.6, z: -22.9, cat: 'pause', color: '#ff6fae', mini: true,
    area: rect(40, -24.45, 43.4, -21.4), tag: 'Toilettes', parent: 'toilettes',
    text: "La zone femmes : les trois WC du bas du bloc.",
    facts: [['Équipement', '3 WC']],
  },
];

// Points d'aide accessibles au public (plan BP du 01/12/2026, hors PC 1 et PC 2)
export const HELP = [
  ['Entrée · billetterie', 75.4, -4.8], ['Vestiaire', 75.9, -8.5], ['Toilettes', 43.7, -27.3], ['Régie', 47.6, -32.4],
  ['Bar central · gauche', 51.8, -32.9], ['Bar central · milieu', 55.1, -32.9], ['Bar central · droite', 58.6, -32.9], ['Bar VIP', 51.2, -37.2], ['Bar à cocktails', 67.9, -24.2],
].map(([name, x, z]) => ({ name, x, z }));

export const HELP_ZONE = {
  id: 'aide', name: "Points d'aide", short: "Points d'aide", tag: 'Bien-être', cat: 'care', color: '#ff3b5c',
  text: "Neuf points d'aide sont répartis dans le club, aux bars, au vestiaire, à la billetterie, à la régie et aux toilettes. Un souci, un malaise, une situation qui te gêne : rends-toi au plus proche, l'équipe prend le relais.",
};

// Cartes des bars (version V13) : une image par page
export const MENUS = {
  rond: { name: 'Carte du bar à cocktails', pages: [['rond-1', 'Bières & softs'], ['rond-2', 'Cocktails'], ['rond-3', 'Premium — fêfé Cocktails']] },
  central: { name: 'Carte du bar central et du bar VIP', pages: [['central-1', 'Bouteilles classiques'], ['central-2', 'Bouteilles premiums'], ['central-3', 'Bières & softs'], ['central-4', 'Cocktails']] },
};

export const LINKS = {
  door: 'https://shotgun.live/venues/slalom-lille/door?utm_source=door-checkout',
  shotgun: 'https://shotgun.live/fr/venues/slalom-lille',
  privatisation: 'https://app.clubmetrics.cloud/p/slalom',
  site: 'https://slalomlille.com/fr/',
};
