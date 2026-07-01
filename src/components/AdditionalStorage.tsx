import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { AppData } from "../App";

type AdditionalStorageProps = {
  data: AppData;
  updateData: (data: Partial<AppData>) => void;
  onNext: () => void;
  onBack: () => void;
};

export function AdditionalStorage({
  data,
  updateData,
  onNext,
  onBack,
}: AdditionalStorageProps) {
  const [expandedSections, setExpandedSections] = useState({
    ponding: true,
    soakwells: true,
    pipes: true,
    other: true,
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections({
      ...expandedSections,
      [section]: !expandedSections[section],
    });
  };

  const updatePondingDepth = (
    surface: keyof typeof data.pondingDepths,
    value: number,
  ) => {
    updateData({
      pondingDepths: {
        ...data.pondingDepths,
        [surface]: value,
      },
    });
  };

  const calculatePondingVolume = (area: number, depth: number) => {
    return ((area * depth) / 1000).toFixed(2); // Convert mm to m and calculate m³
  };

  const getSoakwellUnitVolume = (size: string) => {
    // size example: "Ø1200x900" => diameter 1200mm, height 900mm
    const match = size.match(/Ø?(\d+)x(\d+)/);
    if (!match) return 0;
    const diameterMm = parseFloat(match[1]);
    const heightMm = parseFloat(match[2]);
    const radiusM = diameterMm / 2000;
    const heightM = heightMm / 1000;
    return Math.PI * radiusM * radiusM * heightM;
  };

  const calculateSoakwellVolume = () => {
    return data.soakwells
      .reduce((sum, soakwell) => {
        const match = soakwell.size.match(/Ø?(\d+)x(\d+)/);
        if (!match) return sum;
        const diameterMm = parseFloat(match[1]);
        const heightMm = parseFloat(match[2]);
        const radiusM = diameterMm / 2000;
        const heightM = heightMm / 1000;
        return sum + Math.PI * radiusM * radiusM * heightM * soakwell.quantity;
      }, 0)
      .toFixed(2);
  };

  const calculatePipeVolume = () => {
    return data.pipes
      .reduce((sum, pipe) => {
        const match = pipe.diameter.match(/Ø?(\d+)mm/);
        if (!match) return sum;
        const d = parseFloat(match[1]);
        const radiusM = d / 2000;
        return sum + Math.PI * radiusM * radiusM * pipe.quantity;
      }, 0)
      .toFixed(2);
  };

  const calculateTotalAdditionalStorage = () => {
    const pondingVolume =
      parseFloat(
        calculatePondingVolume(
          data.catchmentAreas.roof,
          data.pondingDepths.roof,
        ),
      ) +
      parseFloat(
        calculatePondingVolume(
          data.catchmentAreas.carpark,
          data.pondingDepths.carpark,
        ),
      ) +
      parseFloat(
        calculatePondingVolume(
          data.catchmentAreas.landscaping,
          data.pondingDepths.landscaping,
        ),
      );

    const soakwellVolume = parseFloat(calculateSoakwellVolume());
    const pipeVolume = parseFloat(calculatePipeVolume());
    const otherVolume = data.otherStorage;

    return (pondingVolume + soakwellVolume + pipeVolume + otherVolume).toFixed(
      2,
    );
  };

  const CollapsibleSection = ({
    title,
    isExpanded,
    onToggle,
    children,
  }: {
    title: string;
    isExpanded: boolean;
    onToggle: () => void;
    children: React.ReactNode;
  }) => (
    <div className="bg-white border border-gray-200 rounded-lg mb-4 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full px-6 py-4 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <h3 className="text-gray-900">{title}</h3>
        {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
      </button>
      {isExpanded && <div className="p-6">{children}</div>}
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto p-8">
      <div className="grid grid-cols-3 gap-6">
        {/* Main Content - 2 columns */}
        <div className="col-span-2">
          {/* Section 1 - Catchment Storage (Ponding) */}
          <CollapsibleSection
            title="Catchment Storage (Ponding)"
            isExpanded={expandedSections.ponding}
            onToggle={() => toggleSection("ponding")}
          >
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-sm text-gray-700">
                    Surface
                  </th>
                  <th className="px-4 py-3 text-right text-sm text-gray-700">
                    Ponding Depth (mm)
                  </th>
                  <th className="px-4 py-3 text-right text-sm text-gray-700">
                    Volume (m³)
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-gray-100">
                  <td className="px-4 py-3 text-gray-900">Roof</td>
                  <td className="px-4 py-3 text-right">
                    <input
                      type="number"
                      value={data.pondingDepths.roof || ""}
                      onChange={(e) =>
                        updatePondingDepth(
                          "roof",
                          parseFloat(e.target.value) || 0,
                        )
                      }
                      className="w-28 px-3 py-2 border border-gray-300 rounded text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="0"
                      onWheel={(e) => e.target.blur()}
                    />
                  </td>
                  <td className="px-4 py-3 text-right text-gray-900">
                    {calculatePondingVolume(
                      data.catchmentAreas.roof,
                      data.pondingDepths.roof,
                    )}
                  </td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="px-4 py-3 text-gray-900">Carpark</td>
                  <td className="px-4 py-3 text-right">
                    <input
                      type="number"
                      value={data.pondingDepths.carpark || ""}
                      onChange={(e) =>
                        updatePondingDepth(
                          "carpark",
                          parseFloat(e.target.value) || 0,
                        )
                      }
                      onWheel={(e) => e.target.blur()}
                      className="w-28 px-3 py-2 border border-gray-300 rounded text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="0"
                    />
                  </td>
                  <td className="px-4 py-3 text-right text-gray-900">
                    {calculatePondingVolume(
                      data.catchmentAreas.carpark,
                      data.pondingDepths.carpark,
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-gray-900">Landscaping</td>
                  <td className="px-4 py-3 text-right">
                    <input
                      type="number"
                      value={data.pondingDepths.landscaping || ""}
                      onChange={(e) =>
                        updatePondingDepth(
                          "landscaping",
                          parseFloat(e.target.value) || 0,
                        )
                      }
                      onWheel={(e) => e.target.blur()}
                      className="w-28 px-3 py-2 border border-gray-300 rounded text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="0"
                    />
                  </td>
                  <td className="px-4 py-3 text-right text-gray-900">
                    {calculatePondingVolume(
                      data.catchmentAreas.landscaping,
                      data.pondingDepths.landscaping,
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </CollapsibleSection>

          {/* Section 2 - Precast Soakwells */}
          <CollapsibleSection
            title="Precast Soakwells"
            isExpanded={expandedSections.soakwells}
            onToggle={() => toggleSection("soakwells")}
          >
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Soakwell Size
                </label>
                <select
                  value={data.soakwellSize}
                  onChange={(e) => updateData({ soakwellSize: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Ø600x600">Ø600x600</option>
                  <option value="Ø600x900">Ø600x900</option>
                  <option value="Ø900x600">Ø900x600</option>
                  <option value="Ø900x900">Ø900x900</option>
                  <option value="Ø900x1200">Ø900x1200</option>
                  <option value="Ø1200x600">Ø1200x600</option>
                  <option value="Ø1200x900">Ø1200x900</option>
                  <option value="Ø1200x1200">Ø1200x1200</option>
                  <option value="Ø1200x1500">Ø1200x1500</option>
                  <option value="Ø1500x600">Ø1500x600</option>
                  <option value="Ø1500x900">Ø1500x900</option>
                  <option value="Ø1500x1200">Ø1500x1200</option>
                  <option value="Ø1500x1500">Ø1500x1500</option>
                  <option value="Ø1800x600">Ø1800x600</option>
                  <option value="Ø1800x900">Ø1800x900</option>
                  <option value="Ø1800x1200">Ø1800x1200</option>
                  <option value="Ø1800x1500">Ø1800x1500</option>
                  <option value="Ø1800x1800">Ø1800x1800</option>
                </select>
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Quantity
                </label>
                <input
                  type="number"
                  value={data.soakwellQuantity || ""}
                  onChange={(e) =>
                    updateData({
                      soakwellQuantity: parseFloat(e.target.value) || 0,
                    })
                  }
                  onWheel={(e) => e.target.blur()}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="0"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Unit Volume
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={getSoakwellUnitVolume(data.soakwellSize)}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 rounded bg-gray-50 text-gray-600"
                  />
                  <span className="px-3 py-2 bg-gray-50 border border-gray-300 rounded text-gray-600 text-sm">
                    m³
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Total Volume
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={calculateSoakwellVolume()}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 rounded bg-gray-50 text-gray-600"
                  />
                  <span className="px-3 py-2 bg-gray-50 border border-gray-300 rounded text-gray-600 text-sm">
                    m³
                  </span>
                </div>
              </div>
            </div>
          </CollapsibleSection>

          {/* Section 3 - Stormwater Pipe Storage */}
          <CollapsibleSection
            title="Stormwater Pipe Storage"
            isExpanded={expandedSections.pipes}
            onToggle={() => toggleSection("pipes")}
          >
            <div className="grid grid-cols-3 gap-6">
              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Pipe Diameter
                </label>
                <select
                  value={data.pipeDiameter}
                  onChange={(e) => updateData({ pipeDiameter: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Ø1500mm">Ø1500mm</option>
                  <option value="Ø1200mm">Ø1200mm</option>
                  <option value="Ø1050mm">Ø1050mm</option>
                  <option value="Ø900mm">Ø900mm</option>
                  <option value="Ø750mm">Ø750mm</option>
                  <option value="Ø600mm">Ø600mm</option>
                  <option value="Ø525mm">Ø525mm</option>
                  <option value="Ø450mm">Ø450mm</option>
                  <option value="Ø375mm">Ø375mm</option>
                  <option value="Ø300mm">Ø300mm</option>
                  <option value="Ø225mm">Ø225mm</option>
                  <option value="Ø150mm">Ø150mm</option>
                  <option value="Ø90mm">Ø90mm</option>
                </select>
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Length
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={data.pipeLength || ""}
                    onChange={(e) =>
                      updateData({
                        pipeLength: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="flex-1 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    min="0"
                    step="0.1"
                  />
                  <span className="px-3 py-2 bg-gray-50 border border-gray-300 rounded text-gray-600 text-sm">
                    m
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Volume
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={calculatePipeVolume()}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 rounded bg-gray-50 text-gray-600"
                  />
                  <span className="px-3 py-2 bg-gray-50 border border-gray-300 rounded text-gray-600 text-sm">
                    m³
                  </span>
                </div>
              </div>
            </div>
          </CollapsibleSection>

          {/* Section 4 - Other Storage */}
          <CollapsibleSection
            title="Other Storage"
            isExpanded={expandedSections.other}
            onToggle={() => toggleSection("other")}
          >
            <div className="max-w-xs">
              <label className="block text-sm text-gray-700 mb-2">
                Manual Volume Input
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={data.otherStorage || ""}
                  onChange={(e) =>
                    updateData({
                      otherStorage: parseFloat(e.target.value) || 0,
                    })
                  }
                  onWheel={(e) => e.target.blur()}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="0"
                  step="0.001"
                  pattern="[0-9]*[.]?[0-9]{0,3}"
                />
                <span className="px-3 py-2 bg-gray-50 border border-gray-300 rounded text-gray-600 text-sm">
                  m³
                </span>
              </div>
            </div>
          </CollapsibleSection>
        </div>

        {/* Summary Sidebar */}
        <div className="col-span-1">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 sticky top-8">
            <h3 className="text-gray-900 mb-4">Summary</h3>

            <div className="space-y-4">
              <div className="pb-4 border-b border-blue-200">
                <p className="text-sm text-gray-600 mb-2">
                  Total Additional Storage
                </p>
                <p className="text-2xl text-blue-600">
                  {calculateTotalAdditionalStorage()} m³
                </p>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Ponding:</span>
                  <span className="text-gray-900">
                    {(
                      parseFloat(
                        calculatePondingVolume(
                          data.catchmentAreas.roof,
                          data.pondingDepths.roof,
                        ),
                      ) +
                      parseFloat(
                        calculatePondingVolume(
                          data.catchmentAreas.carpark,
                          data.pondingDepths.carpark,
                        ),
                      ) +
                      parseFloat(
                        calculatePondingVolume(
                          data.catchmentAreas.landscaping,
                          data.pondingDepths.landscaping,
                        ),
                      )
                    ).toFixed(2)}{" "}
                    m³
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Soakwells:</span>
                  <span className="text-gray-900">
                    {calculateSoakwellVolume()} m³
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Pipes:</span>
                  <span className="text-gray-900">
                    {calculatePipeVolume()} m³
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Other:</span>
                  <span className="text-gray-900">
                    {data.otherStorage.toFixed(2)} m³
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex justify-between mt-6">
        <button
          onClick={onBack}
          className="px-6 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Back
        </button>

        <button
          onClick={onNext}
          className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
        >
          Save & Continue
        </button>
      </div>
    </div>
  );
}
