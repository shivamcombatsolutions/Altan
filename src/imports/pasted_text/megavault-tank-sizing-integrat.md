# MegaVault Tank Sizing Tool - Integration Guide

## Overview

The MegaVault Tank Sizing Tool is a professional engineering web application for calculating optimal tank dimensions and storage capacity. It features an interactive grid-based module selection system, real-time calculations, and comprehensive validation.

---

## Features

- **Interactive Module Grid**: 20x20 selectable grid with click and drag functionality
- **Real-time Calculations**: Automatic volume and dimension calculations
- **Stage Storage Table**: Detailed elevation vs. storage data with visualization
- **Validation System**: Real-time warnings and error checking
- **Export Capabilities**: CSV, Excel, and PDF export options
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Professional UI**: Atlan branding with engineering-style aesthetics

---

## Dependencies

### Required npm Packages

```json
{
  "dependencies": {
    "lucide-react": "^0.487.0",
    "recharts": "^2.15.2",
    "@radix-ui/react-accordion": "^1.2.3",
    "@radix-ui/react-alert-dialog": "^1.1.6",
    "@radix-ui/react-label": "^2.1.2",
    "@radix-ui/react-select": "^2.1.6",
    "@radix-ui/react-separator": "^1.1.2",
    "@radix-ui/react-slot": "^1.1.2",
    "@radix-ui/react-tooltip": "^1.1.8",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "tailwind-merge": "^3.2.0"
  }
}
```

### Installation Command

```bash
npm install lucide-react recharts @radix-ui/react-accordion @radix-ui/react-alert-dialog @radix-ui/react-label @radix-ui/react-select @radix-ui/react-separator @radix-ui/react-slot @radix-ui/react-tooltip class-variance-authority clsx tailwind-merge
```

---

## File Structure

```
src/
├── app/
│   ├── App.tsx                          # Main application component
│   └── components/
│       ├── Header.tsx                   # Header with title and actions
│       ├── InputPanel.tsx               # Left panel - input parameters
│       ├── ModuleGrid.tsx               # Center panel - interactive grid
│       ├── ResultsPanel.tsx             # Right panel - calculations
│       ├── StageStorageTable.tsx        # Bottom section - data table
│       └── ui/                          # Shadcn UI components
│           ├── accordion.tsx
│           ├── alert.tsx
│           ├── button.tsx
│           ├── card.tsx
│           ├── input.tsx
│           ├── label.tsx
│           ├── select.tsx
│           ├── separator.tsx
│           ├── table.tsx
│           ├── tooltip.tsx
│           └── utils.ts
└── styles/
    └── theme.css                        # Atlan brand colors
```

---

## Component Architecture

### 1. **App.tsx** (Main Component)

The root component that manages state and orchestrates all child components.

**State Management:**
```typescript
interface TankParameters {
  targetEffectiveVolume: number;
  internalMegaVaultHeight: number;
  maxStorageHeight: number;
  grade: number;
  gradeDirection: "Up" | "Down" | "Left" | "Right";
  hedVolume: number;
  filterBayVolume: number;
  gridRows: number;
  gridColumns: number;
  tankInvertLevel: number;
}
```

**Key Constants:**
- `MODULE_VOLUME = 21.02` m³ (per module)
- `MODULE_LENGTH = 4.6` m (per module side)

---

### 2. **Header.tsx**

Top header with branding and action buttons.

**Features:**
- Application title and subtitle
- Info, Help, and Save buttons with tooltips
- Atlan blue branding

---

### 3. **InputPanel.tsx**

Left sidebar with all input parameters organized in 6 sections.

**Sections:**
- **A: Storage Requirement** - Target effective volume
- **B: Tank Size Parameters** - Heights (internal & max storage)
- **C: Tank Slope** - Grade percentage and direction
- **D: Volume Adjustments** - HED and Filter Bay volumes
- **E: Grid Layout** - Rows and columns configuration
- **F: Stage Storage** - Invert level and table generation

**Props:**
```typescript
interface InputPanelProps {
  parameters: TankParameters;
  updateParameter: (key: keyof TankParameters, value: number | string) => void;
  onGenerateGrid: () => void;
  onGenerateStageStorage: () => void;
}
```

---

### 4. **ModuleGrid.tsx**

Interactive center panel for module selection.

**Features:**
- Click individual modules to select/deselect
- Drag to select multiple modules
- Select All / Clear All buttons
- Undo / Redo functionality
- Real-time volume counter

**Props:**
```typescript
interface ModuleGridProps {
  rows: number;
  columns: number;
  selectedModules: Set<string>;
  setSelectedModules: React.Dispatch<React.SetStateAction<Set<string>>>;
  moduleVolume: number;
}
```

**Module ID Format:** `"row-column"` (e.g., `"5-10"`)

---

### 5. **ResultsPanel.tsx**

Right sidebar displaying calculation results and validation.

**Displays:**
- **Volume Results**: Modules needed, selected, total/effective volumes
- **Tank Dimensions**: Length, width, storage heights
- **Validation Warnings**: Color-coded alerts (success/warning/error)

