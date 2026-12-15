import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type Konva from 'konva';
import { Circle, Group, Image, Layer, Line, Rect, Stage, Text } from 'react-konva';
import { formatGridCoord, pixelToGrid } from '../core/gridMath';
import { computeTravelGrid, formatTravelTime, sampleTravelTime } from '../core/isochroneMath';
import { TERRAIN_STYLES } from '../core/terrainStyles';
import { useImage } from '../hooks/useImage';
import { useTintedImage } from '../hooks/useTintedImage';
import { useMapStore } from '../store/useMapStore';
import type { UnitInstance } from '../core/types';
import { GridOverlay } from './GridOverlay';
import { IsochroneLayer } from './IsochroneLayer';
import { TerrainLayer } from './TerrainLayer';
import { Icon } from './Icon';

interface View {
  x: number;
  y: number;
  scale: number;
}

interface Point {
  x: number;
  y: number;
}

interface UnitNodeProps {
  unit: UnitInstance;
  selected: boolean;
  scale: number;
  interactive: boolean;
}

function UnitNode({ unit, selected, scale, interactive }: UnitNodeProps) {
  const symbol = useMapStore((state) => state.symbols.find((item) => item.id === unit.symbolId));
  const sourceImage = useImage(symbol?.dataUrl);
  const image = useTintedImage(sourceImage, unit.color);
  const selectUnit = useMapStore((state) => state.selectUnit);
  const moveUnit = useMapStore((state) => state.moveUnit);
  if (!symbol || !sourceImage || !image) return null;

  const width = symbol.defaultWidth;
  const height = width * sourceImage.naturalHeight / sourceImage.naturalWidth;
  const labelWidth = Math.max(width, unit.name.length * 7 / scale + 8 / scale);

  return (
    <Group
      x={unit.x}
      y={unit.y}
      listening={interactive}
      draggable={interactive}
      onClick={(event) => {
        event.cancelBubble = true;
        selectUnit(unit.id);
      }}
      onTap={(event) => {
        event.cancelBubble = true;
        selectUnit(unit.id);
      }}
      onDragStart={(event) => {
        event.cancelBubble = true;
        selectUnit(unit.id);
      }}
      onDragEnd={(event) => {
        event.cancelBubble = true;
        moveUnit(unit.id, event.target.x(), event.target.y());
      }}
    >
      {selected && (
        <Rect
          x={-width / 2 - 5 / scale}
          y={-height / 2 - 5 / scale}
          width={width + 10 / scale}
          height={height + 10 / scale}
          stroke="#f2c25c"
          strokeWidth={2 / scale}
          dash={[6 / scale, 4 / scale]}
          listening={false}
        />
      )}
      <Image image={image} x={-width / 2} y={-height / 2} width={width} height={height} />
      <Text
        text={unit.name}
        x={-labelWidth / 2}
        y={-height / 2 - 18 / scale}
        width={labelWidth}
        align="center"
        wrap="none"
        fontSize={12 / scale}
        fontFamily="Inter, system-ui, sans-serif"
        fontStyle="600"
        fill={unit.color}
        listening={false}
      />
      {unit.upperLabel && (
        <Text
          text={unit.upperLabel}
          x={-width / 2}
          y={-height / 2 + 3 / scale}
          width={width}
          align="center"
          fontSize={10 / scale}
          fontFamily="Inter, system-ui, sans-serif"
          fontStyle="bold"
          fill={unit.color}
          listening={false}
        />
      )}
    </Group>
  );
}

