import { useMemo } from 'react';
import { Group, Line, Text } from 'react-konva';
import { contourTravelGrid, formatTravelTime } from '../core/isochroneMath';
import type { TravelGrid } from '../core/isochroneMath';
import type { UnitInstance } from '../core/types';

interface IsochroneLayerProps {
  units: UnitInstance[];
  travelGrids: Map<string, TravelGrid>;
  hours: number[];
  scale: number;
  opacity: number;
}

export function IsochroneLayer({ units, travelGrids, hours, scale, opacity }: IsochroneLayerProps) {
  const contours = useMemo(() => {
    const descendingHours = [...hours].sort((a, b) => b - a);
    return units.flatMap((unit) => {
      const travelGrid = travelGrids.get(unit.id);
      if (!travelGrid) return [];
      return descendingHours.flatMap((hour) => contourTravelGrid(travelGrid, hour).map((points) => ({ unit, hour, points })));
    });
  }, [units, travelGrids, hours]);
  const fillAlpha = Math.round(opacity * 255).toString(16).padStart(2, '0');

  return (
    <>
      {contours.map(({ unit, hour, points }, index) => {
        const closed = points.length >= 6 && points[0] === points[points.length - 2] && points[1] === points[points.length - 1];
        let labelX = Number.NEGATIVE_INFINITY;
        let labelY = 0;
        for (let point = 0; point < points.length; point += 2) {
          if (points[point] > labelX) {
            labelX = points[point];
            labelY = points[point + 1];
          }
        }
        return (
          <Group key={`${unit.id}-${hour}-${index}`} listening={false}>
            <Line
              points={points}
              closed={closed}
              fill={closed ? `${unit.color}${fillAlpha}` : undefined}
              stroke={unit.color}
              strokeOpacity={0.78}
              strokeWidth={1.5 / scale}
            />
            <Text
              text={formatTravelTime(hour)}
              x={labelX + 4 / scale}
              y={labelY - 6 / scale}
              fontSize={9 / scale}
              fontFamily="IBM Plex Mono, monospace"
              fill={unit.color}
              listening={false}
            />
          </Group>
        );
      })}
    </>
  );
}
