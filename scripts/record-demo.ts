// Records real Transitous answers for the demo mode (?demo=<name>):
// node scripts/record-demo.ts <name> <lat> <lon> '<favorites json>'
import { writeFileSync } from 'node:fs';
import { boardUrl, nearbyUrl, parseNearby } from '../src/transit.ts';

const [name, lat, lon, favs] = process.argv.slice(2);
const here = { lat: Number(lat), lon: Number(lon) };
const favorites = JSON.parse(favs ?? '[]') as { id: string }[];
const UA = 'NextRide-demo-recorder/0.1 (+https://yessey.it)';
const responses: Record<string, unknown> = {};
const get = async (u: string) => {
  const res = await fetch(u, { headers: { 'user-agent': UA } });
  const j = await res.json();
  responses[u.replace(/&language=\w+/, '')] = j;
  return j;
};
const now = Date.now();
const near = parseNearby(await get(nearbyUrl(here, 450)), here);
await get(nearbyUrl(here, 1500));
const ids = [...new Set([...near.slice(0, 3).map((n) => n.id), ...favorites.map((f) => f.id)].filter(Boolean))] as string[];
for (const id of ids) await get(boardUrl(id, 'en'));
writeFileSync(`public/demo/${name}.json`, JSON.stringify({ now, here, settings: { favorites, useLocation: true, lang: 'auto' }, responses }));
console.log('nearest', near.slice(0, 3).map((s) => s.name + ' ' + s.distance + 'm ' + s.id), 'boards', ids.length);
