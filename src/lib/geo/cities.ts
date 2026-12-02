/** Israeli cities with approximate center coordinates, for distance sorting without a paid geocoding API. */
type City = { name: string; lat: number; lng: number; aliases: string[] };

export const CITIES: City[] = [
  { name: "Tel Aviv", lat: 32.0853, lng: 34.7818, aliases: ["tel aviv", "tel-aviv", "tel aviv-yafo", "tel aviv yafo", "jaffa", "תל אביב", "תל-אביב", "יפו"] },
  { name: "Jerusalem", lat: 31.7683, lng: 35.2137, aliases: ["jerusalem", "ירושלים"] },
  { name: "Haifa", lat: 32.794, lng: 34.9896, aliases: ["haifa", "חיפה"] },
  { name: "Ramat Gan", lat: 32.0684, lng: 34.8248, aliases: ["ramat gan", "רמת גן"] },
  { name: "Petah Tikva", lat: 32.0871, lng: 34.8875, aliases: ["petah tikva", "petach tikva", "petah tiqwa", "petah tikwa", "פתח תקווה", "פתח תקוה"] },
  { name: "Herzliya", lat: 32.1624, lng: 34.8447, aliases: ["herzliya", "herzlia", "הרצליה"] },
  { name: "Ra'anana", lat: 32.1848, lng: 34.8713, aliases: ["raanana", "ra'anana", "רעננה"] },
  { name: "Kfar Saba", lat: 32.1782, lng: 34.9076, aliases: ["kfar saba", "kefar sava", "כפר סבא"] },
  { name: "Hod HaSharon", lat: 32.1593, lng: 34.8932, aliases: ["hod hasharon", "hod ha sharon", "הוד השרון"] },
  { name: "Ramat HaSharon", lat: 32.1461, lng: 34.8394, aliases: ["ramat hasharon", "ramat ha sharon", "glilot", "רמת השרון", "גלילות"] },
  { name: "Netanya", lat: 32.3215, lng: 34.8532, aliases: ["netanya", "נתניה"] },
  { name: "Rishon LeZion", lat: 31.973, lng: 34.7925, aliases: ["rishon lezion", "rishon le zion", "rishon letsiyon", "ראשון לציון"] },
  { name: "Rehovot", lat: 31.8928, lng: 34.8113, aliases: ["rehovot", "רחובות"] },
  { name: "Ness Ziona", lat: 31.9293, lng: 34.7987, aliases: ["ness ziona", "nes ziyyona", "נס ציונה"] },
  { name: "Holon", lat: 32.0158, lng: 34.7874, aliases: ["holon", "חולון"] },
  { name: "Bat Yam", lat: 32.0171, lng: 34.7454, aliases: ["bat yam", "בת ים"] },
  { name: "Givatayim", lat: 32.0722, lng: 34.8125, aliases: ["givatayim", "givataim", "גבעתיים"] },
  { name: "Bnei Brak", lat: 32.0807, lng: 34.8338, aliases: ["bnei brak", "bne brak", "בני ברק"] },
  { name: "Givat Shmuel", lat: 32.0779, lng: 34.8484, aliases: ["givat shmuel", "גבעת שמואל"] },
  { name: "Kiryat Ono", lat: 32.0636, lng: 34.8553, aliases: ["kiryat ono", "qiryat ono", "קריית אונו", "קרית אונו"] },
  { name: "Or Yehuda", lat: 32.0298, lng: 34.8561, aliases: ["or yehuda", "אור יהודה"] },
  { name: "Yehud", lat: 32.0333, lng: 34.8833, aliases: ["yehud", "יהוד"] },
  { name: "Airport City", lat: 31.9943, lng: 34.8862, aliases: ["airport city", "איירפורט סיטי"] },
  { name: "Lod", lat: 31.951, lng: 34.8881, aliases: ["lod", "לוד"] },
  { name: "Ramla", lat: 31.9292, lng: 34.8656, aliases: ["ramla", "רמלה"] },
  { name: "Modi'in", lat: 31.8969, lng: 35.0104, aliases: ["modiin", "modi'in", "מודיעין"] },
  { name: "Rosh HaAyin", lat: 32.0956, lng: 34.9566, aliases: ["rosh haayin", "rosh ha'ayin", "rosh ha ayin", "ראש העין"] },
  { name: "Shoham", lat: 31.9986, lng: 34.9458, aliases: ["shoham", "שוהם"] },
  { name: "Yavne", lat: 31.8781, lng: 34.7383, aliases: ["yavne", "yavneh", "יבנה"] },
  { name: "Gedera", lat: 31.8119, lng: 34.7772, aliases: ["gedera", "גדרה"] },
  { name: "Ashdod", lat: 31.8044, lng: 34.6553, aliases: ["ashdod", "אשדוד"] },
  { name: "Ashkelon", lat: 31.6688, lng: 34.5743, aliases: ["ashkelon", "אשקלון"] },
  { name: "Kiryat Gat", lat: 31.6094, lng: 34.7642, aliases: ["kiryat gat", "qiryat gat", "קריית גת", "קרית גת"] },
  { name: "Kiryat Malakhi", lat: 31.73, lng: 34.745, aliases: ["kiryat malakhi", "קריית מלאכי"] },
  { name: "Sderot", lat: 31.525, lng: 34.5966, aliases: ["sderot", "שדרות"] },
  { name: "Beersheba", lat: 31.2518, lng: 34.7913, aliases: ["beer sheva", "beersheba", "be'er sheva", "beer-sheva", "באר שבע"] },
  { name: "Dimona", lat: 31.0694, lng: 35.0331, aliases: ["dimona", "דימונה"] },
  { name: "Eilat", lat: 29.5577, lng: 34.9519, aliases: ["eilat", "אילת"] },
  { name: "Beit Shemesh", lat: 31.747, lng: 34.9881, aliases: ["beit shemesh", "בית שמש"] },
  { name: "Mevaseret Zion", lat: 31.8, lng: 35.15, aliases: ["mevaseret", "מבשרת ציון"] },
  { name: "Ma'ale Adumim", lat: 31.7775, lng: 35.2989, aliases: ["maale adumim", "ma'ale adumim", "מעלה אדומים"] },
  { name: "Ariel", lat: 32.1047, lng: 35.1707, aliases: ["ariel", "אריאל"] },
  { name: "Even Yehuda", lat: 32.27, lng: 34.888, aliases: ["even yehuda", "אבן יהודה"] },
  { name: "Kadima", lat: 32.2789, lng: 34.9139, aliases: ["kadima", "קדימה"] },
  { name: "Kfar Yona", lat: 32.3167, lng: 34.9333, aliases: ["kfar yona", "כפר יונה"] },
  { name: "Hadera", lat: 32.434, lng: 34.9196, aliases: ["hadera", "חדרה"] },
  { name: "Pardes Hanna", lat: 32.4733, lng: 34.9706, aliases: ["pardes hanna", "pardes hana", "פרדס חנה"] },
  { name: "Or Akiva", lat: 32.5, lng: 34.92, aliases: ["or akiva", "אור עקיבא"] },
  { name: "Caesarea", lat: 32.5008, lng: 34.8925, aliases: ["caesarea", "qesarya", "קיסריה"] },
  { name: "Zichron Yaakov", lat: 32.5714, lng: 34.9519, aliases: ["zichron yaakov", "zikhron ya'akov", "zikhron yaakov", "זכרון יעקב"] },
  { name: "Yokneam", lat: 32.6597, lng: 35.1053, aliases: ["yokneam", "yoqneam", "יקנעם"] },
  { name: "Tirat Carmel", lat: 32.7602, lng: 34.9719, aliases: ["tirat carmel", "טירת כרמל"] },
  { name: "Kiryat Ata", lat: 32.8115, lng: 35.1132, aliases: ["kiryat ata", "קריית אתא"] },
  { name: "Kiryat Bialik", lat: 32.8275, lng: 35.0858, aliases: ["kiryat bialik", "קריית ביאליק"] },
  { name: "Acre", lat: 32.9281, lng: 35.0818, aliases: ["akko", "acre", "עכו"] },
  { name: "Nahariya", lat: 33.0089, lng: 35.0981, aliases: ["nahariya", "נהריה"] },
  { name: "Karmiel", lat: 32.9171, lng: 35.2954, aliases: ["karmiel", "כרמיאל"] },
  { name: "Migdal HaEmek", lat: 32.676, lng: 35.24, aliases: ["migdal haemek", "מגדל העמק"] },
  { name: "Nazareth", lat: 32.6996, lng: 35.3035, aliases: ["nazareth", "nazrat", "נצרת"] },
  { name: "Afula", lat: 32.6078, lng: 35.2897, aliases: ["afula", "עפולה"] },
  { name: "Tiberias", lat: 32.7959, lng: 35.531, aliases: ["tiberias", "טבריה"] },
  { name: "Ma'alot", lat: 33.0167, lng: 35.2833, aliases: ["maalot", "ma'alot", "מעלות"] },
  { name: "Rosh Pina", lat: 32.97, lng: 35.54, aliases: ["rosh pina", "ראש פינה"] },
  { name: "Kiryat Shmona", lat: 33.2073, lng: 35.5695, aliases: ["kiryat shmona", "קריית שמונה"] },
];

// Longest aliases first so "Ramat HaSharon" wins over shorter overlaps.
const ALIAS_INDEX = CITIES.flatMap((c) => c.aliases.map((a) => ({ alias: a, city: c }))).sort((a, b) => b.alias.length - a.alias.length);

export function findCity(text: string | null | undefined): City | null {
  if (!text) return null;
  const t = text.toLowerCase().replace(/[–—]/g, "-");
  for (const { alias, city } of ALIAS_INDEX) if (t.includes(alias)) return city;
  return null;
}

export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
