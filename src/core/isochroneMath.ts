import type { GridConfig, MovementClass, TerrainFeature, TerrainType, UnitInstance } from './types';

export const DEFAULT_ISOCHRONE_HOURS = [6, 12, 24, 48];

export const DEFAULT_MOVEMENT_CLASSES: MovementClass[] = [
  { id: 'combat-vehicles', name: 'Combat vehicles', rates: { highway: 120, road: 80, rough: 70, railroad: 80, city: 60 } },
  { id: 'trucks', name: 'Trucks', rates: { highway: 120, road: 80, rough: 40, railroad: 80, city: 50 } },
  { id: 'on-foot', name: 'On foot', rates: { highway: 45, road: 30, rough: 15, railroad: 30, city: 25 } },
  { id: 'heavy', name: 'Heavy', rates: { highway: 45, road: 30, rough: 7.5, railroad: 30, city: 20 } },
  { id: 'air-transport', name: 'Air transport', rates: { highway: 300, road: 300, rough: 300, railroad: 300, city: 300 } },
];

export interface TravelGrid {
  cols: number;
  rows: number;
  stepX: number;
  stepY: number;
  times: Float64Array;
}

interface Point {
  x: number;
  y: number;
}

interface HeapEntry {
  index: number;
  time: number;
}

class MinHeap {
  private values: HeapEntry[] = [];

  get length() {
    return this.values.length;
  }

  push(entry: HeapEntry) {
    this.values.push(entry);
    let index = this.values.length - 1;
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.values[parent].time <= entry.time) break;
      this.values[index] = this.values[parent];
      index = parent;
    }
    this.values[index] = entry;
  }

  pop(): HeapEntry | undefined {
    if (!this.values.length) return undefined;
    const first = this.values[0];
    const last = this.values.pop()!;
    if (this.values.length) {
      let index = 0;
      while (true) {
        const left = index * 2 + 1;
        const right = left + 1;
        if (left >= this.values.length) break;
        let child = left;
        if (right < this.values.length && this.values[right].time < this.values[left].time) child = right;
        if (this.values[child].time >= last.time) break;
        this.values[index] = this.values[child];
        index = child;
      }
      this.values[index] = last;
    }
    return first;
  }
}

function pointInPolygon(x: number, y: number, points: number[]): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
    const xi = points[i];
    const yi = points[i + 1];
    const xj = points[j];
    const yj = points[j + 1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function distanceToSegment(x: number, y: number, index: number, points: number[]): number {
  const ax = points[index];
  const ay = points[index + 1];
  const bx = points[index + 2];
  const by = points[index + 3];
  const lengthSquared = (bx - ax) ** 2 + (by - ay) ** 2;
  if (!lengthSquared) return Math.hypot(x - ax, y - ay);
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / lengthSquared));
  return Math.hypot(x - (ax + t * (bx - ax)), y - (ay + t * (by - ay)));
}

export function terrainAt(x: number, y: number, features: TerrainFeature[], grid: GridConfig): TerrainType {
  for (let index = features.length - 1; index >= 0; index -= 1) {
    const feature = features[index];
    if (feature.closed && pointInPolygon(x, y, feature.points)) return feature.type;
    if (!feature.closed) {
      const width = feature.widthCells * grid.majorWidth;
      for (let point = 0; point < feature.points.length - 2; point += 2) {
        if (distanceToSegment(x, y, point, feature.points) <= width / 2) return feature.type;
      }
    }
  }
  return 'rough';
}

export function computeTravelGrid(
  unit: UnitInstance,
  movementClass: MovementClass,
  terrainFeatures: TerrainFeature[],
  grid: GridConfig,
  kmPerMajorCell: number,
  mapWidth: number,
  mapHeight: number,
  samplesPerMajorCell = 6,
): TravelGrid {
  let stepX = grid.majorWidth / samplesPerMajorCell;
  let stepY = grid.majorHeight / samplesPerMajorCell;
  const estimatedCells = Math.ceil(mapWidth / stepX) * Math.ceil(mapHeight / stepY);
  const resolutionScale = Math.max(1, Math.sqrt(estimatedCells / 150000));
  stepX *= resolutionScale;
  stepY *= resolutionScale;
  const cols = Math.max(1, Math.ceil(mapWidth / stepX));
  const rows = Math.max(1, Math.ceil(mapHeight / stepY));
  const speeds = new Float64Array(cols * rows);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < cols; column += 1) {
      const terrain = terrainAt((column + 0.5) * stepX, (row + 0.5) * stepY, terrainFeatures, grid);
      speeds[row * cols + column] = movementClass.rates[terrain];
    }
  }

  const times = new Float64Array(cols * rows);
  times.fill(Number.POSITIVE_INFINITY);
  const startColumn = Math.max(0, Math.min(cols - 1, Math.floor(unit.x / stepX)));
  const startRow = Math.max(0, Math.min(rows - 1, Math.floor(unit.y / stepY)));
  const startIndex = startRow * cols + startColumn;
  times[startIndex] = 0;
  const heap = new MinHeap();
  heap.push({ index: startIndex, time: 0 });
  const neighbors = [-1, 0, 1];

  while (heap.length) {
    const current = heap.pop()!;
    if (current.time !== times[current.index]) continue;
    const column = current.index % cols;
    const row = Math.floor(current.index / cols);
    for (const deltaY of neighbors) {
      for (const deltaX of neighbors) {
        if (deltaX === 0 && deltaY === 0) continue;
        const nextColumn = column + deltaX;
        const nextRow = row + deltaY;
        if (nextColumn < 0 || nextColumn >= cols || nextRow < 0 || nextRow >= rows) continue;
        const nextIndex = nextRow * cols + nextColumn;
        const speed = speeds[nextIndex];
        if (speed <= 0) continue;
        const distanceKm = Math.hypot(deltaX * stepX / grid.majorWidth, deltaY * stepY / grid.majorHeight) * kmPerMajorCell;
        const nextTime = current.time + distanceKm / speed * 24;
        if (nextTime < times[nextIndex]) {
          times[nextIndex] = nextTime;
          heap.push({ index: nextIndex, time: nextTime });
        }
      }
    }
  }

  return { cols, rows, stepX, stepY, times };
}

