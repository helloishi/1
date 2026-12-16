// Shared schematic geography + fake data for the London Through AI Eyes mockups.
// Coordinates are approximate [lon, lat].

const OUTLINE = [
  [-0.510,51.470],[-0.495,51.520],[-0.500,51.600],[-0.455,51.632],[-0.380,51.628],[-0.300,51.640],
  [-0.240,51.660],[-0.180,51.672],[-0.100,51.690],[0.010,51.680],[0.030,51.645],[0.100,51.632],
  [0.190,51.622],[0.270,51.632],[0.330,51.565],[0.300,51.520],[0.215,51.490],[0.165,51.470],
  [0.170,51.420],[0.150,51.390],[0.110,51.350],[0.050,51.300],[-0.020,51.290],[-0.080,51.300],
  [-0.140,51.292],[-0.200,51.330],[-0.250,51.370],[-0.310,51.335],[-0.335,51.380],[-0.400,51.400],
  [-0.460,51.430]
];

const THAMES = [
  [-0.430,51.395],[-0.390,51.405],[-0.340,51.404],[-0.310,51.410],[-0.320,51.432],[-0.316,51.448],
  [-0.305,51.459],[-0.290,51.478],[-0.270,51.490],[-0.250,51.478],[-0.242,51.470],[-0.228,51.484],
  [-0.212,51.468],[-0.190,51.464],[-0.172,51.479],[-0.155,51.484],[-0.130,51.486],[-0.122,51.501],
  [-0.117,51.508],[-0.104,51.509],[-0.077,51.506],[-0.052,51.503],[-0.035,51.508],[-0.020,51.505],
  [-0.012,51.490],[-0.002,51.486],[0.006,51.494],[0.004,51.506],[0.018,51.501],[0.045,51.497],
  [0.070,51.495],[0.100,51.505],[0.130,51.508],[0.165,51.506],[0.185,51.490],[0.215,51.480],[0.300,51.474]
];

const BOROUGHS = [
  ['City of London',-0.092,51.515],['Westminster',-0.150,51.513],['Camden',-0.160,51.552],['Islington',-0.108,51.550],
  ['Hackney',-0.058,51.552],['Tower Hamlets',-0.030,51.515],['Kensington and Chelsea',-0.192,51.500],
  ['Hammersmith and Fulham',-0.222,51.492],['Wandsworth',-0.192,51.450],['Lambeth',-0.118,51.458],
  ['Southwark',-0.072,51.468],['Lewisham',-0.020,51.443],['Greenwich',0.062,51.468],['Newham',0.032,51.527],
  ['Haringey',-0.100,51.590],['Enfield',-0.080,51.650],['Barnet',-0.200,51.620],['Harrow',-0.335,51.592],
  ['Brent',-0.270,51.560],['Ealing',-0.312,51.518],['Hillingdon',-0.445,51.535],['Hounslow',-0.375,51.462],
  ['Richmond upon Thames',-0.315,51.440],['Kingston upon Thames',-0.288,51.390],['Merton',-0.190,51.410],
  ['Sutton',-0.180,51.357],['Croydon',-0.090,51.365],['Bromley',0.040,51.375],['Bexley',0.140,51.450],
  ['Havering',0.225,51.570],['Barking and Dagenham',0.130,51.545],['Redbridge',0.070,51.582],['Waltham Forest',-0.012,51.592]
];

const PARKS = [
  ['Hyde Park',[[-0.188,51.511],[-0.158,51.512],[-0.152,51.505],[-0.160,51.502],[-0.188,51.503]]],
  ["Regent's Park",[[-0.165,51.533],[-0.148,51.535],[-0.144,51.526],[-0.152,51.522],[-0.166,51.525]]],
  ['Richmond Park',[[-0.300,51.456],[-0.268,51.455],[-0.245,51.445],[-0.250,51.425],[-0.280,51.422],[-0.298,51.435]]],
  ['Hampstead Heath',[[-0.180,51.570],[-0.155,51.572],[-0.148,51.560],[-0.170,51.555]]],
  ['Wimbledon Common',[[-0.250,51.440],[-0.225,51.438],[-0.222,51.420],[-0.245,51.418]]],
  ['Greenwich Park',[[-0.008,51.481],[0.006,51.481],[0.006,51.473],[-0.008,51.474]]],
  ['Victoria Park',[[-0.050,51.540],[-0.030,51.541],[-0.030,51.533],[-0.048,51.534]]],
  ['Bushy Park',[[-0.360,51.420],[-0.330,51.418],[-0.328,51.405],[-0.355,51.404]]],
];

