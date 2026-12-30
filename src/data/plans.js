/**
 * Room layouts transcribed from the architect's sheets in assets/ (Sahakar Cinemas,
 * Daisaria Associates). All numbers are sheet positions: PDF points x (1623 / 842).
 *
 * Every sheet is registered on the same point, the north-west corner of the wall of
 * Fire Lift 1 (`anchor`), so the lifts and stairs stack exactly from floor to floor.
 * Columns and shear walls are not listed here: they come from columns.json.
 *
 *   walls   [x1, y1, x2, y2]                 partitions, gaps are doorways
 *   rooms   [name, type, x0, y0, x1, y1]     name '' = no tag; type picks floor tint and furniture
 *   voids   [x0, y0, x1, y1]                 no floor: double height, shaft or open to below
 *   stairs  [x0, y0, x1, y1]                 single flights outside the lift core
 *   lifts   [name, x0, y0, x1, y1]           lifts outside the lift core
 */
export const SCALE = 25.4 // sheet units per metre
export const ORIGIN = [0.39, -5.94] // model x, z of the anchor point

/** Lift core, identical on every level (positions as on the 4th floor sheet). */
export const CORE = {
  anchor: [827, 894],
  lifts: [
    ['Lift 1', 586, 901, 645, 968, 'n'],
    ['Lift 4', 586, 1122, 645, 1190, 's'],
    ['Fire lift 1', 832, 901, 890, 960, 'e'],
    ['Lift 2', 832, 966, 890, 1022, 'e'],
    ['Lift 3', 832, 1065, 890, 1124, 'e'],
    ['Fire lift 2', 832, 1130, 890, 1190, 'e'],
  ],
  stairs: [[699, 916, 822, 1022], [653, 1065, 822, 1178]],
  shaft: [700, 1030, 890, 1058],
  ducts: [[700, 878, 728, 894], [732, 878, 760, 894], [764, 878, 793, 894], [655, 1181, 705, 1196], [710, 1181, 750, 1196], [755, 1181, 788, 1196]],
}

const h = (y, x1, x2) => [x1, y, x2, y]
const v = (x, y1, y2) => [x, y1, x, y2]
/**
 * Doors, all 1.2 m wide (type D1) unless drawn otherwise: from the wall end to the hinge side, and
 * which way they open (1 = towards +x or +y). Wall ends are read off the PDF line work.
 */
const hd = (y, jamb, hinge, into) => [jamb, y, hinge, y, into]
const vd = (x, jamb, hinge, into) => [x, jamb, x, hinge, into]

/* ---------- office floors (3rd to 11th) ---------- */

