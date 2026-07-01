Update and restructure the current Atlan CPQ system flow diagram to reflect the correct engineering workflow and include a final 3D system visualization step.

The flow should be clean, logical, and structured for a stormwater design configurator.

START FLOW

1. Welcome Screen
Start with:
"Welcome to Atlan Design Configurator"

User action:
Login / Register / Continue to Project

2. Project Selection
User can:
• Create New Project
• Open Existing Project

3. Select Calculator
User selects the required calculator:

• Atlan Cube
• Stormwater Sizing
• Megavault

4. Project Basic Details
User enters:

• Project Name
• Site Address
• State / Location
• Council
• Designer Name
• Project Reference

5. Site Information
User enters site parameters:

• Roof Area
• Road Area
• Ground Area
• Total Catchment Area
• Soil Type (if applicable)
• Risk Level (for hydrocarbon)

6. IFD Rainfall Data
System fetches IFD data based on location.

If IFD exists in database → load data  
If not available → fetch from BOM rainfall dataset.

7. Calculation Phase
System performs calculations:

• Rational Method
• MUSIC rule-of-thumb logic
• Detention / Retention sizing
• Hydrocarbon risk evaluation

8. System Decision Logic
Based on results determine system type:


• Combination System

9. Product Recommendation
System recommends suitable products:

Stormwater Treatment:
• Ecceptor
• Vortceptor
• Deflectobox
• Stormsack + Filter
• Stormsack + FlowFilter

Detention / Retention:
• Megavault
• AtlanVault
• AtlanCube

Hydrocarbon Treatment:
• Spillceptor
• Flowceptor
• Triceptor

Show estimated pricing and configuration.

10. System Configuration
User can adjust:

• Module rows
• Module columns
• Stack height
• Tank depth
• Pipe inlet / outlet positions

11. 3D System Visualization
Generate a dynamic 3D engineering visualization of the stormwater system based on user inputs.

The visualization should display:

• Modular stormwater crate system
• Geofabric / liner layer
• Initial backfill
• Final backfill
• Pavement layer
• Subgrade

Include engineering dimension annotations:

• System length
• System width
• System height
• Finished Surface Level (FSL)
• Outlet Invert Level (IL)
• Backfill depth
• Stack height

The 3D model should update dynamically when configuration values change.

12. Final Output
Display final system summary:

• Tank dimensions
• Storage volume
• Product configuration
• Pricing estimate

Provide export options:

• PDF report
• Engineering summary
• Product specification sheet

DESIGN REQUIREMENTS

Organize the diagram into logical phases:

Phase 1 – User Setup  
Phase 2 – Project Inputs  
Phase 3 – Calculations  
Phase 4 – Product Recommendation  
Phase 5 – System Configuration  
Phase 6 – 3D Visualization  
Phase 7 – Final Output

Use consistent color coding:

Green → Start / user actions  
Blue → Input screens  
Purple → Decision nodes  
Orange → Calculation steps  
Yellow → Product recommendations  
Teal → 3D visualization  
Grey → Final output

The final diagram should be clear, structured, and suitable for implementation in a CPQ engineering configurator.