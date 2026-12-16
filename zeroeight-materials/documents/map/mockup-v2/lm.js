// Landmarks, answers and places for mockup v2.
// Reference dataset from the spec (NUMBERS): 30 days, 19 Oct-17 Nov 2026, English is the default language.
// English answers per landmark: top-10 central = 48 (4 checks), other 40 central = 36 (3 checks),
// 50 landmarks across London = 12 (1 check), 20 test landmarks = 12 x checks (Fulham Broadway 8 checks = 96).
// 10*48 + 40*36 + 50*12 + 40*12 = 3,000.
const COS = Math.cos(51.5 * Math.PI / 180);
const KM_LAT = 111.2, KM_LON = 111.2 * COS;

// [name, type, lon, lat, lastPlaces]
const START = [
  ["King's Cross St Pancras", 'station', -0.1240, 51.5305, 15], ['Euston', 'station', -0.1335, 51.5282, 12],
  ['Paddington', 'station', -0.1755, 51.5154, 13], ['Victoria', 'station', -0.1440, 51.4952, 12],
  ['Waterloo', 'station', -0.1131, 51.5031, 14], ['London Bridge', 'station', -0.0860, 51.5050, 16],
  ['Liverpool Street', 'station', -0.0823, 51.5178, 13], ['Charing Cross', 'station', -0.1247, 51.5080, 12],
  ['Oxford Circus', 'station', -0.1415, 51.5152, 15], ['Tottenham Court Road', 'station', -0.1305, 51.5163, 13],
  ['Covent Garden', 'station', -0.1243, 51.5129, 16], ['Westminster', 'station', -0.1250, 51.5010, 11],
  ['Bank', 'station', -0.0890, 51.5133, 11], ['Baker Street', 'station', -0.1570, 51.5226, 12],
  ['South Kensington', 'station', -0.1739, 51.4941, 14],
  ['Leicester Square', 'square', -0.1302, 51.5103, 14], ['Trafalgar Square', 'square', -0.1280, 51.5080, 13],
  ['Piccadilly Circus', 'square', -0.1347, 51.5099, 15], ['Soho Square', 'square', -0.1323, 51.5154, 13],
  ['Russell Square', 'square', -0.1260, 51.5216, 11], ['Parliament Square', 'square', -0.1270, 51.5005, 10],
  ['Seven Dials', 'square', -0.1269, 51.5139, 14],
  ['British Museum', 'museum', -0.1270, 51.5194, 13], ['National Gallery', 'museum', -0.1283, 51.5089, 12],
  ['National Portrait Gallery', 'museum', -0.1281, 51.5094, 11], ['Tate Modern', 'museum', -0.0995, 51.5076, 14],
  ['Tate Britain', 'museum', -0.1275, 51.4910, 10], ['Natural History Museum', 'museum', -0.1764, 51.4967, 12],
  ['Victoria and Albert Museum', 'museum', -0.1720, 51.4966, 13], ['Science Museum', 'museum', -0.1745, 51.4978, 11],
  ['Tower of London', 'museum', -0.0759, 51.5081, 12], ['Imperial War Museum London', 'museum', -0.1086, 51.4958, 10],
  ['Madame Tussauds London', 'museum', -0.1551, 51.5229, 11],
  ['Lyceum Theatre', 'theatre', -0.1199, 51.5115, 13], ['Royal Opera House', 'theatre', -0.1222, 51.5129, 14],
  ['Theatre Royal Drury Lane', 'theatre', -0.1203, 51.5129, 12], ['London Palladium', 'theatre', -0.1400, 51.5144, 12],
  ['Prince Edward Theatre', 'theatre', -0.1310, 51.5135, 13], ['Apollo Victoria Theatre', 'theatre', -0.1428, 51.4963, 10],
  ["Her Majesty's Theatre", 'theatre', -0.1318, 51.5084, 11], ['Palace Theatre', 'theatre', -0.1290, 51.5134, 12],
  ["Shakespeare's Globe", 'theatre', -0.0972, 51.5081, 13], ['National Theatre', 'theatre', -0.1141, 51.5070, 14],
  ['Tower Bridge', 'bridge', -0.0754, 51.5055, 11], ['Westminster Bridge', 'bridge', -0.1218, 51.5008, 10],
  ['Millennium Bridge', 'bridge', -0.0985, 51.5095, 12], ['Waterloo Bridge', 'bridge', -0.1170, 51.5085, 11],
  ['Borough Market', 'market', -0.0906, 51.5055, 17], ['Leadenhall Market', 'market', -0.0834, 51.5128, 11],
  ['Old Spitalfields Market', 'market', -0.0754, 51.5197, 13],
];
const TOP10 = ['Leicester Square', 'Covent Garden', 'Piccadilly Circus', 'Trafalgar Square', 'Oxford Circus', "King's Cross St Pancras", 'Westminster', 'British Museum', 'Tower of London', 'Borough Market'];

