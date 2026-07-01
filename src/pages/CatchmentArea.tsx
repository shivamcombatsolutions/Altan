import React from "react";
import { useAppData } from "../context/DataContext";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card } from "../components/ui/card";
import { ScrollArea } from "../components/ui/scroll-area";
import { Button } from "../components/ui/button";
import { Plus, Trash2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";

const surfaceTypes = [
  { value: "Roof", coefficient: 0.9, color: "#DC2626" },
  { value: "Carpark", coefficient: 0.85, color: "#4A5568" },
  { value: "Paved", coefficient: 0.85, color: "#6B7280" },
  { value: "Landscaping", coefficient: 0.3, color: "#2BB673" },
  { value: "Gravel", coefficient: 0.5, color: "#F59E0B" },
  { value: "Permeable Paving", coefficient: 0.4, color: "#4DA6FF" },
];

export function CatchmentArea() {
  const { data, updateData } = useAppData();

  const updateCatchmentArea = (id: string, field: string, value: any) => {
    const updated = data.catchmentAreas.map((area) => {
      if (area.id === id) {
        const newArea = { ...area, [field]: value };

        // Recalculate equivalent area
        if (field === "area" || field === "runoffCoefficient") {
          newArea.equivalentArea = newArea.area * newArea.runoffCoefficient;
        }

        // Update coefficient when surface type changes
        if (field === "surfaceType") {
          const surfaceType = surfaceTypes.find((s) => s.value === value);
          if (surfaceType) {
            newArea.runoffCoefficient = surfaceType.coefficient;
            newArea.equivalentArea = newArea.area * surfaceType.coefficient;
          }
        }

        return newArea;
      }
      return area;
    });

    updateData({ catchmentAreas: updated });
  };

  const addCatchmentArea = () => {
    const newArea = {
      id: Date.now().toString(),
      surfaceType: "Roof",
      area: 0,
      runoffCoefficient: 0.9,
      equivalentArea: 0,
    };
    updateData({ catchmentAreas: [...data.catchmentAreas, newArea] });
  };

  const removeCatchmentArea = (id: string) => {
    if (data.catchmentAreas.length > 1) {
      updateData({
        catchmentAreas: data.catchmentAreas.filter((area) => area.id !== id),
      });
    }
  };

  const totalArea = data.catchmentAreas.reduce(
    (sum, area) => sum + area.area,
    0,
  );
  const totalEquivalentArea = data.catchmentAreas.reduce(
    (sum, area) => sum + area.equivalentArea,
    0,
  );
  const weightedRunoffCoefficient =
    totalArea > 0 ? totalEquivalentArea / totalArea : 0;

  return (
    <div className="flex h-full">
      {/* Center Panel */}
      <div className="flex-1 bg-[#F5F7FA] p-6 overflow-y-auto">
        <ScrollArea className="h-full">
          <div className="max-w-5xl mx-auto space-y-6">
            {/* Summary Card */}
            <Card className="p-6 bg-gradient-to-r from-[#003A8F] to-[#4DA6FF] text-white">
              <div className="grid grid-cols-3 gap-6">
                <div>
                  <div className="text-sm text-[#E6F2FF] mb-1">
                    Total Catchment Area
                  </div>
                  <div className="text-2xl font-semibold">
                    {totalArea.toFixed(1)} m²
                  </div>
                </div>
                <div>
                  <div className="text-sm text-[#E6F2FF] mb-1">
                    Equivalent Impervious Area
                  </div>
                  <div className="text-2xl font-semibold">
                    {totalEquivalentArea.toFixed(1)} m²
                  </div>
                </div>
                <div>
                  <div className="text-sm text-[#E6F2FF] mb-1">
                    Weighted Runoff Coefficient
                  </div>
                  <div className="text-2xl font-semibold">
                    {weightedRunoffCoefficient.toFixed(3)}
                  </div>
                </div>
              </div>
            </Card>

            {/* Catchment Areas Table */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-[#003A8F]">
                  Catchment Configuration
                </h3>
                <Button
                  onClick={addCatchmentArea}
                  size="sm"
                  className="bg-[#003A8F] hover:bg-[#002b6b]"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Surface
                </Button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#E0E4E8]">
                      <th className="text-left py-3 px-4 text-sm font-medium text-[#4A5568]">
                        Surface Type
                      </th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-[#4A5568]">
                        Area (m²)
                      </th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-[#4A5568]">
                        Runoff Coefficient
                      </th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-[#4A5568]">
                        Equivalent Area (m²)
                      </th>
                      <th className="text-center py-3 px-4 text-sm font-medium text-[#4A5568]">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E0E4E8]">
                    {data.catchmentAreas.map((area, index) => {
                      const surfaceType = surfaceTypes.find(
                        (s) => s.value === area.surfaceType,
                      );
                      return (
                        <tr
                          key={area.id}
                          className="hover:bg-[#F5F7FA] transition-colors"
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div
                                className="w-3 h-3 rounded-full flex-shrink-0"
                                style={{
                                  backgroundColor:
                                    surfaceType?.color || "#4A5568",
                                }}
                              ></div>
                              <Select
                                value={area.surfaceType}
                                onValueChange={(value) =>
                                  updateCatchmentArea(
                                    area.id,
                                    "surfaceType",
                                    value,
                                  )
                                }
                              >
                                <SelectTrigger className="bg-white border-[#E0E4E8] w-full">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {surfaceTypes.map((type) => (
                                    <SelectItem
                                      key={type.value}
                                      value={type.value}
                                    >
                                      {type.value} (C={type.coefficient})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <Input
                              type="number"
                              value={area.area || ""}
                              onChange={(e) =>
                                updateCatchmentArea(
                                  area.id,
                                  "area",
                                  parseFloat(e.target.value) || 0,
                                )
                              }
                              className="bg-white border-[#E0E4E8] text-right"
                              min={0}
                              onWheel={(e) => e.target.blur()}
                            />
                          </td>
                          <td className="py-3 px-4">
                            <Input
                              type="number"
                              value={area.runoffCoefficient}
                              onChange={(e) =>
                                updateCatchmentArea(
                                  area.id,
                                  "runoffCoefficient",
                                  parseFloat(e.target.value) || 0,
                                )
                              }
                              className="bg-white border-[#E0E4E8] text-right"
                              step={0.05}
                              min={0}
                              max={1}
                              onWheel={(e) => e.target.blur()}
                            />
                          </td>
                          <td className="py-3 px-4 text-right font-medium text-[#003A8F]">
                            {area.equivalentArea.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeCatchmentArea(area.id)}
                              disabled={data.catchmentAreas.length === 1}
                              className="text-[#DC2626] hover:text-[#DC2626] hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="border-t-2 border-[#003A8F]">
                    <tr className="bg-[#E6F2FF]">
                      <td className="py-3 px-4 font-semibold text-[#003A8F]">
                        TOTAL
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-[#003A8F]">
                        {totalArea.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-[#003A8F]">
                        {weightedRunoffCoefficient.toFixed(3)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-[#003A8F]">
                        {totalEquivalentArea.toFixed(2)}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </Card>

            {/* Runoff Coefficient Reference */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-[#003A8F] mb-4">
                Runoff Coefficient Reference
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {surfaceTypes.map((type) => (
                  <div
                    key={type.value}
                    className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: type.color }}
                      ></div>
                      <span className="text-sm font-medium text-[#003A8F]">
                        {type.value}
                      </span>
                    </div>
                    <div className="text-xs text-[#4A5568]">
                      C = {type.coefficient}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Engineering Notes */}
            <Card className="p-6 bg-[#E6F2FF] border-[#4DA6FF]">
              <h4 className="font-semibold text-[#003A8F] mb-2 flex items-center gap-2">
                <span className="w-2 h-2 bg-[#4DA6FF] rounded-full"></span>
                Calculation Notes
              </h4>
              <ul className="space-y-2 text-sm text-[#4A5568]">
                <li>• Equivalent Area = Surface Area × Runoff Coefficient</li>
                <li>
                  • Runoff coefficients represent fraction of rainfall that
                  becomes runoff
                </li>
                <li>• Higher coefficients indicate less permeable surfaces</li>
                <li>
                  • Weighted coefficient = Total Equivalent Area ÷ Total Area
                </li>
                <li>• Values based on ARR 2019 guidelines</li>
              </ul>
            </Card>
          </div>
        </ScrollArea>
      </div>

      {/* Right Panel */}
      <aside className="w-80 bg-white border-l border-[#E0E4E8] p-6 overflow-y-auto hidden xl:block">
        <div className="space-y-6">
          <div>
            <h3 className="font-semibold text-[#003A8F] mb-3">
              Catchment Summary
            </h3>
            <div className="space-y-3">
              <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                <div className="text-xs text-[#4A5568] mb-1">
                  Number of Surfaces
                </div>
                <div className="text-sm font-medium text-[#003A8F]">
                  {data.catchmentAreas.length}
                </div>
              </div>

              <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                <div className="text-xs text-[#4A5568] mb-1">Total Area</div>
                <div className="text-sm font-medium text-[#003A8F]">
                  {totalArea.toFixed(2)} m²
                </div>
                <div className="text-xs text-[#4A5568] mt-1">
                  ({(totalArea / 10000).toFixed(4)} ha)
                </div>
              </div>

              <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                <div className="text-xs text-[#4A5568] mb-1">
                  Equivalent Impervious
                </div>
                <div className="text-sm font-medium text-[#003A8F]">
                  {totalEquivalentArea.toFixed(2)} m²
                </div>
                <div className="text-xs text-[#4A5568] mt-1">
                  {totalArea > 0
                    ? ((totalEquivalentArea / totalArea) * 100).toFixed(1)
                    : 0}
                  % of total
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-[#E0E4E8] pt-6">
            <h3 className="font-semibold text-[#003A8F] mb-3">
              Surface Breakdown
            </h3>
            <div className="space-y-2">
              {data.catchmentAreas.map((area) => {
                const surfaceType = surfaceTypes.find(
                  (s) => s.value === area.surfaceType,
                );
                const percentage =
                  totalArea > 0 ? (area.area / totalArea) * 100 : 0;

                return (
                  <div key={area.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{
                            backgroundColor: surfaceType?.color || "#4A5568",
                          }}
                        ></div>
                        <span className="text-[#1A202C]">
                          {area.surfaceType}
                        </span>
                      </div>
                      <span className="font-medium text-[#003A8F]">
                        {percentage.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2 bg-[#E0E4E8] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: surfaceType?.color || "#4A5568",
                        }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#E0E4E8] pt-6">
            <h3 className="font-semibold text-[#003A8F] mb-3">
              Typical Values
            </h3>
            <div className="text-xs text-[#4A5568] space-y-2">
              <p>
                <strong>Impervious surfaces</strong> (C = 0.8-0.95):
              </p>
              <p>Roofs, concrete, asphalt</p>
              <p className="pt-2">
                <strong>Semi-pervious</strong> (C = 0.4-0.6):
              </p>
              <p>Gravel, permeable paving</p>
              <p className="pt-2">
                <strong>Pervious</strong> (C = 0.1-0.4):
              </p>
              <p>Gardens, turf, landscaping</p>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
