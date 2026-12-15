export interface SymbolAsset {
  id: string;
  label: string;
  dataUrl: string;
  defaultWidth: number;
  builtIn?: boolean;
}

export type TerrainType = 'rough' | 'highway' | 'road' | 'railroad' | 'city';

export interface TerrainFeature {
  id: string;
  type: TerrainType;
  points: number[];
  closed: boolean;
  widthCells: number;
}

export interface MovementClass {
  id: string;
  name: string;
  rates: Record<TerrainType, number>;
}

export interface UnitInstance {
  id: string;
  symbolId: string;
  name: string;
  x: number;
  y: number;
  action: string;
  notes: string;
  color: string;
  upperLabel: string;
  movementClassId: string;
}

export type IsochroneMode = 'off' | 'selected' | 'all' | 'color';

export interface OrderHeader {
  day: string;
  commander: string;
  waaaghName: string;
  intent: string;
}

export interface GridConfig {
  originX: number;
  originY: number;
  majorWidth: number;
  majorHeight: number;
  subdivisions: number;
  color: string;
  startColumn: number;
  startRow: number;
  sector: string;
}

export interface GridCoordinate {
  sector: string;
  column: string;
  row: number;
  columnIndex: number;
  rowIndex: number;
  subColumn: number;
  subRow: number;
}

export interface MapImage {
  dataUrl: string;
  name: string;
  width: number;
  height: number;
}

export interface CalibrationState {
  active: boolean;
  points: Array<{ x: number; y: number }>;
}

export interface ProjectData {
  version: 1;
  map: MapImage | null;
  grid: GridConfig;
  symbols: SymbolAsset[];
  inventory: UnitInstance[];
  units: UnitInstance[];
  terrainFeatures: TerrainFeature[];
  terrainVisible: boolean;
  movementClasses: MovementClass[];
  header: OrderHeader;
  snapToGrid: boolean;
  gridVisible: boolean;
  defaultUnitColor: string;
  isochroneMode: IsochroneMode;
  isochroneHours: number[];
  isochroneOpacity: number;
  kmPerMajorCell: number;
}

export interface PersistedProject extends Omit<ProjectData, 'map'> {
  savedAt: string;
}
