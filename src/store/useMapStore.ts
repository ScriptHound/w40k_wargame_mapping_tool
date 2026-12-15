import { create } from 'zustand';
import { DEFAULT_SYMBOLS, defaultMovementClassForSymbol } from '../core/defaultSymbols';
import { loadFromBrowser, saveToBrowser } from '../core/project';
import { snapToSubCellCenter } from '../core/gridMath';
import { DEFAULT_ISOCHRONE_HOURS, DEFAULT_MOVEMENT_CLASSES } from '../core/isochroneMath';
import type {
  CalibrationState,
  GridConfig,
  IsochroneMode,
  MapImage,
  MovementClass,
  OrderHeader,
  ProjectData,
  SymbolAsset,
  TerrainFeature,
  TerrainType,
  UnitInstance,
} from '../core/types';

interface MapStore extends ProjectData {
  selectedUnitId: string | null;
  placingUnitId: string | null;
  terrainTool: TerrainType | null;
  terrainToolWidth: number;
  calibration: CalibrationState;
  hasHydrated: boolean;
  saveStatus: 'loading' | 'saving' | 'saved' | 'error';
  setMap: (map: MapImage | null) => void;
  setGrid: (grid: GridConfig) => void;
  setGridVisible: (visible: boolean) => void;
  setSnapToGrid: (snap: boolean) => void;
  setDefaultUnitColor: (color: string) => void;
  setIsochroneMode: (mode: IsochroneMode) => void;
  setIsochroneHours: (hours: number[]) => void;
  setIsochroneOpacity: (opacity: number) => void;
  setKmPerMajorCell: (km: number) => void;
  setTerrainTool: (type: TerrainType | null) => void;
  setTerrainToolWidth: (width: number) => void;
  addTerrainFeature: (feature: Omit<TerrainFeature, 'id'>) => void;
  updateTerrainFeature: (id: string, changes: Partial<Omit<TerrainFeature, 'id'>>) => void;
  removeTerrainFeature: (id: string) => void;
  setTerrainVisible: (visible: boolean) => void;
  updateMovementClass: (id: string, changes: Partial<Omit<MovementClass, 'id'>>) => void;
  updateHeader: (header: Partial<OrderHeader>) => void;
  addSymbols: (symbols: SymbolAsset[]) => void;
  removeSymbol: (id: string) => void;
  addInventoryUnit: (symbolId: string) => string;
  placeUnit: (id: string, x: number, y: number) => void;
  returnToInventory: (id: string) => void;
  updateUnit: (id: string, changes: Partial<Omit<UnitInstance, 'id'>>) => void;
  moveUnit: (id: string, x: number, y: number) => void;
  deleteUnit: (id: string) => void;
  duplicateUnit: (id: string) => void;
  selectUnit: (id: string | null) => void;
  setPlacingUnit: (id: string | null) => void;
  startCalibration: () => void;
  cancelCalibration: () => void;
  addCalibrationPoint: (x: number, y: number) => void;
  resetCalibrationPoints: () => void;
  loadProject: (project: ProjectData) => void;
  hydrate: () => Promise<void>;
}

const initialGrid: GridConfig = {
  originX: 0,
  originY: 0,
  majorWidth: 200,
  majorHeight: 200,
  subdivisions: 10,
  color: '#f2c25c',
  startColumn: 2,
  startRow: 10,
  sector: 'α',
};

