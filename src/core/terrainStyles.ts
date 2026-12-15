import type { TerrainType } from './types';

export const TERRAIN_STYLES: Record<TerrainType, { label: string; color: string; closed: boolean }> = {
  rough: { label: 'Rough region', color: '#8b6f47', closed: true },
  highway: { label: 'Highway', color: '#e7b957', closed: false },
  road: { label: 'Road', color: '#d9d9d9', closed: false },
  railroad: { label: 'Railroad', color: '#606060', closed: false },
  city: { label: 'City region', color: '#9b6b9e', closed: true },
};
