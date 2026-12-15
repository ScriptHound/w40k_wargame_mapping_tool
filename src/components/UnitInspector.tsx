import { formatGridCoord, pixelToGrid, snapToSubCellCenter } from '../core/gridMath';
import { useMapStore } from '../store/useMapStore';
import { Icon } from './Icon';
import { SymbolPreview } from './SymbolPreview';

export function UnitInspector() {
  const units = useMapStore((state) => state.units);
  const inventory = useMapStore((state) => state.inventory);
  const symbols = useMapStore((state) => state.symbols);
  const movementClasses = useMapStore((state) => state.movementClasses);
  const grid = useMapStore((state) => state.grid);
  const selectedUnitId = useMapStore((state) => state.selectedUnitId);
  const selected = [...inventory, ...units].find((unit) => unit.id === selectedUnitId);
  const isInventoryUnit = inventory.some((unit) => unit.id === selectedUnitId);
  const selectedSymbol = selected ? symbols.find((symbol) => symbol.id === selected.symbolId) : undefined;
  const selectUnit = useMapStore((state) => state.selectUnit);
  const updateUnit = useMapStore((state) => state.updateUnit);
  const deleteUnit = useMapStore((state) => state.deleteUnit);
  const duplicateUnit = useMapStore((state) => state.duplicateUnit);
  const moveUnit = useMapStore((state) => state.moveUnit);
  const setPlacingUnit = useMapStore((state) => state.setPlacingUnit);
  const returnToInventory = useMapStore((state) => state.returnToInventory);

  let coordinate = 'Not placed';
  if (selected && !isInventoryUnit) {
    try {
      coordinate = formatGridCoord(pixelToGrid(selected.x, selected.y, grid));
    } catch {
      coordinate = 'Outside grid';
    }
  }

  return (
    <aside className="right-sidebar">
      <section className="panel-section inspector-section">
        <div className="section-heading"><div><h2>Unit inspector</h2></div>{selected && <span className="selected-dot" />}</div>
        {selected ? (
          <div className="inspector-form">
            <div className="selected-symbol">
              <SymbolPreview dataUrl={selectedSymbol?.dataUrl} color={selected.color} />
              <div><span>{isInventoryUnit ? 'Inventory unit' : 'Deployed unit'}</span><strong>{selectedSymbol?.label ?? 'Unknown symbol'}</strong></div>
            </div>
            <label className="field"><span>Map notation / unit name</span><input value={selected.name} onChange={(event) => updateUnit(selected.id, { name: event.target.value })} placeholder="S1" /><small className="field-help">Shown above the symbol and used in exported orders.</small></label>
            <label className="field"><span>Upper symbol text</span><input value={selected.upperLabel} onChange={(event) => updateUnit(selected.id, { upperLabel: event.target.value })} placeholder="light, jaeger…" maxLength={24} /><small className="field-help">Shown inside the symbol, just below its upper edge.</small></label>
            <label className="color-field unit-color-field">
              <span>Unit color</span>
              <span className="color-control">
                <input type="color" value={selected.color} onChange={(event) => updateUnit(selected.id, { color: event.target.value })} aria-label="Unit color" />
                <code>{selected.color.toUpperCase()}</code>
              </span>
            </label>
            <label className="field"><span>Movement class</span><select value={selected.movementClassId} onChange={(event) => updateUnit(selected.id, { movementClassId: event.target.value })}>{movementClasses.map((movementClass) => <option key={movementClass.id} value={movementClass.id}>{movementClass.name}</option>)}</select><small className="field-help">Uses this class’s terrain rates for isochrones.</small></label>
            <div className="coordinate-field"><span>Grid position</span><strong>{coordinate}</strong></div>
            <label className="field"><span>Action</span><input value={selected.action} onChange={(event) => updateUnit(selected.id, { action: event.target.value })} placeholder="Write an order…" /></label>
            <label className="field"><span>Notes</span><textarea rows={3} value={selected.notes} onChange={(event) => updateUnit(selected.id, { notes: event.target.value })} placeholder="e.g. dug in" /></label>
            {isInventoryUnit ? (
              <button type="button" className="button primary full-width snap-button" onClick={() => setPlacingUnit(selected.id)}><Icon name="map" size={15} /> Place on map</button>
            ) : (
              <>
                <button type="button" className="button secondary full-width snap-button" onClick={() => {
                  const point = snapToSubCellCenter(selected.x, selected.y, grid);
                  moveUnit(selected.id, point.x, point.y);
                }}><Icon name="grid" size={15} /> Snap to subcell center</button>
                <button type="button" className="button secondary full-width snap-button" onClick={() => returnToInventory(selected.id)}><Icon name="upload" size={15} /> Return to inventory</button>
              </>
            )}
            <div className="button-row inspector-actions">
              <button type="button" className="button secondary" onClick={() => duplicateUnit(selected.id)}><Icon name="copy" size={15} /> Duplicate</button>
              <button type="button" className="button danger" onClick={() => deleteUnit(selected.id)}><Icon name="trash" size={15} /> Delete</button>
            </div>
          </div>
        ) : (
          <div className="inspector-empty"><Icon name="mouse" size={24} /><p>Select an inventory or deployed unit to edit it.</p></div>
        )}
      </section>

      <section className="panel-section unit-list-section">
        <div className="section-heading"><div><h2>Unit inventory</h2><span className="count-badge">{inventory.length + units.length}</span></div></div>
        <h3 className="list-subheading">Ready to deploy <span>{inventory.length}</span></h3>
        {inventory.length === 0 ? (
          <p className="empty-list">Add units from the NATO palette.</p>
        ) : (
          <div className="unit-list inventory-list">
            {inventory.map((unit, index) => {
              const symbol = symbols.find((item) => item.id === unit.symbolId);
              return (
                <div className="inventory-item" key={unit.id}>
                  <button
                    type="button"
                    className={`unit-list-item ${unit.id === selectedUnitId ? 'is-selected' : ''}`}
                    onClick={() => selectUnit(unit.id)}
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData('application/x-wargame-inventory-unit', unit.id);
                      event.dataTransfer.effectAllowed = 'move';
                    }}
                  >
                    <span className="unit-index">{String(index + 1).padStart(2, '0')}</span>
                    <SymbolPreview dataUrl={symbol?.dataUrl} color={unit.color} />
                    <span><strong>{unit.name}</strong><small>{unit.upperLabel || symbol?.label}</small></span>
                  </button>
                  <button type="button" className="place-unit-button" onClick={() => setPlacingUnit(unit.id)} title={`Place ${unit.name}`}>Place</button>
                </div>
              );
            })}
          </div>
        )}

        <h3 className="list-subheading deployed-heading">On the map <span>{units.length}</span></h3>
        {units.length === 0 ? (
          <p className="empty-list">No deployed units.</p>
        ) : (
          <div className="unit-list deployed-list">
            {units.map((unit, index) => {
              const symbol = symbols.find((item) => item.id === unit.symbolId);
              return (
                <button type="button" key={unit.id} className={`unit-list-item ${unit.id === selectedUnitId ? 'is-selected' : ''}`} onClick={() => selectUnit(unit.id)}>
                  <span className="unit-index">{String(index + 1).padStart(2, '0')}</span>
                  <SymbolPreview dataUrl={symbol?.dataUrl} color={unit.color} />
                  <span><strong>{unit.name}</strong><small>{unit.action || 'No order'}{unit.notes ? ` · ${unit.notes}` : ''}</small></span>
                  <Icon name="chevron" size={14} />
                </button>
              );
            })}
          </div>
        )}
      </section>
    </aside>
  );
}