const AROADS = [
  [[-0.120,51.520],[-0.130,51.570],[-0.200,51.630],[-0.225,51.672]],
  [[-0.080,51.520],[-0.070,51.600],[-0.040,51.680]],
  [[-0.030,51.530],[0.050,51.560],[0.150,51.580],[0.300,51.600]],
  [[-0.050,51.512],[0.050,51.515],[0.180,51.520],[0.300,51.512]],
  [[-0.080,51.490],[0.000,51.470],[0.100,51.450],[0.170,51.430]],
  [[-0.080,51.490],[-0.020,51.450],[0.060,51.410],[0.110,51.360]],
  [[-0.120,51.490],[-0.120,51.430],[-0.100,51.370],[-0.120,51.300]],
  [[-0.130,51.490],[-0.200,51.450],[-0.270,51.400],[-0.320,51.345]],
  [[-0.160,51.500],[-0.280,51.490],[-0.420,51.480],[-0.505,51.480]],
  [[-0.170,51.520],[-0.280,51.520],[-0.400,51.550],[-0.495,51.570]],
  [[-0.170,51.530],[-0.250,51.600],[-0.300,51.640]],
  [[-0.290,51.520],[-0.260,51.560],[-0.200,51.590],[-0.120,51.610],[-0.040,51.610],[0.030,51.590],[0.060,51.560],[0.070,51.520]],
  [[-0.280,51.480],[-0.220,51.455],[-0.150,51.445],[-0.070,51.440],[0.000,51.450],[0.050,51.470]],
];

// Stations
const S = {
  heathrow:[-0.452,51.471], hayes:[-0.420,51.503], ealing:[-0.302,51.515], paddington:[-0.175,51.516],
  bond:[-0.149,51.514], tcr:[-0.130,51.516], farringdon:[-0.105,51.520], liverpool:[-0.082,51.518],
  whitechapel:[-0.060,51.519], canary:[-0.019,51.504], customhouse:[0.026,51.510], abbeywood:[0.121,51.491],
  stratford:[-0.003,51.541], romford:[0.183,51.575], shenfield:[0.330,51.600],
  shepherds:[-0.220,51.505], nottinghill:[-0.197,51.509], marble:[-0.158,51.513], oxford:[-0.141,51.515],
  holborn:[-0.120,51.517], bank:[-0.089,51.513], leytonstone:[0.008,51.568], woodford:[0.034,51.607], epping:[0.110,51.660],
  edgware:[-0.275,51.613], golders:[-0.194,51.572], camden:[-0.142,51.539], euston:[-0.133,51.528],
  leicester:[-0.1281,51.5113], charing:[-0.124,51.508], waterloo:[-0.113,51.503], kennington:[-0.106,51.488],
  claphamc:[-0.138,51.462], balham:[-0.152,51.443], morden:[-0.195,51.402], archway:[-0.135,51.565], highbarnet:[-0.194,51.651],
  hounslow:[-0.360,51.471], hammersmith:[-0.225,51.492], earls:[-0.195,51.492], southken:[-0.174,51.494],
  knights:[-0.160,51.501], green:[-0.143,51.507], piccadilly:[-0.134,51.510], coventg:[-0.124,51.513],
  kings:[-0.124,51.530], finsbury:[-0.106,51.564], woodgreen:[-0.110,51.597], cockfosters:[-0.149,51.652],
  stanmore:[-0.303,51.619], wembley:[-0.279,51.563], baker:[-0.157,51.522], westminster:[-0.125,51.501],
  londonbridge:[-0.086,51.505], canadawater:[-0.050,51.498], northgreenwich:[0.004,51.500],
  richmond:[-0.301,51.463], turnham:[-0.255,51.495], victoria:[-0.144,51.496], embankment:[-0.122,51.507],
  towerhill:[-0.076,51.510], westham:[0.004,51.528], barking:[0.081,51.539], upminster:[0.251,51.559],
  fulham:[-0.195,51.480], putney:[-0.209,51.468], wimbledon:[-0.206,51.421],
  brixton:[-0.115,51.462], vauxhall:[-0.124,51.486], highbury:[-0.103,51.546], tottenhale:[-0.060,51.588], walthamstow:[-0.020,51.583],
  clapjn:[-0.170,51.464], imperial:[-0.183,51.475], willesden:[-0.244,51.532], hampheath:[-0.165,51.556],
  dalston:[-0.075,51.546], hackwick:[-0.025,51.543], shoreditch:[-0.075,51.523], newcross:[-0.040,51.476],
  crystal:[-0.072,51.418], westcroydon:[-0.102,51.378], shadwell:[-0.057,51.511], westferry:[-0.027,51.509],
  island:[-0.003,51.488], greenwich:[-0.014,51.478], lewisham:[-0.013,51.465], canning:[0.008,51.514],
  beckton:[0.062,51.514], woolwich:[0.069,51.490], surbiton:[-0.304,51.392], kingston:[-0.301,51.413],
  twickenham:[-0.330,51.450], feltham:[-0.410,51.448], eastcroydon:[-0.092,51.375], southcroydon:[-0.110,51.300],
  bromleys:[0.020,51.400], orpington:[0.090,51.373], enfield:[-0.080,51.652], hackneydowns:[-0.060,51.555],
  enfieldlock:[-0.030,51.671], harrow:[-0.335,51.580], watford:[-0.400,51.660], marylebone:[-0.163,51.522],
  ruislip:[-0.450,51.580], fenchurch:[-0.078,51.511], rainham:[0.190,51.517], dartford:[0.300,51.462],
  hampstead:[-0.178,51.556], chiswick:[-0.262,51.493], islington:[-0.105,51.536], uxbridge:[-0.478,51.546],
  sutton:[-0.191,51.360], bexleyheath:[0.134,51.463], ilford:[0.069,51.559], harrowlane:[-0.32,51.60]
};

