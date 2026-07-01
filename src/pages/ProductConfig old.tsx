import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, useParams } from "react-router";
import { useAppData } from "../context/DataContext";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card } from "../components/ui/card";
import { ScrollArea } from "../components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Switch } from "../components/ui/switch";
import {
  Package,
  ChevronUp,
  ChevronDown,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import axios from "axios";
import { Button } from "../components/ui/button";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;

export function ProductConfig() {
  const { data, updateData } = useAppData();
  const navigate = useNavigate();
  const location = useLocation();

  const [openConfig, setOpenConfig] = useState(true);
  const [openInstall, setOpenInstall] = useState(false);
  const [openTech, setOpenTech] = useState(false);
  const [existingData, setExistingData] = useState<any>(null);
  const [constraintData, setConstraintData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [hasAtlanCubeDefaults, setHasAtlanCubeDefaults] = useState(false);
  const [validationMessage, setValidationMessage] = useState("");
  const { projectId } = useParams();
  const [maxLayers, setMaxLayers] = useState("");

  let knownVolume = localStorage.getItem("valueknownn");

  console.log("my value", knownVolume);
  let targetvalue;
  if (knownVolume == "true") {
    targetvalue = Number(localStorage.getItem("targetVolume")) || 0;
  } else {
    targetvalue = Number(localStorage.getItem("volumeRequired"));
  }
  // let volumeRequired = localStorage.getItem("volumeRequired");
  // let volumeRequired = localStorage.getItem("volumeRequired");
  // console.log("volumeRequired",volumeRequired)
  const calculateMaxLayers = (depth: number) => {
    if (depth < 1390) return 0;
    if (depth < 2200) return 1;
    if (depth < 3000) return 2;
    return 3;
  };

  useEffect(() => {
    const depthNumber = Number(data.availableDepthToInvertAz);
    if (!isNaN(depthNumber)) {
      data.maxLayersPossible = calculateMaxLayers(depthNumber);
      data.layersInThisSystem = calculateMaxLayers(depthNumber);
    } else {
      setMaxLayers("");
    }
  }, [data.availableDepthToInvertAz]);
  /* ================= FETCH EXISTING DATA ================= */
  useEffect(() => {
    const fetchData = async () => {
      if (!projectId) return;

      try {
        const res = await axios.get(`${BASE_URL}/ecocube/${projectId}/input`);
        const constraint = await axios.get(
          `${BASE_URL}/stormwater/${projectId}/tank`,
        );
        setExistingData(res.data);

        setConstraintData(constraint.data);
        console.log(targetvalue);
        // populate form
        updateData({
          availableDepthToInvertAz: res.data.available_depth_to_invert,
          maxLayersPossible: res.data.max_layers_possible,
          layersInThisSystem: res.data.layers_in_system,
          targetStorageVolume: res.data.target_storage_volume || targetvalue,
          constrainingFactor:
            res.data.constraining_factor || constraint.data.constraint_type,
          constrainingDimension:
            res.data.constraining_dimension || constraint.data.tank_width,
          numberOfOutlets: res.data.number_of_outlets,
          numberOfInlets: res.data.number_of_inlets,
        });
      } catch (err) {
        console.log("No existing data found");
      }
    };

    fetchData();
  }, [projectId]);

  /* ================= REFERRAL AUTO FILL ================= */
  useEffect(() => {
    const state = location.state as any;

    if (state?.fromStormwaterCalculator || state?.fromSizingCalculator) {
      const factor = state?.constrainingFactor;
      const dimension = Number(state?.constrainingDimension || 0);

      if (factor) {
        updateData({
          constrainingFactor: factor,
          constrainingDimension: dimension,
        });
      }
    }
  }, [location.state]);

  /* ================= DEFAULTS (SAFE VERSION) ================= */
  useEffect(() => {
    if (
      data.moduleType === "AtlanCube" &&
      !hasAtlanCubeDefaults &&
      !existingData // ✅ IMPORTANT FIX (no override if API data exists)
    ) {
      const defaults =
        data.calculationType?.toLowerCase() === "infiltration"
          ? {
              availableDepthToInvertAz: 0,
              targetStorageVolume: targetvalue,
              maxLayersPossible: 0,
              constrainingFactor: "Length",
              layersInThisSystem: 0,
              constrainingDimension: 0,
              numberOfInlets: 0,
              numberOfOutlets: 0,
            }
          : {
              availableDepthToInvertAz: 0,
              targetStorageVolume: targetvalue,
              maxLayersPossible: 0,
              constrainingFactor: "Length",
              layersInThisSystem: 0,
              constrainingDimension: 0,
              numberOfInlets: 0,
              numberOfOutlets: 0,
            };

      updateData({
        ...defaults,
        stackConfiguration: "Single",
      });

      setHasAtlanCubeDefaults(true);
    }

    if (data.moduleType !== "AtlanCube") {
      setHasAtlanCubeDefaults(false);
    }
  }, [data.moduleType, existingData]);

  /* ================= VALIDATION ================= */
  useEffect(() => {
    if (data.moduleType === "AtlanCube") {
      if (!["Length", "Width"].includes(data.constrainingFactor)) {
        setValidationMessage("Constraining Factor must be Length or Width.");
        return;
      }
      if (data.constrainingDimension <= 0) {
        setValidationMessage("Constraining Dimension must be greater than 0.");
        return;
      }
      if (data.layersInThisSystem <= 0 || data.maxLayersPossible <= 0) {
        setValidationMessage("Layer counts must be greater than 0.");
        return;
      }
      setValidationMessage("");
    }
  }, [data]);

  /* ================= MODULE ================= */
  const moduleSpecs = {
    AtlanCube: { length: 1.15, width: 1.15, depth: 0.78, voidRatio: 95 },
    MegaVault: { length: 3.0, width: 1.5, depth: 1.5, voidRatio: 92 },
  };

  const currentModule =
    moduleSpecs[data.moduleType as keyof typeof moduleSpecs] ||
    moduleSpecs.AtlanCube;

  const length = data.tankLength || currentModule.length;
  const width = data.tankWidth || currentModule.width;
  const depth = data.tankDepth || currentModule.depth;

  const grossVolume = length * width * depth;
  const netVolume = grossVolume * (currentModule.voidRatio / 100);

  /* ================= SUBMIT ================= */
  const handleSubmit = async () => {
    if (!projectId) return;

    setLoading(true);

    try {
      const payload = {
        available_depth_to_invert: Number(data.availableDepthToInvertAz) || 0,
        max_layers_possible: Number(data.maxLayersPossible) || 0,
        layers_in_system: Number(data.layersInThisSystem) || 0,
        // include_liner: false,
        include_liner: data.includeLiner ? "yes" : "no",
        target_storage_volume: Number(data.targetStorageVolume) || 0,
        constraining_factor: data.constrainingFactor,
        constraining_dimension: Number(data.constrainingDimension) || 0,
        number_of_outlets: Number(data.numberOfOutlets) || 0,
        number_of_inlets: Number(data.numberOfInlets) || 0,
      };

      const baseUrl = `${BASE_URL}/ecocube/${projectId}`;

      if (!existingData) {
        await axios.post(`${baseUrl}/input`, payload);
      } else {
        const hasChanges = Object.keys(payload).some(
          (key) => payload[key] !== existingData?.[key],
        );

        if (hasChanges) {
          await axios.patch(`${baseUrl}`, payload);
        }
      }
      navigate(`/project/3d-design/${projectId}`);

      // alert('Saved successfully');
    } catch (error: any) {
      console.error("API Error:", error?.response || error);
      if (
        error?.response.data.error ===
        "Ecocube input already exists for this project"
      ) {
        navigate(`/project/3d-design/${projectId}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-full">
      {/* Center Panel */}
      <div className="flex-1 bg-[#F5F7FA] p-6 overflow-y-auto">
        <ScrollArea className="h-full">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Volume Summary */}
            <Card className="p-6 bg-gradient-to-r from-[#003A8F] to-[#4DA6FF] text-white">
              <div className="grid grid-cols-3 gap-6">
                <div>
                  <div className="text-sm text-[#E6F2FF] mb-1">
                    Gross Volume
                  </div>
                  <div className="text-2xl font-semibold">
                    {grossVolume.toFixed(2)} m³
                  </div>
                  <div className="text-xs text-[#E6F2FF] mt-1">
                    {(grossVolume * 1000).toFixed(0)} L
                  </div>
                </div>
                <div>
                  <div className="text-sm text-[#E6F2FF] mb-1">
                    Net Storage Volume
                  </div>
                  <div className="text-2xl font-semibold">
                    {netVolume.toFixed(2)} m³
                  </div>
                  <div className="text-xs text-[#E6F2FF] mt-1">
                    {(netVolume * 1000).toFixed(0)} L
                  </div>
                </div>
                <div>
                  <div className="text-sm text-[#E6F2FF] mb-1">Void Ratio</div>
                  <div className="text-2xl font-semibold">
                    {currentModule.voidRatio}%
                  </div>
                  <div className="text-xs text-[#E6F2FF] mt-1">
                    {data.moduleType}
                  </div>
                </div>
              </div>
            </Card>

            {/* Module Selection */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-[#003A8F] mb-4 flex items-center gap-2">
                <Package className="w-5 h-5" />
                Module Selection1
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(moduleSpecs).map(([key, spec]) => (
                  <div
                    key={key}
                    className={`p-4 rounded border-2 cursor-pointer transition-all ${
                      data.moduleType === key
                        ? "border-[#003A8F] bg-[#E6F2FF]"
                        : "border-[#E0E4E8] bg-white hover:border-[#4DA6FF]"
                    }`}
                    onClick={() => updateData({ moduleType: key })}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="moduleType"
                        value={key}
                        checked={data.moduleType === key}
                        onChange={(e) =>
                          updateData({ moduleType: e.target.value })
                        }
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <div className="font-semibold text-[#003A8F] mb-1">
                          {key}
                        </div>
                        <div className="text-sm text-[#4A5568] mb-2">
                          {spec.description}
                        </div>
                        <div className="text-xs text-[#4A5568] space-y-1">
                          <div>• Length: {spec.length}m</div>
                          <div>• Void ratio: {spec.voidRatio}%</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {data.moduleType === "AtlanCube" && (
              <>
                {/* Dimensional Constraints */}

                <Card className="p-6 bg-white border border-[#E0E4E8]">
                  <h3 className="text-lg font-semibold text-[#003A8F]">
                    Dimensional Constraints
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <Label>Available Depth to Invert (az) (mm)</Label>
                      <Input
                        type="number"
                        value={data.availableDepthToInvertAz || ""}
                        onChange={(e) =>
                          updateData({
                            availableDepthToInvertAz:
                              parseFloat(e.target.value) || 0,
                          })
                        }
                        onWheel={(e) => e.target.blur()}
                        className="bg-white border-[#E0E4E8]"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Target Storage Volume (m³)</Label>
                      <Input
                        type="number"
                        value={data.targetStorageVolume || ""}
                        onChange={(e) =>
                          updateData({
                            targetStorageVolume:
                              parseFloat(e.target.value) || 0,
                          })
                        }
                        onWheel={(e) => e.target.blur()}
                        className="bg-white border-[#E0E4E8]"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Max Layers Possible</Label>
                      <Input
                        type="number"
                        disabled
                        value={data.maxLayersPossible || ""}
                        onChange={(e) =>
                          updateData({
                            maxLayersPossible: parseInt(e.target.value) || 0,
                          })
                        }
                        onWheel={(e) => e.target.blur()}
                        className="bg-white border-[#E0E4E8]"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Constraining Factor</Label>
                      <Select
                        value={data.constrainingFactor || ""}
                        onValueChange={(value) =>
                          updateData({
                            constrainingFactor: value as "Length" | "Width",
                          })
                        }
                      >
                        <SelectTrigger className="bg-white border-[#E0E4E8] h-10">
                          <SelectValue placeholder="Select factor" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Length">Length</SelectItem>
                          <SelectItem value="Width">Width</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Layers in this System</Label>
                      <Input
                        type="number"
                        value={data.layersInThisSystem || ""}
                        onChange={(e) =>
                          updateData({
                            layersInThisSystem: parseInt(e.target.value) || 0,
                          })
                        }
                        onWheel={(e) => e.target.blur()}
                        className="bg-white border-[#E0E4E8]"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Constraining Dimension (m)</Label>
                      <Input
                        type="number"
                        value={data.constrainingDimension || ""}
                        onChange={(e) =>
                          updateData({
                            constrainingDimension:
                              parseFloat(e.target.value) || 0,
                          })
                        }
                        onWheel={(e) => e.target.blur()}
                        className="bg-white border-[#E0E4E8]"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Number of Inlets</Label>
                      <Input
                        type="number"
                        value={data.numberOfInlets || ""}
                        onChange={(e) =>
                          updateData({
                            numberOfInlets: parseInt(e.target.value) || 0,
                          })
                        }
                        onWheel={(e) => e.target.blur()}
                        className="bg-white border-[#E0E4E8]"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Number of Outlets</Label>
                      <Input
                        type="number"
                        value={data.numberOfOutlets || ""}
                        onChange={(e) =>
                          updateData({
                            numberOfOutlets: parseInt(e.target.value) || 0,
                          })
                        }
                        onWheel={(e) => e.target.blur()}
                        className="bg-white border-[#E0E4E8]"
                      />
                    </div>
                    <div className="flex items-center justify-between p-4 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                      <div>
                        <Label className="text-[#003A8F]">Include Liner</Label>
                        <p className="text-xs text-[#4A5568]">
                          Enable liner for waterproofing
                        </p>
                      </div>

                      <Switch
                        checked={data.includeLiner}
                        onCheckedChange={(checked) =>
                          updateData({ includeLiner: checked })
                        }
                      />
                    </div>
                  </div>
                  {validationMessage && (
                    <div className="mt-4 text-sm text-red-600">
                      {validationMessage}
                    </div>
                  )}
                </Card>
              </>
            )}
            {/* Advanced Options */}
            {/* <Card className="p-6">
              <h3 className="text-lg font-semibold text-[#003A8F] mb-4">Advanced Options</h3>
              
              {data.systemType === 'Infiltration' && (
                <div className="flex items-center justify-between p-4 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                  <div className="flex-1">
                    <Label className="text-[#003A8F]">Include Half-Height Peripheral Wrap</Label>
                    <p className="text-xs text-[#4A5568] mt-1">
                      Increases infiltrative surface area for infiltration systems
                    </p>
                  </div>
                  <Switch
                    checked={data.includeHalfHeightPeripheral}
                    onCheckedChange={(checked) => updateData({ includeHalfHeightPeripheral: checked })}
                  />
                </div>
              )}

              {data.systemType === 'Detention' && (
                <div className="flex items-center justify-between p-4 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                  <div className="flex-1">
                    <Label className="text-[#003A8F]">Detention Tank Discharge Allowance (L/s)</Label>
                    <p className="text-xs text-[#4A5568] mt-1">
                      Default discharge rate for detention systems
                    </p>
                  </div>
                  <Input
                    type="number"
                    value={data.dischargeAllowance || 0}
                    onChange={(e) => updateData({ dischargeAllowance: parseFloat(e.target.value) || 0 })}
                    className="w-24 ml-4"
                  />
                </div>
              )}

              {data.includeHalfHeightPeripheral && data.systemType === 'Infiltration' && (
                <div className="mt-4 p-3 bg-[#E6F2FF] rounded border border-[#4DA6FF]">
                  <div className="text-sm text-[#003A8F] mb-1">Infiltrative Area Calculation</div>
                  <div className="text-xs text-[#4A5568]">
                    Base area + peripheral wrap: {length.toFixed(2)}m × {width.toFixed(2)}m + 
                    2 × ({length.toFixed(2)}m + {width.toFixed(2)}m) × {(depth / 2).toFixed(2)}m
                  </div>
                </div>
              )}
            </Card> */}

            {/* Engineering Notes */}
            {/* <Card className="p-6 bg-[#E6F2FF] border-[#4DA6FF]">
              <h4 className="font-semibold text-[#003A8F] mb-2 flex items-center gap-2">
                <span className="w-2 h-2 bg-[#4DA6FF] rounded-full"></span>
                Product Selection Guide
              </h4>
              <ul className="space-y-2 text-sm text-[#4A5568]">
                <li>• <strong>AtlanCube:</strong> Optimal for most applications, 95% void ratio</li>
                <li>• <strong>MegaVault:</strong> Larger footprint, suitable for high-volume requirements</li>
                <li>• Stack configuration affects both storage volume and excavation requirements</li>
                <li>• Half-height peripheral wrap recommended for infiltration systems only</li>
                <li>• Ensure adequate cover depth and trafficability for intended loads</li>
              </ul>
            </Card> */}

            <div className="flex items-center justify-between pb-4">
              <Button
                // onClick={handleBack}
                variant="outline"
                className="border-[#E0E4E8] h-9 px-5 hover:bg-[#F5F7FA]"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>

              <Button
                onClick={handleSubmit}
                // disabled={!isComplete}
                className="bg-[#0B5CFF] hover:bg-[#0047FF] text-white h-9 px-6 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                3D design
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </ScrollArea>
      </div>

      {/* Right Panel */}

      <aside className="w-80 bg-white border-l border-[#E0E4E8] p-6 overflow-y-auto hidden xl:block">
        <div className="space-y-4">
          {/* Configuration Summary */}
          <div className="border border-[#E0E4E8] rounded">
            <div
              className="flex items-center justify-between px-3 py-2 cursor-pointer bg-[#F5F7FA]"
              onClick={() => setOpenConfig(!openConfig)}
            >
              <h3 className="font-semibold text-[#003A8F] text-sm">
                Configuration Summary
              </h3>
              {openConfig ? (
                <ChevronUp className="w-4 h-4 text-[#003A8F]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#003A8F]" />
              )}
            </div>

            {openConfig && (
              <div className="p-3 space-y-3">
                <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                  <div className="text-xs text-[#4A5568] mb-1">Module Type</div>
                  <div className="text-sm font-medium text-[#003A8F]">
                    {data.moduleType}
                  </div>
                </div>

                <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                  <div className="text-xs text-[#4A5568] mb-1">
                    Dimensions (L×W×D)
                  </div>
                  <div className="text-sm font-medium text-[#003A8F]">
                    {length.toFixed(2)}m × {width.toFixed(2)}m ×{" "}
                    {depth.toFixed(2)}m
                  </div>
                </div>

                <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                  <div className="text-xs text-[#4A5568] mb-1">
                    Bluemetal Base
                  </div>
                  <div className="text-sm font-medium text-[#003A8F]">
                    {data.bluemetalBaseHeight || 0}m (
                    {data.bluemetalBasePercentage || 0}%)
                  </div>
                </div>

                <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                  <div className="text-xs text-[#4A5568] mb-1">Net Storage</div>
                  <div className="text-sm font-medium text-[#003A8F]">
                    {(netVolume * 1000).toFixed(0)} L
                  </div>
                  <div className="text-xs text-[#4A5568] mt-1">
                    {netVolume.toFixed(2)} m³
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Installation Requirements */}
          <div className="border border-[#E0E4E8] rounded">
            <div
              className="flex items-center justify-between px-3 py-2 cursor-pointer bg-[#F5F7FA]"
              onClick={() => setOpenInstall(!openInstall)}
            >
              <h3 className="font-semibold text-[#003A8F] text-sm">
                Installation Requirements
              </h3>
              {openInstall ? (
                <ChevronUp className="w-4 h-4 text-[#003A8F]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#003A8F]" />
              )}
            </div>

            {openInstall && (
              <div className="p-3 space-y-2 text-xs text-[#4A5568]">
                <div className="p-2 bg-[#F5F7FA] rounded">
                  <div className="font-medium text-[#1A202C]">
                    Minimum Cover
                  </div>
                  <div>300mm (pedestrian)</div>
                  <div>600mm (vehicular)</div>
                </div>

                <div className="p-2 bg-[#F5F7FA] rounded">
                  <div className="font-medium text-[#1A202C]">
                    Bedding Layer
                  </div>
                  <div>150mm clean aggregate</div>
                </div>

                <div className="p-2 bg-[#F5F7FA] rounded">
                  <div className="font-medium text-[#1A202C]">Backfill</div>
                  <div>200mm clean aggregate surround</div>
                </div>
              </div>
            )}
          </div>

          {/* Technical Specifications */}
          <div className="border border-[#E0E4E8] rounded">
            <div
              className="flex items-center justify-between px-3 py-2 cursor-pointer bg-[#F5F7FA]"
              onClick={() => setOpenTech(!openTech)}
            >
              <h3 className="font-semibold text-[#003A8F] text-sm">
                Technical Specifications
              </h3>
              {openTech ? (
                <ChevronUp className="w-4 h-4 text-[#003A8F]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#003A8F]" />
              )}
            </div>

            {openTech && (
              <div className="p-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#4A5568]">Material</span>
                  <span className="font-medium text-[#003A8F]">HDPE</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-[#4A5568]">Load Rating</span>
                  <span className="font-medium text-[#003A8F]">HS20</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-[#4A5568]">Void Ratio</span>
                  <span className="font-medium text-[#003A8F]">
                    {currentModule.voidRatio}%
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-[#4A5568]">Service Life</span>
                  <span className="font-medium text-[#003A8F]">100+ years</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