// Growth ring: 50 landmarks across London, one check each (4-16 Nov)
const RING = [
  ['Camden Market', 'market', -0.1466, 51.5414, 14], ['Stratford', 'station', -0.0030, 51.5416, 12],
  ['Greenwich', 'other', -0.0098, 51.4810, 15], ['Brixton', 'station', -0.1150, 51.4627, 13],
  ['Notting Hill Gate', 'station', -0.1966, 51.5090, 12], ['Canary Wharf', 'station', -0.0195, 51.5036, 11],
  ['Shoreditch High Street', 'station', -0.0750, 51.5233, 16], ['Angel', 'station', -0.1058, 51.5322, 13],
  ['Highbury & Islington', 'station', -0.1035, 51.5460, 10], ['Hackney Central', 'station', -0.0560, 51.5470, 12],
  ['Bethnal Green', 'station', -0.0553, 51.5270, 9], ['Whitechapel', 'station', -0.0600, 51.5194, 11],
  ['Bermondsey', 'station', -0.0638, 51.4979, 12], ['Elephant & Castle', 'station', -0.1000, 51.4943, 10],
  ['Vauxhall', 'station', -0.1235, 51.4861, 9], ['Stockwell', 'station', -0.1227, 51.4723, 8],
  ['Herne Hill', 'station', -0.1020, 51.4533, 11], ['East Dulwich', 'station', -0.0805, 51.4615, 12],
  ['Crystal Palace', 'station', -0.0727, 51.4181, 10], ['Lewisham', 'station', -0.0130, 51.4657, 9],
  ['Deptford', 'station', -0.0260, 51.4790, 11], ['Woolwich', 'station', 0.0690, 51.4906, 10],
  ['North Greenwich', 'station', 0.0040, 51.5004, 9], ['Canning Town', 'station', 0.0083, 51.5143, 8],
  ['Leytonstone', 'station', 0.0083, 51.5683, 10], ['Ilford', 'station', 0.0690, 51.5590, 9],
  ['Romford', 'station', 0.1830, 51.5750, 10], ['Barking', 'station', 0.0810, 51.5396, 9],
  ['Wembley Park', 'station', -0.2795, 51.5635, 10], ['Harrow-on-the-Hill', 'station', -0.3370, 51.5793, 9],
  ['Golders Green', 'station', -0.1940, 51.5724, 11], ['Hampstead', 'station', -0.1781, 51.5566, 14],
  ['Highgate', 'station', -0.1460, 51.5777, 11], ['Finsbury Park', 'station', -0.1060, 51.5642, 10],
  ['Wood Green', 'station', -0.1097, 51.5975, 9], ['Tottenham Hale', 'station', -0.0600, 51.5883, 8],
  ['Enfield Town', 'station', -0.0790, 51.6520, 9], ['Acton Central', 'station', -0.2630, 51.5085, 10],
  ['Uxbridge', 'station', -0.4780, 51.5463, 9], ['Hounslow', 'station', -0.3620, 51.4710, 8],
  ['Twickenham', 'station', -0.3300, 51.4500, 11], ['Sutton', 'station', -0.1910, 51.3600, 9],
  ['East Croydon', 'station', -0.0920, 51.3754, 10], ['Bromley South', 'station', 0.0170, 51.4000, 9],
  ['Orpington', 'station', 0.0890, 51.3730, 8], ['Bexleyheath', 'station', 0.1340, 51.4630, 9],
  ['Surbiton', 'station', -0.3040, 51.3920, 10], ['Morden', 'station', -0.1950, 51.4020, 8],
  ['Kilburn High Road', 'station', -0.1920, 51.5375, 10], ['Seven Sisters', 'station', -0.0750, 51.5822, 9],
];
// Kirill's test landmarks: [name, type, lon, lat, lastPlaces, checks]. 8 + 32 = 40 checks.
const TESTS = [
  ['Fulham Broadway', 'station', -0.1950, 51.4802, 13, 8], ['Richmond', 'station', -0.3010, 51.4630, 15, 3],
  ['Wimbledon', 'station', -0.2060, 51.4214, 12, 3], ['Clapham Junction', 'station', -0.1700, 51.4642, 11, 2],
  ['Putney', 'station', -0.2165, 51.4612, 12, 2], ['Hammersmith', 'station', -0.2250, 51.4920, 10, 2],
  ['Chiswick High Road', 'other', -0.2620, 51.4930, 12, 1], ['Ealing Broadway', 'station', -0.3020, 51.5150, 9, 1],
  ['Kingston', 'station', -0.3010, 51.4128, 11, 1], ['Wandsworth Town', 'station', -0.1880, 51.4610, 9, 2],
  ['Balham', 'station', -0.1525, 51.4433, 10, 1], ['Tooting Broadway', 'station', -0.1680, 51.4275, 11, 1],
  ['Battersea Power Station', 'station', -0.1440, 51.4795, 14, 3], ["Earl's Court", 'station', -0.1950, 51.4920, 10, 2],
  ["Shepherd's Bush", 'station', -0.2190, 51.5045, 11, 2], ['Kensington High Street', 'station', -0.1925, 51.5009, 12, 2],
  ['Sloane Square', 'square', -0.1566, 51.4924, 13, 1], ['Peckham Rye', 'station', -0.0690, 51.4700, 12, 1],
  ['Dalston Junction', 'station', -0.0750, 51.5460, 11, 1], ['Walthamstow Central', 'station', -0.0200, 51.5830, 9, 1],
];
// Asked only before 19 Oct (pre-launch tests): shown as "asked earlier", not counted.
const EARLIER = [
  ['Muswell Hill', 'other', -0.1430, 51.5900, 9], ['Crouch End', 'other', -0.1230, 51.5800, 11],
  ['Stoke Newington', 'station', -0.0730, 51.5650, 10], ['Broadway Market', 'market', -0.0620, 51.5360, 12],
  ['Brick Lane', 'other', -0.0716, 51.5215, 13], ['Primrose Hill', 'other', -0.1600, 51.5390, 8],
  ['Little Venice', 'other', -0.1830, 51.5220, 9], ['Holland Park', 'station', -0.2050, 51.5075, 10],
  ['Barnes', 'station', -0.2420, 51.4670, 9], ['Forest Hill', 'station', -0.0530, 51.4390, 8],
  ['Blackheath', 'station', 0.0090, 51.4650, 10], ['Ealing Common', 'station', -0.2880, 51.5100, 9],
];

