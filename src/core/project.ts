import { get, set } from 'idb-keyval';
import { DEFAULT_SYMBOLS, defaultMovementClassForSymbol } from './defaultSymbols';
import { DEFAULT_ISOCHRONE_HOURS, DEFAULT_MOVEMENT_CLASSES } from './isochroneMath';
import type { MapImage, PersistedProject, ProjectData, TerrainFeature, UnitInstance } from './types';

const PROJECT_KEY = 'waaagh-planner-project-v1';
const MAP_KEY = 'waaagh-planner-map-v1';

export async function saveToBrowser(project: ProjectData): Promise<void> {
  const { map, ...data } = project;
  const persisted: PersistedProject = { ...data, savedAt: new Date().toISOString() };
  await set(PROJECT_KEY, persisted);
  await set(MAP_KEY, map);
}

export async function loadFromBrowser(): Promise<ProjectData | null> {
  const project = await get<PersistedProject>(PROJECT_KEY);
  if (!project) return null;
  const map = await get<MapImage | null>(MAP_KEY);
  return validateProject({ ...project, map: map ?? null });
}

export function validateProject(value: unknown): ProjectData {
  if (!value || typeof value !== 'object') throw new Error('This file does not contain a project');
  const project = value as Partial<ProjectData>;
  if (project.version !== 1) throw new Error('Unsupported project version');
  if (!project.grid || !Array.isArray(project.units) || !Array.isArray(project.symbols) || !project.header) {
    throw new Error('The project is missing required data');
  }
  if (project.grid.majorWidth <= 0 || project.grid.majorHeight <= 0 || project.grid.subdivisions < 1) {
    throw new Error('The project has an invalid grid');
  }

  const symbols = [...DEFAULT_SYMBOLS, ...project.symbols.filter((symbol) => !symbol.builtIn)];
  const migrateUnit = (unit: UnitInstance): UnitInstance => ({
    ...unit,
    color: unit.color ?? '#e05b4b',
    upperLabel: unit.upperLabel ?? '',
    movementClassId: unit.movementClassId ?? defaultMovementClassForSymbol(unit.symbolId),
  });
  const terrainFeatures = Array.isArray(project.terrainFeatures)
    ? project.terrainFeatures.map((feature) => ({
      ...feature,
      closed: feature.closed ?? ['rough', 'city'].includes(feature.type),
      widthCells: feature.widthCells > 0 ? feature.widthCells : 0.2,
    }))
    : [];
  const hours = project.isochroneHours?.filter((hour) => Number.isFinite(hour) && hour > 0);

  return {
    version: 1,
    map: project.map ?? null,
    grid: { ...project.grid, color: project.grid.color ?? '#f2c25c' },
    symbols,
    inventory: Array.isArray(project.inventory) ? project.inventory.map(migrateUnit) : [],
    units: project.units.map(migrateUnit),
    terrainFeatures: terrainFeatures as TerrainFeature[],
    terrainVisible: project.terrainVisible ?? true,
    movementClasses: Array.isArray(project.movementClasses)
      ? project.movementClasses.map((movementClass) => ({
        ...movementClass,
        rates: {
          ...(DEFAULT_MOVEMENT_CLASSES.find((item) => item.id === movementClass.id)?.rates ?? DEFAULT_MOVEMENT_CLASSES[0].rates),
          ...movementClass.rates,
        },
      }))
      : DEFAULT_MOVEMENT_CLASSES,
    header: project.header,
    snapToGrid: project.snapToGrid ?? true,
    gridVisible: project.gridVisible ?? true,
    defaultUnitColor: project.defaultUnitColor ?? '#e05b4b',
    isochroneMode: project.isochroneMode ?? 'off',
    isochroneHours: hours?.length ? hours : DEFAULT_ISOCHRONE_HOURS,
    isochroneOpacity: typeof project.isochroneOpacity === 'number' && project.isochroneOpacity >= 0 && project.isochroneOpacity <= 1 ? project.isochroneOpacity : 0.05,
    kmPerMajorCell: project.kmPerMajorCell && project.kmPerMajorCell > 0 ? project.kmPerMajorCell : 50,
  };
}
