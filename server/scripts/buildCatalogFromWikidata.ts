import fs from "node:fs";
import path from "node:path";

import mongoose from "mongoose";

import { ENV } from "../src/config/env.js";
import { PlaceModel } from "../src/models/Place.js";

type WikidataBinding = {
  placeLabel?: { value: string };
  placeDescription?: { value: string };
 coord?: { value: string };
  image?: { value: string };
  adminLabel?: { value: string };
};

type CatalogItem = {
  id: number;
  name: string;
  destination: string;
  description: string;
  tags: string[];
  popularity: number;
  avgCostPerPerson: number;
  durationDays: number;
  region: string;
  image: string;
  coordinates: { lat: number; lng: number } | null;
};

const TAG_RULES: Array<{ re: RegExp; tags: string[] }> = [
  { re: /temple|mandir|mosque|dargah|church|spiritual|pilgrim/i, tags: ["spiritual", "culture"] },
  { re: /fort|palace|monument|ruin|heritage|historic/i, tags: ["history", "heritage"] },
  { re: /hill|mountain|valley|waterfall|lake|forest|park|sanctuary/i, tags: ["nature", "scenic"] },
  { re: /beach|island|coast|sea/i, tags: ["beach", "nature"] },
  { re: /museum|gallery|art|cultural/i, tags: ["culture", "history"] },
  { re: /adventure|trek|rafting|climb|trail/i, tags: ["adventure"] }
];

function parsePointWkt(input?: string): { lat: number; lng: number } | null {
  if (!input) return null;
  const m = input.match(/Point\(([-\d.]+)\s+([-\d.]+)\)/i);
  if (!m) return null;
  return { lng: Number(m[1]), lat: Number(m[2]) };
}

function tagsFor(item: { name: string; description: string }): string[] {
  const text = `${item.name} ${item.description}`;
  const bag = new Set<string>();
  for (const rule of TAG_RULES) {
    if (rule.re.test(text)) rule.tags.forEach((t) => bag.add(t));
  }
  if (bag.size === 0) bag.add("popular");
  return [...bag];
}

function normalize(records: WikidataBinding[]): CatalogItem[] {
  const out: CatalogItem[] = [];
  const seen = new Set<string>();
  let id = 1;
  for (const b of records) {
    const name = (b.placeLabel?.value || "").trim();
    const description = (b.placeDescription?.value || "").trim();
    const region = (b.adminLabel?.value || "").trim();
    if (!name) continue;
    if (description.length < 20) continue;
    const key = `${name.toLowerCase()}|${region.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);

    out.push({
      id: id++,
      name,
      destination: name,
      description,
      tags: tagsFor({ name, description }),
      popularity: 60,
      avgCostPerPerson: 0,
      durationDays: 1,
      region,
      image: b.image?.value || "",
      coordinates: parsePointWkt(b.coord?.value)
    });
  }
  return out;
}

async function fetchWikidataBindings(): Promise<WikidataBinding[]> {
  const query = `
SELECT ?place ?placeLabel ?placeDescription ?coord ?image ?adminLabel WHERE {
  VALUES ?type {
    wd:Q570116
    wd:Q839954
    wd:Q33506
    wd:Q4989906
    wd:Q23413
    wd:Q8502
  }
  ?place wdt:P31/wdt:P279* ?type .
  ?place wdt:P17 wd:Q668 .
  OPTIONAL { ?place wdt:P625 ?coord . }
  OPTIONAL { ?place wdt:P18 ?image . }
  OPTIONAL { ?place wdt:P131 ?admin . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 5000
`.trim();

  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`;
  const res = await fetch(url, {
    headers: {
      "Accept": "application/sparql-results+json",
      "User-Agent": "ghumoo-data-builder/1.0 (educational project)"
    }
  });
  if (!res.ok) {
    throw new Error(`Wikidata request failed: ${res.status}`);
  }
  const data = (await res.json()) as {
    results?: { bindings?: WikidataBinding[] };
  };
  return data.results?.bindings || [];
}

async function main() {
  const args = process.argv.slice(2);
  const useMongo = args.includes("--mongo");
  const outIndex = args.indexOf("--out");
  const outPath =
    outIndex >= 0 && args[outIndex + 1]
      ? path.resolve(process.cwd(), args[outIndex + 1])
      : path.resolve(process.cwd(), "server", "src", "data", "catalog.generated.json");

  const bindings = await fetchWikidataBindings();
  const normalized = normalize(bindings);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(normalized, null, 2), "utf-8");
  // eslint-disable-next-line no-console
  console.log(`Wrote ${normalized.length} places to ${outPath}`);

  if (useMongo) {
    await mongoose.connect(ENV.MONGO_URI);
    await PlaceModel.deleteMany({});
    await PlaceModel.insertMany(normalized);
    await mongoose.disconnect();
    // eslint-disable-next-line no-console
    console.log(`Upserted ${normalized.length} places into MongoDB`);
  }
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});