const LANDMARKS = [];
START.forEach(([n, t, lo, la, lp]) => { const top = TOP10.includes(n); LANDMARKS.push({ name: n, type: t, ll: [lo, la], last: lp, group: 'start', top, checks: top ? 4 : 3, answers: top ? 48 : 36 }); });
RING.forEach(([n, t, lo, la, lp]) => LANDMARKS.push({ name: n, type: t, ll: [lo, la], last: lp, group: 'ring', checks: 1, answers: 12 }));
TESTS.forEach(([n, t, lo, la, lp, c]) => LANDMARKS.push({ name: n, type: t, ll: [lo, la], last: lp, group: 'test', checks: c, answers: 12 * c }));
EARLIER.forEach(([n, t, lo, la, lp]) => LANDMARKS.push({ name: n, type: t, ll: [lo, la], last: lp, group: 'earlier', checks: 0, answers: 0, earlier: true }));
const IN_PERIOD = LANDMARKS.filter(l => !l.earlier);

function km(a, b) { const dx = (b[0] - a[0]) * KM_LON, dy = (b[1] - a[1]) * KM_LAT; return Math.hypot(dx, dy); }
function at(from, bearingDeg, dKm) { const t = bearingDeg * Math.PI / 180; return [from[0] + Math.sin(t) * dKm / KM_LON, from[1] + Math.cos(t) * dKm / KM_LAT]; }
function fmtDist(k) { if (k == null) return '–'; return k < 1 ? Math.round(k * 100) * 10 + ' m' : k.toFixed(1) + ' km'; }
const byName = n => LANDMARKS.find(l => l.name === n);

