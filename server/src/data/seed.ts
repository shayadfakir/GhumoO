import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HotelModel } from "../models/Hotel.js";
import { PlaceModel } from "../models/Place.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load 103 places from generated catalog if available, otherwise fallback
export function getPlacesSeed(): any[] {
  try {
    const candidates = [
      path.resolve(__dirname, "places_catalog.json"),
      path.resolve(process.cwd(), "src", "data", "places_catalog.json"),
      path.resolve(process.cwd(), "server", "src", "data", "places_catalog.json"),
    ];
    for (const catalogPath of candidates) {
      if (fs.existsSync(catalogPath)) {
        const data = JSON.parse(fs.readFileSync(catalogPath, "utf-8"));
        if (Array.isArray(data) && data.length > 0) return data;
      }
    }
  } catch (err) {
    console.warn("Could not load places_catalog.json, using fallback seed");
  }
  return placeSeed;
}

const placeSeed = [
  // Spiritual
  {
    id: 1,
    name: "Shirdi Sai Baba Temple",
    destination: "Shirdi",
    description: "Main temple of Shirdi with strong spiritual significance. Millions of devotees visit annually for blessings.",
    tags: ["spiritual", "temple", "culture", "pilgrimage"],
    popularity: 95,
    avgCostPerPerson: 2000,
    durationDays: 1,
    region: "Maharashtra",
    image: "https://images.unsplash.com/photo-1566438480900-0609be27a4be?w=600&h=400&fit=crop"
  },
  // Heritage
  {
    id: 2,
    name: "Jaipur Fort Circuit",
    destination: "Jaipur",
    description: "Heritage forts and palaces with rich history, stunning architecture, and vibrant bazaars of the Pink City.",
    tags: ["history", "heritage", "culture", "fort"],
    popularity: 90,
    avgCostPerPerson: 9000,
    durationDays: 3,
    region: "Rajasthan",
    image: "https://images.unsplash.com/photo-1477587458883-47145ed31fd8?w=600&h=400&fit=crop"
  },
  // Nature
  {
    id: 3,
    name: "Coorg Nature Escape",
    destination: "Coorg",
    description: "Coffee estates, waterfalls and misty hills for a serene nature retreat away from city life.",
    tags: ["nature", "hill", "scenic", "relax", "coffee"],
    popularity: 84,
    avgCostPerPerson: 12000,
    durationDays: 4,
    region: "Karnataka",
    image: "https://images.unsplash.com/photo-1518623489648-a173ef7824f3?w=600&h=400&fit=crop"
  },
  // Adventure
  {
    id: 4,
    name: "Rishikesh Adventure Trail",
    destination: "Rishikesh",
    description: "River rafting, bungee jumping and trekking with stunning Himalayan mountain views and spiritual energy.",
    tags: ["adventure", "trek", "nature", "rafting", "spiritual"],
    popularity: 88,
    avgCostPerPerson: 10000,
    durationDays: 3,
    region: "Uttarakhand",
    image: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=600&h=400&fit=crop"
  },
  // Beach
  {
    id: 5,
    name: "Goa Beach Holiday",
    destination: "Goa",
    description: "Sun, sand, and sea on India's most popular coastline. Perfect blend of beaches, nightlife and Portuguese heritage.",
    tags: ["beach", "relax", "party", "water sports", "culture"],
    popularity: 97,
    avgCostPerPerson: 15000,
    durationDays: 5,
    region: "Goa",
    image: "https://images.unsplash.com/photo-1512343879784-a960bf40e4f2?w=600&h=400&fit=crop"
  },
  // Mountains
  {
    id: 6,
    name: "Spiti Valley Expedition",
    destination: "Spiti",
    description: "High-altitude cold desert with ancient monasteries, barren landscapes and dramatic mountain passes.",
    tags: ["adventure", "mountain", "trek", "photography", "culture"],
    popularity: 76,
    avgCostPerPerson: 25000,
    durationDays: 7,
    region: "Himachal Pradesh",
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600&h=400&fit=crop"
  },
  // Wildlife
  {
    id: 7,
    name: "Ranthambore Tiger Safari",
    destination: "Ranthambore",
    description: "India's most famous tiger reserve with excellent wildlife sightings and historic fort ruins inside the park.",
    tags: ["wildlife", "nature", "safari", "adventure", "photography"],
    popularity: 85,
    avgCostPerPerson: 18000,
    durationDays: 3,
    region: "Rajasthan",
    image: "https://images.unsplash.com/photo-1615812214207-34e3be6812df?w=600&h=400&fit=crop"
  },
  // Kerala
  {
    id: 8,
    name: "Kerala Backwaters Cruise",
    destination: "Alleppey",
    description: "Serene houseboat journey through lush green backwaters, coconut palms and traditional Kerala villages.",
    tags: ["nature", "relax", "scenic", "water", "cultural"],
    popularity: 92,
    avgCostPerPerson: 20000,
    durationDays: 4,
    region: "Kerala",
    image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=600&h=400&fit=crop"
  },
  // Budget Heritage
  {
    id: 9,
    name: "Varanasi Spiritual Walk",
    destination: "Varanasi",
    description: "Ancient ghats, morning aartis and narrow bylanes of one of the world's oldest living cities.",
    tags: ["spiritual", "pilgrimage", "heritage", "culture", "history"],
    popularity: 91,
    avgCostPerPerson: 5000,
    durationDays: 2,
    region: "Uttar Pradesh",
    image: "https://images.unsplash.com/photo-1561361058-c24e1b7be3cf?w=600&h=400&fit=crop"
  },
  // Ladakh
  {
    id: 10,
    name: "Leh Ladakh Road Trip",
    destination: "Leh",
    description: "Epic high-altitude road trip with barren moonscapes, turquoise lakes and ancient Tibetan monasteries.",
    tags: ["adventure", "mountain", "trek", "photography", "scenic"],
    popularity: 89,
    avgCostPerPerson: 30000,
    durationDays: 8,
    region: "Ladakh",
    image: "https://images.unsplash.com/photo-1587474260584-136574528ed5?w=600&h=400&fit=crop"
  },
  // Tamil Nadu Temple
  {
    id: 11,
    name: "Madurai Meenakshi Temple",
    destination: "Madurai",
    description: "Magnificent Dravidian temple architecture with towering gopurams and vibrant temple rituals.",
    tags: ["spiritual", "temple", "heritage", "culture", "history"],
    popularity: 87,
    avgCostPerPerson: 4000,
    durationDays: 2,
    region: "Tamil Nadu",
    image: "https://images.unsplash.com/photo-1545126591-a2f939b17e00?w=600&h=400&fit=crop"
  },
  // Andaman
  {
    id: 12,
    name: "Andaman Island Getaway",
    destination: "Port Blair",
    description: "Crystal clear waters, pristine coral reefs and unspoiled beaches — India's best island destination.",
    tags: ["beach", "water sports", "scenic", "nature", "island"],
    popularity: 82,
    avgCostPerPerson: 25000,
    durationDays: 6,
    region: "Andaman",
    image: "https://images.unsplash.com/photo-1544736780-2cc2e0a4df23?w=600&h=400&fit=crop"
  },
];

