/**
 * Pan-India End-to-End Source-to-Destination Travel Guide & Local Intelligence Engine
 * Combines:
 *  - Dynamic Source-to-Destination multi-modal routing (Air, Rail, Road) via Haversine & Hub directory
 *  - All-Year 12-Month Climate, Crowd, Festival & Packing Calendar
 *  - Historical Chronology, Dynasty Lineage & Wikimedia extracts
 *  - Authentic Local Insider Guide (Street Food, Commute Rates, Permits, Safety & Helpline)
 *  - Curated Documentaries, Travel Cinema & YouTube Video Reference Guides
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __guideDir = path.dirname(fileURLToPath(import.meta.url));

export interface HubInfo {
  city: string;
  state: string;
  airportCode: string;
  airportName: string;
  railStation: string;
  railCode: string;
  lat: number;
  lng: number;
}

export const MAJOR_SOURCE_HUBS: HubInfo[] = [
  { city: "Delhi", state: "Delhi NCR", airportCode: "DEL", airportName: "Indira Gandhi International", railStation: "New Delhi Railway Station", railCode: "NDLS", lat: 28.6139, lng: 77.2090 },
  { city: "Mumbai", state: "Maharashtra", airportCode: "BOM", airportName: "Chhatrapati Shivaji Maharaj Intl", railStation: "Mumbai CSMT / LTT", railCode: "CSMT", lat: 19.0760, lng: 72.8777 },
  { city: "Bengaluru", state: "Karnataka", airportCode: "BLR", airportName: "Kempegowda International", railStation: "KSR Bengaluru City", railCode: "SBC", lat: 12.9716, lng: 77.5946 },
  { city: "Kolkata", state: "West Bengal", airportCode: "CCU", airportName: "Netaji Subhas Chandra Bose Intl", railStation: "Howrah / Sealdah", railCode: "HWH", lat: 22.5726, lng: 88.3639 },
  { city: "Chennai", state: "Tamil Nadu", airportCode: "MAA", airportName: "Chennai International", railStation: "MGR Chennai Central", railCode: "MAS", lat: 13.0827, lng: 80.2707 },
  { city: "Hyderabad", state: "Telangana", airportCode: "HYD", airportName: "Rajiv Gandhi International", railStation: "Secunderabad Junction", railCode: "SC", lat: 17.3850, lng: 78.4867 },
  { city: "Pune", state: "Maharashtra", airportCode: "PNQ", airportName: "Pune International", railStation: "Pune Junction", railCode: "PUNE", lat: 18.5204, lng: 73.8567 },
  { city: "Ahmedabad", state: "Gujarat", airportCode: "AMD", airportName: "Sardar Vallabhbhai Patel Intl", railStation: "Ahmedabad Kalupur", railCode: "ADI", lat: 23.0225, lng: 72.5714 },
  { city: "Jaipur", state: "Rajasthan", airportCode: "JAI", airportName: "Jaipur International", railStation: "Jaipur Junction", railCode: "JP", lat: 26.9124, lng: 75.7873 },
  { city: "Chandigarh", state: "Chandigarh", airportCode: "IXC", airportName: "Shaheed Bhagat Singh Intl", railStation: "Chandigarh Junction", railCode: "CDG", lat: 30.7333, lng: 76.7794 },
  { city: "Kochi", state: "Kerala", airportCode: "COK", airportName: "Cochin International", railStation: "Ernakulam Junction", railCode: "ERS", lat: 9.9312, lng: 76.2673 },
  { city: "Lucknow", state: "Uttar Pradesh", airportCode: "LKO", airportName: "Chaudhary Charan Singh Intl", railStation: "Lucknow Charbagh", railCode: "LKO", lat: 26.8467, lng: 80.9462 },
  { city: "Guwahati", state: "Assam", airportCode: "GAU", airportName: "Lokpriya Gopinath Bordoloi Intl", railStation: "Guwahati Junction", railCode: "GHY", lat: 26.1445, lng: 91.7362 },
];

interface RegionalGuideSeed {
  regionKey: string;
  states: string[];
  nearestAirport: string;
  airportCode: string;
  airportTransferNote: string;
  nearestRailhead: string;
  railCode: string;
  flagshipTrains: string[];
  highwayCorridor: string;
  history: {
    era: string;
    dynasties: string[];
    unescoStatus: string;
    architecturalStyle: string;
    story: string;
    timeline: { period: string; milestone: string }[];
  };
  climate: {
    bestWindow: string;
    summerTemp: string;
    monsoonNote: string;
    winterTemp: string;
    festivals: { month: string; name: string; significance: string }[];
    packingChecklist: string[];
  };
  localGuide: {
    mustTryFoods: { dish: string; whereToTry: string; type: string }[];
    localTransitRates: string;
    permitsAndTickets: string;
    scamPreventionAndEtiquette: string[];
    hiddenGems: string[];
    emergencyHelpline: string;
  };
  mediaReferences: {
    documentaries: { title: string; network: string; focus: string; watchSearchUrl: string }[];
    cinemaAndBooks: { title: string; creator: string; note: string }[];
    youtubeQueries: { category: string; title: string; channelHint: string; durationTag: string; url: string }[];
  };
}

const REGIONAL_KNOWLEDGE: RegionalGuideSeed[] = [
  {
    regionKey: "Rajasthan",
    states: ["Rajasthan"],
    nearestAirport: "Jaipur Intl (JAI) / Udaipur Maharana Pratap (UDR) / Jodhpur (JDH)",
    airportCode: "JAI/UDR",
    airportTransferNote: "Prepaid cabs ₹450–₹900 or Metro / AC electric city shuttle (30–45 mins to heritage core).",
    nearestRailhead: "Jaipur Jn (JP), Jodhpur Jn (JU), Udaipur City (UDZ)",
    railCode: "JP",
    flagshipTrains: ["Vande Bharat Express (Ajmer-Delhi)", "Shatabdi Express", "Chetak Express", "Mandore Express"],
    highwayCorridor: "NH-48 (Delhi–Jaipur–Udaipur) & Amritsar–Jamnagar Expressway",
    history: {
      era: "6th Century CE – 1947 (Rajputana Kingdoms & Princely Confederacies)",
      dynasties: ["Kachwaha Rajputs", "Sisodias of Mewar", "Rathores of Marwar", "Bhati Rajputs of Jaisalmer"],
      unescoStatus: "Hill Forts of Rajasthan (Amber, Chittorgarh, Kumbhalgarh, Jaisalmer, Ranthambore, Gagron) + Jantar Mantar + Walled City of Jaipur",
      architecturalStyle: "Rajput-Mughal Synthesis (Jharokhas, Chhatris, Stepwells/Baoris, Golden Sandstone & Pink Terracotta Lime)",
      story: "For over a millennium, Rajasthan's warrior kingdoms engineered impregnable hilltop fortresses, subterranean stepwells to survive the Thar desert, and astronomical observatories of astonishing precision before flourishing under gilded 18th-century city planning.",
      timeline: [
        { period: "8th–12th Century CE", milestone: "Chittorgarh & Jaisalmer Trikuta Fort built along Silk Road caravan routes" },
        { period: "1459 CE", milestone: "Rao Jodha founded Jodhpur and raised Mehrangarh on Bhakurcheeria cliff" },
        { period: "1559–1592 CE", milestone: "Maharana Udai Singh founded Udaipur; Raja Man Singh built Amber's Sheesh Mahal" },
        { period: "1727 CE", milestone: "Sawai Jai Singh II designed Jaipur, India's first grid-planned modern capital" },
      ],
    },
    climate: {
      bestWindow: "October to March (Crisp 10°C–26°C sunny desert days)",
      summerTemp: "34°C – 45°C (Apr–Jun; mornings only)",
      monsoonNote: "Jul–Sep brings lush greenery around Udaipur lakes and Aravalli hills with fewer crowds.",
      winterTemp: "7°C – 22°C (Cool desert nights; pack a warm jacket Dec–Jan)",
      festivals: [
        { month: "January", name: "Jaipur Literature Festival & Kite Festival", significance: "Diggi Palace literary gatherings & Makar Sankranti rooftop kite skies" },
        { month: "February", name: "Jaisalmer Desert Festival", significance: "Sam Sand Dunes folk dances, camel races & turban competitions" },
        { month: "October–November", name: "Pushkar Camel Fair & Diwali", significance: "Heritage Bazaar illuminations across Pink City & Kartik Purnima ghats" },
      ],
      packingChecklist: ["Breathable cottons + windproof fleece for desert nights", "Wide-brim hat & UV sunglasses", "Comfortable grip shoes for steep fort cobbles", "Modest scarves for temples & dargahs"],
    },
    localGuide: {
      mustTryFoods: [
        { dish: "Dal Baati Churma & Gatte Ki Sabzi", whereToTry: "Chokhi Dhani / Laxmi Misthan Bhandar (Johari Bazaar)", type: "Traditional Thali" },
        { dish: "Pyaaz Kachori & Mirchi Bada", whereToTry: "Rawat Misthan Bhandar (Jaipur) / Janta Sweet Home (Jodhpur)", type: "Morning Street Bite" },
        { dish: "Kulhad Lassi & Ghevar", whereToTry: "Lassiwala (MI Road, Kishanlal Govind Narain)", type: "Iconic Dessert/Drink" },
      ],
      localTransitRates: "Jaipur Metro ₹15–₹35; Auto rickshaw ₹40–₹150; App cabs ₹12/km; Full-day Innova sightseeing ₹2,200–₹2,800.",
      permitsAndTickets: "Book Amber Fort, Jantar Mantar & Hawa Mahal composite passes via Rajasthan Tourism / ASI portal; Ranthambore safaris require advance forest permit (90 days ahead).",
      scamPreventionAndEtiquette: ["Avoid unverified gemstone commission 'guides' outside Hawa Mahal", "Verify camera & foreign-national fee boards at fort gates", "Bargain politely (start ~40% lower) in Bapu & Johari bazaars"],
      hiddenGems: ["Panna Meena Ka Kund stepwell (sunrise)", "Galtaji Monkey Temple gorge", "Abhaneri Chand Baori (1 hr east of Jaipur)"],
      emergencyHelpline: "Rajasthan Tourist Assistance Force: 1363 / 0141-5110598 | Police: 112",
    },
    mediaReferences: {
      documentaries: [
        { title: "Forts of Rajasthan — Ekaant", network: "EPIC Channel / EPIC ON", focus: "Architectural history of Chittorgarh, Kumbhalgarh & Bhangarh", watchSearchUrl: "https://www.youtube.com/results?search_query=Ekaant+Rajasthan+Forts+EPIC+Channel" },
        { title: "Raja, Rasoi Aur Anya Kahaniyaan: Rajasthan", network: "EPIC Channel", focus: "Royal Mewar & Marwar culinary heritage in desert forts", watchSearchUrl: "https://www.youtube.com/results?search_query=Raja+Rasoi+Rajasthan+documentary" },
        { title: "The Story of India (Mughal & Rajput Eras)", network: "BBC Documentary", focus: "Historic synthesis of Rajput and Mughal architecture", watchSearchUrl: "https://www.youtube.com/results?search_query=BBC+Story+of+India+Rajasthan+documentary" },
      ],
      cinemaAndBooks: [
        { title: "The Best Exotic Marigold Hotel & Jodha Akbar", creator: "Cinema", note: "Filmed on location in Jaipur, Khempur & Amber palaces" },
        { title: "Annals and Antiquities of Rajasthan", creator: "Classic Heritage Text", note: "Historic chronicle of Mewar & Marwar dynasties" },
      ],
      youtubeQueries: [
        { category: "Complete Source-to-Dest Guide", title: "Rajasthan Complete Budget & Route Guide (Latest)", channelHint: "Hindi / English Vlogs", durationTag: "20–35 min", url: "https://www.youtube.com/results?search_query=Rajasthan+complete+travel+guide+itinerary+latest" },
        { category: "4K Walking & Drone Tour", title: "Jaipur, Udaipur & Jaisalmer 4K Cinematic Tour", channelHint: "4K Ultra HD", durationTag: "15–40 min", url: "https://www.youtube.com/results?search_query=Rajasthan+Jaipur+Udaipur+4K+walking+drone+tour" },
        { category: "Street Food Insider", title: "Old Jaipur & Jodhpur Authentic Street Food Trail", channelHint: "Food Guide", durationTag: "12–20 min", url: "https://www.youtube.com/results?search_query=Jaipur+Jodhpur+authentic+street+food+guide" },
      ],
    },
  },
  {
    regionKey: "Himalayan North",
    states: ["Ladakh", "Himachal Pradesh", "Uttarakhand", "Jammu and Kashmir", "Kashmir", "Chandigarh"],
    nearestAirport: "Kushok Bakula Rimpochee Leh (IXL) / Bhuntar Kullu (KUU) / Jolly Grant Dehradun (DED) / Srinagar (SXR)",
    airportCode: "IXL/DED/KUU",
    airportTransferNote: "Mountain prepaid taxis operate on fixed union tariffs (Leh Airport->Town ~₹700; Dehradun->Rishikesh ~₹1,400).",
    nearestRailhead: "Kalka (KLK) + UNESCO Toy Train, Chandigarh (CDG), Haridwar (HW), Yog Nagari Rishikesh (YNRK), Jammu Tawi (JAT)",
    railCode: "CDG/HW",
    flagshipTrains: ["Kalka-Shimla Heritage Toy Train", "Dehradun Vande Bharat / Shatabdi", "Vande Bharat Katra"],
    highwayCorridor: "NH-3 (Chandigarh–Manali–Atal Tunnel–Leh), NH-7 (Rishikesh–Badrinath), NH-44 (Jammu–Srinagar)",
    history: {
      era: "Ancient Silk Road Crossroads, Katyuri/Garhwal Kingdoms & Himalayan Monasteries",
      dynasties: ["Namgyal Dynasty of Ladakh", "Katyuri & Chand Kings of Kumaon", "Kullu & Bushahr Hill States", "Mughal Kashmir Gardens"],
      unescoStatus: "Kalka-Shimla Mountain Railway + Valley of Flowers + Nanda Devi Biosphere",
      architecturalStyle: "Kath-Kuni Stone-and-Deodar Timber Quake-Safe Architecture, Tibetan Gompa Mud-Brick Stupas & Kashmiri Khatamband Cedar Ceilings",
      story: "Carved by trans-Himalayan trade caravans carrying pashmina, salt, and Buddhist manuscripts over 17,000-ft passes, the Indian Himalayas safeguard living thousand-year-old monasteries alongside Vedic river confluences at Rishikesh, Haridwar, and Kedarnath.",
      timeline: [
        { period: "10th–11th Century CE", milestone: "Rinchen Zangpo founded Tabo (996 CE) and Alchi Buddhist fresco monasteries" },
        { period: "17th Century CE", milestone: "Sengge Namgyal raised the 9-storey Leh Palace inspired by Potala" },
        { period: "1903", milestone: "96 km Kalka-Shimla Narrow Gauge Railway pierced 102 mountain tunnels" },
        { period: "2020", milestone: "Atal Tunnel (9.02 km at 10,040 ft) connected Manali to Lahaul & Spiti year-round" },
      ],
    },
    climate: {
      bestWindow: "Mar–Jun (Pleasant valleys & blooms) & Sep–Nov (Crystal clear peaks); Ladakh/Spiti best May–Sep",
      summerTemp: "12°C – 26°C (Snow on high passes, sunny afternoons)",
      monsoonNote: "Jul–Aug brings landslide caution in lower HP/UK valleys, though Spiti & Ladakh stay dry in the rain shadow!",
      winterTemp: "-15°C to 8°C (Heavy snowfall in Manali, Shimla, Auli, Kashmir; peak ski season Jan–Feb)",
      festivals: [
        { month: "June–July", name: "Hemis Tsechu (Ladakh)", significance: "Masked Cham monastic dances at 17th-century Hemis Gompa" },
        { month: "February", name: "International Yoga Week & Auli Winter Games", significance: "Ganga banks meditation & Garhwal alpine skiing" },
        { month: "September–October", name: "Kullu Dussehra & Ladakh Festival", significance: "Centuries-old hill deity processions across Dhalpur ground" },
      ],
      packingChecklist: ["Thermal base layers + windproof down jacket (all seasons at passes)", "Sunscreen SPF 50+ & UV sunglasses (high-altitude glare)", "Diamox / hydration electrolytes (consult doctor for Ladakh/Spiti >3,500m)", "Offline downloaded maps (Jio/BSNL postpaid work best in remote valleys)"],
    },
    localGuide: {
      mustTryFoods: [
        { dish: "Ladakhi Thukpa, Skyu & Butter Tea", whereToTry: "Tibetan Kitchen / Leh Main Bazaar bakeries", type: "Highland Comfort" },
        { dish: "Himachali Dham & Fresh Mountain Trout", whereToTry: "Johnson's Cafe (Manali) / Old Kasol riverfront", type: "Regional Platter" },
        { dish: "Aloo Ke Gutke, Kafuli & Garhwal Thali", whereToTry: "Chotiwala / Ram Jhula Ghat eateries (Rishikesh)", type: "Garhwali Heritage" },
      ],
      localTransitRates: "HRTC/UTC Mountain Volvo ₹900–₹1,800 from Delhi/Chandigarh; Ladakh union cabs follow fixed rate card; Scooters/Royal Enfield ₹1,000–₹1,800/day.",
      permitsAndTickets: "Ladakh Inner Line / Environment Fee for Nubra & Pangong applied online via LAHDC portal or Leh DC office; Rohtang Pass needs daily NGT permit.",
      scamPreventionAndEtiquette: ["Rest 48 hours in Leh before crossing Khardung La to acclimatize properly", "Never carry single-use plastic in Himachal/Uttarakhand eco-zones", "Book Chardham & Hemkund registration strictly on official Uttarakhand portal"],
      hiddenGems: ["Alchi & Lamayuru Moonland (Ladakh)", "Jibhi / Tirthan Valley wooden cottages", "Chopta Chandrashila dawn hike"],
      emergencyHelpline: "Tourist Helpline: 1363 | SDRF / Disaster Emergency: 1070 / 112",
    },
    mediaReferences: {
      documentaries: [
        { title: "Great Indian Railway Journeys: Kalka to Shimla", network: "BBC / Prasar Bharati", focus: "Engineering & heritage story of the Himalayan Toy Train", watchSearchUrl: "https://www.youtube.com/results?search_query=Kalka+Shimla+toy+train+documentary+BBC" },
        { title: "Ladakh — Kingdom in the Clouds", network: "National Geographic / Arte", focus: "Ancient Buddhist monasteries, Changpa nomads & Zanskar winters", watchSearchUrl: "https://www.youtube.com/results?search_query=Ladakh+monasteries+documentary+full" },
        { title: "Holy Ganga: Haridwar to Rishikesh", network: "Discovery / NatGeo India", focus: "Spiritual ecology and Himalayan river culture", watchSearchUrl: "https://www.youtube.com/results?search_query=Rishikesh+Haridwar+Ganga+documentary" },
      ],
      cinemaAndBooks: [
        { title: "Highway, Yeh Jawaani Hai Deewani & Jab We Met", creator: "Cinema", note: "Famous Himachal & Ladakh mountain sequences" },
        { title: "Seven Years in Tibet / Ancient Futures (Helena Norberg-Hodge)", creator: "Literature", note: "Deep cultural portrait of traditional Ladakh" },
      ],
      youtubeQueries: [
        { category: "Complete Source-to-Dest Guide", title: "Delhi to Ladakh / Manali / Spiti Complete End-to-End Guide", channelHint: "Transit + Permits + Budget", durationTag: "25–45 min", url: "https://www.youtube.com/results?search_query=Delhi+to+Ladakh+Manali+complete+travel+guide+permits+budget" },
        { category: "4K Cinematic & Drone", title: "Pangong Lake, Nubra & Spiti Valley 4K HDR", channelHint: "4K Ultra HD", durationTag: "15–30 min", url: "https://www.youtube.com/results?search_query=Ladakh+Spiti+Himalayas+4K+cinematic+drone+video" },
        { category: "Local Culture & Food", title: "Hidden Cafes, Monasteries & Local Dham in Himachal", channelHint: "Local Insider", durationTag: "15–22 min", url: "https://www.youtube.com/results?search_query=Himachal+Ladakh+local+food+monasteries+guide" },
      ],
    },
  },
  {
    regionKey: "Coastal & Backwaters",
    states: ["Goa", "Kerala", "Andaman", "Lakshadweep", "Daman and Diu", "Pondicherry"],
    nearestAirport: "Manohar Intl Mopa / Dabolim Goa (GOX/GOI) • Cochin (COK) • Port Blair Veer Savarkar (IXZ)",
    airportCode: "GOX/COK/IXZ",
    airportTransferNote: "GoaMiles app fixed-fare cabs or Kadamba AC EV airport buses ₹150–₹200; Kochi Metro connects Aluva near airport to Fort Kochi feeder.",
    nearestRailhead: "Madgaon (MAO), Thivim (THVM), Ernakulam (ERS), Alappuzha (ALLP) — ferry-only to Andaman/Lakshadweep",
    railCode: "MAO/ERS",
    flagshipTrains: ["Konkan Kanya & Mandovi Express (Vistadome Coach!)", "Goa-Mumbai Vande Bharat Express", "Kerala Jan Shatabdi"],
    highwayCorridor: "NH-66 Scenic Western Ghats & Konkan Coastal Highway, NH-544 (Kochi–Munnar)",
    history: {
      era: "Ancient Spice Trade Ports, Chera Maritime Kingdoms & Indo-Portuguese / French Heritage",
      dynasties: ["Chera Dynasty & Zamorins of Calicut", "Kadambas of Goa", "Portuguese Estado da India (1510–1961)", "Travancore Kingdom"],
      unescoStatus: "Churches & Convents of Old Goa (16th-century Baroque Basilica of Bom Jesus) + Western Ghats Mountain Rainforests",
      architecturalStyle: "Laterite Courtyard Nalukettu Homes, Indo-Portuguese Oyster-Shell Windows & French Mustard Boulevards",
      story: "For two millennia, monsoon winds carried Roman, Arab, Chinese, and European spice merchants to Kochi's Muziris ports and Goa's Mandovi river — forging India's most cosmopolitan coastal cultures, from towering Chinese fishing nets to terracotta basilicas and volcanic Andaman islands.",
      timeline: [
        { period: "1st Century CE", milestone: "Roman & Arab fleets traded black pepper and cardamom at Muziris (Kerala coast)" },
        { period: "1510–1605 CE", milestone: "Old Goa became 'Rome of the East' with Basilica of Bom Jesus & Se Cathedral" },
        { period: "1896–1906 CE", milestone: "Cellular Jail built in Port Blair — now a sacred National Memorial of India's Freedom Struggle" },
        { period: "1998", milestone: "Konkan Railway spanned 760 km of tunnels and bridges along lush coastal cliffs" },
      ],
    },
    climate: {
      bestWindow: "October to March (Breezy 23°C–31°C; calm seas for ferries & scuba)",
      summerTemp: "30°C – 36°C (Munnar tea hills stay cool at 16°C–24°C year-round!)",
      monsoonNote: "Jun–Sep turns Kerala, Goa & Western Ghats into emerald mist & Ayurvedic wellness paradise (avoid rough deep-sea scuba).",
      winterTemp: "20°C – 30°C (Peak beach & carnival weather)",
      festivals: [
        { month: "August–September", name: "Onam & Nehru Trophy Snake Boat Race", significance: "Punnamada Lake 100-oar Chundan Vallam races & grand Sadhya feasts" },
        { month: "December", name: "Cochin-Muziris Biennale & Serendipity Arts Goa", significance: "Asia's largest contemporary art & music festivals in heritage warehouses" },
        { month: "February", name: "Goa Carnival & Shigmo", significance: "Colourful street parades led by King Momo & folk performances" },
      ],
      packingChecklist: ["Quick-dry linen clothing & reef-safe sunscreen", "Light rain shell & waterproof phone pouch (monsoon months)", "Grip sandals for slippery laterite cliffs & waterfalls", "Photo ID mandatory for Andaman ferry & Lakshadweep entry permits"],
    },
    localGuide: {
      mustTryFoods: [
        { dish: "Goan Fish Thali, Xacuti & Bebinca", whereToTry: "Ritz Classic (Panjim) / Vinayak Family Restaurant (Assagao)", type: "Coastal Classics" },
        { dish: "Appam with Stew, Karimeen Pollichathu & Banana Leaf Sadhya", whereToTry: "Kashi Art Cafe / Paragon Restaurant (Kerala)", type: "Malabar Cuisine" },
        { dish: "Fresh Grilled Catch & Coconut Water", whereToTry: "Havelock Govind Nagar beach cafes / Varkala North Cliff", type: "Island Dining" },
      ],
      localTransitRates: "Kerala KSRTC & Water Metro ₹20–₹60; Goa scooter rental ₹350–₹500/day (carry valid DL); Makruzz/Nautika Andaman catamaran ₹1,400–₹2,200/leg.",
      permitsAndTickets: "Lakshadweep requires online e-Permit (Willingdon Island / SPORTS); Foreign nationals check Restricted Area guidelines in Andaman; always wear helmets & carry physical Driving License on rented two-wheelers.",
      scamPreventionAndEtiquette: ["Use official GoaMiles app or metered taxis at stations; avoid touts near Baga/Calangute", "Book Port Blair–Havelock ferries directly on Makruzz / Green Ocean official portals", "Respect quiet zones around heritage convents and local village backwaters"],
      hiddenGems: ["Fontainhas Latin Quarter heritage walk (Panjim)", "Munroe Island canoe sunrise (Kerala)", "Ross & Smith twin sandbar island (North Andaman)"],
      emergencyHelpline: "Coastal Tourist Police / Lifeguard Drishti: 1363 / 112",
    },
    mediaReferences: {
      documentaries: [
        { title: "MegaStructures: The Konkan Railway", network: "National Geographic", focus: "Engineering marvel linking Mumbai to Goa & Mangalore through Western Ghats", watchSearchUrl: "https://www.youtube.com/results?search_query=Konkan+Railway+National+Geographic+documentary" },
        { title: "Kerala: God's Own Country & Backwater Life", network: "BBC / Arte Documentary", focus: "Coir weavers, houseboats, Ayurveda & snake boat festivals", watchSearchUrl: "https://www.youtube.com/results?search_query=Kerala+backwaters+documentary+BBC" },
        { title: "Kalapani & Cellular Jail Heritage Story", network: "Prasar Bharati / Sansad TV", focus: "History of India's freedom fighters in Port Blair", watchSearchUrl: "https://www.youtube.com/results?search_query=Cellular+Jail+Andaman+history+documentary" },
      ],
      cinemaAndBooks: [
        { title: "The God of Small Things", creator: "Arundhati Roy", note: "Booker-winning portrait of Kottayam & Kerala backwaters" },
        { title: "Dil Chahta Hai & Kumbalangi Nights", creator: "Cinema", note: "Chapora Fort Goa & Kochi backwater island life" },
      ],
      youtubeQueries: [
        { category: "Complete Source-to-Dest Guide", title: "Andaman / Kerala / Goa Complete Trip & Ferry Guide", channelHint: "Transit + Budget", durationTag: "20–35 min", url: "https://www.youtube.com/results?search_query=Kerala+Goa+Andaman+complete+travel+guide+budget" },
        { category: "Vistadome Train Journey", title: "Mumbai to Goa Vistadome Konkan Scenic Journey 4K", channelHint: "Rail Documentary", durationTag: "15–25 min", url: "https://www.youtube.com/results?search_query=Mumbai+to+Goa+Vistadome+train+journey+4K" },
        { category: "Local Street Food", title: "Authentic Kerala Thali & Goan Seafood Insider Trail", channelHint: "Culinary Guide", durationTag: "12–18 min", url: "https://www.youtube.com/results?search_query=Kerala+Goa+authentic+local+food+tour" },
      ],
    },
  },
  {
    regionKey: "Ganga Plains & Sacred Heritage",
    states: ["Uttar Pradesh", "Punjab", "West Bengal", "Odisha", "Madhya Pradesh", "Bihar"],
    nearestAirport: "Lal Bahadur Shastri Varanasi (VNS) • Agra (AGR) • Amritsar (ATQ) • Bhubaneswar (BBI) • Khajuraho (HJR)",
    airportCode: "VNS/ATQ/BBI",
    airportTransferNote: "Varanasi airport buses & cabs take 45 mins to Dashashwamedh / Assi Ghat; Amritsar BRTS buses offer direct access to Golden Temple.",
    nearestRailhead: "Varanasi Jn (BSB), Agra Cantt (AGC), Amritsar (ASR), Puri (PURI), Howrah (HWH)",
    railCode: "BSB/AGC",
    flagshipTrains: ["Vande Bharat Express (New Delhi–Varanasi 8 hrs)", "Gatimaan Express (Delhi–Agra 100 mins!)", "Swarna Shatabdi (Delhi–Amritsar)"],
    highwayCorridor: "Yamuna & Purvanchal Expressways (Delhi–Agra–Lucknow–Varanasi), Grand Trunk Road (NH-19 / NH-44)",
    history: {
      era: "Vedic Civilization (3,000+ Years) through Mauryan, Mughal, Sikh & Maratha Eras",
      dynasties: ["Mauryas & Guptas", "Mughal Empire", "Eastern Ganga Dynasty (Konark/Puri)", "Sikh Misl & Maharaja Ranjit Singh", "Chandela Kings (Khajuraho)"],
      unescoStatus: "Taj Mahal & Agra Fort + Sarnath/Bodhgaya + Khajuraho Temples + Konark Sun Temple + Bhimbetka Rock Shelters",
      architecturalStyle: "Pietra Dura White Makrana Marble Inlay, Kalinga Nagara Temple Sikhara Towers & 84 Stone River Ghats",
      story: "From Varanasi — among the world's oldest continuously inhabited cities — to the astronomical stone chariot of Konark, the erotic-philosophical sculptures of Khajuraho, Amritsar's gilded Harmandir Sahib, and Agra's marble Taj Mahal, the Indo-Gangetic and Central plains preserve the living pulse of Indian civilization.",
      timeline: [
        { period: "c. 6th Century BCE", milestone: "Gautama Buddha delivered his first sermon at Sarnath, 10 km from Kashi" },
        { period: "950–1250 CE", milestone: "Chandelas sculpted Khajuraho; Eastern Gangas built Konark's 12-wheel Sun Temple" },
        { period: "1577–1604 CE", milestone: "Guru Ram Das & Guru Arjan Dev founded Amritsar & Harmandir Sahib (Golden Temple)" },
        { period: "1632–1648 CE", milestone: "Ustad Ahmad Lahori & 20,000 artisans crafted the Taj Mahal on the Yamuna bank" },
      ],
    },
    climate: {
      bestWindow: "October to March (Cool morning ghats, crisp sunsets 10°C–25°C)",
      summerTemp: "35°C – 44°C (Visit monuments at 5:30 AM opening gates)",
      monsoonNote: "Jul–Sep swells the Ganga and Narmada rivers dramatically; boat rides at Varanasi may pause briefly during peak flood alerts.",
      winterTemp: "6°C – 20°C (Morning river mist adds ethereal mood; carry warm shawl)",
      festivals: [
        { month: "November", name: "Dev Deepawali (Varanasi) & Guru Nanak Gurpurab", significance: "Over 1 million earthen diyas illuminating 84 ghats under full moon" },
        { month: "February–March", name: "Taj Mahotsav, Khajuraho Dance Festival & Mathura Holi", significance: "Classical Odissi/Kathak recitals in floodlit temple courtyards" },
        { month: "June–July", name: "Puri Rath Yatra", significance: "World's oldest monumental wooden chariot festival along Bada Danda" },
      ],
      packingChecklist: ["Easy slip-on footwear for ghats, gurudwaras & temple courtyards", "Headscarf / dupatta (mandatory inside Golden Temple)", "N95/cloth mask for dusty heritage bazaars & early morning mist jacket", "Official ASI online QR tickets saved offline (Taj Mahal Fridays closed!)"],
    },
    localGuide: {
      mustTryFoods: [
        { dish: "Banarasi Kachori Sabzi, Tamatar Chaat & Malaiyyo (Winter)", whereToTry: "Kashi Chat Bhandar & Thatheri Bazaar", type: "Heritage Street Food" },
        { dish: "Amritsari Kulcha, Langar Prasad & Makki Di Roti", whereToTry: "Kesar Da Dhaba (since 1916) / Brother's Dhaba", type: "Punjabi Soul Food" },
        { dish: "Agra Petha, Bedai Jalebi & Lucknow Tunday Galouti", whereToTry: "Panchi Petha (official outlet) / Aminabad Chowk", type: "Mughlai & Mithai" },
      ],
      localTransitRates: "E-rickshaws in old Varanasi lanes ₹20–₹50; Agra Metro ₹10–₹30; Shared boat sunrise ride at Assi/Dashashwamedh ₹200–₹400 (private boat ₹1,200–₹1,800).",
      permitsAndTickets: "CRITICAL: Taj Mahal is CLOSED on Fridays! Book ASI tickets exclusively at asi.payumoney.com to skip queues & save ₹50/person. Golden Temple entry & Langar are 100% free 24/7.",
      scamPreventionAndEtiquette: ["Avoid unsolicited 'VIP darshan' middlemen at Varanasi or Puri; follow official temple queues", "Buy Panchi Petha or Banarasi silk only from government/GI-tagged emporiums", "Drone photography is strictly banned within 500m of Taj Mahal & temples"],
      hiddenGems: ["Sarnath Dhamek Stupa & museum", "Mehtab Bagh Taj sunset garden across the Yamuna", "Raghurajpur Pattachitra Artisan Village near Puri"],
      emergencyHelpline: "National Tourist Helpline: 1363 | UP Tourism Police: 112",
    },
    mediaReferences: {
      documentaries: [
        { title: "Dharohar Bharat Ki: Kashi, Konark & Taj Mahal", network: "Doordarshan / Prasar Bharati Archives", focus: "Official Ministry of Culture architectural deep-dives", watchSearchUrl: "https://www.youtube.com/results?search_query=Dharohar+Bharat+Ki+Varanasi+Konark+Doordarshan" },
        { title: "Inside the Golden Temple Kitchen (World's Largest Langar)", network: "National Geographic", focus: "24/7 community kitchen feeding 100,000 pilgrims daily in Amritsar", watchSearchUrl: "https://www.youtube.com/results?search_query=Golden+Temple+Amritsar+Mega+Kitchen+National+Geographic" },
        { title: "The Builders of the Taj Mahal & Khajuraho", network: "BBC / History Channel", focus: "Mughal symmetry, marble acoustics & Chandela stone carving", watchSearchUrl: "https://www.youtube.com/results?search_query=Taj+Mahal+Khajuraho+history+documentary" },
      ],
      cinemaAndBooks: [
        { title: "Masaan, Kashi & Ganga", creator: "Cinema", note: "Poetic visual realism of Varanasi ghats & river life" },
        { title: "Banaras: City of Light", creator: "Diana L. Eck", note: "Acclaimed scholarly guide to Kashi's sacred geography" },
      ],
      youtubeQueries: [
        { category: "Complete Source-to-Dest Guide", title: "Varanasi / Agra / Amritsar Complete Train & Ghat Guide", channelHint: "End-to-End Vlog", durationTag: "20–35 min", url: "https://www.youtube.com/results?search_query=Varanasi+Amritsar+Taj+Mahal+complete+travel+guide+train+budget" },
        { category: "4K Ghat & Temple Walk", title: "Sunrise Boat Ride & Ganga Aarti 4K Ambient Tour", channelHint: "4K Ultra HD", durationTag: "20–45 min", url: "https://www.youtube.com/results?search_query=Varanasi+Ganga+Aarti+morning+ghat+4K+walking+tour" },
        { category: "Food Pilgrimage", title: "Old Varanasi, Agra & Amritsar Authentic Food Crawl", channelHint: "Street Food", durationTag: "15–25 min", url: "https://www.youtube.com/results?search_query=Varanasi+Amritsar+authentic+street+food+guide" },
      ],
    },
  },
  {
    regionKey: "Deccan, South Heritage & Western Hills",
    states: ["Karnataka", "Maharashtra", "Tamil Nadu", "Telangana", "Andhra Pradesh", "Gujarat"],
    nearestAirport: "Bengaluru (BLR) • Mumbai (BOM) • Chennai (MAA) • Madurai (IXM) • Hyderabad (HYD) • Ahmedabad (AMD)",
    airportCode: "BLR/MAA/HYD",
    airportTransferNote: "Vayu Vajra Volvo buses from BLR airport (₹250–₹350); Chennai Metro connects airport directly to Chennai Central; Hyderabad Pushpak Express.",
    nearestRailhead: "Hospet Jn for Hampi (HPT), Mysuru (MYS), Madurai (MDU), Aurangabad (AWB), Bhuj (BHUJ)",
    railCode: "HPT/MYS/MDU",
    flagshipTrains: ["Shatabdi Express (Chennai–Bengaluru–Mysuru)", "Tejas Express (Chennai–Madurai)", "Deccan Queen (Mumbai–Pune)", "Vande Bharat (Mumbai–Shirdi/Ahmedabad)"],
    highwayCorridor: "Mumbai–Pune Expressway, NH-44 (Hyderabad–Bengaluru–Madurai), ECR (Chennai–Mahabalipuram–Pondicherry)",
    history: {
      era: "Satavahana Rock-Cut Caves (2nd BCE) to Pallava, Chola, Vijayanagara & Maratha Empires",
      dynasties: ["Vakatakas & Chalukyas (Ajanta/Badami)", "Pallavas & Cholas", "Vijayanagara Empire (Hampi)", "Wodeyars of Mysore", "Chhatrapati Shivaji Maharaj (Maratha Swaraj)"],
      unescoStatus: "Hampi Monuments + Ajanta & Ellora Caves + Mahabalipuram Shore Temples + Great Living Chola Temples + Western Ghats + Rann/Dholavira",
      architecturalStyle: "Monolithic Basalt Cave Sculpture, Dravidian Gopurams & Musical Pillars, Indo-Saracenic Mysore Palaces",
      story: "Peninsular and Western India hold humanity's loftiest stone achievements: 2nd-century BCE Buddhist frescoes carved inside volcanic basalt cliffs at Ajanta, Vijayanagara's boulder-strewn capital at Hampi, Pallava granite reliefs beside the Bay of Bengal, and Gujarat's luminous white salt desert of Kutch.",
      timeline: [
        { period: "2nd Century BCE – 6th Century CE", milestone: "30 Ajanta Buddhist caves sculpted and painted along Waghora horseshoe gorge" },
        { period: "7th–8th Century CE", milestone: "Pallavas carved Pancha Rathas & Shore Temple overlooking Mahabalipuram bay" },
        { period: "1336–1565 CE", milestone: "Vijayanagara Empire made Hampi the world's second-largest medieval metropolis" },
        { period: "1912 CE", milestone: "Mysore Palace reconstructed by Henry Irwin & Wodeyar artisans in Indo-Saracenic glory" },
      ],
    },
    climate: {
      bestWindow: "October to March (Pleasant 18°C–29°C; Rann of Kutch festival peaks Nov–Feb)",
      summerTemp: "30°C – 38°C (Cool escapes: Ooty, Kodaikanal, Coorg, Mahabaleshwar stay at 15°C–25°C)",
      monsoonNote: "Jun–Sep makes Lonavala, Mahabaleshwar, Jog Falls & Coorg mist-covered waterfall spectacles!",
      winterTemp: "14°C – 26°C (Ideal for heritage boulder climbing in Hampi & cave hikes)",
      festivals: [
        { month: "October", name: "Mysore Dasara", significance: "100,000 bulbs lighting Mysore Palace & Royal Jumbo Savari procession" },
        { month: "November–February", name: "Rann Utsav (Kutch) & Hampi Utsav", significance: "Full-moon folk music across Great White Salt Desert & Vijayanagara heritage week" },
        { month: "April", name: "Chithirai Festival (Madurai)", significance: "Historic cosmic wedding procession around towering Meenakshi Temple gopurams" },
      ],
      packingChecklist: ["Sturdy walking shoes for Hampi ruins & Ajanta steps", "Light cotton clothes + rain jacket if visiting Sahyadris/Coorg Jun–Sep", "Portable powerbank & torch inside unlit rock-cut caves", "Modest attire (shoulders/knees covered) for South Indian temple sanctums"],
    },
    localGuide: {
      mustTryFoods: [
        { dish: "Filter Kaapi, Ghee Roast Dosa & Madurai Jigarthanda", whereToTry: "MTR / Vidyarthi Bhavan (Bengaluru) & Murugan Idli Shop (Madurai)", type: "South Indian Classics" },
        { dish: "Hyderabadi Dum Biryani & Irani Chai", whereToTry: "Paradise / Shadab / Nimrah Cafe near Charminar", type: "Deccan Nizami" },
        { dish: "Vada Pav, Misal Pav & Kodava Pandi Curry", whereToTry: "Mumbai street stalls / Coorg homestay kitchens", type: "Regional Specialties" },
      ],
      localTransitRates: "Moped/bicycle in Hampi ₹250–₹450/day; Namma Metro & Mumbai Local ₹10–₹60; Ooty Nilgiri Mountain Toy Train needs IRCTC reservation 30+ days out.",
      permitsAndTickets: "Great Rann of Kutch entry requires permit at Bhirandiyara checkpost (online at rannpermit.gujarat.gov.in); Ellora Kailasa & Ajanta closed alternate Mondays & Tuesdays — verify ASI day closures!",
      scamPreventionAndEtiquette: ["Ajanta closed Monday; Ellora closed Tuesday — plan Aurangabad circuit in reverse order!", "Use Coracle official ticket booths at Hampi Tungabhadra river crossing", "Remove shoes strictly before entering Dravidian temple inner courtyards"],
      hiddenGems: ["Anegundi ancient riverside village across Hampi", "Badami & Pattadakal Chalukya sandstone caves", "Dhanushkodi ghost town road between two oceans"],
      emergencyHelpline: "Tourist Helpline: 1363 | Emergency: 112",
    },
    mediaReferences: {
      documentaries: [
        { title: "Hampi — City of Stone & Chariots", network: "UNESCO / Doordarshan Heritage", focus: "Vijayanagara hydraulic engineering, bazaar streets & Vittala musical pillars", watchSearchUrl: "https://www.youtube.com/results?search_query=Hampi+Vijayanagara+history+documentary+UNESCO" },
        { title: "Ajanta & Ellora: Mountains Carved by Hand", network: "Discovery / NatGeo", focus: "Top-down monolithic carving of Kailasa Temple from a single cliff", watchSearchUrl: "https://www.youtube.com/results?search_query=Ellora+Kailasa+Temple+Ajanta+documentary" },
        { title: "The Story of South India — Cholas & Pallavas", network: "BBC / History", focus: "Maritime bronze craft, shore temples & grand Madurai gopurams", watchSearchUrl: "https://www.youtube.com/results?search_query=Chola+Pallava+Mahabalipuram+Madurai+documentary" },
      ],
      cinemaAndBooks: [
        { title: "Ponniyin Selvan & Malgudi Days", creator: "Kalki / R.K. Narayan", note: "Chola heritage epics and timeless South Indian town charm" },
        { title: "Lords of the Deccan", creator: "Anirudh Kanisetti", note: "Vivid modern history of Chalukyas, Rashtrakutas & medieval Deccan" },
      ],
      youtubeQueries: [
        { category: "Complete Source-to-Dest Guide", title: "Hampi / Coorg / Ajanta / Madurai Complete Guide & Route", channelHint: "Train + Stay + Budget", durationTag: "20–35 min", url: "https://www.youtube.com/results?search_query=Hampi+Coorg+Ajanta+Ellora+complete+travel+guide+budget" },
        { category: "4K Architecture Tour", title: "Kailasa Temple, Hampi & Meenakshi Amman 4K Walkthrough", channelHint: "4K Ultra HD", durationTag: "15–30 min", url: "https://www.youtube.com/results?search_query=Hampi+Ellora+Meenakshi+Temple+4K+walking+tour" },
        { category: "Food & Local Culture", title: "Hyderabad Biryani, Bengaluru Dosa & Madurai Jigarthanda Trail", channelHint: "Culinary Guide", durationTag: "14–22 min", url: "https://www.youtube.com/results?search_query=Hyderabad+Bengaluru+Madurai+authentic+food+tour" },
      ],
    },
  },
  {
    regionKey: "North-East India & Eastern Hills",
    states: ["Meghalaya", "Sikkim", "Arunachal Pradesh", "Assam", "Darjeeling"],
    nearestAirport: "Guwahati (GAU) • Bagdogra (IXB) • Shillong Umroi (SHL) • Pakyong (PYG)",
    airportCode: "GAU/IXB",
    airportTransferNote: "Shared Sumo cabs from Bagdogra to Gangtok/Darjeeling ₹350–₹500 (or private cab ₹3,200); Guwahati to Shillong takes 3 hrs via NH-6.",
    nearestRailhead: "New Jalpaiguri (NJP) for Sikkim/Darjeeling, Guwahati (GHY) for Meghalaya/Kaziranga/Arunachal",
    railCode: "NJP/GHY",
    flagshipTrains: ["New Jalpaiguri–Howrah Vande Bharat", "Darjeeling Himalayan Railway Toy Train", "Saraighat Express"],
    highwayCorridor: "NH-6 (Guwahati–Shillong–Cherrapunji), NH-10 (Siliguri–Teesta River–Gangtok), NH-13 (Trans-Arunachal Highway)",
    history: {
      era: "Ahom Kingdom (600 Years), Namgyal Monarchy of Sikkim & Living Matrilineal Hill Tribes",
      dynasties: ["Ahom Dynasty of Assam (1228–1826)", "Chogyal Namgyal Kings of Sikkim", "Khasi, Jaintia & Monpa Indigenous polities"],
      unescoStatus: "Kaziranga National Park (One-horned Rhino) + Darjeeling Himalayan Railway + Khangchendzonga National Park + Meghalaya Living Root Bridges (Tentative)",
      architecturalStyle: "Hand-woven Ficus Elastica Living Root Bridges (spanning centuries), Bamboo Assam-Type Stilt Houses on Majuli Island & Tibetan Thangka Monasteries",
      story: "Where clouds touch emerald plateaus, the Khasi and Jaintia communities weave living tree roots over centuries into monsoon-proof bridges, Majuli stands as the world's largest inhabited river island of Neo-Vaishnavite Satra monasteries, and Tawang houses India's largest monastery perched at 10,000 ft.",
      timeline: [
        { period: "1228 CE", milestone: "Sukaphaa established the Ahom Kingdom in Assam, enduring undefeated for 600 years" },
        { period: "1680–1681 CE", milestone: "Merak Lama built Tawang Monastery, overlooking the Himalayan frontier" },
        { period: "1881", milestone: "Darjeeling Himalayan 'Toy Train' climbed 7,400 ft through Batasia Loop" },
        { period: "1985", milestone: "Kaziranga inscribed as UNESCO World Heritage Site for protecting 2/3rds of world's Indian Rhinos" },
      ],
    },
    climate: {
      bestWindow: "October to May (Clear Kangchenjunga views, crystal Dawki river & comfortable treks)",
      summerTemp: "15°C – 26°C (Pleasant mountain summers)",
      monsoonNote: "Jun–Sep brings world-record rainfall in Cherrapunji & Mawlynnong — breathtaking waterfalls, though Dawki river becomes muddy until mid-Oct.",
      winterTemp: "0°C – 14°C (Snow at Tawang, Nathula Pass & North Sikkim; warm layers essential)",
      festivals: [
        { month: "September", name: "Ziro Festival of Music (Arunachal)", significance: "India's premier eco-friendly indie music festival in Apatani rice valley" },
        { month: "April", name: "Rongali Bihu (Assam) & Shad Suk Mynsiem", significance: "Vibrant folk dance, buffalo-horn pepa music & harvest celebrations" },
        { month: "November", name: "Shillong Cherry Blossom Festival", significance: "Pink Himalayan cherry avenues blooming across Ward's Lake & hills" },
      ],
      packingChecklist: ["Waterproof rain poncho & quick-dry trekking shoes (Year-round North-East essential!)", "Passport-size photos + Govt ID photocopies for ILP/Protected Area Permits", "Powerbank & offline Google Maps for winding mountain gorges", "Heavy thermals if heading to Tawang / Lachung / Gurudongmar Lake"],
    },
    localGuide: {
      mustTryFoods: [
        { dish: "Jadoh, Dohneiiong & Fresh Bamboo Shoot Curry", whereToTry: "Trattoria / City Hut Family Dhaba (Police Bazar, Shillong)", type: "Khasi Heritage" },
        { dish: "Assamese Thali, Masor Tenga & Pitha", whereToTry: "Khorikaa / Paradise Restaurant (Guwahati)", type: "Brahmaputra Cuisine" },
        { dish: "Phagshapa, Thukpa & First-Flush Darjeeling Tea", whereToTry: "Taste of Tibet (MG Marg, Gangtok) / Glenary's (Darjeeling)", type: "Eastern Himalayan" },
      ],
      localTransitRates: "Shared Sumos NJP->Gangtok ₹350–₹450; Guwahati->Shillong MTDC/Shared cab ₹400–₹600; Protected Sikkim Zone (Nathula/Lachung) requires licensed local cab package.",
      permitsAndTickets: "IMPORTANT PERMITS: Arunachal Pradesh (Tawang/Ziro) mandates Inner Line Permit (eilp.arunachal.gov.in). North Sikkim & Nathula require Sikkim Police permit via registered tour operator 48h prior. Foreign nationals need PAP/RAP where applicable.",
      scamPreventionAndEtiquette: ["Keep Sunday in mind across Shillong/Mizoram — most markets stay closed cleanly for church day", "Book Kaziranga jeep safaris strictly through Assam Forest Dept authorized range counters", "Never pluck orchids or disturb sacred groves like Mawphlang"],
      hiddenGems: ["Mawphlang Sacred Grove guided walk", "Double Decker Living Root Bridge & Rainbow Falls (Nongriat 3,500 steps)", "Nuranang (Jang) Waterfall en route to Tawang"],
      emergencyHelpline: "North-East Tourist Helpline: 1363 | Police Emergency: 112",
    },
    mediaReferences: {
      documentaries: [
        { title: "Wildest India: Kaziranga & The Brahmaputra", network: "Discovery / NatGeo", focus: "One-horned rhinos, seasonal river floods & Majuli island ecology", watchSearchUrl: "https://www.youtube.com/results?search_query=Kaziranga+Brahmaputra+documentary+NatGeo" },
        { title: "Living Root Bridges of Meghalaya", network: "BBC Earth / Human Planet", focus: "How Khasi villagers train rubber fig roots over decades", watchSearchUrl: "https://www.youtube.com/results?search_query=Meghalaya+Living+Root+Bridges+BBC+documentary" },
        { title: "Darjeeling Himalayan Railway — Story of Two Gauges", network: "BBC / Prasar Bharati", focus: "Steam locomotives climbing Batasia Loop to the misty hills", watchSearchUrl: "https://www.youtube.com/results?search_query=Darjeeling+Himalayan+Railway+BBC+documentary" },
      ],
      cinemaAndBooks: [
        { title: "Barfi! & Rock On!!", creator: "Cinema", note: "Toy Train Darjeeling & Shillong hills indie music culture" },
        { title: "Land of the Dawn-Lit Mountains", creator: "Antonia Bolingbroke-Kent", note: "Acclaimed travelogue traversing Arunachal Pradesh" },
      ],
      youtubeQueries: [
        { category: "Complete Source-to-Dest Guide", title: "Meghalaya / Sikkim / Tawang Complete ILP & Route Guide", channelHint: "Transit + Permits", durationTag: "25–45 min", url: "https://www.youtube.com/results?search_query=Meghalaya+Sikkim+Tawang+complete+travel+guide+permits+budget" },
        { category: "4K Cloud Forest Tour", title: "Cherrapunji, Dawki River & Ziro Valley 4K", channelHint: "4K Ultra HD", durationTag: "15–30 min", url: "https://www.youtube.com/results?search_query=Meghalaya+Sikkim+Arunachal+4K+travel+video" },
        { category: "Tribal Food & Culture", title: "Shillong, Majuli Satras & Gangtok MG Marg Food Guide", channelHint: "Local Culture", durationTag: "15–22 min", url: "https://www.youtube.com/results?search_query=Shillong+Gangtok+Assam+local+food+guide" },
      ],
    },
  },
];

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function loadPlacesCatalog(): any[] {
  try {
    const candidates = [
      path.resolve(__guideDir, "..", "data", "places_catalog.json"),
      path.resolve(process.cwd(), "src", "data", "places_catalog.json"),
      path.resolve(process.cwd(), "server", "src", "data", "places_catalog.json"),
    ];
    for (const p of candidates) {
      if (fs.existsSync(p)) {
        return JSON.parse(fs.readFileSync(p, "utf-8"));
      }
    }
  } catch {
    // ignore
  }
  return [];
}

function loadWeatherCsv(): Record<string, any> {
  const result: Record<string, any> = {};
  try {
    const candidates = [
      path.resolve(__guideDir, "..", "..", "..", "ml-service", "data", "weather_patterns.csv"),
      path.resolve(process.cwd(), "..", "ml-service", "data", "weather_patterns.csv"),
      path.resolve(process.cwd(), "ml-service", "data", "weather_patterns.csv"),
    ];
    const wp = candidates.find((p) => fs.existsSync(p));
    if (!wp) return result;
    const lines = fs.readFileSync(wp, "utf-8").split(/\r?\n/).filter(Boolean);
    const headers = lines[0].split(",");
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",");
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => {
        row[h.trim()] = (cols[idx] || "").trim();
      });
      if (row.region) {
        result[row.region.toLowerCase()] = row;
      }
    }
  } catch {
    // ignore
  }
  return result;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

function buildAllYearCalendar(regionState: string, bestWindowText: string, festivals: { month: string; name: string; significance: string }[]) {
  const lowerState = regionState.toLowerCase();
  const isHighHimalaya = lowerState.includes("ladakh") || lowerState.includes("spiti") || lowerState.includes("sikkim") || lowerState.includes("arunachal");
  const isNorthHills = lowerState.includes("himachal") || lowerState.includes("uttarakhand") || lowerState.includes("kashmir");
  const isIslandOrBeach = lowerState.includes("goa") || lowerState.includes("kerala") || lowerState.includes("andaman") || lowerState.includes("lakshadweep");

  return MONTHS.map((m, idx) => {
    const mNum = idx + 1;
    let status: "Peak Season" | "Pleasant Shoulder" | "Monsoon / Off-Peak" | "Extreme Winter" = "Pleasant Shoulder";
    let tempRange = "18°C – 28°C";
    let priceIndex = "1.0x Standard";
    let crowd = "Moderate";
    let note = "Great time for balanced sightseeing and photography.";

    if (isHighHimalaya) {
      if (mNum >= 5 && mNum <= 9) {
        status = "Peak Season";
        tempRange = "8°C – 22°C";
        priceIndex = "1.3x Peak";
        crowd = "High";
        note = "High passes open; crystal skies and road-trip season.";
      } else if (mNum === 10 || mNum === 4) {
        status = "Pleasant Shoulder";
        tempRange = "0°C – 14°C";
        priceIndex = "0.9x Value";
        crowd = "Low";
        note = "Autumn colours or spring snowmelt; light crowds.";
      } else {
        status = "Extreme Winter";
        tempRange = "-18°C – 4°C";
        priceIndex = "0.7x Winter";
        crowd = "Very Low";
        note = "Air-access only to Leh; heavy snow closes Rohtang/Khardung approaches.";
      }
    } else if (isNorthHills) {
      if ([3, 4, 5, 6, 9, 10, 11].includes(mNum)) {
        status = "Peak Season";
        tempRange = "10°C – 24°C";
        priceIndex = "1.2x Peak";
        crowd = "Moderate–High";
        note = "Lush valleys, apple orchards & ideal trekking weather.";
      } else if (mNum === 7 || mNum === 8) {
        status = "Monsoon / Off-Peak";
        tempRange = "15°C – 22°C";
        priceIndex = "0.7x Value";
        crowd = "Low";
        note = "Misty hills; check highway advisories before hill driving.";
      } else {
        status = "Peak Season";
        tempRange = "-2°C – 11°C";
        priceIndex = "1.35x Snow Season";
        crowd = "High (Xmas/Jan)";
        note = "Winter wonderland & ski slopes active in Auli, Manali, Shimla.";
      }
    } else if (isIslandOrBeach) {
      if (mNum >= 10 || mNum <= 3) {
        status = "Peak Season";
        tempRange = "22°C – 31°C";
        priceIndex = "1.3x Peak";
        crowd = "High";
        note = "Calm turquoise waters, scuba, houseboats & festivals.";
      } else if (mNum === 4 || mNum === 5) {
        status = "Pleasant Shoulder";
        tempRange = "26°C – 35°C";
        priceIndex = "0.85x Value";
        crowd = "Moderate";
        note = "Warm coasts; cooler misty retreats in Munnar & Coorg.";
      } else {
        status = "Monsoon / Off-Peak";
        tempRange = "23°C – 29°C";
        priceIndex = "0.65x Monsoon Deal";
        crowd = "Low";
        note = "Emerald monsoon rains & Ayurvedic wellness season (ferries weather-dependent).";
      }
    } else {
      // Rajasthan, UP, Deccan, Central, East
      if (mNum >= 10 || mNum <= 3) {
        status = "Peak Season";
        tempRange = "10°C – 27°C";
        priceIndex = "1.25x Peak";
        crowd = "High";
        note = "Crisp heritage sightseeing weather & major cultural fairs.";
      } else if (mNum >= 7 && mNum <= 9) {
        status = "Monsoon / Off-Peak";
        tempRange = "24°C – 32°C";
        priceIndex = "0.75x Value";
        crowd = "Low";
        note = "Lush courtyards, lakes overflowing & 25-35% hotel savings.";
      } else {
        status = "Pleasant Shoulder";
        tempRange = "28°C – 42°C";
        priceIndex = "0.7x Summer Saver";
        crowd = "Low";
        note = "Plan early-morning 6 AM visits; ideal for hill stations & tiger sightings!";
      }
    }

    const matchingFestival = festivals.find((f) => f.month.toLowerCase().includes(m.toLowerCase()));
    return {
      monthNumber: mNum,
      month: m,
      short: m.slice(0, 3),
      status,
      tempRange,
      crowd,
      priceIndex,
      highlight: matchingFestival ? `${matchingFestival.name} (${matchingFestival.significance})` : note,
      isBestWindow: status === "Peak Season" || status === "Pleasant Shoulder",
      generalBestWindow: bestWindowText,
    };
  });
}

export function getEndToEndTravelGuide(destinationQuery: string, sourceCity = "Delhi") {
  const catalog = loadPlacesCatalog();
  const weatherMap = loadWeatherCsv();
  const destQ = String(destinationQuery || "Jaipur").trim();
  const destLower = destQ.toLowerCase();

  // Find matching place in catalog
  const matchedPlace =
    catalog.find((p) => p.name.toLowerCase() === destLower || (p.destination || "").toLowerCase() === destLower) ||
    catalog.find((p) => p.name.toLowerCase().includes(destLower) || (p.region || "").toLowerCase().includes(destLower)) ||
    catalog[0];

  const targetRegion = matchedPlace?.region || destQ;
  const targetLat = matchedPlace?.coordinates?.lat || 26.9124;
  const targetLng = matchedPlace?.coordinates?.lng || 75.7873;

  // Match Source Hub
  const srcLower = String(sourceCity || "Delhi").trim().toLowerCase();
  const hub =
    MAJOR_SOURCE_HUBS.find((h) => h.city.toLowerCase() === srcLower || h.city.toLowerCase().includes(srcLower)) ||
    MAJOR_SOURCE_HUBS[0];

  const distKm = Math.max(45, haversineKm(hub.lat, hub.lng, targetLat, targetLng));
  const roadKm = Math.round(distKm * 1.24);
  const isIslandDest = ["andaman", "lakshadweep", "havelock", "agatti", "neil", "cellular"].some(
    (k) => destLower.includes(k) || targetRegion.toLowerCase().includes(k)
  );

  // Match Regional Seed
  const seed =
    REGIONAL_KNOWLEDGE.find((r) =>
      r.states.some((s) => targetRegion.toLowerCase().includes(s.toLowerCase()) || destLower.includes(s.toLowerCase()))
    ) || REGIONAL_KNOWLEDGE[0];

  const weatherCsvRow = weatherMap[targetRegion.toLowerCase()];

  // Build dynamic Source-to-Destination multi-modal options
  const airHours = distKm < 300 ? "1 hr (plus airport check-in)" : `${(distKm / 700 + 0.5).toFixed(1)} hrs direct flight`;
  const airFareLow = Math.round(Math.max(3200, distKm * 3.8));
  const airFareHigh = Math.round(Math.max(5500, distKm * 6.5));

  const railHours = isIslandDest
    ? "Not connected by rail (Must fly or board passenger ship from Chennai / Kolkata / Visakhapatnam)"
    : `${Math.max(2, Math.round(roadKm / 62))}–${Math.max(3, Math.round(roadKm / 50))} hrs`;
  const railFareLow = Math.round(Math.max(380, roadKm * 0.9));
  const railFareHigh = Math.round(Math.max(950, roadKm * 2.2));

  const roadHours = isIslandDest
    ? "Mainland-to-Island highway N/A (Local Island taxis/scooters once landed)"
    : `${Math.max(2, Math.round(roadKm / 48))}–${Math.max(3, Math.round(roadKm / 38))} hrs drive`;
  const busFareLow = Math.round(Math.max(450, roadKm * 1.4));
  const busFareHigh = Math.round(Math.max(900, roadKm * 2.6));

  const destSafeQuery = encodeURIComponent(`${matchedPlace?.destination || destQ} ${targetRegion}`);
  const srcSafeQuery = encodeURIComponent(hub.city);

  const calendar = buildAllYearCalendar(targetRegion, seed.climate.bestWindow, seed.climate.festivals);

  const nearbyAttractions = catalog
    .filter((p) => p.id !== matchedPlace?.id && p.coordinates)
    .map((p) => ({
      id: p.id,
      name: p.name,
      region: p.region,
      image: p.image,
      avgCostPerPerson: p.avgCostPerPerson,
      distanceKm: haversineKm(targetLat, targetLng, p.coordinates.lat, p.coordinates.lng),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 6);

  return {
    query: {
      sourceCity: hub.city,
      destination: matchedPlace?.name || destQ,
      region: targetRegion,
      coordinates: { lat: targetLat, lng: targetLng },
    },
    placeOverview: {
      id: matchedPlace?.id || 1,
      name: matchedPlace?.name || destQ,
      destination: matchedPlace?.destination || destQ,
      region: targetRegion,
      description: matchedPlace?.description || "",
      historySummary: matchedPlace?.history_summary || seed.history.story,
      wikipediaUrl: matchedPlace?.wikipedia_url || `https://en.wikipedia.org/wiki/${destSafeQuery}`,
      image: matchedPlace?.image || "",
      tags: matchedPlace?.tags || [],
      rating: matchedPlace?.rating || 4.8,
      reviewCount: matchedPlace?.reviewCount || 4200,
      avgCostPerPerson: matchedPlace?.avgCostPerPerson || 9000,
      instagramSpot: matchedPlace?.instagram_spot || `${destQ} Sunrise Heritage Viewpoint`,
      reviews: matchedPlace?.reviews || [],
    },
    sourceToDestination: {
      sourceHub: hub,
      aerialDistanceKm: distKm,
      estimatedRoadKm: roadKm,
      isIslandDestination: isIslandDest,
      modes: [
        {
          mode: "Air",
          icon: "fas fa-plane-departure",
          recommended: distKm > 550 || isIslandDest,
          title: `${hub.airportCode} (${hub.city}) → ${seed.nearestAirport}`,
          duration: airHours,
          estimatedFareInr: `₹${airFareLow.toLocaleString("en-IN")} – ₹${airFareHigh.toLocaleString("en-IN")}`,
          arrivalStep: seed.airportTransferNote,
        },
        {
          mode: "Rail",
          icon: "fas fa-train",
          recommended: !isIslandDest && distKm <= 900,
          title: `${hub.railStation} (${hub.railCode}) → ${seed.nearestRailhead}`,
          duration: railHours,
          estimatedFareInr: isIslandDest ? "Ship: ₹3,500 – ₹11,000" : `₹${railFareLow.toLocaleString("en-IN")} – ₹${railFareHigh.toLocaleString("en-IN")} (SL / 3A / CC)`,
          arrivalStep: isIslandDest
            ? "Passenger ships sail 3-4 times/month from Chennai, Kolkata & Visakhapatnam (56–66 hrs)."
            : `Suggested trains: ${seed.flagshipTrains.join(" • ")}.`,
        },
        {
          mode: "Road & Bus",
          icon: "fas fa-road",
          recommended: !isIslandDest && distKm <= 480,
          title: `${hub.city} → ${matchedPlace?.destination || destQ} via ${seed.highwayCorridor}`,
          duration: roadHours,
          estimatedFareInr: isIslandDest ? "Local Cab / Ferry" : `Volvo AC: ₹${busFareLow.toLocaleString("en-IN")} – ₹${busFareHigh.toLocaleString("en-IN")}`,
          arrivalStep: `Pre-check FASTag balance and highway food plazas along ${seed.highwayCorridor}.`,
        },
      ],
      doorToDoorChecklist: [
        `Leave ${hub.city} 90 mins early for flights / 30 mins early for Vande Bharat & Shatabdi departures.`,
        `Download offline Google Maps & save ${matchedPlace?.destination || destQ} hotel coordinates before mountain/island transit.`,
        `First-mile on arrival: ${seed.airportTransferNote}`,
      ],
    },
    historyAndHeritage: {
      ...seed.history,
      wikiExtract: matchedPlace?.history_summary || seed.history.story,
    },
    allYearCalendar: {
      bestWindow: weatherCsvRow?.peak_season || seed.climate.bestWindow,
      climateType: weatherCsvRow?.climate_type || "Regional Indian Climate",
      annualRainfallMm: weatherCsvRow?.avg_annual_rainfall_mm || "1100",
      tempMinMaxC: weatherCsvRow ? `${weatherCsvRow.temp_min_c}°C to ${weatherCsvRow.temp_max_c}°C` : `${seed.climate.winterTemp}`,
      monsoonRisk: weatherCsvRow?.monsoon_risk || "moderate",
      festivals: seed.climate.festivals,
      packingChecklist: seed.climate.packingChecklist,
      months: calendar,
    },
    localInsiderGuide: seed.localGuide,
    documentariesAndVideos: {
      documentaries: seed.mediaReferences.documentaries,
      cinemaAndBooks: seed.mediaReferences.cinemaAndBooks,
      youtubeGuides: [
        {
          category: "Source → Destination Route & Budget Vlog",
          title: `${hub.city} to ${matchedPlace?.destination || destQ}: Complete Latest Trip Guide (Air/Train/Hotel/Cost)`,
          channelHint: "End-to-End Transit & Latest Fares",
          durationTag: "18–35 min",
          url: `https://www.youtube.com/results?search_query=${srcSafeQuery}+to+${destSafeQuery}+complete+travel+guide+budget+latest`,
        },
        {
          category: "4K Walking & Drone Tour",
          title: `${matchedPlace?.name || destQ} — 4K Cinematic Drone & Heritage Walk`,
          channelHint: "Visual Reconnaissance",
          durationTag: "12–30 min",
          url: `https://www.youtube.com/results?search_query=${destSafeQuery}+4K+cinematic+drone+walking+tour`,
        },
        {
          category: "History & Documentary",
          title: `Untold History, Architecture & Secrets of ${matchedPlace?.destination || destQ}`,
          channelHint: "Historical Documentary",
          durationTag: "15–40 min",
          url: `https://www.youtube.com/results?search_query=${destSafeQuery}+history+documentary+architecture+Hindi+English`,
        },
        {
          category: "Local Street Food & Hidden Gems",
          title: `${matchedPlace?.destination || destQ} Authentic Local Food & Hidden Cafes Tour`,
          channelHint: "Local Insider Trail",
          durationTag: "10–22 min",
          url: `https://www.youtube.com/results?search_query=${destSafeQuery}+local+street+food+hidden+gems+vlog`,
        },
        ...seed.mediaReferences.youtubeQueries,
      ],
    },
    nearbyAttractions,
  };
}