const SOUTH_OFFICE_WALLS = [
  v(338, 1192, 1524), v(447, 1254, 1524), v(554, 1254, 1524), v(663, 1254, 1524), v(771, 1254, 1524), v(879, 1254, 1524),
  // corridor wall, with a door to each office
  h(1254, 447, 517.4), h(1254, 597.3, 730.9), h(1254, 811, 940),
  h(1192, 338, 580), v(503, 1192, 1223.8), h(1254, 447, 503),
  // toilet and pantry blocks
  v(484, 1256, 1362), h(1362, 447, 484), v(628, 1256, 1362), h(1362, 628, 700), v(700, 1256, 1362),
  v(843, 1256, 1362), h(1362, 843, 916), v(916, 1256, 1362), v(383, 1192, 1300), h(1300, 338, 383),
]
const NORTH_OFFICE_WALLS = [
  v(338, 566, 896), v(447, 566, 836), v(554, 566, 836), v(663, 566, 836), v(771, 566, 836), v(879, 566, 836),
  h(836, 447, 515.5), h(836, 595.4, 731.5), h(836, 811.4, 940),
  h(896, 338, 580), v(503, 866.5, 896), h(836, 447, 503),
  v(484, 727, 833), h(727, 447, 484), v(628, 727, 833), h(727, 628, 700), v(700, 727, 833),
  v(843, 727, 833), h(727, 843, 916), v(916, 727, 833), v(383, 788, 896), h(788, 338, 383),
]
/** Offices 07 to 11, the two large east offices and the lift lobby: same on every office floor. */
const EAST_WALLS = [
  h(566, 338, 1097), h(1524, 338, 1097),
  v(988, 566, 864), v(988, 896, 1007.2), v(988, 1083.2, 1196), v(988, 1226.3, 1524),
  v(1097, 566, 779), v(1097, 1311, 1524), v(1297, 779, 1311), h(779, 1097, 1297), h(1311, 1097, 1297), h(1045, 988, 1297),
  v(1062, 779, 900), h(933, 990, 1097), v(1097, 779, 933), h(900, 1040, 1062), v(1018, 903, 933), v(1040, 903, 933),
  v(1062, 1192, 1311), h(1160, 990, 1097), v(1097, 1160, 1311), h(1192, 1040, 1062), v(1018, 1160, 1192), v(1040, 1160, 1192),
]
const SOUTH_DOORS = [
  hd(1254, 517.4, 548, 1), hd(1254, 597.3, 567, 1), hd(1254, 730.9, 762, 1), hd(1254, 811, 781, 1), hd(1254, 940, 970, 1), vd(503, 1223.8, 1254, -1),
]
const NORTH_DOORS = [
  hd(836, 515.5, 548, -1), hd(836, 595.4, 567, -1), hd(836, 731.5, 762, -1), hd(836, 811.4, 781, -1), hd(836, 940, 970, -1), vd(503, 866.5, 836, -1),
]
const EAST_DOORS = [vd(988, 864, 894, 1), vd(988, 1007.2, 1038, 1), vd(988, 1083.2, 1053, 1), vd(988, 1226.3, 1196, 1)]
const wet = (x0, y0, x1, y1) => ['', 'wet', x0, y0, x1, y1]
const SOUTH_OFFICE_ROOMS = [
  ['Office 01', 'office', 340, 1302, 445, 1522],
  ...[2, 3, 4, 5, 6].map((n) => [`Office 0${n}`, 'office', 340 + 108.4 * (n - 1), 1366, 445 + 108.4 * (n - 1), 1522]),
  wet(340, 1194, 383, 1298), wet(449, 1276, 484, 1360), wet(628, 1276, 700, 1360), wet(843, 1276, 916, 1360),
]
const NORTH_OFFICE_ROOMS = [
  ['Office 16', 'office', 340, 568, 445, 786],
  ...[15, 14, 13, 12].map((n) => [`Office ${n}`, 'office', 449 + 108.4 * (15 - n), 568, 552 + 108.4 * (15 - n), 723]),
  wet(340, 790, 383, 894), wet(449, 729, 484, 812), wet(628, 729, 700, 812), wet(843, 729, 916, 812),
]
const EAST_ROOMS = [
  ['Office 11', 'office', 881, 568, 986, 723], ['Office 10', 'office', 990, 568, 1095, 765],
  ['Office 09', 'office', 1110, 782, 1280, 1043], ['Office 08', 'office', 1110, 1047, 1280, 1309],
  ['Office 07', 'office', 990, 1322, 1095, 1522],
  ['Lift lobby', 'lobby', 895, 896, 986, 1194],
  wet(1064, 781, 1095, 898), wet(990, 902, 1018, 931), wet(1042, 902, 1095, 931),
  wet(990, 1162, 1018, 1190), wet(1042, 1162, 1095, 1190), wet(1064, 1194, 1095, 1309),
]
const NOTCH = [338, 897, 578, 1191] // open area west of the lift core

const officeFloor = ({ walls = [], rooms = [], voids = [] } = {}) => ({
  anchor: [827, 894],
  walls: [...NORTH_OFFICE_WALLS, ...SOUTH_OFFICE_WALLS, ...EAST_WALLS, ...walls],
  rooms: [...NORTH_OFFICE_ROOMS, ...SOUTH_OFFICE_ROOMS, ...EAST_ROOMS, ...rooms],
  voids: [NOTCH, ...voids],
  doors: [...NORTH_DOORS, ...SOUTH_DOORS, ...EAST_DOORS],
})

const balconyRooms = (name, type) => [[name, type, 1100, 665, 1194, 763], [name, type, 1100, 1326, 1194, 1424]]
const balconyWalls = [h(662, 1097, 1194), v(1194, 662, 768), h(1425, 1097, 1194), v(1194, 1322, 1425)]

const f3 = officeFloor({
  rooms: [...balconyRooms('Balcony', 'terrace'), ['ODU platform', 'service', 467, 899, 578, 1190]],
  walls: [...balconyWalls, v(465, 896, 1192)],
})
f3.voids = [[338, 897, 464, 1191]] // skylight over the entrance lobby
const f4 = officeFloor()
const f5 = officeFloor({ rooms: balconyRooms('Cabin', 'office'), walls: balconyWalls })
const f9 = officeFloor({ rooms: balconyRooms('Balcony', 'terrace'), walls: balconyWalls })
const f6 = {
  anchor: [827, 894],
  walls: [
    ...SOUTH_OFFICE_WALLS, ...EAST_WALLS, ...balconyWalls,
    v(338, 566, 896), v(879, 566, 836), h(896, 338, 580), h(836, 447, 484), v(484, 813, 836), h(813, 484, 548), h(836, 567, 731.5), h(836, 781, 940),
    v(447, 836, 896), v(584, 867, 896), v(916, 727, 833), h(727, 879, 916),
  ],
  rooms: [
    ...SOUTH_OFFICE_ROOMS, ...EAST_ROOMS, ...balconyRooms('Balcony', 'terrace'),
    ['Refuge area', 'refuge', 340, 568, 877, 832], ['Society office', 'office', 450, 839, 578, 893],
    wet(881, 729, 916, 812),
  ],
  voids: [NOTCH],
  doors: [...SOUTH_DOORS, ...EAST_DOORS, hd(836, 731.5, 762, -1), hd(836, 940, 970, -1), vd(584, 867, 836, -1)],
}

