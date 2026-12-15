import { Shape } from 'react-konva';
import { indexToAlpha, splitSubCellIndex } from '../core/gridMath';
import type { GridConfig } from '../core/types';

interface GridOverlayProps {
  grid: GridConfig;
  scale: number;
  stageX: number;
  stageY: number;
  width: number;
  height: number;
  mapWidth: number;
  mapHeight: number;
}

export function GridOverlay({ grid, scale, stageX, stageY, width, height, mapWidth, mapHeight }: GridOverlayProps) {
  return (
    <Shape
      listening={false}
      clipX={0}
      clipY={0}
      clipWidth={mapWidth}
      clipHeight={mapHeight}
      sceneFunc={(context) => {
        const left = Math.max(0, -stageX / scale);
        const top = Math.max(0, -stageY / scale);
        const right = Math.min(mapWidth, (width - stageX) / scale);
        const bottom = Math.min(mapHeight, (height - stageY) / scale);
        if (right <= left || bottom <= top) return;

        context.beginPath();
        context.rect(0, 0, mapWidth, mapHeight);
        context.clip();

        const minorWidth = grid.majorWidth / grid.subdivisions;
        const minorHeight = grid.majorHeight / grid.subdivisions;
        const showMinor = Math.min(minorWidth, minorHeight) * scale >= 20;
        const firstColumn = Math.floor((left - grid.originX) / grid.majorWidth);
        const lastColumn = Math.ceil((right - grid.originX) / grid.majorWidth);
        const firstRow = Math.floor((top - grid.originY) / grid.majorHeight);
        const lastRow = Math.ceil((bottom - grid.originY) / grid.majorHeight);

        context.beginPath();
        for (let column = firstColumn; column <= lastColumn; column += 1) {
          const x = grid.originX + column * grid.majorWidth;
          context.moveTo(x, top);
          context.lineTo(x, bottom);
        }
        for (let row = firstRow; row <= lastRow; row += 1) {
          const y = grid.originY + row * grid.majorHeight;
          context.moveTo(left, y);
          context.lineTo(right, y);
        }
        context.setAttr('strokeStyle', grid.color);
        context.setAttr('globalAlpha', 0.65);
        context.setAttr('lineWidth', 1.25 / scale);
        context.stroke();

        if (showMinor) {
          context.beginPath();
          const startX = Math.floor((left - grid.originX) / minorWidth);
          const endX = Math.ceil((right - grid.originX) / minorWidth);
          const startY = Math.floor((top - grid.originY) / minorHeight);
          const endY = Math.ceil((bottom - grid.originY) / minorHeight);
          for (let index = startX; index <= endX; index += 1) {
            if (index % grid.subdivisions === 0) continue;
            const x = grid.originX + index * minorWidth;
            context.moveTo(x, top);
            context.lineTo(x, bottom);
          }
          for (let index = startY; index <= endY; index += 1) {
            if (index % grid.subdivisions === 0) continue;
            const y = grid.originY + index * minorHeight;
            context.moveTo(left, y);
            context.lineTo(right, y);
          }
          context.setAttr('strokeStyle', grid.color);
          context.setAttr('globalAlpha', 0.3);
          context.setAttr('lineWidth', 0.7 / scale);
          context.stroke();
        }

        const showSubCellLabels = minorWidth * scale >= 55 && minorHeight * scale >= 18;
        context.setAttr('fillStyle', grid.color);
        context.setAttr('globalAlpha', 1);
        context.setAttr('textBaseline', 'top');

        if (showSubCellLabels) {
          context.setAttr('font', `${9 / scale}px ui-monospace, monospace`);
          const startX = Math.floor((left - grid.originX) / minorWidth);
          const endX = Math.ceil((right - grid.originX) / minorWidth);
          const startY = Math.floor((top - grid.originY) / minorHeight);
          const endY = Math.ceil((bottom - grid.originY) / minorHeight);
          for (let column = startX; column < endX; column += 1) {
            const { majorIndex: majorColumn, subIndex: subColumn } = splitSubCellIndex(column, grid.subdivisions);
            const columnIndex = grid.startColumn + majorColumn;
            if (columnIndex < 0) continue;
            for (let row = startY; row < endY; row += 1) {
              const { majorIndex: majorRow, subIndex: subRow } = splitSubCellIndex(row, grid.subdivisions);
              const x = grid.originX + column * minorWidth;
              const y = grid.originY + row * minorHeight;
              const majorLabel = `${grid.sector} ${indexToAlpha(columnIndex)}${grid.startRow + majorRow}`;
              const subCellLabel = `${String.fromCharCode(97 + subColumn)}${subRow}`;
              context.fillText(`${majorLabel} ${subCellLabel}`, x + 3 / scale, y + 3 / scale);
            }
          }
        } else if (grid.majorWidth * scale >= 45 && grid.majorHeight * scale >= 30) {
          context.setAttr('font', `${11 / scale}px ui-monospace, monospace`);
          for (let column = firstColumn; column < lastColumn; column += 1) {
            const columnIndex = grid.startColumn + column;
            if (columnIndex < 0) continue;
            for (let row = firstRow; row < lastRow; row += 1) {
              const x = grid.originX + column * grid.majorWidth;
              const y = grid.originY + row * grid.majorHeight;
              context.fillText(`${grid.sector} ${indexToAlpha(columnIndex)}${grid.startRow + row}`, x + 4 / scale, y + 4 / scale);
            }
          }
        }
      }}
    />
  );
}
