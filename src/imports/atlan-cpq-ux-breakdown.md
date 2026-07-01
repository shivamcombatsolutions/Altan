Below is a **deep UX/UI breakdown of the two tools** you shared and how you can **reuse their design principles to redesign Atlan Cube CPQ** using **Atlan website color style**.

I will explain:

1️⃣ UX philosophy used in those tools
2️⃣ UI layout structure
3️⃣ Form & navigation patterns
4️⃣ Dynamic calculation logic
5️⃣ 3D / layout visualization
6️⃣ The **ideal CPQ flow for Atlan Cube**

---

# 1️⃣ What These Tools Actually Are (Concept)

Both tools are **Engineering Configurators**, not just forms.

### Example tools

* **ADS StormTech Design Tool**
* **StormTech Configurator**

They allow engineers to:

* Enter **site data**
* Select **product modules**
* Automatically **calculate system size**
* Generate **layout drawings**
* Export **CAD / PDF / BOQ**

The system automatically **creates an optimized stormwater design based on hydraulic parameters**. ([ADS Pipe][1])

---

# 2️⃣ UX STRUCTURE (Very Important for CPQ)

Both tools follow the same **UX pattern used by most engineering configurators**:

### Step-Based Design Workflow

```
Project Setup
      ↓
Site Parameters
      ↓
Hydrology Inputs
      ↓
Product Configuration
      ↓
System Layout
      ↓
Calculation Results
      ↓
Reports / CAD Export
```

This structure is **critical**.

Your **Atlan Cube CPQ should use the same flow**.

---

# 3️⃣ UI LAYOUT STRUCTURE

Both tools use **3-panel engineering interface**

### Layout Pattern

```
 ---------------------------------------------------------
|  LEFT PANEL  |     CENTER CANVAS      |  RIGHT PANEL   |
|--------------|------------------------|---------------|
| Project tree |  Layout / 3D design    | Inputs / calc |
| Steps        |  system visualization  | results       |
| Navigation   |                        | parameters    |
 ---------------------------------------------------------
```

### Purpose of each panel

### LEFT PANEL

Navigation

Example sections:

```
Project Info
Storm Event
Catchment Area
Storage
Product Config
Design Check
Reports
```

UX rule → **Always visible**

---

### CENTER PANEL

Visualization / layout

Used for:

* chamber layout
* pipe network
* storage system
* system dimensions

Users can:

* move
* rotate
* scale

The design tool allows moving and rotating chambers and pipes to fit the site layout. ([ADS Pipe UK][2])

---

### RIGHT PANEL

Input parameters

Example:

```
AEP
Rainfall intensity
Catchment area
Runoff coefficient
Soil permeability
```

This panel triggers **live calculations**.

---

# 4️⃣ FORM UX PATTERN

Both tools use **progressive engineering forms**

### Example form pattern

```
Surface Type
[Roof ▼]

Area
[ 500 m² ]

Runoff coefficient
[0.9]

Equivalent area
[Auto calculated]
```

Rules used:

### 1️⃣ Inline calculations

Example

```
Equivalent Area = Area × Runoff Coefficient
```

Updates instantly.

---

### 2️⃣ Row-based tables

Example

| Surface | Area | Runoff | Equivalent |
| ------- | ---- | ------ | ---------- |

User can **add rows dynamically**.

---

### 3️⃣ Smart defaults

Example:

```
Roof → 0.9
Carpark → 0.85
Landscape → 0.3
```

Reduces user input.

---

### 4️⃣ Engineering validation

Example errors:

```
⚠ Total area cannot be zero
⚠ ARI must match AEP
⚠ Soil permeability missing
```

---

# 5️⃣ NAVIGATION UX

These tools avoid multi-page reload.

They use **wizard navigation**.

Example:

```
Step 1
Project

Step 2
Rainfall

Step 3
Catchment

Step 4
Storage

Step 5
Product

Step 6
Results
```

Features:

✔ Save & continue
✔ Resume project
✔ Duplicate project

Projects can be saved and revised later. ([ADS Pipe][3])

---

# 6️⃣ CONFIGURATION UX

This is the **most powerful part**.

Users configure **physical systems**.

Example:

