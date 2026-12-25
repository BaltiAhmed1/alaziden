export const STANDARD_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "One Size"] as const;

export const COLOR_SWATCHES: Record<string, string> = {
  charcoal: "#252525",
  black: "#1b1b1b",
  "forest green": "#172b22",
  forest: "#172b22",
  olive: "#4b5541",
  "warm ivory": "#ede6d8",
  ivory: "#ede6d8",
  cream: "#e7decb",
  white: "#f8f6f2",
  camel: "#a9825a",
  sand: "#cbbca4",
  taupe: "#8e8275",
  espresso: "#3b2c25",
  navy: "#202b38",
  slate: "#596066",
  burgundy: "#542228",
  stone: "#b5aea2",
};

export function getColorHex(name: string): string {
  const key = name.trim().toLowerCase();
  if (COLOR_SWATCHES[key]) return COLOR_SWATCHES[key];
  if (key.startsWith("#") && (key.length === 4 || key.length === 7)) return key;
  return "#7d776d";
}

export const PRESET_COLORS = [
  "Charcoal",
  "Forest Green",
  "Warm Ivory",
  "Camel",
  "Sand",
  "Taupe",
  "Espresso",
  "Black",
  "White",
  "Navy",
];

export const ORDER_STATUS_META: Record<
  string,
  { label: string; bg: string; text: string; border: string }
> = {
  pending: {
    label: "Pending",
    bg: "bg-[#ede6d8]",
    text: "text-[#6a4c1b]",
    border: "border-[#b59356]/40",
  },
  confirmed: {
    label: "Confirmed",
    bg: "bg-[#172b22]/10",
    text: "text-[#172b22]",
    border: "border-[#172b22]/30",
  },
  shipped: {
    label: "Shipped",
    bg: "bg-[#252525]/10",
    text: "text-[#252525]",
    border: "border-[#252525]/30",
  },
  delivered: {
    label: "Delivered",
    bg: "bg-[#172b22]",
    text: "text-[#ede6d8]",
    border: "border-[#172b22]",
  },
  cancelled: {
    label: "Cancelled",
    bg: "bg-[#8a2c24]/10",
    text: "text-[#8a2c24]",
    border: "border-[#8a2c24]/30",
  },
};

export const TUNISIA_GOVERNORATES: Record<string, string[]> = {
  Tunis: ["Tunis Centre", "La Marsa", "Carthage", "Sidi Bou Said", "Le Bardo", "El Menzah", "Lac 1 & 2", "La Goulette"],
  Ariana: ["Ariana Ville", "Ennasr", "La Soukra", "Raoued", "Mnihla", "Ghazela"],
  "Ben Arous": ["Ben Arous", "Rades", "Ezzahra", "Hammam Lif", "Megrine", "Bou Mhel", "El Mourouj"],
  Manouba: ["Manouba", "Den Den", "Oued Ellil", "Douar Hicher", "Tebourba"],
  Nabeul: ["Nabeul", "Hammamet", "Kelibia", "Korba", "Dar Chaabane", "Grombalia", "Soliman"],
  Zaghouan: ["Zaghouan", "El Fahs", "Nadhour"],
  Bizerte: ["Bizerte", "Menzel Bourguiba", "Mateur", "Ras Jebel", "Raf Raf"],
  Beja: ["Beja", "Medjez el Bab", "Testour", "Teboursouk"],
  Jendouba: ["Jendouba", "Tabarka", "Ain Draham", "Bou Salem"],
  "Le Kef": ["Le Kef", "Dahmani", "Tajerouine"],
  Siliana: ["Siliana", "Bou Arada", "Gaafour"],
  Sousse: ["Sousse", "Hammam Sousse", "Kantaoui", "Msaken", "Kalaa Kebira", "Akouda"],
  Monastir: ["Monastir", "Moknine", "Ksar Hellal", "Jemmal", "Sahline", "Teboulba"],
  Mahdia: ["Mahdia", "Ksour Essef", "El Jem", "Chebba"],
  Sfax: ["Sfax Ville", "Sakiet Ezzit", "Sakiet Eddaier", "Sfax Sud", "Kerkennah"],
  Kairouan: ["Kairouan", "Haffouz", "Sbikha", "Bouhajla"],
  Kasserine: ["Kasserine", "Sbeitla", "Feriana", "Thala"],
  "Sidi Bouzid": ["Sidi Bouzid", "Meknassy", "Regueb"],
  Gabes: ["Gabes", "El Hamma", "Mareth", "Metouia"],
  Medenine: ["Medenine", "Djerba Houmt Souk", "Djerba Midoun", "Zarzis", "Ben Gardane"],
  Tataouine: ["Tataouine", "Ghomrassen", "Remada"],
  Gafsa: ["Gafsa", "Metlaoui", "Redeyef", "El Ksar"],
  Tozeur: ["Tozeur", "Nefta", "Degache"],
  Kebili: ["Kebili", "Douz", "Souk Lahad"],
};

export const STORE_INFO = {
  brandName: "protagonist Atelier",
  shortName: "protagonist",
  tagline: "Contemporary Luxury Fashion",
  phoneDisplay: "+216 25 162 071",
  phoneHref: "tel:+21625162071",
  whatsappDigits: "21625162071",
  email: "concierge@boboatelier.tn",
  instagramUrl: "https://www.instagram.com/protagonist.tun/",
  instagramHandle: "@protagonist.tun",
  facebookUrl: "https://www.facebook.com/protagonist.tun/",
  city: "Tunis, Tunisia",
  shippingNote: "Complimentary delivery across Tunisia on orders over 250 DT",
  flatShippingFee: 0,
};

export function optimizeImageUrl(url: string | undefined | null, width = 800): string {
  if (!url || typeof url !== "string") return "/images/editorial-ivory.jpg";
  if (url.includes("unsplash.com")) {
    return url.includes("w=")
      ? url.replace(/w=\d+/, `w=${width}`)
      : `${url}${url.includes("?") ? "&" : "?"}w=${width}&q=85`;
  }
  return url;
}

const RECENT_KEY = "bobo_recently_viewed";

export function pushRecentlyViewed(productId: number): void {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const list: number[] = raw ? JSON.parse(raw) : [];
    const next = [productId, ...list.filter((id) => id !== productId)].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function getRecentlyViewed(): number[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((x) => typeof x === "number") : [];
  } catch {
    return [];
  }
}
