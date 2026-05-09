import { HotelModel } from "../models/Hotel.js";
import { PlaceModel } from "../models/Place.js";

const placeSeed = [
  {
    id: 1,
    name: "Shirdi Sai Baba Temple",
    destination: "Shirdi Sai Baba Temple",
    description: "Main temple of Shirdi with strong spiritual significance.",
    tags: ["spiritual", "temple", "culture"],
    popularity: 95,
    avgCostPerPerson: 2000,
    durationDays: 1,
    region: "Maharashtra"
  },
  {
    id: 2,
    name: "Jaipur Fort Circuit",
    destination: "Jaipur",
    description: "Heritage forts and palaces with rich history and architecture.",
    tags: ["history", "heritage", "culture"],
    popularity: 90,
    avgCostPerPerson: 9000,
    durationDays: 3,
    region: "Rajasthan"
  },
  {
    id: 3,
    name: "Coorg Nature Escape",
    destination: "Coorg",
    description: "Coffee estates, waterfalls and hills for a calm nature trip.",
    tags: ["nature", "hill", "scenic", "relax"],
    popularity: 84,
    avgCostPerPerson: 12000,
    durationDays: 4,
    region: "Karnataka"
  },
  {
    id: 4,
    name: "Rishikesh Adventure Trail",
    destination: "Rishikesh",
    description: "River rafting and adventure activities with mountain views.",
    tags: ["adventure", "trek", "nature"],
    popularity: 88,
    avgCostPerPerson: 10000,
    durationDays: 3,
    region: "Uttarakhand"
  }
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
  }
];

export async function ensureSeedData() {
  const placesCount = await PlaceModel.countDocuments({});
  if (placesCount === 0) {
    await PlaceModel.insertMany(placeSeed);
  }

  const hotelsCount = await HotelModel.countDocuments({});
  if (hotelsCount === 0) {
    await HotelModel.insertMany(hotelSeed);
  }
}