```
Product Type
StormTech MC-4500

Stack Height
1.2 m

Rows
6

Columns
8
```

Then system calculates:

```
Storage Volume
Total units
Footprint
Installation depth
```

---

# 7️⃣ DYNAMIC CALCULATION ENGINE

These tools automatically generate:

* storage size
* pipe size
* chamber count
* hydraulic performance

The system can **build optimized layouts automatically based on parameters**. ([Water Magazine][4])

---

# 8️⃣ VISUALIZATION (KEY UX DIFFERENCE)

ADS tool uses **layout visualization**.

Users can:

```
Drag chambers
Move pipes
Rotate layout
Resize system
```

System updates calculations automatically.

This gives **visual engineering confidence**.

---

# 9️⃣ REPORT GENERATION

End of workflow:

System generates:

```
Engineering report
Bill of materials
CAD drawings
PDF design package
```

The tool can export **PDF, CAD, and material schedules**. ([ADS Pipe][3])

---

# 🔟 COLOR STRATEGY FOR ATLAN CPQ

Use colors from **Atlan**

Recommended palette:

### Primary

```
Deep Blue (#003A8F)
```

For:

* buttons
* highlights
* headers

---

### Secondary

```
Light Blue (#4DA6FF)
```

For:

* selected states
* links

---

### Background

```
Light Grey (#F5F7FA)
```

For engineering dashboards.

---

### Accent

```
Green (#2BB673)
```

For:

* validation
* success
* pass design checks

---

# 11️⃣ IDEAL ATLAN CPQ FLOW (BEST DESIGN)

Your **Atlan Cube CPQ** should follow this.

---

# ATLAN CPQ ENGINEERING FLOW

### Step 1

Project Setup

```
Project name
Location
IFD dataset
```

---

### Step 2

Storm Event

```
AEP
ARI
Rainfall intensity
Duration
```

---

### Step 3

Catchment

Dynamic table.

---

### Step 4

Soil & Discharge

```
Permeability
Discharge allowance
```

---

### Step 5

Additional Storage

```
Ponding
Soakwells
Pipes
Other
```

---

### Step 6

Product Configuration

```
Module type
Stack height
Layout rows
Layout columns
```

---

### Step 7

Hydrograph

Graph.

---

### Step 8

Design Check

```
Required volume
Provided volume
PASS / FAIL
```

---

### Step 9

Reports

```
Engineering report
BOM
CAD
PDF
```

---

# 12️⃣ BEST UI FRAMEWORK FOR THIS

Use:

### Frontend

```
React
React Flow (layout)
Three.js (3D)
Chart.js (hydrograph)
```

---

### Backend

```
Flask / FastAPI
Python calculation engine
```

---

# 13️⃣ BIGGEST UX LESSON FROM THESE TOOLS

They **do NOT behave like forms**.

They behave like **engineering software inside a browser**.

That is why they feel powerful.

---

# ⭐ If you want, I can also show you

1️⃣ **The BEST UI layout for Atlan CPQ (visual wireframe)**
2️⃣ **Exact page structure for developers**
3️⃣ **Component architecture for React**
4️⃣ **Database + API flow**
5️⃣ **How to build the 3D chamber designer**

These will help you build a **StormTech-level CPQ product**.

[1]: https://investors.ads-pipe.com/press-releases/press-release-details/2019/ADS-Announces-Innovative-On-Line-Design-Application-for-Stormtech-Stormwater-Management-Systems/default.aspx/1000/?utm_source=chatgpt.com "Advanced Drainage Systems, Inc. - ADS Announces Innovative On-Line Design Application for Stormtech Stormwater Management Systems"
[2]: https://adspipe.co.uk/stormtech-design-tool/?utm_source=chatgpt.com "StormTech Design Tool - ADS Pipe UK"
[3]: https://www.adspipe.com/stormtech-design-tool-release-notes/stormtech-design-tool-faqs?utm_source=chatgpt.com "Advanced Drainage Systems | StormTech Design Tool FAQs"
[4]: https://www.watermagazine.co.uk/2025/08/07/stormwater-attenuation-systems-made-easy-with-the-stormtech-design-tool/?utm_source=chatgpt.com "Stormwater attenuation systems made easy with the StormTech Design Tool - Water Magazine"