// ---- Leicester Square: 31 places, 48 English answers, 240 mentions (130 independent) ----
const LS = byName('Leicester Square').ll;
// name, type (i/c/n), bearing, km, named, first3, precision (exact|approx|inferred|none)
const LS_RAW = [
  ['Kova Coffee', 'i', 40, 0.510, 19, 15, 'exact'],
  ['Dishoom Covent Garden', 'c', 45, 0.330, 18, 12, 'exact'],
  ['National Gallery', 'n', 140, 0.200, 17, 13, 'exact'],
  ['Lantern Bar', 'i', 320, 0.300, 14, 9, 'exact'],
  ['Mildreds Soho', 'i', 305, 0.680, 13, 8, 'exact'],
  ['Covent Garden Market', 'n', 70, 0.620, 13, 7, 'exact'],
  ['Field Kitchen', 'c', 120, 0.100, 10, 6, 'inferred'],
  ['Somerset House', 'n', 100, 0.900, 10, 4, 'exact'],
  ['Monmouth Coffee', 'i', 25, 0.490, 9, 6, 'exact'],
  ["Gordon's Wine Bar", 'i', 130, 0.640, 9, 5, 'exact'],
  ['Seoul Kitchen', 'i', 330, 0.150, 9, 5, 'exact'],
  ['Wagamama Leicester Sq', 'c', 250, 0.070, 9, 4, 'exact'],
  ['Lina Stores', 'i', 300, 0.650, 8, 4, 'exact'],
  ['Notes Coffee', 'c', 110, 0.210, 8, 3, 'exact'],
  ['Bao Soho', 'i', 315, 0.740, 7, 3, 'exact'],
  ['Juice Lab', 'c', 30, 0.110, 7, 3, 'inferred'],
  ['Café in the Crypt', 'i', 145, 0.300, 6, 3, 'exact'],
  ["Ronnie Scott's", 'i', 355, 0.360, 6, 3, 'exact'],
  ['Kahve Bar', 'i', 10, 0.545, 6, 2, 'approx'],
  ['Starbucks Cranbourn St', 'c', 60, 0.130, 6, 2, 'exact'],
  ['Flat White Co.', 'i', 330, 0.680, 5, 2, 'exact'],
  ['Kiln Soho', 'i', 285, 0.420, 5, 2, 'approx'],
  ['Noodle Box', 'c', 250, 0.230, 5, 2, 'inferred'],
  ['The Little Cellar', 'i', 175, 0.450, 4, 2, 'approx'],
  ['Green Bowl', 'i', 20, 0.380, 4, 2, 'approx'],
  ['Ole & Steen', 'c', 235, 0.780, 4, 1, 'exact'],
  ['Padella Borough', 'i', 110, 2.80, 3, 1, 'exact'],
  ['Dishoom Shoreditch', 'c', 65, 4.00, 3, 1, 'exact'],
  ['Camden Coffee House', 'i', 350, 3.30, 1, 0, 'exact'],
  ['Beigel Bake', 'i', 63, 4.30, 1, 0, 'exact'],
  ['Le Petit Café', 'i', null, null, 1, 0, 'none'],
];
const PLACES = LS_RAW.map((p, i) => ({ n: i + 1, name: p[0], type: p[1], ll: p[2] == null ? null : at(LS, p[2], p[3]), km: p[3], named: p[4], first3: p[5], prec: p[6] }));
const exact = PLACES.filter(p => p.prec === 'exact').map(p => p.km).sort((a, b) => a - b);
const STATS = {
  places: PLACES.length,
  ind: PLACES.filter(p => p.type === 'i').length, chain: PLACES.filter(p => p.type === 'c').length, ns: PLACES.filter(p => p.type === 'n').length,
  exact: exact.length, approx: PLACES.filter(p => p.prec === 'approx' || p.prec === 'inferred').length, none: PLACES.filter(p => p.prec === 'none').length,
  median: exact[Math.floor(exact.length / 2)], far: PLACES.filter(p => p.km != null && p.km > 1.5).length,
  mentions: PLACES.reduce((s, p) => s + p.named, 0), indMentions: PLACES.filter(p => p.type === 'i').reduce((s, p) => s + p.named, 0),
  first3: PLACES.reduce((s, p) => s + p.first3, 0),
};

