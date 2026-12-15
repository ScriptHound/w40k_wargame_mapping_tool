import { useEffect, useMemo, useState } from 'react';
import { downloadText } from '../core/files';
import { generateOrdersText, ordersFileName } from '../core/orderExporter';
import { useMapStore } from '../store/useMapStore';
import { Icon } from './Icon';

interface ExportModalProps {
  onClose: () => void;
}

export function ExportModal({ onClose }: ExportModalProps) {
  const header = useMapStore((state) => state.header);
  const units = useMapStore((state) => state.units);
  const grid = useMapStore((state) => state.grid);
  const updateHeader = useMapStore((state) => state.updateHeader);
  const [copyStatus, setCopyStatus] = useState('');
  const orders = useMemo(() => {
    try {
      return generateOrdersText(header, units, grid);
    } catch (reason) {
      return reason instanceof Error ? `Cannot generate orders: ${reason.message}` : 'Cannot generate orders';
    }
  }, [header, units, grid]);
  const hasError = orders.startsWith('Cannot generate');

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const copyOrders = async () => {
    try {
      await navigator.clipboard.writeText(orders);
      setCopyStatus('Copied to clipboard');
    } catch {
      setCopyStatus('Clipboard access was denied');
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="export-modal" role="dialog" aria-modal="true" aria-labelledby="export-title">
        <div className="modal-header">
          <div><span className="eyebrow">FIELD COMMAND</span><h2 id="export-title">Export orders</h2></div>
          <button type="button" className="icon-button" onClick={onClose} title="Close"><Icon name="close" /></button>
        </div>
        <div className="export-body">
          <div className="order-settings">
            <label className="field"><span>Day</span><input value={header.day} onChange={(event) => updateHeader({ day: event.target.value })} placeholder="DAY 4" /></label>
            <label className="field"><span>Commander</span><input value={header.commander} onChange={(event) => updateHeader({ commander: event.target.value })} placeholder="BIG BOZZ" /></label>
            <label className="field"><span>Army / Waaagh name</span><input value={header.waaaghName} onChange={(event) => updateHeader({ waaaghName: event.target.value })} /></label>
            <label className="field"><span>Intent</span><textarea rows={5} value={header.intent} onChange={(event) => updateHeader({ intent: event.target.value })} placeholder="State the commander's intent…" /></label>
            <div className="export-summary"><strong>{units.length}</strong><span>unit orders<br />ready to send</span></div>
          </div>
          <div className="order-preview">
            <div className="preview-heading"><span>ORDERS PREVIEW</span><span>Plain text · pipe-delimited</span></div>
            <pre>{orders || ' '}</pre>
          </div>
        </div>
        <div className="modal-footer">
          <span className="copy-status">{copyStatus}</span>
          <button type="button" className="button secondary" disabled={hasError} onClick={() => void copyOrders()}><Icon name="copy" /> Copy to clipboard</button>
          <button type="button" className="button secondary" disabled={hasError} onClick={() => downloadText(orders, ordersFileName(header.day, 'csv'), 'text/csv;charset=utf-8')}><Icon name="download" /> .csv</button>
          <button type="button" className="button primary" disabled={hasError} onClick={() => downloadText(orders, ordersFileName(header.day))}><Icon name="download" /> Download .txt</button>
        </div>
      </section>
    </div>
  );
}
