 
Redesign and organize the Atlan Stormwater CPQ workflow diagram to make it clearer, structured, and easier for engineers and clients to follow.

Use a clean left-to-right process flow with clear decision branches and grouped sections.

START FLOW

1. Landing
Start with "Welcome to Atlan".

2. User Decision
Add a decision block:
"What are you looking for?"



3. Stormwater Treatment Branch
Inputs required:
• Site Address
• Council
• Roof Area
• Road Area
• Ground Area

Then show decision node:
"End of Line GPT or Primary + Tertiary Treatment or Combination"

Create three branches:

Branch 1 – End of Line GPT
Calculation:
Calculate based on Rational Method

Output recommendation:
• Ecceptor
• Vortceptor
• Deflectobox
Include pricing suggestion box.

Branch 2 – Primary + Tertiary Treatment
Based on conservative WQO rule of thumb (MUSIC model).

Recommended systems:
• Stormsack + Filter
• Stormsack + FlowFilter
• Stormsack + Vortceptor
Include pricing recommendations.

Branch 3 – Combination System
Recommended combinations:
• Stormsack + Ecceptor + Filter
• Stormsack + Vortceptor
• FlowFilter combinations
Include pricing recommendation.

4. Detention / Retention / Infiltration Branch
Inputs required:
• Site Address
• Council
• Roof Area
• Road Area
• Ground Area
• Detention Volume
• Available overall L × W × D

Decision node:
Detention or Retention or Infiltration

Calculations:
Sizing based on calculators.

Recommended systems:
• Megavault
• AtlanVault
• AtlanCube

Include pricing recommendations.

5. Hydrocarbon Treatment Branch
Inputs required:
• Site Address
• Council
• Risk level (High / Medium)
• Minimum spill capacity

Calculation:
Based on Rational Method.

Recommended systems:
• Spillceptor for High Risk
• FlowCeptor for Medium Risk
• Triceptor for combination systems

6. Final Stage
Merge all branches into final node:

"Combine all systems where needed"

Final output should show:
• Recommended systems
• Estimated pricing
• Final configuration.

DESIGN REQUIREMENTS

Use clear swimlane structure with 4 horizontal sections:

1. User Inputs
2. Calculation Logic
3. System Recommendation
4. Final Solution

Color coding:
Green = Start / User entry
Blue = Input data
Purple = Decision nodes
Orange = Calculations
Yellow = Recommended products
Beige = Final output

Improve spacing, alignment, and readability compared to the current diagram.
Use icons for:
• Inputs
• Calculations
• Recommendations
• Outputs

The final flow should be suitable for conversion into a CPQ UI workflow and product configurator.
```

---

✅ This prompt will help **Figma automatically restructure your diagram** into a **clean CPQ logic flow**.

---

## Extra Suggestion (Very Important)

Your current flow is **logic-correct but UX-heavy**.

In the actual **CPQ product**, users should see steps like:

```
Project Setup
Stormwater Treatment
Detention System
Hydrocarbon Treatment
Recommended Solutions
Final Report
``` 
