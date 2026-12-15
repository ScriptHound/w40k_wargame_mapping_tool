import { useEffect, useState } from 'react';
import { TERRAIN_STYLES } from '../core/terrainStyles';
import type { TerrainType } from '../core/types';
import { useMapStore } from '../store/useMapStore';
import { Icon } from './Icon';

const TERRAIN_TYPES = Object.keys(TERRAIN_STYLES) as TerrainType[];

export function IsochronePanel() {
  const mode = useMapStore((state) => state.isochroneMode);
  const hours = useMapStore((state) => state.isochroneHours);
  const opacity = useMapStore((state) => state.isochroneOpacity);
  const kmPerMajorCell = useMapStore((state) => state.kmPerMajorCell);
  const movementClasses = useMapStore((state) => state.movementClasses);
  const setMode = useMapStore((state) => state.setIsochroneMode);
  const setHours = useMapStore((state) => state.setIsochroneHours);
  const setOpacity = useMapStore((state) => state.setIsochroneOpacity);
  const setKmPerMajorCell = useMapStore((state) => state.setKmPerMajorCell);
  const updateMovementClass = useMapStore((state) => state.updateMovementClass);
  const [timeBands, setTimeBands] = useState(hours.join(', '));
  const [error, setError] = useState('');

  useEffect(() => {
    setTimeBands(hours.join(', '));
  }, [hours]);

  const applyTimeBands = () => {
    const values = timeBands.split(/[\s,]+/).filter(Boolean).map(Number);
    if (!values.length || values.some((value) => !Number.isFinite(value) || value <= 0)) {
      setError('Enter positive hours, for example: 6, 12, 24, 48');
      return;
    }
    setHours([...new Set(values)].sort((a, b) => a - b));
    setError('');
  };

  return (
    <section className="panel-section isochrone-section">
      <div className="section-heading"><div><Icon name="map" /><h2>Isochrones</h2></div></div>
      <label className="field"><span>Layer visibility</span>
        <select value={mode} onChange={(event) => setMode(event.target.value as typeof mode)} aria-label="Isochrone layer visibility">
          <option value="off">Hidden</option>
          <option value="selected">Selected unit</option>
          <option value="all">All deployed units</option>
          <option value="color">Same color (team)</option>
        </select>
      </label>
      <label className="field opacity-field">
        <span className="opacity-label"><span>Isochrone fill opacity</span><output>{Math.round(opacity * 100)}%</output></span>
        <input type="range" min="0" max="100" step="1" value={Math.round(opacity * 100)} onChange={(event) => setOpacity(Number(event.target.value) / 100)} aria-label="Isochrone fill opacity" />
      </label>
      <label className="field"><span>Grid major-cell distance (km)</span><input type="number" min="0.1" step="1" value={kmPerMajorCell} onChange={(event) => {
        const value = Number(event.target.value);
        if (Number.isFinite(value) && value > 0) setKmPerMajorCell(value);
      }} /><small className="field-help">All pathfinding distances derive from the calibrated grid.</small></label>
      <label className="field"><span>Time contours (hours)</span><input value={timeBands} onChange={(event) => setTimeBands(event.target.value)} onBlur={applyTimeBands} onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur();
      }} placeholder="6, 12, 24, 48" /></label>
      {error && <p className="form-error">{error}</p>}

      <div className="category-heading"><h3>Movement rates · km/day</h3></div>
      <div className="movement-classes">
        {movementClasses.map((movementClass) => (
          <details className="movement-class" key={movementClass.id}>
            <summary>{movementClass.name}<Icon name="chevron" size={12} /></summary>
            <div className="movement-rates">
              {TERRAIN_TYPES.map((terrain) => (
                <label key={terrain}><span>{TERRAIN_STYLES[terrain].label.replace(' region', '')}</span><input type="number" min="0" step="0.5" value={movementClass.rates[terrain]} onChange={(event) => {
                  const value = Number(event.target.value);
                  if (Number.isFinite(value) && value >= 0) updateMovementClass(movementClass.id, { rates: { ...movementClass.rates, [terrain]: value } });
                }} aria-label={`${movementClass.name} ${TERRAIN_STYLES[terrain].label} km per day`} /></label>
              ))}
            </div>
          </details>
        ))}
      </div>
      <p className="section-help category-help">A rate of 0 blocks movement through that terrain. Unmarked cells use Rough region rates.</p>
    </section>
  );
}
