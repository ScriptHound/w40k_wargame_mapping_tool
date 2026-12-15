import { Group, Line } from 'react-konva';
import { TERRAIN_STYLES } from '../core/terrainStyles';
import type { GridConfig, TerrainFeature } from '../core/types';

interface TerrainLayerProps {
  features: TerrainFeature[];
  grid: GridConfig;
  scale: number;
}

export function TerrainLayer({ features, grid, scale }: TerrainLayerProps) {
  return (
    <>
      {features.map((feature) => {
        const style = TERRAIN_STYLES[feature.type];
        if (feature.closed) {
          return <Line key={feature.id} points={feature.points} closed fill={`${style.color}55`} stroke={style.color} strokeWidth={2 / scale} listening={false} />;
        }
        return (
          <Group key={feature.id} listening={false}>
            <Line points={feature.points} stroke="#171a16" strokeWidth={feature.widthCells * grid.majorWidth + 2 / scale} strokeOpacity={0.55} lineCap="round" lineJoin="round" />
            <Line points={feature.points} stroke={style.color} strokeWidth={feature.widthCells * grid.majorWidth} strokeOpacity={0.75} lineCap="round" lineJoin="round" dash={feature.type === 'railroad' ? [12 / scale, 7 / scale] : undefined} />
          </Group>
        );
      })}
    </>
  );
}