export const useMapStore = create<MapStore>((set, get) => ({
  version: 1,
  map: null,
  grid: initialGrid,
  symbols: DEFAULT_SYMBOLS,
  inventory: [],
  units: [],
  terrainFeatures: [],
  terrainVisible: true,
  movementClasses: DEFAULT_MOVEMENT_CLASSES,
  header: {
    day: 'DAY 0',
    commander: 'NOB 18, GRUBZAG',
    waaaghName: "BLUDKLAW'S WAAAGH!",
    intent: '',
  },
  snapToGrid: true,
  gridVisible: true,
  defaultUnitColor: '#e05b4b',
  isochroneMode: 'off',
  isochroneHours: DEFAULT_ISOCHRONE_HOURS,
  isochroneOpacity: 0.05,
  kmPerMajorCell: 50,
  selectedUnitId: null,
  placingUnitId: null,
  terrainTool: null,
  terrainToolWidth: 0.2,
  calibration: { active: false, points: [] },
  hasHydrated: false,
  saveStatus: 'loading',
  setMap: (map) => set({ map }),
  setGrid: (grid) => set({ grid }),
  setGridVisible: (gridVisible) => set({ gridVisible }),
  setSnapToGrid: (snapToGrid) => set({ snapToGrid }),
  setDefaultUnitColor: (defaultUnitColor) => set({ defaultUnitColor }),
  setIsochroneMode: (isochroneMode) => set({ isochroneMode }),
  setIsochroneHours: (isochroneHours) => set({ isochroneHours }),
  setIsochroneOpacity: (isochroneOpacity) => set({ isochroneOpacity }),
  setKmPerMajorCell: (kmPerMajorCell) => set({ kmPerMajorCell }),
  setTerrainTool: (terrainTool) => set({ terrainTool, placingUnitId: null, calibration: { active: false, points: [] } }),
  setTerrainToolWidth: (terrainToolWidth) => set({ terrainToolWidth }),
  addTerrainFeature: (feature) => set((state) => ({
    terrainFeatures: [...state.terrainFeatures, { ...feature, id: crypto.randomUUID() }],
  })),
  updateTerrainFeature: (id, changes) => set((state) => ({
    terrainFeatures: state.terrainFeatures.map((feature) => feature.id === id ? { ...feature, ...changes } : feature),
  })),
  removeTerrainFeature: (id) => set((state) => ({
    terrainFeatures: state.terrainFeatures.filter((feature) => feature.id !== id),
  })),
  setTerrainVisible: (terrainVisible) => set({ terrainVisible }),
  updateMovementClass: (id, changes) => set((state) => ({
    movementClasses: state.movementClasses.map((movementClass) => movementClass.id === id ? { ...movementClass, ...changes } : movementClass),
  })),
  updateHeader: (header) => set((state) => ({ header: { ...state.header, ...header } })),
  addSymbols: (symbols) => set((state) => ({ symbols: [...state.symbols, ...symbols] })),
  removeSymbol: (id) => set((state) => ({ symbols: state.symbols.filter((symbol) => symbol.id !== id) })),
  addInventoryUnit: (symbolId) => {
    const state = get();
    const symbol = state.symbols.find((item) => item.id === symbolId);
    if (!symbol) throw new Error('Symbol not found');
    const count = [...state.inventory, ...state.units].filter((unit) => unit.symbolId === symbolId).length + 1;
    const id = crypto.randomUUID();
    const unit: UnitInstance = {
      id,
      symbolId,
      name: `${symbol.label} ${count}`,
      x: 0,
      y: 0,
      action: '',
      notes: '',
      color: state.defaultUnitColor,
      upperLabel: '',
      movementClassId: defaultMovementClassForSymbol(symbolId),
    };
    set({ inventory: [...state.inventory, unit], selectedUnitId: id, placingUnitId: null });
    return id;
  },
  placeUnit: (id, x, y) => {
    const state = get();
    const unit = state.inventory.find((item) => item.id === id);
    if (!unit) return;
    const point = state.snapToGrid ? snapToSubCellCenter(x, y, state.grid) : { x, y };
    set({
      inventory: state.inventory.filter((item) => item.id !== id),
      units: [...state.units, { ...unit, ...point }],
      selectedUnitId: id,
      placingUnitId: null,
    });
  },
  returnToInventory: (id) => {
    const state = get();
    const unit = state.units.find((item) => item.id === id);
    if (!unit) return;
    set({
      units: state.units.filter((item) => item.id !== id),
      inventory: [...state.inventory, { ...unit, x: 0, y: 0 }],
      selectedUnitId: id,
      placingUnitId: null,
    });
  },
  updateUnit: (id, changes) => set((state) => ({
    inventory: state.inventory.map((unit) => unit.id === id ? { ...unit, ...changes } : unit),
    units: state.units.map((unit) => unit.id === id ? { ...unit, ...changes } : unit),
  })),
  moveUnit: (id, x, y) => {
    const state = get();
    const point = state.snapToGrid ? snapToSubCellCenter(x, y, state.grid) : { x, y };
    set({ units: state.units.map((unit) => unit.id === id ? { ...unit, ...point } : unit) });
  },
  deleteUnit: (id) => set((state) => ({
    inventory: state.inventory.filter((unit) => unit.id !== id),
    units: state.units.filter((unit) => unit.id !== id),
    selectedUnitId: state.selectedUnitId === id ? null : state.selectedUnitId,
    placingUnitId: state.placingUnitId === id ? null : state.placingUnitId,
  })),
  duplicateUnit: (id) => {
    const state = get();
    const placed = state.units.find((unit) => unit.id === id);
    const source = placed ?? state.inventory.find((unit) => unit.id === id);
    if (!source) return;
    const copy = {
      ...source,
      id: crypto.randomUUID(),
      name: `${source.name} copy`,
      x: placed ? source.x + state.grid.majorWidth / state.grid.subdivisions : 0,
      y: placed ? source.y + state.grid.majorHeight / state.grid.subdivisions : 0,
    };
    set(placed
      ? { units: [...state.units, copy], selectedUnitId: copy.id }
      : { inventory: [...state.inventory, copy], selectedUnitId: copy.id });
  },
  selectUnit: (selectedUnitId) => set({ selectedUnitId }),
  setPlacingUnit: (placingUnitId) => set({
    placingUnitId,
    selectedUnitId: placingUnitId ?? get().selectedUnitId,
    terrainTool: null,
    calibration: { active: false, points: [] },
  }),
  startCalibration: () => set({ calibration: { active: true, points: [] }, placingUnitId: null, terrainTool: null, selectedUnitId: null }),
  cancelCalibration: () => set({ calibration: { active: false, points: [] } }),
  addCalibrationPoint: (x, y) => set((state) => {
    if (!state.calibration.active) return state;
    const points = state.calibration.points.length >= 2
      ? [{ x, y }]
      : [...state.calibration.points, { x, y }];
    return { calibration: { active: true, points } };
  }),
  resetCalibrationPoints: () => set((state) => ({ calibration: { ...state.calibration, points: [] } })),
  loadProject: (project) => set({
    ...project,
    selectedUnitId: null,
    placingUnitId: null,
    terrainTool: null,
    calibration: { active: false, points: [] },
  }),
  hydrate: async () => {
    try {
      const project = await loadFromBrowser();
      if (project) get().loadProject(project);
      set({ hasHydrated: true, saveStatus: 'saved' });
    } catch {
      set({ hasHydrated: true, saveStatus: 'error' });
    }
  },
}));