const LINES = [
  ['elizabeth',['heathrow','hayes','ealing','paddington','bond','tcr','farringdon','liverpool','whitechapel','canary','customhouse','abbeywood']],
  ['elizabeth',['whitechapel','stratford','ilford','romford','shenfield']],
  ['underground',['ealing','shepherds','nottinghill','marble','oxford','tcr','holborn','bank','liverpool','stratford','leytonstone','woodford','epping']],
  ['underground',['edgware','golders','camden','euston','tcr','leicester','charing','waterloo','kennington','claphamc','balham','morden']],
  ['underground',['camden','archway','highbarnet']],
  ['underground',['heathrow','hounslow','hammersmith','earls','southken','knights','green','piccadilly','leicester','coventg','holborn','kings','finsbury','woodgreen','cockfosters']],
  ['underground',['uxbridge','ruislip','harrow','wembley','baker','kings','farringdon','liverpool','whitechapel']],
  ['underground',['stanmore','wembley','baker','bond','green','westminster','waterloo','londonbridge','canadawater','canary','northgreenwich','stratford']],
  ['underground',['richmond','turnham','hammersmith','earls','victoria','westminster','embankment','towerhill','whitechapel','westham','barking','upminster']],
  ['underground',['earls','fulham','putney','wimbledon']],
  ['underground',['brixton','vauxhall','victoria','green','oxford','euston','kings','highbury','finsbury','tottenhale','walthamstow']],
  ['overground',['clapjn','imperial','shepherds','willesden','hampheath','highbury','dalston','hackwick','stratford']],
  ['overground',['highbury','dalston','shoreditch','whitechapel','canadawater','newcross','crystal','westcroydon']],
  ['overground',['richmond','turnham','willesden']],
  ['dlr',['bank','shadwell','westferry','canary','island','greenwich','lewisham']],
  ['dlr',['stratford','canning','customhouse','beckton']],
  ['dlr',['canning','woolwich']],
  ['rail',['waterloo','vauxhall','clapjn','wimbledon','surbiton']],
  ['rail',['clapjn','putney','richmond','twickenham','feltham','heathrow']],
  ['rail',['victoria','clapjn','balham','eastcroydon','southcroydon']],
  ['rail',['londonbridge','newcross','lewisham','bromleys','orpington']],
  ['rail',['kings','finsbury','woodgreen','enfield']],
  ['rail',['liverpool','hackneydowns','tottenhale','enfieldlock']],
  ['rail',['euston','willesden','wembley','harrow','watford']],
  ['rail',['marylebone','wembley','ruislip']],
  ['rail',['fenchurch','barking','rainham','dartford']],
  ['rail',['londonbridge','greenwich','woolwich','abbeywood','dartford']],
  ['rail',['londonbridge','eastcroydon','sutton']],
  ['rail',['charing','londonbridge','lewisham','bexleyheath','dartford']],
];

