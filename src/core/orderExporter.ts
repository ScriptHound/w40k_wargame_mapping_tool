import { formatGridCoord, pixelToGrid } from './gridMath';
import type { GridConfig, OrderHeader, UnitInstance } from './types';

export function generateOrdersText(header: OrderHeader, units: UnitInstance[], grid: GridConfig): string {
  const lines = [
    `ORDERS - ${header.day} - ${header.commander}`,
    `INTENT: ${header.intent}`,
    '',
    `NAME: ${header.waaaghName}`,
    '',
  ];

  units.forEach((unit, index) => {
    const coordinate = formatGridCoord(pixelToGrid(unit.x, unit.y, grid));
    lines.push(`${index + 1}. ${unit.name} | ${unit.action} | ${coordinate} | ${unit.notes}`);
  });

  return `${lines.join('\n')}\n`;
}

export function ordersFileName(day: string, extension: 'txt' | 'csv' = 'txt'): string {
  const slug = day.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'turn';
  return `${slug}_orders.${extension}`;
}
