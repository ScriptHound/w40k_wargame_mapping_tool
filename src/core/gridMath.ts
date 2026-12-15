import type { GridConfig, GridCoordinate } from './types';

const positiveModulo = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;

export function splitSubCellIndex(index: number, subdivisions: number): { majorIndex: number; subIndex: number } {
  return {
    majorIndex: Math.floor(index / subdivisions),
    subIndex: positiveModulo(index, subdivisions),
  };
}

export function indexToAlpha(index: number): string {
  if (!Number.isInteger(index) || index < 0) {
    throw new RangeError('Column index must be a non-negative integer');
  }

  let value = index + 1;
  let label = '';
  while (value > 0) {
    value -= 1;
    label = String.fromCharCode(65 + (value % 26)) + label;
    value = Math.floor(value / 26);
  }
  return label;
}

export function alphaToIndex(label: string): number {
  if (!/^[A-Za-z]+$/.test(label)) {
    throw new Error('Column label must contain letters only');
  }

  return [...label.toUpperCase()].reduce((value, letter) => value * 26 + letter.charCodeAt(0) - 64, 0) - 1;
}

export function parseCellLabel(label: string): { columnIndex: number; row: number; sector: string } {
  const match = label.trim().match(/^(?:(\p{L})\s+)?([A-Za-z]+)\s*(\d+)$/u);
  if (!match) {
    throw new Error('Use a cell label such as α C10 or C10');
  }

  return {
    sector: match[1] ?? 'α',
    columnIndex: alphaToIndex(match[2]),
    row: Number(match[3]),
  };
}

export function pixelToGrid(x: number, y: number, grid: GridConfig): GridCoordinate {
  const minorWidth = grid.majorWidth / grid.subdivisions;
  const minorHeight = grid.majorHeight / grid.subdivisions;
  const localX = x - grid.originX;
  const localY = y - grid.originY;
  const majorColumn = Math.floor(localX / grid.majorWidth);
  const majorRow = Math.floor(localY / grid.majorHeight);
  const subColumn = Math.floor(positiveModulo(localX, grid.majorWidth) / minorWidth);
  const subRow = Math.floor(positiveModulo(localY, grid.majorHeight) / minorHeight);

  return {
    sector: grid.sector,
    column: indexToAlpha(grid.startColumn + majorColumn),
    row: grid.startRow + majorRow,
    columnIndex: grid.startColumn + majorColumn,
    rowIndex: grid.startRow + majorRow,
    subColumn: Math.min(subColumn, grid.subdivisions - 1),
    subRow: Math.min(subRow, grid.subdivisions - 1),
  };
}

export function formatGridCoord(coordinate: GridCoordinate, includeSubCell = true): string {
  const major = `${coordinate.sector} ${coordinate.column}${coordinate.row}`;
  if (!includeSubCell) return major;
  return `${major} ${String.fromCharCode(97 + coordinate.subColumn)}${coordinate.subRow}`;
}

export function snapToSubCellCenter(x: number, y: number, grid: GridConfig): { x: number; y: number } {
  const minorWidth = grid.majorWidth / grid.subdivisions;
  const minorHeight = grid.majorHeight / grid.subdivisions;
  return {
    x: grid.originX + (Math.floor((x - grid.originX) / minorWidth) + 0.5) * minorWidth,
    y: grid.originY + (Math.floor((y - grid.originY) / minorHeight) + 0.5) * minorHeight,
  };
}

export function gridCenterLabel(label: string): string {
  const { sector, columnIndex, row } = parseCellLabel(label);
  return `${sector} ${indexToAlpha(columnIndex)}${row}`;
}