/* ---------- podium and terrace ---------- */

const g = {
  anchor: [895, 1120],
  walls: [
    v(405, 533, 1122), h(533, 405, 625), v(621, 533, 1058), h(640, 625, 840), v(840, 640, 1058), h(730, 843, 1057), v(1057, 730, 1058),
    h(940, 405, 620), v(462, 940, 1058), v(552, 940, 1058), h(1058, 405, 462), h(1058, 586.3, 1057), // the shops open to the street, not the passage
    v(463, 1058, 1122), h(1122, 405, 463),
    h(1478, 405, 490), h(1478, 513, 1057), v(463, 1415, 1478), h(1415, 405, 463),
    v(515, 1478, 1895), v(405, 1415, 1895), h(1640, 405, 515),
    v(621, 1480, 1750), v(728, 1480, 1750), v(841, 1480, 1750), v(948, 1480, 1750), v(1055, 1480, 1750),
    v(552, 1480, 1542), v(695, 1480, 1542), v(765, 1480, 1542), v(912, 1480, 1542), v(983, 1480, 1542),
    v(1058, 790, 1750), h(1075, 1058, 1362), h(1270, 1058, 1362), h(1478, 1058, 1362),
    v(718, 1125, 1251), h(1122, 718, 731), h(1251, 718, 760),
  ],
  rooms: [
    ['Departmental store 07', 'shop', 440, 700, 615, 935], ['Departmental store 06', 'shop', 630, 660, 808, 1025],
    ['Departmental store 05', 'shop', 878, 750, 1052, 1025], ['Departmental store 04', 'shop', 1100, 800, 1230, 1070],
    ['Departmental store 03', 'shop', 1065, 1090, 1355, 1265], ['Departmental store 02', 'shop', 1065, 1275, 1355, 1450],
    ['Departmental store 01', 'shop', 1100, 1482, 1230, 1745],
    ...[1, 2, 3, 4, 5].map((n) => [`Shop 0${n}`, 'shop', 520 + 108 * (n - 1), 1548, 612 + 108 * (n - 1), 1745]),
    ['Entrance lobby', 'lobby', 410, 1122, 640, 1412], ['Lobby for restaurant', 'lobby', 465, 943, 550, 1055],
    ['BMS', 'service', 555, 943, 618, 1055], ['FACP room', 'service', 720, 1133, 758, 1244],
    ['Meter room', 'service', 408, 1482, 512, 1638], ['Substation', 'service', 408, 1643, 512, 1890],
    ['Lift lobby', 'lobby', 962, 1122, 1054, 1420],
    wet(520, 1490, 550, 1540), wet(697, 1490, 726, 1540), wet(734, 1490, 763, 1540), wet(914, 1490, 946, 1540),
    wet(950, 1490, 981, 1540), wet(775, 1030, 815, 1055), wet(1000, 1030, 1033, 1055), wet(1062, 1000, 1105, 1095),
    wet(1062, 1452, 1105, 1540),
  ],
  lifts: [['Restaurant lift 1', 408, 940, 458, 995], ['Restaurant lift 2', 408, 998, 458, 1055]],
  stairs: [
    [408, 545, 434, 700], [813, 655, 840, 812], [842, 858, 873, 1000], [1062, 820, 1090, 960],
    [1165, 1063, 1345, 1086], [1165, 1452, 1345, 1475], [1060, 1620, 1088, 1735],
  ],
  reception: [668, 1225, 690, 1330],
  doors: [hd(1058, 586.3, 556, -1), hd(1478, 490, 513, 1), hd(1122, 731, 757, 1)],
}

