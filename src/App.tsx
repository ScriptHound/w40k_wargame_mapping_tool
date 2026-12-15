import { useEffect, useRef, useState } from 'react';
import { CalibrationBar } from './components/CalibrationBar';
import { ExportModal } from './components/ExportModal';
import { Icon } from './components/Icon';
import { IsochronePanel } from './components/IsochronePanel';
import { MapCanvas } from './components/MapCanvas';
import { SymbolPalette } from './components/SymbolPalette';
import { TerrainPanel } from './components/TerrainPanel';
import { UnitInspector } from './components/UnitInspector';
import { downloadText, loadImage, readFileAsDataUrl } from './core/files';
import { validateProject } from './core/project';
import { getProjectData, setupBrowserPersistence, useMapStore } from './store/useMapStore';

export default function App() {
  const mapInputRef = useRef<HTMLInputElement>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const map = useMapStore((state) => state.map);
  const unitCount = useMapStore((state) => state.units.length);
  const saveStatus = useMapStore((state) => state.saveStatus);
  const setMap = useMapStore((state) => state.setMap);
  const loadProject = useMapStore((state) => state.loadProject);
  const hydrate = useMapStore((state) => state.hydrate);

  useEffect(() => {
    const unsubscribe = setupBrowserPersistence();
    void hydrate();
    return unsubscribe;
  }, [hydrate]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const openMap = async (file: File | undefined) => {
    if (!file) return;
    try {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Choose a PNG, JPG, or WebP image.');
      const dataUrl = await readFileAsDataUrl(file);
      const image = await loadImage(dataUrl);
      setMap({ dataUrl, name: file.name, width: image.naturalWidth, height: image.naturalHeight });
      setNotice(`Loaded ${file.name}`);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : 'Could not load the map');
    } finally {
      if (mapInputRef.current) mapInputRef.current.value = '';
    }
  };

  const importProject = async (file: File | undefined) => {
    if (!file) return;
    try {
      const project = validateProject(JSON.parse(await file.text()));
      loadProject(project);
      setNotice(`Restored ${file.name}`);
    } catch (reason) {
      setNotice(reason instanceof Error ? `Import failed: ${reason.message}` : 'Import failed');
    } finally {
      if (projectInputRef.current) projectInputRef.current.value = '';
    }
  };

  const exportProject = () => {
    const project = getProjectData(useMapStore.getState());
    downloadText(JSON.stringify(project, null, 2), `wargame_${project.header.day.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'project'}.json`, 'application/json');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><span>W!</span></div>
          <div><h1>WAAAGH!</h1><span>TACTICAL PLANNER</span></div>
        </div>
        <div className="topbar-map-name">
          <Icon name="map" size={16} />
          <span>{map?.name ?? 'No map loaded'}</span>
          {map && <small>{map.width} × {map.height}</small>}
        </div>
        <div className="topbar-actions">
          <input ref={mapInputRef} className="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" onChange={(event) => void openMap(event.target.files?.[0])} />
          <button type="button" className="button topbar-button" onClick={() => mapInputRef.current?.click()}><Icon name="map" /><span>{map ? 'Change map' : 'Load map'}</span></button>
          <div className="toolbar-divider" />
          <input ref={projectInputRef} className="visually-hidden" type="file" accept="application/json,.json" onChange={(event) => void importProject(event.target.files?.[0])} />
          <button type="button" className="button topbar-button optional-action" onClick={() => projectInputRef.current?.click()} title="Import project JSON"><Icon name="folder" /><span>Import</span></button>
          <button type="button" className="button topbar-button optional-action" onClick={exportProject} title="Export project JSON"><Icon name="download" /><span>Save project</span></button>
          <button type="button" className="button primary export-button" onClick={() => setExportOpen(true)}><Icon name="orders" /><span>Export orders</span><b>{unitCount}</b></button>
        </div>
      </header>

      <main className="workspace">
        <aside className="left-sidebar">
          <div className="sidebar-intro"><span className="eyebrow">BATTLEFIELD SETUP</span><p>Calibrate the grid, then muster your units.</p></div>
          <CalibrationBar />
          <TerrainPanel />
          <IsochronePanel />
          <SymbolPalette />
          <div className="local-note"><Icon name="check" size={14} /><span>Local-first · no account required</span></div>
        </aside>
        <section className="map-workspace" aria-label="Battle map">
          <MapCanvas />
        </section>
        <UnitInspector />
      </main>

      <footer className="statusbar">
        <span className={`save-status ${saveStatus}`}><i />{saveStatus === 'loading' ? 'Restoring project…' : saveStatus === 'saving' ? 'Saving locally…' : saveStatus === 'error' ? 'Local save unavailable' : 'All changes saved locally'}</span>
        <span>IMAGE-SPACE COORDINATES</span>
        <span className="status-shortcuts"><kbd>Space</kbd> Pan <kbd>Esc</kbd> Cancel tool</span>
      </footer>

      {notice && <div className="toast" role="status">{notice}<button type="button" onClick={() => setNotice('')}><Icon name="close" size={14} /></button></div>}
      {exportOpen && <ExportModal onClose={() => setExportOpen(false)} />}
    </div>
  );
}
