import { useRef, useState } from 'react';
import { readFileAsDataUrl } from '../core/files';
import { useMapStore } from '../store/useMapStore';
import { Icon } from './Icon';
import { SymbolPreview } from './SymbolPreview';

const COLOR_PRESETS = ['#e05b4b', '#4d9de0', '#7fb069', '#e7b957', '#b584d6'];

export function SymbolPalette() {
  const inputRef = useRef<HTMLInputElement>(null);
  const symbols = useMapStore((state) => state.symbols);
  const defaultUnitColor = useMapStore((state) => state.defaultUnitColor);
  const addInventoryUnit = useMapStore((state) => state.addInventoryUnit);
  const setDefaultUnitColor = useMapStore((state) => state.setDefaultUnitColor);
  const addSymbols = useMapStore((state) => state.addSymbols);
  const removeSymbol = useMapStore((state) => state.removeSymbol);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const visibleSymbols = symbols.filter((symbol) => symbol.label.toLowerCase().includes(search.trim().toLowerCase()));

  const uploadSymbols = async (files: FileList | null) => {
    if (!files) return;
    setError('');
    try {
      const selected = [...files];
      if (selected.some((file) => file.type !== 'image/png')) throw new Error('NATO symbols must be PNG files.');
      const assets = await Promise.all(selected.map(async (file) => ({
        id: crypto.randomUUID(),
        label: file.name.replace(/\.png$/i, '').replace(/[_-]+/g, ' '),
        dataUrl: await readFileAsDataUrl(file),
        defaultWidth: 76,
      })));
      addSymbols(assets);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not upload symbols');
    } finally {
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <section className="panel-section palette-section">
      <div className="section-heading">
        <div><h2>NATO symbols</h2><span className="count-badge">{symbols.length}</span></div>
        <button type="button" className="icon-button" onClick={() => inputRef.current?.click()} title="Upload PNG symbols"><Icon name="plus" /></button>
      </div>
      <input ref={inputRef} className="visually-hidden" type="file" accept="image/png,.png" multiple onChange={(event) => void uploadSymbols(event.target.files)} />
      <p className="section-help">Click a symbol to add it to your unit inventory.</p>
      <div className="placement-color">
        <label className="color-field">
          <span>New unit color</span>
          <span className="color-control">
            <input type="color" value={defaultUnitColor} onChange={(event) => setDefaultUnitColor(event.target.value)} aria-label="New unit color" />
            <code>{defaultUnitColor.toUpperCase()}</code>
          </span>
        </label>
        <div className="color-presets" aria-label="Unit color presets">
          {COLOR_PRESETS.map((color) => (
            <button key={color} type="button" className={defaultUnitColor === color ? 'is-selected' : ''} style={{ backgroundColor: color }} onClick={() => setDefaultUnitColor(color)} title={`Use ${color} for new units`} aria-label={`Use ${color} for new units`} />
          ))}
        </div>
      </div>
      <input className="symbol-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a symbol…" aria-label="Find a symbol" />
      <div className="symbol-grid">
        {visibleSymbols.map((symbol) => (
          <div key={symbol.id} className="symbol-item">
            <button
              type="button"
              className="symbol-button"
              onClick={() => addInventoryUnit(symbol.id)}
              title={`Add ${symbol.label} to inventory`}
            >
              <SymbolPreview dataUrl={symbol.dataUrl} color={defaultUnitColor} />
              <span>{symbol.label}</span>
            </button>
            {!symbol.builtIn && <button type="button" className="symbol-delete" onClick={() => removeSymbol(symbol.id)} title={`Remove ${symbol.label}`}><Icon name="close" size={12} /></button>}
          </div>
        ))}
      </div>
      {visibleSymbols.length === 0 && <p className="empty-list">No symbols match your search.</p>}
      {error && <p className="form-error">{error}</p>}
      <button type="button" className="upload-symbol-button" onClick={() => inputRef.current?.click()}><Icon name="upload" size={15} /> Upload PNG symbols</button>
    </section>
  );
}