**Props:**
```typescript
interface ResultsPanelProps {
  modulesNeeded: number;
  selectedModulesCount: number;
  totalVolume: number;
  effectiveVolume: number;
  tankLength: number;
  tankWidth: number;
  minStorageHeight: number;
  effectiveStorageHeight: number;
  parameters: TankParameters;
  totalGridCells: number;
}
```

---

### 6. **StageStorageTable.tsx**

Full-width bottom section with elevation data.

**Features:**
- 20-step elevation table with sticky header
- Recharts line graph (Cumulative Storage vs Elevation)
- Export buttons (CSV, Excel, PDF)
- Summary statistics

**Props:**
```typescript
interface StageStorageTableProps {
  tankLength: number;
  tankWidth: number;
  tankInvertLevel: number;
  maxStorageHeight: number;
  effectiveVolume: number;
}
```

---

## Integration Steps

### Step 1: Copy Component Files

Copy all files from the structure above into your project:

```bash
# Copy main App component
cp src/app/App.tsx YOUR_PROJECT/src/app/

# Copy all component files
cp -r src/app/components/* YOUR_PROJECT/src/app/components/

# Copy theme styles
cp src/styles/theme.css YOUR_PROJECT/src/styles/
```

---

### Step 2: Install Dependencies

```bash
cd YOUR_PROJECT
npm install lucide-react recharts @radix-ui/react-accordion @radix-ui/react-alert-dialog @radix-ui/react-label @radix-ui/react-select @radix-ui/react-separator @radix-ui/react-slot @radix-ui/react-tooltip class-variance-authority clsx tailwind-merge
```

---

### Step 3: Update Theme Colors (Optional)

If you want to customize the Atlan branding colors, edit `theme.css`:

```css
:root {
  /* Atlan brand colors */
  --atlan-blue: #0062A3;           /* Primary blue */
  --atlan-blue-dark: #004d82;      /* Hover states */
  --atlan-blue-light: #e6f2f9;     /* Backgrounds */
  --atlan-grey: #5a6872;           /* Secondary text */
  --atlan-grey-light: #f5f7f9;     /* Page background */
  --warning-orange: #ff8c00;       /* Warning alerts */
  --warning-red: #d4183d;          /* Error alerts */
}
```

---

### Step 4: Import and Use

**Option A: As Standalone Page**

```typescript
// In your router or main app file
import App from './app/App';

function MainApp() {
  return (
    <div>
      <App />
    </div>
  );
}
```

**Option B: As a Component in Existing Layout**

```typescript
import { useState } from "react";
import { InputPanel } from './components/InputPanel';
import { ModuleGrid } from './components/ModuleGrid';
import { ResultsPanel } from './components/ResultsPanel';
import { StageStorageTable } from './components/StageStorageTable';

function YourExistingPage() {
  // Copy state management from App.tsx
  const [parameters, setParameters] = useState({...});
  const [selectedModules, setSelectedModules] = useState(new Set());
  
  return (
    <YourLayout>
      {/* Copy the grid layout from App.tsx */}
    </YourLayout>
  );
}
```

**Option C: As a Modal/Dialog**

```typescript
import App from './app/App';
import { Dialog, DialogContent } from './components/ui/dialog';

function YourPage() {
  const [open, setOpen] = useState(false);
  
  return (
    <>
      <button onClick={() => setOpen(true)}>
        Open Tank Sizing Tool
      </button>
      
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[95vw] max-h-[95vh]">
          <App />
        </DialogContent>
      </Dialog>
    </>
  );
}
```

---

## Calculation Formulas

### Volume Calculations

```typescript
// Total Volume
totalVolume = selectedModulesCount × MODULE_VOLUME (21.02 m³)

// Effective Volume
effectiveVolume = totalVolume - hedVolume - filterBayVolume

// Modules Needed
modulesNeeded = Math.ceil((targetEffectiveVolume + volumeSubtractions) / MODULE_VOLUME)
```

### Dimension Calculations

```typescript
// Tank Dimensions
tankLength = gridColumns × MODULE_LENGTH (4.6m)
tankWidth = gridRows × MODULE_LENGTH (4.6m)

// Storage Heights
gradeEffect = (grade / 100) × Math.max(tankLength, tankWidth)
minStorageHeight = Math.max(0, maxStorageHeight - gradeEffect)
effectiveStorageHeight = (minStorageHeight + maxStorageHeight) / 2
```

### Stage Storage Data

```typescript
// For each elevation step
surfaceArea = tankLength × tankWidth
volumeAtLevel = surfaceArea × height
cumulativeStorage += surfaceArea × heightIncrement
```

---

## Validation Rules

The application validates the following:

1. **Max Storage Height ≤ Internal MegaVault Height**
   - Error if exceeded

2. **At least 1 module selected**
   - Warning if zero modules

3. **Storage Height ≥ 0**
   - Error if grade creates negative height

4. **Effective Volume ≥ Target Volume**
   - Warning if below target

5. **Selected Modules ≤ Grid Capacity**
   - Error if exceeded

---

## Customization Options

### 1. Change Grid Size

In `App.tsx`:
```typescript
const [parameters, setParameters] = useState<TankParameters>({
  // ... other params
  gridRows: 30,      // Change default
  gridColumns: 30,   // Change default
});
```

