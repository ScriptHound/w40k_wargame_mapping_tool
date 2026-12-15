A pure frontend Single Page Application (SPA) is the right architecture here. You do not need a backend database or API server for a single-user local wargame tool—running everything in the browser with IndexedDB for auto-save and JSON file export/import for portable project saves gives you zero-friction local deployment.
1. Tech Stack & Local Deployment
 * Framework: React + TypeScript + Vite (fast local dev server, trivial static build).
 * Canvas Engine: konva + react-konva (handles high-res pan/zoom, hit-detection on PNG icons, and layer separation out of the box without writing raw WebGL/Canvas2D matrices).
 * State Management: zustand (keeps canvas state decoupled from React re-renders; easy to serialize to JSON).
 * Local Persistence: idb-keyval (lightweight IndexedDB wrapper to store large 4K map images and uploaded PNGs without hitting localStorage's 5MB limit).
 * Local Deployment: Run directly via npm run dev, or build a static bundle (npm run build) and serve it locally via npx serve dist or a 10-line Nginx Dockerfile.
2. Project Structure
Keep coordinate math and export logic strictly decoupled from UI components so you can unit-test them independently.
src/
├── core/
│   ├── gridMath.ts        # Image <-> Grid transforms, bijective base-26, snapping
│   ├── orderExporter.ts   # Template engine generating the pipe-delimited orders file
│   └── types.ts           # GridConfig, UnitInstance, SymbolAsset, ProjectState
├── store/
│   └── useMapStore.ts     # Zustand store + IndexedDB auto-save middleware
├── components/
│   ├── MapCanvas.tsx      # Konva Stage (Map layer, Grid layer, Units layer, Calibration layer)
│   ├── GridOverlay.tsx    # Custom Konva Shape drawing clipped grid lines + LOD labels
│   ├── CalibrationBar.tsx # 2-point box wizard + fine-tune nudge controls
│   ├── SymbolPalette.tsx  # Upload PNG NATO signs + drag onto map
│   ├── UnitInspector.tsx  # Edit selected unit (name, action, notes, snap toggle)
│   └── ExportModal.tsx    # Configure header (Day, Warboss, Intent) + download .csv/.txt
└── App.tsx

3. Core Data Models (src/core/types.ts)
export interface SymbolAsset {
  id: string;
  label: string;        // e.g., "Infantry", "Battlewagon"
  dataUrl: string;      // Base64 or Blob URL of uploaded PNG
  defaultWidth: number; // In image-space pixels
}

export interface UnitInstance {
  id: string;
  symbolId: string;
  name: string;         // e.g., "Boyz Horde 1"
  x: number;            // Raw Image Space X (never screen space)
  y: number;            // Raw Image Space Y
  action: string;       // e.g., "move" | "deploy" | "attack"
  notes: string;        // e.g., "dug in"
}

export interface OrderHeader {
  day: string;          // "DAY 4"
  commander: string;    // "BIG BOZZ ..."
  waaaghName: string;   // "BLUDKLAW'S WAAAGH!"
  intent: string;
}

4. Phased Implementation Roadmap
Phase 1: Interactive Map Canvas
 * Scaffold with npm create vite@latest wargame-planner -- --template react-ts.
 * Build MapCanvas.tsx with a Konva <Stage> occupying the main viewport.
 * Implement cursor-centered zooming (wheel event recalculates stage scale and x/y offset relative to pointer position) and middle-click or space+drag panning.
 * Add a file input to load a local map image (.jpg/.png/.webp), read its naturalWidth and naturalHeight, and render it on the bottom <Layer listening="{false}">.
Phase 2: Grid Calibration & Rendering
 * Implement gridMath.ts:
   * pixelToGrid(x, y, cfg) using Euclidean modulo (((a % n) + n) % n) to handle negative offsets safely.
   * indexToAlpha(n) for bijective base-26 (0 -> A, 25 -> Z, 26 -> AA).
   * snapToSubCellCenter(x, y, cfg).
 * Build 2-Point Calibration Mode:
   * Toggle a dedicated Konva <Layer> that intercepts clicks.
   * Click 1 sets P_1, drag/Click 2 sets P_2, drawing a temporary highlight rectangle.
   * Open a popover asking for spanCols, spanRows, and startCellLabel (e.g., C10), then compute float majorWidth and majorHeight.
   * Add ±0.1px nudge buttons in the sidebar for micro-alignment.
 * Build GridOverlay.tsx using a single Konva <Shape listening="{false}" sceneFunc="{...}"/>:
   * Calculate the currently visible Image Space bounding box from the Stage's transform.
   * Draw only the major/minor lines inside that bounding box.
   * Hide minor grid lines and text labels when minorWidth * stageScale < 20.
Phase 3: NATO PNG Palette & Unit Placement
 * Build SymbolPalette.tsx with multi-file PNG upload. Store uploaded PNGs as Base64 strings in useMapStore so they serialize cleanly into project exports.
 * Support click-to-place or HTML5 drag-and-drop from the sidebar onto the Konva <Stage> (converting clientX/clientY to Image Space coordinates).
 * Render each UnitInstance as a draggable Konva <Group> containing the <Image> (NATO PNG) and a <Text> label above it.
 * On onDragEnd, optionally snap (x, y) to the sub-cell center if "Snap to Grid" is enabled, and update the store.
 * Clicking a unit populates UnitInspector.tsx on the right sidebar to edit name, action, notes, or delete/duplicate the unit.
Phase 4: Order Export Engine
 * Implement orderExporter.ts to compute grid coordinates dynamically at export time from each unit's raw (x, y):
   export function generateOrdersText(
  header: OrderHeader,
  units: UnitInstance[],
  grid: GridConfig
): string {
  const lines = [
    ORDERS - ${header.day} - ${header.commander},
    INTENT: ${header.intent},
    ``,
    NAME: ${header.waaaghName},
    ``
  ];
  units.forEach((u, i) => {
    const coord = formatGridCoord(pixelToGrid(u.x, u.y, grid), grid);
    lines.push(${i + 1}. ${u.name} | ${u.action} | ${coord} | ${u.notes});
  });
  return lines.join('\n') + '\n';
}

 * Trigger a browser download using new Blob([text], { type: 'text/plain;charset=utf-8' }) and an anchor tag (day4_orders.csv or .txt), plus a "Copy to Clipboard" button.
Phase 5: Persistence & Local Packaging
 * Wire useMapStore to auto-save to IndexedDB (debounced by 500ms) so refreshing the page never loses your map or unit placements.
 * Add Export Project (.json) and Import Project (.json) buttons so you can back up turns (e.g., turn_4.json, turn_5.json) or move between browsers.
 * Optional: Add a Dockerfile (node:20-alpine build stage \rightarrow nginx:alpine serve stage) if you prefer running it via docker compose up instead of keeping a Node terminal open.
Key Concerns to Handle Early
 * Large Map Memory: Browser <canvas> elements have a maximum dimension limit (typically 16,384px in Chrome/Firefox) and storing a 25MB uncompressed PNG in state will slow down JSON serialization. Keep map images as compressed .jpg/.webp under 8K resolution, and store the map binary separately in IndexedDB rather than inside the undo/redo state tree.
 * Icon Scaling vs. Zoom: Decide early whether NATO signs should stay fixed in Image Space (they shrink when you zoom out, matching the map scale—usually best for wargames) or fixed in Screen Space (constant pixel size regardless of zoom). In Konva, Image Space is the default; Screen Space requires setting scaleX={1 / stageScale} on each icon.
 * Coordinate Verification: Add a live hover HUD in the bottom corner showing the exact grid string (e.g., alpha D11 a6) under your mouse cursor. This is the fastest way to visually verify your calibration across the entire map before placing 30 units.
