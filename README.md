# WAAAGH! Tactical Planner

A browser-based map planner for wargames. Load a battle map, calibrate its grid, deploy NATO symbols, draw terrain, estimate movement ranges, and export unit orders. Projects are saved locally in your browser; no account or backend is required.

## Run locally

Requires Node.js 20.19+ (or 22.12+) and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

For a production build:

```sh
npm run build
npm run preview
```

The static site is generated in `dist/`.

## Quick guide

1. **Load a map** — Click **Load map** and choose a PNG, JPG, or WebP image.
2. **Calibrate the grid** — Click **Calibrate grid**, select the top-left and bottom-right corners of a known grid area, enter its column/row spans and top-left cell label (for example, `α C10`), then apply. Adjust subcells, grid color, origin, and snapping in the **Grid** panel.
3. **Add units to the inventory** — In the **NATO symbols** section of the left panel, click a symbol to add that unit to the **Unit Inventory**. Use **+** to upload custom PNG symbols. Select an inventory unit to edit its name, labels, color, movement class, action, and notes.
4. **Deploy units** — In **Unit Inventory**, click the **Place** button next to a ready-to-deploy unit, then click its position on the map. You can also drag an inventory unit onto the map. Drag deployed units to move them; enable **Snap to subcell centers** for aligned placement.
5. **Add terrain and movement ranges** — Draw terrain by clicking map points, then double-click or press **Enter** to finish. Configure distance, time contours, and movement rates in **Isochrones**, then choose which units display travel-time overlays.
6. **Export orders** — Click **Export orders**, fill in the command details, review the preview, and copy the orders or download them as `.txt` or `.csv`.

## Save and restore

Changes are automatically saved in the current browser using IndexedDB. Use **Save project** to download a portable JSON backup and **Import** to restore it later or open it in another browser.

## Map controls

- **Scroll** or **+ / −**: zoom
- **Middle-drag** or **Space + drag**: pan
- **Fit map**: reset the view
- **Esc**: cancel the current placement, drawing, or calibration tool
