import { compareItems, DEFAULT_GROUPING_GAP_MS, isAfter } from '@ps/shared';
import type { SourceItem } from '../SourceItem.js';
import type { SwipeSource } from '../SwipeSource.js';

const REMOVED_KEY = 'ps-sample-removed';
const START = Date.UTC(2019, 0, 5, 15);
const HOUR = 60 * 60 * 1000;

function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
}

function buildLibrary(): SourceItem[] {
  const next = random(7);
  const items: SourceItem[] = [];
  let time = START;
  for (let burst = 0; burst < 80; burst++) {
    time += Math.round((6 + next() * 90) * HOUR);
    const shots = 1 + Math.floor(next() * 6);
    for (let shot = 0; shot < shots; shot++) {
      const id = `sample-${items.length.toString().padStart(4, '0')}`;
      items.push({ id, ref: id, time: time + shot * 40_000, kind: 'photo', title: `Sample ${items.length + 1}`, bytes: 2_500_000 });
    }
  }
  return items.sort(compareItems);
}

const library = buildLibrary();

function removedIds(): Set<string> {
  return new Set(JSON.parse(localStorage.getItem(REMOVED_KEY) ?? '[]') as string[]);
}

function svgFor(item: SourceItem, size: number): string {
  const hue = (Number(item.id.slice(-4)) * 47) % 360;
  const label = new Date(item.time).toLocaleString();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${Math.round(size * 1.33)}" viewBox="0 0 300 400">
<rect width="300" height="400" fill="hsl(${hue} 55% 45%)"/>
<circle cx="150" cy="170" r="70" fill="hsl(${(hue + 40) % 360} 70% 70%)"/>
<text x="150" y="320" font-family="sans-serif" font-size="20" fill="white" text-anchor="middle">${item.title ?? ''}</text>
<text x="150" y="350" font-family="sans-serif" font-size="13" fill="white" text-anchor="middle">${label}</text>
</svg>`;
}

export function createSampleSource(): SwipeSource {
  return {
    key: 'sample',
    name: 'Sample photos',
    itemNoun: { one: 'photo', many: 'photos' },
    groupingGapMs: DEFAULT_GROUPING_GAP_MS,
    removalNeedsNetwork: false,
    availability: () => Promise.resolve('ready'),
    connect: () => Promise.resolve(),
    listAfter: (cursor, limit) => {
      const removed = removedIds();
      const after = library.filter((item) => !removed.has(item.id) && isAfter(item, cursor));
      return Promise.resolve({ items: after.slice(0, limit), exhausted: after.length <= limit });
    },
    fetchMedia: (item, variant) =>
      Promise.resolve(new Blob([svgFor(item, variant === 'thumb' ? 150 : 900)], { type: 'image/svg+xml' })),
    remove: (items) => {
      const removed = removedIds();
      for (const item of items) removed.add(item.id);
      localStorage.setItem(REMOVED_KEY, JSON.stringify([...removed]));
      return Promise.resolve({ removedIds: items.map((item) => item.id), cancelled: false });
    },
  };
}