export function getProjectData(state: MapStore): ProjectData {
  return {
    version: 1,
    map: state.map,
    grid: state.grid,
    symbols: state.symbols,
    inventory: state.inventory,
    units: state.units,
    terrainFeatures: state.terrainFeatures,
    terrainVisible: state.terrainVisible,
    movementClasses: state.movementClasses,
    header: state.header,
    snapToGrid: state.snapToGrid,
    gridVisible: state.gridVisible,
    defaultUnitColor: state.defaultUnitColor,
    isochroneMode: state.isochroneMode,
    isochroneHours: state.isochroneHours,
    isochroneOpacity: state.isochroneOpacity,
    kmPerMajorCell: state.kmPerMajorCell,
  };
}

export function setupBrowserPersistence(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let previous = getProjectData(useMapStore.getState());

  return useMapStore.subscribe((state) => {
    if (!state.hasHydrated) return;
    const project = getProjectData(state);
    const changed = Object.keys(project).some((key) => project[key as keyof ProjectData] !== previous[key as keyof ProjectData]);
    previous = project;
    if (!changed) return;

    window.clearTimeout(timer);
    useMapStore.setState({ saveStatus: 'saving' });
    timer = window.setTimeout(async () => {
      try {
        await saveToBrowser(getProjectData(useMapStore.getState()));
        useMapStore.setState({ saveStatus: 'saved' });
      } catch {
        useMapStore.setState({ saveStatus: 'error' });
      }
    }, 500);
  });
}