const f1 = {
  anchor: [827, 933],
  walls: [
    v(338, 347, 933), h(347, 338, 557), v(557, 347, 875), h(450, 557, 771), v(771, 450, 875), h(548, 771, 988), v(988, 548, 875),
    h(875, 557, 571), h(875, 601.1, 761), h(875, 813.3, 988), v(555, 875, 902.7),
    h(875, 1097, 1190), v(1190, 825, 1340), h(1084, 988, 1297), h(1293, 1097, 1190),
    [1097, 605, 1297, 805], [1062, 697, 1190, 825], [1190, 1340, 1062, 1468], [1297, 1362, 1097, 1563], h(697, 1012, 1062), h(1468, 1012, 1062),
    v(988, 875, 1045.8), v(988, 1121.9, 1563),
    h(805, 1244, 1297), h(1362, 1244, 1297), h(1563, 338, 1097), h(605, 988, 1097),
    // same offices as above, but the passage wall and its doors differ
    h(1293, 447, 517.4), h(1293, 601.1, 729.6), h(1293, 813.3, 916.3), h(1293, 946.5, 988), v(503, 1231, 1262.5),
    ...SOUTH_OFFICE_WALLS.filter(([a, b, c, d]) => !(b === 1254 && d === 1254) && !(a === 503 && c === 503)).map(([a, b, c, d]) => [a, b + 39, c, d + 39]),
  ],
  rooms: [
    ...SOUTH_OFFICE_ROOMS.map(([n, t, a, b, c, d]) => [n, t, a, b + 39, c, d + 39]),
    ['Shop 07', 'shop', 400, 500, 553, 870], ['Shop 06', 'shop', 562, 600, 730, 870], ['Shop 05', 'shop', 812, 668, 983, 870],
    ['Shop 04', 'shop', 995, 705, 1080, 870], ['Shop 03', 'shop', 995, 882, 1185, 1080],
    ['Shop 02', 'shop', 995, 1090, 1185, 1290], ['Shop 01', 'shop', 995, 1298, 1080, 1465],
    ['Lift lobby', 'lobby', 895, 935, 986, 1233],
    wet(340, 877, 383, 930), wet(385, 900, 432, 930), wet(705, 848, 758, 873), wet(938, 848, 970, 873),
  ],
  voids: [
    [338, 937, 578, 1231], // entrance lobby below
    [371, 349, 553, 478], [560, 452, 730, 590], [808, 550, 985, 660], [1193, 877, 1295, 1082], [1193, 1088, 1295, 1291],
  ],
  lifts: [['Restaurant lift 1', 341, 752, 392, 808], ['Restaurant lift 2', 341, 812, 392, 868]],
  doors: [
    hd(875, 601.1, 571, -1), hd(875, 813.3, 783, -1), vd(555, 902.7, 933, -1), vd(503, 1262.5, 1293, -1), vd(988, 1045.8, 1076, 1), vd(988, 1121.9, 1091, 1),
    hd(1293, 517.4, 548, 1), hd(1293, 601.1, 571, 1), hd(1293, 729.6, 760, 1), hd(1293, 813.3, 783, 1), hd(1293, 946.5, 916.3, 1),
  ],
  stairs: [[340, 380, 368, 545], [737, 480, 769, 650], [775, 592, 806, 750], [1098, 877, 1188, 898], [1098, 1270, 1188, 1291]],
}