export function MapCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const finishTerrainRef = useRef<() => void>(() => undefined);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [view, setView] = useState<View>({ x: 0, y: 0, scale: 1 });
  const [spacePressed, setSpacePressed] = useState(false);
  const [hoverCoord, setHoverCoord] = useState('—');
  const [travelTimes, setTravelTimes] = useState<string[]>([]);
  const [terrainDraft, setTerrainDraft] = useState<Point[]>([]);
  const map = useMapStore((state) => state.map);
  const grid = useMapStore((state) => state.grid);
  const gridVisible = useMapStore((state) => state.gridVisible);
  const units = useMapStore((state) => state.units);
  const inventory = useMapStore((state) => state.inventory);
  const terrainFeatures = useMapStore((state) => state.terrainFeatures);
  const terrainVisible = useMapStore((state) => state.terrainVisible);
  const terrainTool = useMapStore((state) => state.terrainTool);
  const terrainToolWidth = useMapStore((state) => state.terrainToolWidth);
  const movementClasses = useMapStore((state) => state.movementClasses);
  const selectedUnitId = useMapStore((state) => state.selectedUnitId);
  const placingUnitId = useMapStore((state) => state.placingUnitId);
  const placingUnit = inventory.find((unit) => unit.id === placingUnitId);
  const isochroneMode = useMapStore((state) => state.isochroneMode);
  const isochroneHours = useMapStore((state) => state.isochroneHours);
  const isochroneOpacity = useMapStore((state) => state.isochroneOpacity);
  const kmPerMajorCell = useMapStore((state) => state.kmPerMajorCell);
  const calibration = useMapStore((state) => state.calibration);
  const addCalibrationPoint = useMapStore((state) => state.addCalibrationPoint);
  const placeUnit = useMapStore((state) => state.placeUnit);
  const addTerrainFeature = useMapStore((state) => state.addTerrainFeature);
  const selectUnit = useMapStore((state) => state.selectUnit);
  const mapImage = useImage(map?.dataUrl);
  const selectedUnit = units.find((unit) => unit.id === selectedUnitId);
  const isochroneUnits = useMemo(() => {
    if (isochroneMode === 'all') return units;
    if (isochroneMode === 'selected') return selectedUnit ? [selectedUnit] : [];
    if (isochroneMode === 'color') return selectedUnit ? units.filter((unit) => unit.color === selectedUnit.color) : [];
    return [];
  }, [isochroneMode, units, selectedUnit]);
  const travelGrids = useMemo(() => {
    const grids = new Map();
    if (!map) return grids;
    for (const unit of isochroneUnits) {
      const movementClass = movementClasses.find((item) => item.id === unit.movementClassId) ?? movementClasses[0];
      if (!movementClass) continue;
      grids.set(unit.id, computeTravelGrid(unit, movementClass, terrainFeatures, grid, kmPerMajorCell, map.width, map.height));
    }
    return grids;
  }, [map, isochroneUnits, movementClasses, terrainFeatures, grid, kmPerMajorCell]);

  const fitMap = useCallback(() => {
    if (!map || !size.width || !size.height) return;
    const scale = Math.min((size.width - 48) / map.width, (size.height - 48) / map.height, 1);
    setView({
      scale,
      x: (size.width - map.width * scale) / 2,
      y: (size.height - map.height * scale) / 2,
    });
  }, [map, size]);

  const finishTerrain = useCallback(() => {
    if (!terrainTool) return;
    const closed = TERRAIN_STYLES[terrainTool].closed;
    if (terrainDraft.length < (closed ? 3 : 2)) return;
    addTerrainFeature({
      type: terrainTool,
      points: terrainDraft.flatMap((point) => [point.x, point.y]),
      closed,
      widthCells: terrainToolWidth,
    });
    setTerrainDraft([]);
  }, [terrainTool, terrainDraft, terrainToolWidth, addTerrainFeature]);
  finishTerrainRef.current = finishTerrain;

  useEffect(() => {
    setTerrainDraft([]);
  }, [terrainTool]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    fitMap();
  }, [fitMap]);

  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space' && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)) {
        event.preventDefault();
        setSpacePressed(true);
      }
      if (event.code === 'Enter' && useMapStore.getState().terrainTool) {
        event.preventDefault();
        finishTerrainRef.current();
      }
      if (event.code === 'Escape') {
        setTerrainDraft([]);
        useMapStore.getState().setPlacingUnit(null);
        useMapStore.getState().setTerrainTool(null);
        if (useMapStore.getState().calibration.active) useMapStore.getState().cancelCalibration();
      }
    };
    const keyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    return () => {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
    };
  }, []);

  const toImagePoint = useCallback((clientX: number, clientY: number) => {
    const bounds = containerRef.current?.getBoundingClientRect();
    if (!bounds) return null;
    return {
      x: (clientX - bounds.left - view.x) / view.scale,
      y: (clientY - bounds.top - view.y) / view.scale,
    };
  }, [view]);

  const zoomAt = useCallback((factor: number, pointer?: { x: number; y: number }) => {
    setView((current) => {
      const point = pointer ?? { x: size.width / 2, y: size.height / 2 };
      const nextScale = Math.max(0.02, Math.min(20, current.scale * factor));
      const imagePoint = {
        x: (point.x - current.x) / current.scale,
        y: (point.y - current.y) / current.scale,
      };
      return {
        scale: nextScale,
        x: point.x - imagePoint.x * nextScale,
        y: point.y - imagePoint.y * nextScale,
      };
    });
  }, [size]);

  const calibrationRect = calibration.points.length === 2 ? {
    x: Math.min(calibration.points[0].x, calibration.points[1].x),
    y: Math.min(calibration.points[0].y, calibration.points[1].y),
    width: Math.abs(calibration.points[1].x - calibration.points[0].x),
    height: Math.abs(calibration.points[1].y - calibration.points[0].y),
  } : null;

  const isCrosshair = calibration.active || Boolean(placingUnitId) || Boolean(terrainTool);
  const draftPoints = terrainDraft.flatMap((point) => [point.x, point.y]);

  return (
    <div
      className={`map-canvas ${spacePressed ? 'is-panning' : ''} ${isCrosshair ? 'is-crosshair' : ''}`}
      ref={containerRef}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const unitId = event.dataTransfer.getData('application/x-wargame-inventory-unit');
        const point = toImagePoint(event.clientX, event.clientY);
        if (!terrainTool && unitId && point && map && point.x >= 0 && point.y >= 0 && point.x <= map.width && point.y <= map.height) {
          placeUnit(unitId, point.x, point.y);
        }
      }}
    >
      {!map && (
        <div className="map-empty">
          <div className="empty-emblem"><Icon name="map" size={38} /></div>
          <h2>Your battle map goes here</h2>
          <p>Load a PNG, JPG, or WebP map to begin planning.</p>
          <span>Everything stays in your browser.</span>
        </div>
      )}

      {map && size.width > 0 && (
        <Stage
          ref={stageRef}
          width={size.width}
          height={size.height}
          x={view.x}
          y={view.y}
          scaleX={view.scale}
          scaleY={view.scale}
          draggable={spacePressed && !isCrosshair}
          onDragEnd={(event) => {
            if (event.target === stageRef.current) {
              setView((current) => ({ ...current, x: event.target.x(), y: event.target.y() }));
            }
          }}
          onWheel={(event) => {
            event.evt.preventDefault();
            const pointer = stageRef.current?.getPointerPosition();
            zoomAt(event.evt.deltaY > 0 ? 0.9 : 1.1, pointer ?? undefined);
          }}
          onMouseDown={(event) => {
            if (event.evt.button === 1 && !isCrosshair) {
              event.evt.preventDefault();
              stageRef.current?.draggable(true);
              stageRef.current?.startDrag();
            }
          }}
          onMouseUp={(event) => {
            if (event.evt.button === 1) {
              stageRef.current?.stopDrag();
              stageRef.current?.draggable(spacePressed && !isCrosshair);
              const stage = stageRef.current;
              if (stage) setView((current) => ({ ...current, x: stage.x(), y: stage.y() }));
            }
          }}
          onMouseMove={() => {
            const pointer = stageRef.current?.getPointerPosition();
            if (!pointer) return;
            const x = (pointer.x - view.x) / view.scale;
            const y = (pointer.y - view.y) / view.scale;
            try {
              setHoverCoord(formatGridCoord(pixelToGrid(x, y, grid)));
            } catch {
              setHoverCoord('Outside grid');
            }
            if (isochroneMode !== 'off' && x >= 0 && y >= 0 && x <= map.width && y <= map.height) {
              const estimates = isochroneUnits.map((unit) => ({
                name: unit.name,
                hours: sampleTravelTime(travelGrids.get(unit.id)!, x, y),
              })).sort((a, b) => a.hours - b.hours);
              setTravelTimes(estimates.map((estimate) => `${estimate.name}: ${formatTravelTime(estimate.hours)}`));
            } else {
              setTravelTimes([]);
            }
          }}
          onMouseLeave={() => {
            setHoverCoord('—');
            setTravelTimes([]);
          }}
          onClick={(event) => {
            if (event.evt.button !== 0 || event.target !== stageRef.current && event.target.getLayer()?.name() !== 'map-layer') return;
            const pointer = stageRef.current?.getPointerPosition();
            if (!pointer) return;
            const x = (pointer.x - view.x) / view.scale;
            const y = (pointer.y - view.y) / view.scale;
            if (x < 0 || y < 0 || x > map.width || y > map.height) return;
            if (terrainTool) {
              if (event.evt.detail < 2) setTerrainDraft((points) => [...points, { x, y }]);
            } else if (calibration.active) addCalibrationPoint(x, y);
            else if (placingUnitId) placeUnit(placingUnitId, x, y);
            else selectUnit(null);
          }}
          onDblClick={(event) => {
            if (terrainTool) {
              event.evt.preventDefault();
              finishTerrain();
            }
          }}
        >
          <Layer name="map-layer" listening={false}>
            <Rect width={map.width} height={map.height} fill="#d5ccb7" />
            {mapImage && <Image image={mapImage} width={map.width} height={map.height} />}
          </Layer>
          <Layer listening={false}>
            {terrainVisible && <TerrainLayer features={terrainFeatures} grid={grid} scale={view.scale} />}
          </Layer>
          <Layer listening={false}>
            {gridVisible && (
              <GridOverlay grid={grid} scale={view.scale} stageX={view.x} stageY={view.y} width={size.width} height={size.height} mapWidth={map.width} mapHeight={map.height} />
            )}
          </Layer>
          <Layer listening={false}>
            <IsochroneLayer units={isochroneUnits} travelGrids={travelGrids} hours={isochroneHours} scale={view.scale} opacity={isochroneOpacity} />
          </Layer>
          <Layer>
            {units.map((unit) => <UnitNode key={unit.id} unit={unit} selected={unit.id === selectedUnitId} scale={view.scale} interactive={!isCrosshair} />)}
          </Layer>
          <Layer listening={false}>
            {calibration.points.map((point, index) => (
              <Circle key={index} x={point.x} y={point.y} radius={6 / view.scale} fill="#f2c25c" stroke="#191c18" strokeWidth={2 / view.scale} />
            ))}
            {calibrationRect && <Rect {...calibrationRect} fill="rgba(242, 194, 92, 0.12)" stroke="#f2c25c" strokeWidth={2 / view.scale} dash={[8 / view.scale, 5 / view.scale]} />}
            {terrainTool && terrainDraft.length > 0 && (
              <>
                <Line points={draftPoints} closed={TERRAIN_STYLES[terrainTool].closed && terrainDraft.length >= 3} fill={`${TERRAIN_STYLES[terrainTool].color}44`} stroke={TERRAIN_STYLES[terrainTool].color} strokeWidth={(TERRAIN_STYLES[terrainTool].closed ? 2 : Math.max(2 / view.scale, terrainToolWidth * grid.majorWidth))} dash={[8 / view.scale, 5 / view.scale]} />
                {terrainDraft.map((point, index) => <Circle key={index} x={point.x} y={point.y} radius={4 / view.scale} fill={TERRAIN_STYLES[terrainTool].color} />)}
              </>
            )}
          </Layer>
        </Stage>
      )}

      {map && (
        <>
          <div className="canvas-toolbar">
            <button type="button" onClick={() => zoomAt(0.8)} title="Zoom out">−</button>
            <span>{Math.round(view.scale * 100)}%</span>
            <button type="button" onClick={() => zoomAt(1.25)} title="Zoom in">+</button>
            <button type="button" className="fit-button" onClick={fitMap}>Fit map</button>
          </div>
          <div className="canvas-hints"><Icon name="mouse" size={14} /> Scroll to zoom <i /> Middle-drag or Space + drag to pan</div>
          {travelTimes.length > 0 && (
            <div className="travel-hud"><span>TRAVEL TIME</span>{travelTimes.slice(0, 3).map((time) => <strong key={time}>{time}</strong>)}{travelTimes.length > 3 && <small>+ {travelTimes.length - 3} more</small>}</div>
          )}
          <div className="coordinate-hud"><span>CURSOR</span><strong>{hoverCoord}</strong></div>
        </>
      )}
      {placingUnit && <div className="canvas-mode-banner">Click the map to place {placingUnit.name} · Esc to cancel</div>}
      {terrainTool && <div className="canvas-mode-banner">Drawing {TERRAIN_STYLES[terrainTool].label} · {terrainDraft.length} points · Double-click or Enter to finish</div>}
      {calibration.active && <div className="canvas-mode-banner calibration-banner">Calibration: click {calibration.points.length === 0 ? 'the top-left corner' : calibration.points.length === 1 ? 'the bottom-right corner' : 'to start a new box'} · Esc to cancel</div>}
    </div>
  );
}
