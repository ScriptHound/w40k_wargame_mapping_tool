import { TERRAIN_STYLES } from '../core/terrainStyles';
import type { TerrainType } from '../core/types';
import { useMapStore } from '../store/useMapStore';
import { Icon } from './Icon';

const TOOLS = Object.entries(TERRAIN_STYLES) as Array<[TerrainType, (typeof TERRAIN_STYLES)[TerrainType]]>;

export function TerrainPanel() {
  const features = useMapStore((state) => state.terrainFeatures);
  const visible = useMapStore((state) => state.terrainVisible);
  const tool = useMapStore((state) => state.terrainTool);
  const widthCells = useMapStore((state) => state.terrainToolWidth);
  const setVisible = useMapStore((state) => state.setTerrainVisible);
  const setTool = useMapStore((state) => state.setTerrainTool);
  const setWidth = useMapStore((state) => state.setTerrainToolWidth);
  const updateFeature = useMapStore((state) => state.updateTerrainFeature);
  const removeFeature = useMapStore((state) => state.removeTerrainFeature);

  return (
    <section className="panel-section terrain-section">
      <div className="section-heading">
        <div><Icon name="map" /><h2>Terrain</h2><span className="count-badge">{features.length}</span></div>
        <label className="switch" title="Show or hide terrain">
          <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} />
          <span />
        </label>
      </div>
      <p className="section-help">Unmarked terrain is rough. Draw faster corridors and regions over it.</p>
      <div className="terrain-tools">
        {TOOLS.map(([type, style]) => (
          <button key={type} type="button" className={tool === type ? 'is-active' : ''} onClick={() => setTool(tool === type ? null : type)}>
            <i style={{ backgroundColor: style.color }} />{style.label}
          </button>
        ))}
      </div>
      {tool && !TERRAIN_STYLES[tool].closed && (
        <label className="field terrain-width"><span>Corridor width (major cells)</span><input type="number" min="0.02" step="0.05" value={widthCells} onChange={(event) => {
          const value = Number(event.target.value);
          if (Number.isFinite(value) && value > 0) setWidth(value);
        }} /></label>
      )}
      {tool && <p className="terrain-instructions">Click map points. Double-click or press Enter to finish. Esc cancels.</p>}
      {features.length > 0 && (
        <div className="terrain-list">
          {features.map((feature, index) => (
            <div className="terrain-list-item" key={feature.id}>
              <i style={{ backgroundColor: TERRAIN_STYLES[feature.type].color }} />
              <span>{String(index + 1).padStart(2, '0')} {TERRAIN_STYLES[feature.type].label}</span>
              {!feature.closed && <input type="number" min="0.02" step="0.05" value={feature.widthCells} onChange={(event) => {
                const value = Number(event.target.value);
                if (Number.isFinite(value) && value > 0) updateFeature(feature.id, { widthCells: value });
              }} aria-label={`${TERRAIN_STYLES[feature.type].label} ${index + 1} width`} />}
              <button type="button" className="icon-button" onClick={() => removeFeature(feature.id)} title={`Remove ${TERRAIN_STYLES[feature.type].label} ${index + 1}`}><Icon name="close" size={12} /></button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
