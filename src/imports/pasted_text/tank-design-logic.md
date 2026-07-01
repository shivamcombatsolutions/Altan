What are you looking for?    just keep  Detention / Retention / Infiltration Tank   option is selected and process other option is disable start design button disable,   

Target Volume (m³)
[ Input Field ]
Note: Leave blank if unknown



FLOW LOGIC:
Case	Flow
User enters volume	Skip sizing → Go to Tank Design
User leaves blank	Run Stormwater Sizing Calculator



Combine:

 Step 1  (Storm Event)  + Step 2 (Catchment Area) + Step 3 (Soil & Discharge)



After calculation:

👉 System MUST output:

Target Volume = XXX m³

Then:

➡️ Move to Tank Design (Step 4)



This is the MAIN requirement
Inputs:

Max Storage Height

Tank Length

Tank Grade (Slope %)

HED Chamber

Filter Bay Volume



Calculations:
1. Min Storage Height
Min Height = Max Height - (Tank Length × Tank Grade)
2. Effective Storage Height
Effective Height = (Max Height + Min Height) / 2
3. Required Modules
Modules = Volume / Effective Height
4. Final Volume
Effective Volume = Surface Area × Effective Height
⚠️ KEY ENGINEERING LOGIC

✔ Water surface is FLAT
✔ Tank base is SLOPED
✔ So depth varies → average is used

🎯 4. GRID / TANK DESIGN (VERY IMPORTANT UI)
You MUST build:
Interactive Grid System
Features:

✅ Start with:

20 × 20 grid (default)

✅ User can:

Click individual cells

Drag to expand

Create shapes:

Rectangle

L-shape

U-shape

🔥 KEY BEHAVIOR:

✔ Grid expands dynamically
✔ Volume updates LIVE
✔ Area updates LIVE

❗ Client Requirement:

👉 Grid MUST:

Support non-uniform shapes

Not just square/rectangle

🧱 5. ATLANCUBE vs MEGAVAULT (IMPORTANT SPLIT)
If user selects:
🟦 AtlanCube

Show:

Stack configuration (auto)

Depth input

Constraints

🟧 MegaVault

Show:

Custom calculator inputs

No stack config

Module-based logic

🔁 Dynamic UI Logic
IF product = AtlanCube
   → Show Cube Inputs

IF product = MegaVault
   → Show MW Calculator UI
🎮 6. USER INTERACTION (CRITICAL UX)
Grid Interaction:

✔ Drag → expand tank
✔ Click → add/remove cell
✔ Auto expand when reaching edge

Left Panel:

Inputs

Live calculations

Right Panel:

Grid (FULL WIDTH priority)

💡 UX Suggestion from client:

👉 Allow:

Hide / Show calculation panel
📊 7. VALIDATION SYSTEM
MUST IMPLEMENT:
At EACH step:

Validate inputs

Show error immediately

Example:

❌ Volume mismatch
❌ Depth exceeded
❌ Invalid configuration

Final Screen:

✔ Summary validation

📦 8. OUTPUTS (VERY IMPORTANT)

After design:

Generate:

✔ Engineering Report (PDF)
✔ CAD Drawing (future)
✔ Bill of Materials

Report must include:

Project Info

Inputs

Calculations

Tank Layout

3D View

Company branding

🎨 9. 3D VISUALIZATION (KEY DIFFERENTIATOR)
You must build:
3D Tank Model showing:

Modules

Layers

Depth

Pipe outlet

Based on:

Grid layout

Stack height

Module type
 