In `InputPanel.tsx`:
```typescript
<Input
  id="gridRows"
  max="50"  // Change maximum allowed
/>
```

### 2. Change Module Specifications

In `App.tsx`:
```typescript
// Module volume (m³)
const MODULE_VOLUME = 21.02;  // Change this value

// Module dimensions (m)
const MODULE_LENGTH = 4.6;    // Change this value
```

### 3. Customize Colors

Edit `theme.css` or override in your component:
```tsx
<Button className="bg-[#YOUR_COLOR] hover:bg-[#YOUR_HOVER_COLOR]">
  Save Configuration
</Button>
```

### 4. Add Export Functionality

In `StageStorageTable.tsx`, implement real exports:

```typescript
// Install xlsx for Excel export
npm install xlsx

// In component
import * as XLSX from 'xlsx';

const handleExportExcel = () => {
  const worksheet = XLSX.utils.json_to_sheet(stageData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Stage Storage");
  XLSX.writeFile(workbook, "stage_storage_table.xlsx");
};
```

### 5. Persist State

Add localStorage or database integration:

```typescript
// Save to localStorage
const handleSave = () => {
  localStorage.setItem('tankConfig', JSON.stringify({
    parameters,
    selectedModules: Array.from(selectedModules)
  }));
};

// Load from localStorage
useEffect(() => {
  const saved = localStorage.getItem('tankConfig');
  if (saved) {
    const { parameters: savedParams, selectedModules: savedModules } = JSON.parse(saved);
    setParameters(savedParams);
    setSelectedModules(new Set(savedModules));
  }
}, []);
```

---

## Responsive Breakpoints

The application uses Tailwind's responsive classes:

- **Mobile** (`< 768px`): Single column, stacked layout
- **Tablet** (`768px - 1024px`): 2 columns, grid below inputs
- **Desktop** (`> 1024px`): 3 columns (left-center-right)

Customize in component classes:
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">
  {/* Responsive grid */}
</div>
```

---

## API Reference

### Main App State

```typescript
// State
const [parameters, setParameters] = useState<TankParameters>({...});
const [selectedModules, setSelectedModules] = useState<Set<string>>(new Set());
const [generateStageStorage, setGenerateStageStorage] = useState(false);

// State updater
const updateParameter = (key: keyof TankParameters, value: number | string) => {
  setParameters((prev) => ({ ...prev, [key]: value }));
};
```

### Module Selection

```typescript
// Add module
selectedModules.add("row-column");

// Remove module
selectedModules.delete("row-column");

// Check if selected
selectedModules.has("row-column");

// Clear all
setSelectedModules(new Set());

// Select all
const allModules = new Set<string>();
for (let r = 0; r < rows; r++) {
  for (let c = 0; c < columns; c++) {
    allModules.add(`${r}-${c}`);
  }
}
setSelectedModules(allModules);
```

---

## Troubleshooting

### Issue: Grid not rendering properly

**Solution:** Ensure Tailwind CSS is properly configured and the grid container has sufficient space.

```tsx
<div className="min-h-[500px]">
  <ModuleGrid {...props} />
</div>
```

### Issue: Calculations incorrect

**Solution:** Verify `MODULE_VOLUME` and `MODULE_LENGTH` constants match your specifications.

### Issue: Chart not displaying

**Solution:** Ensure `recharts` is installed and the container has a defined height:

```tsx
<div className="h-[400px]">
  <ResponsiveContainer width="100%" height="100%">
    {/* Chart */}
  </ResponsiveContainer>
</div>
```

### Issue: Ref warnings in console

**Solution:** Ensure Button component uses `React.forwardRef` (already implemented in provided code).

---

## Performance Optimization

For large grids (> 30x30):

1. **Virtualize the grid** using `react-window` or `react-virtualized`
2. **Debounce calculations** to avoid excessive re-renders
3. **Memoize expensive calculations** with `useMemo`

```typescript
import { useMemo } from 'react';

const calculatedResults = useMemo(() => {
  // Expensive calculations here
  return {
    totalVolume,
    effectiveVolume,
    tankDimensions
  };
}, [selectedModules, parameters]);
```

---

## Support and Customization

### Need More Features?

The codebase is modular and extensible. Common additions:

- **3D Visualization**: Integrate Three.js for 3D tank preview
- **Multiple Configurations**: Save and compare different designs
- **PDF Reports**: Generate comprehensive design reports
- **User Accounts**: Store configurations per user
- **CAD Export**: Export to DXF/DWG formats
- **Cost Calculator**: Add material and construction cost estimates

---

## License

This component can be integrated into your existing application. Ensure all dependencies comply with your project's license requirements.

---

## Credits

Built with:
- React 18.3+
- Tailwind CSS 4.1+
- Radix UI Components
- Recharts for data visualization
- Lucide React for icons

---

## Version History

**v1.0.0** - Initial Release
- 20x20 interactive grid
- Real-time calculations
- Stage storage table with visualization
- Export functionality
- Responsive design
- Atlan branding

---

For questions or support, please contact your development team.
