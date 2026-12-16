/**
 * Placeholder photography (Unsplash, free licence), each checked for subject
 * and for visible third-party branding. Swap for the spa's own photography —
 * spec §20 lists a shoot as a one-time cost — by changing image URLs in the
 * admin or this map.
 */
const u = (id, w = 1600) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

export const IMG = {
  poolLounge: u("1560750588-73207b1ef5b8"),
  // Full-bleed home hero: a wider source so it stays sharp on retina screens.
  poolLoungeWide: u("1560750588-73207b1ef5b8", 2880),
  bath: u("1507652313519-d4e9174996dd"),
  bathView: u("1532926381893-7542290edf1d"),
  flowerBath: u("1526758097130-bab247274f58"),
  sauna: u("1583416750470-965b2707b355"),
  oilMassage: u("1544161515-4ab6ce6db874"),
  backMassage: u("1519823551278-64ac92734fb1"),
  massageBW: u("1591343395082-e120087004b4"),
  handMassage: u("1611073615830-9f76902c10fe"),
  shoulderMassage: u("1519824145371-296894a0daa9"),
  hotStones: u("1600334089648-b0d9d3028eb2"),
  hotStones2: u("1600334129128-685c5582fd35"),
  facialTools: u("1552693673-1bf958298935"),
  facialMask: u("1570172619644-dfd03ed5d881"),
  facialCream: u("1616394584738-fc6e612e71b9"),
  cucumber: u("1531299204812-e6d44d9a185c"),
  scalp: u("1596178060671-7a80dc8059ea"),
  pedicure: u("1519415510236-718bdfcd89c8"),
  nails: u("1604654894610-df63bc536371"),
  nailsSoft: u("1607779097040-26e80aa78e66"),
  shave: u("1503951914875-452162b0f3f1"),
  barber: u("1599351431202-1e0f0137899a"),
  groomingKit: u("1621605815971-fbc98d665033"),
  dropper: u("1515377905703-c4788e51af15"),
  serumHand: u("1573461160327-b450ce3d8e7f"),
  serumStand: u("1608571423902-eed4a5ad8108"),
  apothecary: u("1612817288484-6f916006741a"),
  whiteTube: u("1620916566398-39f1143ab7be"),
  bottleTowel: u("1540555700478-4be289fbecef"),
  bodyCare: u("1590439471364-192aa70c0b53"),
  creamJar: u("1601049541289-9b1b7bbbfe19"),
  eucalyptusOil: u("1617897903246-719242758050"),
  candle: u("1602874801007-bd458bb1b8b6"),
  candle2: u("1603006905003-be475563bc59"),
  yoga: u("1506126613408-eca07ce68773"),
  yogaSunset: u("1544367567-0f2fcb009e0b"),
  citrus: u("1505944270255-72b8c68c6a70"),
  hair: u("1522337360788-8b13dee7a37e"),
  birthday: u("1618160702438-9b02ab6515c9"),
};