const f2 = {
  anchor: [827, 1072],
  walls: [
    h(744, 338, 438), h(744, 484, 786), h(744, 828, 1097), v(338, 744, 1125), v(338, 1320, 1702), h(1702, 338, 1097),
    v(915, 778, 1008), v(584, 987, 1072), h(1014, 616.6, 812.4), h(1014, 842.7, 936.1), v(988, 744, 1008), v(1097, 744, 1700),
    v(482, 888, 1072), h(888, 395, 482), h(1008, 338, 482), h(1075, 338, 578),
    h(940, 988, 1097), h(1222, 988, 1295), h(1500, 1097, 1295), h(945, 1097, 1295), h(1500, 988, 1097),
    v(988, 1008, 1041.6), v(988, 1072, 1184.7), v(988, 1260.8, 1373), v(988, 1404, 1700), h(980, 1023, 1097), h(1048, 1023, 1097), h(1120, 992, 1095),
    h(1325, 992, 1095), h(1465, 1023, 1097), v(1023, 983, 1048), v(1023, 1378, 1465),
    h(1370, 338, 552), h(1458, 338, 552), v(450, 1370, 1458), v(552, 1370, 1458),
    h(1434, 571, 581.5), h(1434, 627, 729.6), h(1434, 783, 915.9), h(1434, 946.5, 988),
    h(1458, 627, 700), v(627, 1434, 1458), v(700, 1434, 1458), h(1458, 842.7, 915.9), v(842.7, 1434, 1458), v(915.9, 1434, 1458), // ducts
    // sky terrace and balcony parapets
    [338, 383, 1097, 744], v(338, 383, 744), [1097, 744, 1295, 945], v(1295, 945, 1500), [1295, 1500, 1097, 1700],
  ],
  rooms: [
    ['Sky terrace', 'terrace', 345, 600, 800, 740], ['Banquet hall', 'banquet', 500, 780, 905, 1005],
    ['Banquet lobby', 'lobby', 397, 892, 480, 1005], ['Kitchen', 'kitchen', 918, 750, 985, 1005],
    ['Kitchen', 'kitchen', 992, 750, 1093, 935], ['Restaurant 1', 'restaurant', 1110, 960, 1285, 1210],
    ['Restaurant 2', 'restaurant', 1110, 1235, 1285, 1490], ['Kitchen', 'kitchen', 992, 1505, 1093, 1695],
    ['Balcony', 'terrace', 1102, 860, 1180, 940], ['Balcony', 'terrace', 1102, 1505, 1180, 1580],
    ['Auditorium', 'auditorium', 345, 1475, 978, 1695],
    ['Male washroom', 'wet', 1025, 983, 1095, 1046], ['Female washroom', 'wet', 994, 1082, 1093, 1118],
    ['Female washroom', 'wet', 994, 1327, 1093, 1360], ['Male washroom', 'wet', 1025, 1380, 1095, 1463],
    ['Female washroom', 'wet', 340, 1373, 448, 1455], ['Male washroom', 'wet', 452, 1373, 550, 1455],
    wet(340, 1011, 480, 1073), ['Lift lobby', 'lobby', 895, 1074, 986, 1372],
  ],
  voids: [[338, 1076, 464, 1368]], // skylight over the entrance lobby
  lifts: [['Banquet lift 1', 341, 891, 392, 946], ['Banquet lift 2', 341, 950, 392, 1005]],
  doors: [
    hd(1014, 616.6, 586, -1), hd(1014, 812.4, 842.7, -1), hd(1014, 936.1, 967, -1), hd(1434, 581.5, 627, 1), hd(1434, 729.6, 760, 1), hd(1434, 915.9, 946.5, -1),
    vd(988, 1041.6, 1072, 1), vd(988, 1184.7, 1215, 1), vd(988, 1260.8, 1230, 1), vd(988, 1404, 1373, 1),
  ],
  tints: [[[338, 383], [1097, 744], [338, 744]], [[1097, 744], [1295, 945], [1097, 945]], [[1097, 1500], [1295, 1500], [1097, 1700]]],
}

const f12 = {
  anchor: [827, 960],
  walls: [
    h(631, 338, 1097), v(1097, 631, 729), h(729, 1097, 1190), v(1190, 729, 832), h(832, 1190, 1296), v(1296, 832, 1389),
    h(1389, 1190, 1296), v(1190, 1389, 1490), h(1490, 1097, 1190), v(1097, 1490, 1589), h(1589, 338, 1097),
    v(338, 631, 962), v(338, 1256, 1589), h(962, 338, 580), h(1256, 338, 580),
    v(568, 631, 900), h(785, 338, 484), h(815, 338, 515), v(515, 815, 875), h(875, 338, 515), v(480, 877, 932),
    h(900, 568, 988), v(988, 960, 1262),
    h(1303, 789, 988), v(789, 1262, 1303), h(1262, 580, 789), v(580, 962, 1262), // lift core and south passage
  ],
  rooms: [
    ['Cafe', 'restaurant', 345, 640, 560, 778], ['Kitchen', 'kitchen', 342, 818, 512, 872],
    ['Toilets', 'wet', 340, 877, 478, 932], ['Terrace', 'terrace', 600, 660, 1080, 870],
    ['Terrace', 'terrace', 1010, 990, 1270, 1230], ['Terrace', 'terrace', 400, 1350, 1060, 1570],
    ['Lift lobby', 'lobby', 895, 963, 986, 1253],
  ],
  voids: [[338, 965, 578, 1254]],
  doors: [vd(566, 904, 956, -1)],
}

export const PLANS = { 0: g, 1: f1, 2: f2, 3: f3, 4: f4, 5: f5, 6: f6, 7: f4, 8: f5, 9: f9, 10: f4, 11: f5, 12: f12 }
/** Which columns.json sheet each floor uses. */
export const SHEET_OF = { 0: 'g', 1: 'f1', 2: 'f2', 3: 'f3', 4: 'f4', 5: 'f5', 6: 'f6', 7: 'f4', 8: 'f5', 9: 'f9', 10: 'f4', 11: 'f5', 12: 'f12' }
