// Événements à venir — repris de slalomlille.com/tickets (billetterie Shotgun), relevés le 02/12/2026.
// Pour ajouter une soirée : titre, date affichée, date ISO (heure de Paris), styles, slug Shotgun, visuel Shotgun.
const IMG = 'https://assets.shotgun.live/image/upload/c_limit,f_webp,fl_lossy,q_auto:good,w_720/v1/production/artworks/';
export const EVENTS = [
  ['Jeudi Free — No Sleep — Gratuit av. 01h', 'Jeu. 03 déc, 23:59', '2026-12-03T23:59', ['Pop', 'Electro', 'Rap'], 'no-sleep-mainstream-edition', 'SLALOM_26_16-9_2_jqnmvu'],
  ['Bardix Le Gaulois', 'Ven. 04 déc, 23:59', '2026-12-04T23:59', ['Hard techno', 'Techno'], 'slalom-bardix-le-gaulois', 'SLALOM_26_16-9_6_BARDIX_u16w7t'],
  ['JetLag (vol.17) — Reggaeton y Perreo', 'Sam. 05 déc, 23:59', '2026-12-05T23:59', ['Reggaeton'], 'slalom-jet-lag-vol-17-reggaeton-y-perreo', 'SLALOM_26_16-9_5_JETLAG_e49ong'],
  ['Jeudi Free — Sales Bêtes Records invite Avenir', 'Jeu. 10 déc, 23:59', '2026-12-10T23:59', ['Hard dance', 'Hard bounce', 'Hardcore', 'Hard groove', 'Hard techno', 'Hard trance'], 'slalom-jeudi-free-sales-betes-records-invite-avenir', 'SLALOM_26_16-9_1_bdnzpu'],
  ['Kiss My Erasmus — One Last Dance', 'Ven. 11 déc, 23:59', '2026-12-11T23:59', ['Non spécifié'], 'slalom-kiss-my-erasmus-one-last-dance', 'SLALOM_26_16-9_6_ERASMUS_iyabaq'],
  ["La Boum 80' (vol.2)", 'Sam. 12 déc, 23:59', '2026-12-12T23:59', ['Non spécifié'], 'slalom-la-boum-80-vol-2', 'SLALOM_26_16-9_2_80_bkluoo'],
  ['Jeudi Free — Ipad Kids — Pop Rap & More', 'Jeu. 17 déc, 23:59', '2026-12-17T23:59', ['Pop', 'Rap'], 'slalom-jeudi-free-ipad-kids-pop-rap-more', 'SLALOM_26_16-9_6_jhj9hw'],
  ["La Bug de l'An 2000 — Vol 16 (Pop)", 'Ven. 18 déc, 23:59', '2026-12-18T23:59', ['Pop'], 'slalom-la-bug-de-l-an-2000-vol-16-pop', 'SLALOM_26_16-9_1_2000_fauf2w'],
  ['Gang Gang présente GinGer — 3 years Bday', 'Sam. 19 déc, 23:59', '2026-12-19T23:59', ['Shatta', 'Bouyon', 'Afrobeat', 'Amapiano', 'Baile funk', 'R&B'], 'slalom-gang-gang-presente-gin-ger-3-years-bday', 'SLALOM_26_16-9_4_GINGER_d1qv0s'],
  ["La Fête — New Year's Eve Party — Electro • EDM", 'Jeu. 31 déc, 22:00', '2026-12-31T22:00', ['EDM', 'House', 'Electro'], 'slalom-la-fete-new-year-s-eve-party-electro-edm', 'SLALOM_26_16-9_1_bhsezq'],
  ['Jeudi Free — 1460 BPM — Gratuit av. 01h (Techno)', 'Jeu. 07 janv, 23:59', '2027-01-07T23:59', ['Hard techno', 'Industrial', 'Schranz'], 'slalom-jeudi-free-1460-bpm-gratuit-av-01-h-techno', 'SLALOM_26_16-9_4_ejvqs1'],
  ['La Casita (vol.2) — Reggaeton Latino & More', 'Ven. 08 janv, 23:59', '2027-01-08T23:59', ['Reggaeton', 'Latin'], 'slalom-la-casita-vol-2-reggaeton-latino-more', 'SLALOM_26_16-9_3_BAD_j5emeq'],
  ['55ASKY — @SLALOM', 'Sam. 06 févr, 20:00', '2027-02-06T20:00', ['Hyperpop', 'Rap'], '55-asky-slalom', 'HEADER_mx4vpg'],
  ['LB aka LABAT Curated Tour — Laze', 'Ven. 12 févr, 23:59', '2027-02-12T23:59', ['House', 'Techno', 'UK garage', 'Dance'], 'slalom-lb-aka-labat-curated-tour', 'LIL_16_9_dtgqyx'],
  ['Creeds — Hard Techno', 'Ven. 26 févr, 23:59', '2027-02-26T23:59', ['Techno', 'Hard techno'], 'slalom-creeds', 'SLALOM_26_16-9_2_jslfrg'],
  ['Melissa — Lille', 'Sam. 15 mai, 20:00', '2027-05-15T20:00', ['Pop'], 'melissa-lille', 'header_ndyvhr'],
].map(([title, date, iso, tags, slug, img]) => ({ title, date, start: new Date(iso + ':00+01:00'), tags, url: 'https://shotgun.live/fr/events/' + slug, img: IMG + img }));

// événements pas encore terminés (une soirée reste affichée jusqu'à 7 h après son début)
export const upcoming = (now = new Date()) => EVENTS.filter((e) => e.start.getTime() + 7 * 3600e3 > now.getTime());

export const ARTISTS = ['Lord Esperanza', 'Moji x Sboy', 'Acid Arab', 'Carbonne', 'Jacidorex', 'Mandragora', 'TIF', 'Airod', 'KI/KI', 'Mall Grab', 'Kobosil', 'Folamour', 'Von Bikräv', 'Le Wanski', 'Hatik', 'Cera Khin', 'SNTS', 'Paula Temple', 'Jolagreen23', 'Omaks', 'Holy Priest', 'Vitalic', '6ejou', 'Dyen', 'Étienne de Crécy', 'Vladimir Cauchemar'];

const POSTER = ['#ff2fb3', '#8cf23a', '#ff7a1a', '#3d7bff', '#e9e21c', '#d9d2c0'];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// carte d'événement : visuel Shotgun, avec une affiche de remplacement si l'image ne peut pas se charger
export function eventCard(e, i) {
  const c = POSTER[i % POSTER.length];
  const short = e.title.split(' — ')[0];
  return `<a class="ev" href="${esc(e.url)}" target="_blank" rel="noopener">
    <div class="art" style="--p:${c}">
      <div class="poster"><span class="pl">SLALOM !</span><b>${esc(short)}</b><span class="pd">${esc(e.date)}</span></div>
      <img src="${esc(e.img)}" alt="" loading="lazy" onerror="this.remove()">
    </div>
    <div class="evb"><b>${esc(e.title)}</b><em>${esc(e.date)}</em>
    <div class="tags">${e.tags.filter((t) => t !== 'Non spécifié').map((t) => `<span>${esc(t)}</span>`).join('')}${/gratuit/i.test(e.title) ? '<span class="free">Gratuit</span>' : ''}</div></div></a>`;
}
