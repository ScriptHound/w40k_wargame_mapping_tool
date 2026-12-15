import { useEffect, useState } from 'react';
import { indexToAlpha, parseCellLabel } from '../core/gridMath';
import { useMapStore } from '../store/useMapStore';
import { Icon } from './Icon';

export function CalibrationBar() {
  const grid = useMapStore((state) => state.grid);
  const calibration = useMapStore((state) => state.calibration);
  const gridVisible = useMapStore((state) => state.gridVisible);
  const snapToGrid = useMapStore((state) => state.snapToGrid);
  const setGrid = useMapStore((state) => state.setGrid);
  const setGridVisible = useMapStore((state) => state.setGridVisible);
  const setSnapToGrid = useMapStore((state) => state.setSnapToGrid);
  const startCalibration = useMapStore((state) => state.startCalibration);
  const cancelCalibration = useMapStore((state) => state.cancelCalibration);
  const resetCalibrationPoints = useMapStore((state) => state.resetCalibrationPoints);
  const [spanCols, setSpanCols] = useState('1');
  const [spanRows, setSpanRows] = useState('1');
  const [startCell, setStartCell] = useState(`${grid.sector} ${indexToAlpha(grid.startColumn)}${grid.startRow}`);
  const [error, setError] = useState('');

  useEffect(() => {
    if (calibration.active) {
      setStartCell(`${grid.sector} ${indexToAlpha(grid.startColumn)}${grid.startRow}`);
      setError('');
    }
  }, [calibration.active, grid.sector, grid.startColumn, grid.startRow]);

  const applyCalibration = () => {
    if (calibration.points.length !== 2) {
      setError('Click two opposite corners on the map first.');
      return;
    }
    const columns = Number(spanCols);
    const rows = Number(spanRows);
    if (!Number.isInteger(columns) || columns < 1 || !Number.isInteger(rows) || rows < 1) {
      setError('Column and row spans must be whole numbers greater than zero.');
      return;
    }
    try {
      const start = parseCellLabel(startCell);
      const [first, second] = calibration.points;
      const width = Math.abs(second.x - first.x);
      const height = Math.abs(second.y - first.y);
      if (width < 1 || height < 1) throw new Error('The calibration box is too small.');
      setGrid({
        ...grid,
        originX: Math.min(first.x, second.x),
        originY: Math.min(first.y, second.y),
        majorWidth: width / columns,
        majorHeight: height / rows,
        startColumn: start.columnIndex,
        startRow: start.row,
        sector: start.sector,
      });
      setGridVisible(true);
      cancelCalibration();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Invalid calibration');
    }
  };

  const nudge = (axis: 'originX' | 'originY', amount: number) => {
    setGrid({ ...grid, [axis]: Math.round((grid[axis] + amount) * 10) / 10 });
  };

  return (
    <section className="panel-section calibration-section">
      <div className="section-heading">
        <div><Icon name="grid" /><h2>Grid</h2></div>
        <label className="switch" title="Show or hide the grid">
          <input type="checkbox" checked={gridVisible} onChange={(event) => setGridVisible(event.target.checked)} />
          <span />
        </label>
      </div>

      {!calibration.active ? (
        <>
          <div className="grid-readout">
            <span>Top-left reference</span>
            <strong>{grid.sector} {indexToAlpha(grid.startColumn)}{grid.startRow}</strong>
            <small>{grid.majorWidth.toFixed(1)} × {grid.majorHeight.toFixed(1)} px · {grid.subdivisions} × {grid.subdivisions} subcells</small>
          </div>
          <button type="button" className="button secondary full-width" onClick={startCalibration}><Icon name="grid" /> Calibrate grid</button>
          <label className="color-field">
            <span>Grid color</span>
            <span className="color-control">
              <input type="color" value={grid.color} onChange={(event) => setGrid({ ...grid, color: event.target.value })} aria-label="Grid color" />
              <code>{grid.color.toUpperCase()}</code>
            </span>
          </label>
          <div className="nudge-block">
            <span>Fine-tune origin <small>0.1 px</small></span>
            <div className="nudge-controls">
              <button type="button" onClick={() => nudge('originX', -0.1)} title="Nudge left">←</button>
              <button type="button" onClick={() => nudge('originY', -0.1)} title="Nudge up">↑</button>
              <button type="button" onClick={() => nudge('originY', 0.1)} title="Nudge down">↓</button>
              <button type="button" onClick={() => nudge('originX', 0.1)} title="Nudge right">→</button>
            </div>
          </div>
          <label className="field compact-field">
            <span>Subcells per major cell</span>
            <input type="number" min="1" max="26" value={grid.subdivisions} onChange={(event) => {
              const value = Math.max(1, Math.min(26, Number(event.target.value)));
              if (Number.isInteger(value)) setGrid({ ...grid, subdivisions: value });
            }} />
          </label>
          <label className="check-row">
            <input type="checkbox" checked={snapToGrid} onChange={(event) => setSnapToGrid(event.target.checked)} />
            <span><strong>Snap to subcell centers</strong><small>When placing and moving units</small></span>
          </label>
        </>
      ) : (
        <div className="calibration-form">
          <div className="calibration-progress">
            <span className={calibration.points.length >= 1 ? 'complete' : 'current'}>1</span><i />
            <span className={calibration.points.length >= 2 ? 'complete' : calibration.points.length === 1 ? 'current' : ''}>2</span>
            <p>{calibration.points.length === 0 ? 'Select top-left corner' : calibration.points.length === 1 ? 'Select bottom-right corner' : 'Confirm the selected area'}</p>
          </div>
          <div className="field-row">
            <label className="field"><span>Columns spanned</span><input type="number" min="1" step="1" value={spanCols} onChange={(event) => setSpanCols(event.target.value)} /></label>
            <label className="field"><span>Rows spanned</span><input type="number" min="1" step="1" value={spanRows} onChange={(event) => setSpanRows(event.target.value)} /></label>
          </div>
          <label className="field"><span>Top-left cell label</span><input value={startCell} onChange={(event) => setStartCell(event.target.value)} placeholder="α C10" /></label>
          {error && <p className="form-error">{error}</p>}
          <button type="button" className="button primary full-width" disabled={calibration.points.length !== 2} onClick={applyCalibration}><Icon name="check" /> Apply calibration</button>
          <div className="button-row">
            <button type="button" className="button text-button" onClick={resetCalibrationPoints}>Reset points</button>
            <button type="button" className="button text-button" onClick={cancelCalibration}>Cancel</button>
          </div>
        </div>
      )}
    </section>
  );
}
