import axios from "axios";
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useAppData } from "../context/DataContext";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Card } from "../components/ui/card";
import { ScrollArea } from "../components/ui/scroll-area";
import { Slider } from "../components/ui/slider";
import { Button } from "../components/ui/button";
import { Info, Plus, Trash2 } from "lucide-react";
const BASE_URL = import.meta.env.VITE_API_BASE_URL;
const surfaceTypes = [
  { value: "Roof", coefficient: 0.9, color: "#DC2626" },
  { value: "Carpark", coefficient: 0.85, color: "#4A5568" },
  { value: "Paved", coefficient: 0.85, color: "#6B7280" },
  { value: "Landscaping", coefficient: 0.3, color: "#2BB673" },
  { value: "Gravel", coefficient: 0.5, color: "#F59E0B" },
  { value: "Permeable Paving", coefficient: 0.4, color: "#4DA6FF" },
];

export function SizingCalculator() {
  const navigate = useNavigate();
  const { data, updateData } = useAppData();
  const { projectId } = useParams();
  const [isEdit, setIsEdit] = useState(false);
  console.log(projectId);
  const aepOptions = ["63%", "50%", "20%", "10%", "5%", "2%", "1%", "0.5%"];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const url = `${BASE_URL}/stormwater/${projectId}/input`;

        const res = await axios.get(url);
        const apiData = res.data;

        // ✅ Check if data exists
        if (apiData && Object.keys(apiData).length > 0) {
          setIsEdit(true);

          // ✅ Update global state (auto-fill UI)
          updateData({
            annualExceedanceProbability: apiData.annual_exceedence_probability
              ? `${apiData.annual_exceedence_probability}%`
              : "",

            rainfallIntensityAllowance:
              apiData.rainfall_intensity_increase_allowance || 0,

            maxStormDuration: apiData.maximum_storm_duration,

            soilPermeability: apiData.soil_permeability || 0,

            dischargeAllowance: apiData.detention_tank_discharge_allowance || 0,

            catchmentAreas: [
              {
                id: "roof",
                surfaceType: "Roof",
                area: apiData.roof_area || 0,
                runoffCoefficient: apiData.roof_coefficient,
                equivalentArea:
                  (apiData.roof_area || 0) * apiData.roof_coefficient,
              },
              {
                id: "carpark",
                surfaceType: "Carpark",
                area: apiData.carpark_area || 0,
                runoffCoefficient: apiData.carpark_coefficient,
                equivalentArea:
                  (apiData.carpark_area || 0) * apiData.carpark_coefficient,
              },
              {
                id: "landscaping",
                surfaceType: "Landscaping",
                area: apiData.landscaping_area || 0,
                runoffCoefficient: apiData.landscaping_coefficient,
                equivalentArea:
                  (apiData.landscaping_area || 0) *
                  apiData.landscaping_coefficient,
              },
            ],
          });
        } else {
          // ✅ No data → CREATE mode
          setIsEdit(false);
        }
      } catch (error: any) {
        // ✅ If API returns 404 → no existing data
        if (error?.response?.status === 404) {
          setIsEdit(false);
        } else {
          console.error("Fetch stormwater data error:", error);
        }
      }
    };

    if (projectId) {
      fetchData();
    }
  }, [projectId]);
  // Calculate ARI from AEP
  const calculateARI = (aep: string) => {
    const probability = parseFloat(aep) / 100;
    const ari = 1 / probability;
    return ari.toFixed(1);
  };

  // Catchment area functions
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

  const fixedCatchmentNames = ["Roof", "Carpark", "Landscaping"];
  const fixedCatchmentAreas = fixedCatchmentNames.map((name) => {
    const existing = data.catchmentAreas.find(
      (area) => area.surfaceType === name,
    );
    return (
      existing || {
        id: name.toLowerCase(),
        surfaceType: name,
        area: 0,
        runoffCoefficient:
          surfaceTypes.find((s) => s.value === name)?.coefficient || 0,
        equivalentArea: 0,
      }
    );
  });

  const totalArea = fixedCatchmentAreas.reduce(
    (sum, area) => sum + area.area,
    0,
  );
  const totalEquivalentArea = fixedCatchmentAreas.reduce(
    (sum, area) => sum + area.equivalentArea,
    0,
  );
  const weightedRunoffCoefficient =
    totalArea > 0 ? totalEquivalentArea / totalArea : 0;

  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitStormwaterInputs = async () => {
    if (!projectId) {
      // setApiError('Project ID is missing (create project first).')
      return false;
    }

    setIsSubmitting(true);
    // setApiError(null)

    const roof = data.catchmentAreas.find((a) => a.surfaceType === "Roof");
    const carpark = data.catchmentAreas.find(
      (a) => a.surfaceType === "Carpark",
    );
    const landscaping = data.catchmentAreas.find(
      (a) => a.surfaceType === "Landscaping",
    );

    const payload = {
      annual_exceedence_probability: Number(
        data.annualExceedanceProbability.toString().replace("%", ""),
      ),
      rainfall_intensity_increase_allowance: data.rainfallIntensityAllowance,
      maximum_storm_duration: data.maxStormDuration,
      roof_area: roof?.area || 0,
      roof_coefficient: roof?.runoffCoefficient,
      carpark_area: carpark?.area || 0,
      carpark_coefficient: carpark?.runoffCoefficient?.toFixed(2),
      landscaping_area: landscaping?.area || 0,
      landscaping_coefficient: landscaping?.runoffCoefficient?.toFixed(2),
      soil_permeability: data.soilPermeability,
      detention_tank_discharge_allowance: data.dischargeAllowance,
    };

    try {
      const url = `${BASE_URL}/stormwater/${projectId}/input`;

      let response;

      if (isEdit) {
        // ✅ UPDATE
        response = await axios.patch(url, payload);
      } else {
        // ✅ CREATE
        response = await axios.post(url, payload);
      }

      return true;
    } catch (error: any) {
      const message =
        error?.response?.data?.details ||
        error?.response?.data?.error ||
        error?.message ||
        "Network error";

      setApiError(`Stormwater input failed: ${message}`);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSystemRecommendation = async () => {
    console.log("System Recommendation clicked, projectId=", projectId);

    if (!projectId) {
      setApiError(
        "Project ID not available. Navigate back to project setup and continue.",
      );
      navigate("/project-setup");
      return;
    }

    const ok = await submitStormwaterInputs();
    if (ok) {
      navigate(`/project/additional-storage/${projectId}`);
    }
  };

  useEffect(() => {
    const fixedSurfaces = [
      { id: "roof", surfaceType: "Roof", area: 0, runoffCoefficient: 0 },
      { id: "carpark", surfaceType: "Carpark", area: 0, runoffCoefficient: 0 },
      {
        id: "landscaping",
        surfaceType: "Landscaping",
        area: 0,
        runoffCoefficient: 0,
      },
    ];

    const normalized = fixedSurfaces.map(
      ({ id, surfaceType, runoffCoefficient }) => {
        const existing = data.catchmentAreas.find(
          (a) => a.surfaceType === surfaceType,
        );
        return {
          id,
          surfaceType,
          area: existing?.area ?? 0,
          runoffCoefficient,
          equivalentArea: (existing?.area ?? 0) * runoffCoefficient,
        };
      },
    );

    const changed =
      normalized.length !== data.catchmentAreas.slice(0, 3).length ||
      normalized.some((val, idx) => {
        const existing = data.catchmentAreas[idx];
        return (
          !existing ||
          existing.surfaceType !== val.surfaceType ||
          existing.area !== val.area ||
          existing.runoffCoefficient !== val.runoffCoefficient
        );
      });

    if (changed) {
      updateData({ catchmentAreas: normalized });
    }
  }, []);

  return (
    <div className="flex h-full">
      {/* Center Panel */}
      <div className="flex-1 bg-[#F5F7FA] p-6 pb-24 overflow-y-auto">
        <ScrollArea className="h-full">
          <div className="max-w-5xl mx-auto space-y-2">
            {/* Page Header */}
            <div className="mb-6">
              <h2 className="text-2xl  text-[#1A202C] mb-2 text-primary font-bold">
                Storm Event
              </h2>
              <p className="text-[#4A5568]">
                {/* Complete all three sections to calculate the required storage volume for your detention/retention system. */}
              </p>
            </div>

            {/* SECTION 1: STORM EVENT */}
            <div>
              {/* <h3 className="text-xl font-semibold text-[#003A8F] mb-4">Section 1: Storm Event Parameters</h3> */}

              {/* Storm Event Parameters */}
              <Card className="p-6 mb-6">
                <h4 className="text-lg font-semibold text-[#003A8F]">
                  Storm Event Selection
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Annual Exceedance Probability (AEP) *</Label>
                    <Select
                      value={data.annualExceedanceProbability}
                      onValueChange={(value: string) =>
                        updateData({ annualExceedanceProbability: value })
                      }
                    >
                      <SelectTrigger className="bg-white border-[#E0E4E8]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {aepOptions.map((aep) => (
                          <SelectItem key={aep} value={aep}>
                            {aep} AEP ({calculateARI(aep)} year ARI)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-[#4A5568]">
                      Design storm event probability
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label>Maximum Storm Duration (minutes) *</Label>
                    <Select
                      value={`${data.maxStormDuration}`}
                      onValueChange={(value: string) =>
                        updateData({ maxStormDuration: parseInt(value) })
                      }
                    >
                      <SelectTrigger className="bg-white border-[#E0E4E8]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[
                          1, 2, 3, 4, 5, 10, 15, 20, 25, 30, 45, 60, 90, 120,
                          180, 270, 360, 540, 720, 1080, 1440, 1800, 2160, 2880,
                          4320, 5760, 7200, 8640, 10080,
                        ].map((min) => (
                          <SelectItem key={min} value={`${min}`}>
                            {min} minutes
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-[#4A5568]">
                      Selected range: 1-10080 minutes
                    </p>
                  </div>
                </div>
              </Card>

              {/* Climate Change Allowance */}
              <Card className="p-6">
                <h4 className="text-lg font-semibold text-[#003A8F] mb-4">
                  Climate Change Allowance
                </h4>

                <div className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>Rainfall Intensity Allowance (%)</Label>
                      <span className="text-lg font-semibold text-[#003A8F]">
                        {data.rainfallIntensityAllowance}%
                      </span>
                    </div>

                    <Slider
                      value={[data.rainfallIntensityAllowance]}
                      onValueChange={([value]: number[]) =>
                        updateData({ rainfallIntensityAllowance: value })
                      }
                      min={0}
                      max={40}
                      step={5}
                      className="w-full"
                    />

                    <div className="flex justify-between text-xs text-[#4A5568]">
                      <span>0%</span>
                      <span>10%</span>
                      <span>20%</span>
                      <span>30%</span>
                      <span>40%</span>
                    </div>
                  </div>

                  <p className="text-sm text-[#4A5568]">
                    Percentage increase in rainfall intensity to account for
                    climate change impacts. Refer to local authority guidelines
                    (typically 10-20% for Western Australia).
                  </p>
                </div>
              </Card>
            </div>

            {/* SECTION 2: CATCHMENT AREA */}
            <div className="mt-8">
              <h3 className="text-xl font-semibold text-[#003A8F] mb-4">
                Catchment Area{" "}
              </h3>

              {/* Summary Card */}
              <Card className="p-6 bg-gradient-to-r from-[#003A8F] to-[#4DA6FF] text-white mb-4">
                <div className="grid grid-cols-3 gap-6">
                  <div>
                    <div className="text-sm text-white/80 mb-1">
                      Total Catchment Area
                    </div>
                    <div className="text-2xl font-semibold">{totalArea} m²</div>
                  </div>
                  <div>
                    <div className="text-sm text-white/80 mb-1">
                      Equivalent Impervious Area
                    </div>
                    <div className="text-2xl font-semibold">
                      {totalEquivalentArea} m²
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-white/80 mb-1">
                      Weighted Runoff Coefficient
                    </div>
                    <div className="text-2xl font-semibold">
                      {weightedRunoffCoefficient}
                    </div>
                  </div>
                </div>
              </Card>

              {/* Catchment Areas Table */}
              <Card className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-semibold text-[#003A8F]">
                    Catchment Configuration
                  </h4>
                  <span className="text-xs text-[#4A5568]">
                    Fixed surface types: Roof, Carpark, Landscaping
                  </span>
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
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E0E4E8]">
                      {fixedCatchmentAreas.map((area) => {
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
                                <span className="font-medium text-[#1A202C]">
                                  {area.surfaceType}
                                </span>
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
                              />
                            </td>
                            <td className="py-3 px-4 text-right font-medium text-[#003A8F]">
                              {area.equivalentArea}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="border-t-2 border-[#0B5CFF]">
                      <tr className="bg-[#E6F9FA]">
                        <td className="py-3 px-4 font-semibold text-[#4D8DFF]">
                          TOTAL
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-[#4D8DFF]">
                          {totalArea}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-[#4D8DFF]">
                          {weightedRunoffCoefficient}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-[#4D8DFF]">
                          {totalEquivalentArea}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </Card>
            </div>
            {data.calculationType == "infiltration" && (
              /* SECTION 3: SOIL & DISCHARGE */
              <div className="mt-8">
                <h3 className="text-xl font-semibold text-[#003A8F] mb-4">
                  Soil & Discharge
                </h3>
                {/* <h4>{JSON.stringify(data.calculationType)} fedfgd</h4> */}

                {/* Soil Parameters */}
                <Card className="p-6 mb-4">
                  <h4 className="text-lg font-semibold text-[#003A8F] mb-4">
                    Soil Permeability
                  </h4>

                  <div className="space-y-6">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label>Soil Permeability (m/day)</Label>
                        <Input
                          type="number"
                          value={data.soilPermeability}
                          onChange={(e) =>
                            updateData({
                              soilPermeability: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-32 bg-white border-[#E0E4E8] text-right"
                          min={0}
                        />
                      </div>

                      <Slider
                        value={[Math.min(data.soilPermeability, 500)]}
                        onValueChange={([value]: number[]) =>
                          updateData({ soilPermeability: value })
                        }
                        min={0}
                        max={500}
                        step={10}
                        className="w-full"
                      />

                      <div className="flex justify-between text-xs text-[#4A5568]">
                        <span>0</span>
                        <span>100</span>
                        <span>200</span>
                        <span>300</span>
                        <span>400</span>
                        <span>500+</span>
                      </div>
                    </div>

                    <div className="p-4 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                      <div className="text-sm text-[#4A5568] mb-2">
                        Soil Classification Guide:
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="p-2 bg-white rounded">
                          <div className="font-medium text-[#003A8F]">Clay</div>
                          <div className="text-[#4A5568]">0-10 m/day</div>
                        </div>
                        <div className="p-2 bg-white rounded">
                          <div className="font-medium text-[#003A8F]">
                            Silty Clay
                          </div>
                          <div className="text-[#4A5568]">10-30 m/day</div>
                        </div>
                        <div className="p-2 bg-white rounded">
                          <div className="font-medium text-[#003A8F]">Loam</div>
                          <div className="text-[#4A5568]">30-100 m/day</div>
                        </div>
                        <div className="p-2 bg-white rounded">
                          <div className="font-medium text-[#003A8F]">
                            Sandy Loam
                          </div>
                          <div className="text-[#4A5568]">100-200 m/day</div>
                        </div>
                        <div className="p-2 bg-white rounded">
                          <div className="font-medium text-[#003A8F]">Sand</div>
                          <div className="text-[#4A5568]">200-500 m/day</div>
                        </div>
                        <div className="p-2 bg-white rounded">
                          <div className="font-medium text-[#003A8F]">
                            Gravel/Sand
                          </div>
                          <div className="text-[#4A5568]">&gt;500 m/day</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Discharge Parameters */}
                <Card className="p-6 mb-6">
                  <h4 className="text-lg font-semibold text-[#003A8F] mb-4">
                    Discharge Allowance
                  </h4>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>Permissible Discharge Rate (L/s)</Label>
                        <Input
                          type="number"
                          value={data.dischargeAllowance}
                          onChange={(e) =>
                            updateData({
                              dischargeAllowance:
                                parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-32 bg-white border-[#E0E4E8] text-right"
                          min={0}
                          step={0.1}
                        />
                      </div>
                      <p className="text-xs text-[#4A5568]">
                        Maximum rate at which water can be discharged from the
                        system
                      </p>
                    </div>

                    {data.dischargeAllowance > 0 && (
                      <div className="p-4 bg-[#FFF4ED] rounded border border-[#FF6B35]">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <div className="text-[#4A5568] mb-1">
                              Discharge Rate
                            </div>
                            <div className="font-semibold text-[#FF6B35]">
                              {data.dischargeAllowance} L/s
                            </div>
                          </div>
                          <div>
                            <div className="text-[#4A5568] mb-1">
                              Hourly Volume
                            </div>
                            <div className="font-semibold text-[#FF6B35]">
                              {(data.dischargeAllowance * 3600).toFixed(0)} L
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </Card>

                {/* <Card className='p-6 '> */}
                {/* <h3 className='text-lg font-semibold text-[#003A8F] mb-4'>
                    System Type Configuration
                  </h3> */}

                {/* <div > */}
                {/* Detention System */}
                {/* <div className='p-5 rounded-lg border border-[#003A8F] bg-[#E6F2FF] cursor-pointer'>
                      <div className='text-sm font-semibold text-[#003A8F] mb-2'>
                        Detention System
                      </div>
                      <p className='text-xs text-[#4A5568] mb-3 leading-relaxed'>
                        Stores and slowly releases stormwater through controlled
                        discharge
                      </p>
                      <ul className='text-xs text-[#4A5568] space-y-1'>
                        <li>• Requires discharge allowance</li>
                        <li>• Suitable for most sites</li>
                        <li>• Manages peak flow rates</li>
                      </ul>
                    </div> */}

                {/* Infiltration System */}
                {/* <div className='p-5 rounded-lg border border-[#E0E4E8] bg-white cursor-pointer hover:border-[#4DA6FF]'>
                      <div className='text-sm font-semibold text-[#1A202C] mb-2'>
                        Infiltration System
                      </div>
                      <p className='text-xs text-[#4A5568] mb-3 leading-relaxed'>
                        Infiltrates stormwater directly into surrounding soil
                      </p>
                      <ul className='text-xs text-[#4A5568] space-y-1'>
                        <li>• Requires permeable soils</li>
                        <li>• No discharge connection</li>
                        <li>• Groundwater recharge</li>
                      </ul>
                    </div> */}
                {/* </div>
                </Card> */}

                <div>
                  {/* <div className='flex items-center justify-between mb-2'>
                    <div className='flex items-center gap-2'>
                      Info Icon
                      <Info className='w-4 h-4 text-[#003A8F]' />
                      <span className='text-sm font-medium text-[#003A8F]'>
                        Engineering Consideration
                      </span>
                    </div>
                  </div> */}
                </div>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between pb-4">
            <button
              onClick={() => navigate("/project/storm-event")}
              className="px-6 py-2 text-[#333] bg-[#F8FAFC] border border-[#CBD5E1] rounded-md font-semibold hover:bg-[#E2E8F0] border-0 "
            ></button>

            <Button
              onClick={handleSystemRecommendation}
              disabled={isSubmitting || !data.projectId}
              className="px-6 py-2 bg-[#0B5CFF] hover:bg-[#0047FF] text-white rounded-lg font-semibold mt-5"
            >
              {isSubmitting ? "Saving..." : "System Recommendation"}
              <span className="ml-2">&rarr;</span>
            </Button>
          </div>
        </ScrollArea>
      </div>

      <div
        className="fixed bottom-0 inset-x-0 z-50 flex justify-center px-4 py-3 bg-transparent"
        style={{ pointerEvents: "none" }}
      >
        <div
          className="w-full max-w-[944px] flex items-center justify-end"
          style={{ pointerEvents: "auto" }}
        ></div>
      </div>
    </div>
  );
}