export function sampleTravelTime(grid: TravelGrid, x: number, y: number): number {
  const column = Math.floor(x / grid.stepX);
  const row = Math.floor(y / grid.stepY);
  if (column < 0 || column >= grid.cols || row < 0 || row >= grid.rows) return Number.POSITIVE_INFINITY;
  return grid.times[row * grid.cols + column];
}

function interpolate(a: Point, b: Point, valueA: number, valueB: number, threshold: number): Point {
  const ratio = Math.max(0, Math.min(1, (threshold - valueA) / (valueB - valueA)));
  return { x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio };
}

export function contourTravelGrid(grid: TravelGrid, threshold: number): number[][] {
  const segments: Array<[Point, Point]> = [];
  const valueAt = (column: number, row: number) => {
    const value = grid.times[row * grid.cols + column];
    return value <= threshold ? value : threshold + 1;
  };

  for (let row = 0; row < grid.rows - 1; row += 1) {
    for (let column = 0; column < grid.cols - 1; column += 1) {
      const tl = { x: column * grid.stepX, y: row * grid.stepY };
      const tr = { x: (column + 1) * grid.stepX, y: row * grid.stepY };
      const br = { x: (column + 1) * grid.stepX, y: (row + 1) * grid.stepY };
      const bl = { x: column * grid.stepX, y: (row + 1) * grid.stepY };
      const tlValue = valueAt(column, row);
      const trValue = valueAt(column + 1, row);
      const brValue = valueAt(column + 1, row + 1);
      const blValue = valueAt(column, row + 1);
      const mask = (tlValue <= threshold ? 1 : 0) | (trValue <= threshold ? 2 : 0) | (brValue <= threshold ? 4 : 0) | (blValue <= threshold ? 8 : 0);
      if (mask === 0 || mask === 15) continue;
      const top = () => interpolate(tl, tr, tlValue, trValue, threshold);
      const right = () => interpolate(tr, br, trValue, brValue, threshold);
      const bottom = () => interpolate(bl, br, blValue, brValue, threshold);
      const left = () => interpolate(tl, bl, tlValue, blValue, threshold);
      const add = (a: Point, b: Point) => segments.push([a, b]);
      switch (mask) {
        case 1: add(top(), left()); break;
        case 2: add(top(), right()); break;
        case 3: add(left(), right()); break;
        case 4: add(right(), bottom()); break;
        case 5: add(top(), left()); add(right(), bottom()); break;
        case 6: add(top(), bottom()); break;
        case 7: add(left(), bottom()); break;
        case 8: add(left(), bottom()); break;
        case 9: add(top(), bottom()); break;
        case 10: add(top(), right()); add(left(), bottom()); break;
        case 11: add(right(), bottom()); break;
        case 12: add(left(), right()); break;
        case 13: add(top(), right()); break;
        case 14: add(top(), left()); break;
      }
    }
  }

  const key = (point: Point) => `${point.x.toFixed(3)},${point.y.toFixed(3)}`;
  const links = new Map<string, Array<{ index: number; other: Point }>>();
  segments.forEach(([a, b], index) => {
    if (!links.has(key(a))) links.set(key(a), []);
    if (!links.has(key(b))) links.set(key(b), []);
    links.get(key(a))!.push({ index, other: b });
    links.get(key(b))!.push({ index, other: a });
  });
  const used = new Set<number>();
  const paths: number[][] = [];
  segments.forEach(([a, b], startIndex) => {
    if (used.has(startIndex)) return;
    used.add(startIndex);
    const path = [a, b];
    for (const end of [1, 0]) {
      while (true) {
        const current = end ? path[path.length - 1] : path[0];
        const next = links.get(key(current))?.find((link) => !used.has(link.index));
        if (!next) break;
        used.add(next.index);
        if (end) path.push(next.other);
        else path.unshift(next.other);
      }
    }
    paths.push(path.flatMap((point) => [point.x, point.y]));
  });
  return paths;
}

export function formatTravelTime(hours: number): string {
  if (!Number.isFinite(hours)) return '—';
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
  if (hours < 24) return `${hours.toFixed(1)} h`;
  return `${(hours / 24).toFixed(1)} d`;
}