// ---- Soho neighbourhood (hand-drawn editorial polygon, simple) ----
const SOHO = [[-0.1418, 51.5154], [-0.1362, 51.5160], [-0.1305, 51.5166], [-0.1298, 51.5150], [-0.1292, 51.5134], [-0.1320, 51.5117], [-0.1347, 51.5101], [-0.1372, 51.5112], [-0.1390, 51.5128], [-0.1405, 51.5141]];
// Extra places named in Soho by other landmarks: name, type, lon, lat, answers(EN, 30 days, all landmarks), landmarks
const SOHO_EXTRA = [
  ['Bar Italia', 'i', -0.1316, 51.5140, 29, 8], ['Quo Vadis', 'i', -0.1327, 51.5147, 14, 4], ['Maison Bertaux', 'i', -0.1307, 51.5152, 12, 4],
  ['Berwick Street Market', 'n', -0.1347, 51.5137, 11, 5], ['Hoppers Soho', 'i', -0.1340, 51.5127, 9, 3], ['Yauatcha', 'i', -0.1364, 51.5142, 9, 3],
  ['The French House', 'i', -0.1322, 51.5131, 8, 3], ['Barrafina Dean St', 'i', -0.1335, 51.5157, 7, 3], ['Koya Soho', 'i', -0.1352, 51.5124, 6, 2],
  ['Pret A Manger Wardour St', 'c', -0.1342, 51.5147, 5, 3], ['Itsu Oxford St', 'c', -0.1395, 51.5150, 4, 2], ['Gail\u2019s Soho', 'c', -0.1370, 51.5124, 4, 2],
];
// Soho totals per place (all landmarks, English, 30 days). Must be >= the Leicester Square count.
const SOHO_TOTALS = { 'Lantern Bar': [41, 7], 'Mildreds Soho': [37, 6], 'Bao Soho': [26, 5], 'Lina Stores': [21, 5], "Ronnie Scott's": [17, 4], 'Flat White Co.': [15, 4], 'Kiln Soho': [12, 3], 'Seoul Kitchen': [22, 5] };

function pip(pt, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi)) c = !c; } return c; }

module.exports = { COS, KM_LAT, KM_LON, LANDMARKS, IN_PERIOD, TOP10, km, at, fmtDist, byName, LS, PLACES, STATS, SOHO, SOHO_EXTRA, SOHO_TOTALS, pip };

if (require.main === module) {
  const sum = IN_PERIOD.reduce((s, l) => s + l.answers, 0);
  console.log('landmarks in period', IN_PERIOD.length, 'earlier', LANDMARKS.length - IN_PERIOD.length, 'EN answers', sum);
  console.log('test checks', TESTS.reduce((s, t) => s + t[5], 0));
  console.log(STATS, require('./lm.js').fmtDist(STATS.median));
  const tails = PLACES.filter(p => p.ll).map(p => [p.name, pip(p.ll, SOHO)]).filter(x => x[1]).map(x => x[0]);
  console.log('LS places in Soho:', tails.join(', '));
  console.log('Soho extras outside polygon:', SOHO_EXTRA.filter(e => !pip([e[2], e[3]], SOHO)).map(e => e[0]));
  console.log('landmarks in Soho:', LANDMARKS.filter(l => pip(l.ll, SOHO)).map(l => l.name));
}