// 38 checked landmarks: [name, kind, lon, lat, placesNamed, plan|test]
const CHECKED = [
  ['Leicester Square','square',-0.1302,51.5103,31,'plan'],
  ['Covent Garden','station',-0.1243,51.5129,28,'plan'],
  ['Trafalgar Square','square',-0.1280,51.5080,26,'plan'],
  ['Piccadilly Circus','station',-0.1340,51.5100,29,'plan'],
  ['Oxford Circus','station',-0.1415,51.5152,24,'plan'],
  ['Tottenham Court Road','station',-0.1305,51.5163,22,'plan'],
  ["King's Cross St Pancras",'station',-0.1240,51.5305,27,'plan'],
  ['Waterloo','station',-0.1130,51.5031,25,'plan'],
  ['London Bridge','station',-0.0860,51.5050,30,'plan'],
  ['Westminster','station',-0.1250,51.5010,19,'plan'],
  ['Victoria','station',-0.1440,51.4965,21,'plan'],
  ['Liverpool Street','station',-0.0820,51.5178,26,'plan'],
  ['Bank','station',-0.0890,51.5133,17,'plan'],
  ['British Museum','museum',-0.1270,51.5194,23,'plan'],
  ['Tate Modern','museum',-0.0995,51.5076,20,'plan'],
  ['Natural History Museum','museum',-0.1764,51.4967,22,'plan'],
  ['Lyceum Theatre','theatre',-0.1199,51.5115,31,'plan'],
  ['London Palladium','theatre',-0.1400,51.5144,18,'plan'],
  ["Shakespeare's Globe",'theatre',-0.0972,51.5081,24,'plan'],
  ['Tower Bridge','bridge',-0.0754,51.5055,21,'plan'],
  ['Fulham Broadway','station',-0.1950,51.4802,14,'test'],
  ['Richmond','station',-0.3010,51.4630,19,'test'],
  ['Wimbledon','station',-0.2060,51.4214,16,'test'],
  ['Clapham Junction','station',-0.1700,51.4642,15,'test'],
  ['Brixton','station',-0.1150,51.4627,22,'test'],
  ['Camden Town','station',-0.1426,51.5392,25,'test'],
  ['Greenwich','station',-0.0140,51.4781,18,'test'],
  ['Stratford','station',-0.0030,51.5416,17,'test'],
  ['Canary Wharf','station',-0.0195,51.5036,20,'test'],
  ['Shoreditch High Street','station',-0.0750,51.5233,27,'test'],
  ['Hammersmith','station',-0.2250,51.4920,13,'test'],
  ['Chiswick High Road','street',-0.2620,51.4930,12,'test'],
  ['Notting Hill Gate','station',-0.1966,51.5090,21,'test'],
  ['Upper Street','street',-0.1035,51.5385,23,'test'],
  ['Hampstead','station',-0.1781,51.5566,14,'test'],
  ['Ealing Broadway','station',-0.3020,51.5150,11,'test'],
  ['Kingston','station',-0.3010,51.4128,13,'test'],
  ['East Croydon','station',-0.0920,51.3754,9,'test'],
];

const VILLAGES = [
  ['Covent Garden',[[-0.1290,51.5150],[-0.1180,51.5150],[-0.1170,51.5110],[-0.1250,51.5090],[-0.1290,51.5110]]],
  ['Soho',[[-0.1420,51.5155],[-0.1305,51.5162],[-0.1290,51.5110],[-0.1350,51.5098],[-0.1400,51.5115]]],
  ['Marylebone',[[-0.1640,51.5230],[-0.1450,51.5240],[-0.1430,51.5160],[-0.1600,51.5140]]],
  ['Chiswick',[[-0.2800,51.4980],[-0.2450,51.4990],[-0.2450,51.4860],[-0.2750,51.4840]]],
  ['Clapham',[[-0.1600,51.4680],[-0.1300,51.4680],[-0.1300,51.4520],[-0.1550,51.4520]]],
  ['Richmond',[[-0.3150,51.4680],[-0.2900,51.4690],[-0.2880,51.4540],[-0.3120,51.4520]]],
  ['Shoreditch',[[-0.0850,51.5290],[-0.0700,51.5290],[-0.0700,51.5200],[-0.0850,51.5200]]],
  ['Camden Town',[[-0.1520,51.5450],[-0.1360,51.5450],[-0.1360,51.5340],[-0.1500,51.5340]]],
  ['Greenwich',[[-0.0250,51.4850],[-0.0030,51.4850],[-0.0030,51.4730],[-0.0230,51.4730]]],
  ['Wimbledon',[[-0.2200,51.4280],[-0.1950,51.4280],[-0.1950,51.4150],[-0.2180,51.4150]]],
];

module.exports = { OUTLINE, THAMES, BOROUGHS, PARKS, AROADS, S, LINES, CHECKED, VILLAGES };