const hotelSeed = [
  {
    id: 1,
    name: "Budget Inn Jaipur",
    location: "Jaipur",
    roomType: "Standard",
    avgCostPerNight: 2200,
    rating: 3.9,
    amenities: ["wifi", "ac", "parking"]
  },
  {
    id: 2,
    name: "Riverside Premium Stay",
    location: "Rishikesh",
    roomType: "Deluxe",
    avgCostPerNight: 6500,
    rating: 4.5,
    amenities: ["pool", "restaurant", "wifi", "parking"]
  },
  {
    id: 3,
    name: "Grand Palace Resort",
    location: "Udaipur",
    roomType: "Suite",
    avgCostPerNight: 11000,
    rating: 4.8,
    amenities: ["pool", "gym", "spa", "restaurant", "wifi"]
  },
  {
    id: 4,
    name: "Goa Beach Hostel",
    location: "Goa",
    roomType: "Dormitory",
    avgCostPerNight: 800,
    rating: 4.1,
    amenities: ["wifi", "ac", "beach access"]
  },
  {
    id: 5,
    name: "Spiti Monastery Homestay",
    location: "Spiti",
    roomType: "Standard",
    avgCostPerNight: 1500,
    rating: 4.4,
    amenities: ["wifi", "parking", "meals"]
  },
  {
    id: 6,
    name: "Kerala Houseboat Premium",
    location: "Alleppey",
    roomType: "Houseboat Suite",
    avgCostPerNight: 9000,
    rating: 4.7,
    amenities: ["pool", "restaurant", "wifi", "ac"]
  },
  {
    id: 7,
    name: "Goa Sea View Resort",
    location: "Goa",
    roomType: "Deluxe",
    avgCostPerNight: 7500,
    rating: 4.5,
    amenities: ["pool", "restaurant", "wifi", "gym", "spa"]
  },
  {
    id: 8,
    name: "Leh Budget Guesthouse",
    location: "Leh",
    roomType: "Standard",
    avgCostPerNight: 1800,
    rating: 4.2,
    amenities: ["wifi", "parking", "meals"]
  },
  {
    id: 9,
    name: "Coorg Coffee Estate Stay",
    location: "Coorg",
    roomType: "Cottage",
    avgCostPerNight: 5500,
    rating: 4.6,
    amenities: ["pool", "restaurant", "wifi", "parking"]
  },
];

export async function ensureSeedData() {
  try {
    const placesToSeed = getPlacesSeed();
    const placesCount = await PlaceModel.countDocuments({});
    if (placesCount === 0) {
      await PlaceModel.insertMany(placesToSeed);
      console.log(`✅ Seeded ${placesToSeed.length} places`);
    } else if (placesCount < placesToSeed.length) {
      // Upsert any missing places (handles re-runs with expanded seed)
      for (const place of placesToSeed) {
        await PlaceModel.findOneAndUpdate({ id: place.id }, { $setOnInsert: place }, { upsert: true, new: false });
      }
      console.log(`✅ Place seed verified (${placesCount} existing, ${placesToSeed.length} total in seed)`);
    }

    const hotelsCount = await HotelModel.countDocuments({});
    if (hotelsCount === 0) {
      await HotelModel.insertMany(hotelSeed);
      console.log(`✅ Seeded ${hotelSeed.length} hotels`);
    } else if (hotelsCount < hotelSeed.length) {
      for (const hotel of hotelSeed) {
        await HotelModel.findOneAndUpdate({ id: hotel.id }, { $setOnInsert: hotel }, { upsert: true, new: false });
      }
      console.log(`✅ Hotel seed verified (${hotelsCount} existing, ${hotelSeed.length} total in seed)`);
    }
  } catch (err) {
    console.warn("⚠️  Seed data failed (non-fatal):", err);
  }
}
