import React from "react";
import { AppData } from "../App";

type StormEventInputsProps = {
  data: AppData;
  updateData: (data: Partial<AppData>) => void;
  onNext: () => void;
};
let dd = localStorage.getItem("atlan_selected_category");
console.log(dd);
export function StormEventInputs({
  data,
  updateData,
  onNext,
}: StormEventInputsProps) {
  const runoffCoefficients = {
    roof: 0.9,
    carpark: 0.85,
    landscaping: 0.3,
  };
  console.log(data);

  const handleReset = () => {
    updateData({
      projectName: "",
      rainfallLocation: "Perth CBD",
      annualExceedanceProbability: "10%",
      rainfallIntensityAllowance: 0,
      maxStormDuration: 60,
      catchmentAreas: {
        roof: 0,
        carpark: 0,
        landscaping: 0,
      },
      soilPermeability: 100,
      dischargeAllowance: 0,
    });
  };

  const calculateARI = (aep: string) => {
    const aepValue = parseFloat(aep);
    if (aepValue === 0) return "N/A";
    return Math.round(100 / aepValue).toString();
  };

  const calculateEquivalentArea = (area: number, coefficient: number) => {
    return (area * coefficient).toFixed(2);
  };

  const calculateTotalEquivalentArea = () => {
    return (
      data.catchmentAreas.roof * runoffCoefficients.roof +
      data.catchmentAreas.carpark * runoffCoefficients.carpark +
      data.catchmentAreas.landscaping * runoffCoefficients.landscaping
    ).toFixed(2);
  };

  const updateCatchmentArea = (
    surface: keyof typeof data.catchmentAreas,
    value: number,
  ) => {
    updateData({
      catchmentAreas: {
        ...data.catchmentAreas,
        [surface]: value,
      },
    });
  };

  return (
    <div className="max-w-6xl mx-auto p-8">
      {/* Project Metadata */}
      <section className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
        <h3 className="text-gray-900 mb-6 pb-3 border-b border-gray-200">
          Project Information
        </h3>

        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm text-gray-700 mb-2">
              Project Name
            </label>
            <input
              type="text"
              value={data.projectName}
              onChange={(e) => updateData({ projectName: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter project name"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-700 mb-2">
              Rainfall Location
            </label>
            <select
              value={data.rainfallLocation}
              onChange={(e) => updateData({ rainfallLocation: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Perth CBD">Perth CBD</option>
              <option value="Sydney">Sydney</option>
              <option value="Melbourne">Melbourne</option>
              <option value="Brisbane">Brisbane</option>
              <option value="Adelaide">Adelaide</option>
            </select>
          </div>
        </div>
      </section>

      {/* Section 1 - Storm Event Parameters */}
      <section className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
        <h3 className="text-gray-900 mb-6 pb-3 border-b border-gray-200">
          Storm Event Parameters
        </h3>

        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm text-gray-700 mb-2">
              Annual Exceedance Probability (AEP)
            </label>
            <select
              value={data.annualExceedanceProbability}
              onChange={(e) =>
                updateData({ annualExceedanceProbability: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="63%">63%</option>
              <option value="50%">50%</option>
              <option value="20%">20%</option>
              <option value="10%">10%</option>
              <option value="5%">5%</option>
              <option value="2%">2%</option>
              <option value="1%">1%</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-700 mb-2">
              ARI (Average Recurrence Interval)
            </label>
            <input
              type="text"
              value={`${calculateARI(data.annualExceedanceProbability)} years`}
              readOnly
              className="w-full px-3 py-2 border border-gray-300 rounded bg-gray-50 text-gray-600"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-700 mb-2">
              Rainfall Intensity Increase Allowance
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                value={data.rainfallIntensityAllowance}
                onChange={(e) =>
                  updateData({
                    rainfallIntensityAllowance: parseFloat(e.target.value) || 0,
                  })
                }
                className="flex-1 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                min="0"
                step="0.1"
                onWheel={(e) => e.target.blur()}
              />
              <span className="px-3 py-2 bg-gray-50 border border-gray-300 rounded text-gray-600 text-sm">
                %
              </span>
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-700 mb-2">
              Maximum Storm Duration
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                value={data.maxStormDuration}
                onChange={(e) =>
                  updateData({
                    maxStormDuration: parseFloat(e.target.value) || 0,
                  })
                }
                className="flex-1 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                min="0"
                onWheel={(e) => e.target.blur()}
              />
              <span className="px-3 py-2 bg-gray-50 border border-gray-300 rounded text-gray-600 text-sm">
                minutes
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2 - Catchment Area Definition */}
      <section className="bg-white border border-gray-200 rounded-lg overflow-hidden mb-6">
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
          <h3 className="text-gray-900">Catchment Area Definition</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-6 py-3 text-left text-sm text-gray-700">
                  Surface Type
                </th>
                <th className="px-6 py-3 text-right text-sm text-gray-700">
                  Area (m²)
                </th>
                <th className="px-6 py-3 text-right text-sm text-gray-700">
                  Runoff Coefficient¹
                </th>
                <th className="px-6 py-3 text-right text-sm text-gray-700">
                  Equivalent Area (m²)
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-gray-200">
                <td className="px-6 py-4 text-gray-900">Roof</td>
                <td className="px-6 py-4 text-right">
                  <input
                    type="number"
                    value={data.catchmentAreas.roof || ""}
                    onChange={(e) =>
                      updateCatchmentArea(
                        "roof",
                        parseFloat(e.target.value) || 0,
                      )
                    }
                    className="w-32 px-3 py-2 border border-gray-300 rounded text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                    min="0"
                    step="0.01"
                    onWheel={(e) => e.target.blur()}
                  />
                </td>
                <td className="px-6 py-4 text-right">
                  <span className="inline-block px-3 py-2 bg-gray-50 border border-gray-200 rounded text-gray-600">
                    {runoffCoefficients.roof}
                  </span>
                </td>
                <td className="px-6 py-4 text-right text-gray-900">
                  {calculateEquivalentArea(
                    data.catchmentAreas.roof,
                    runoffCoefficients.roof,
                  )}
                </td>
              </tr>

              <tr className="border-b border-gray-200">
                <td className="px-6 py-4 text-gray-900">Carpark</td>
                <td className="px-6 py-4 text-right">
                  <input
                    type="number"
                    value={data.catchmentAreas.carpark || ""}
                    onChange={(e) =>
                      updateCatchmentArea(
                        "carpark",
                        parseFloat(e.target.value) || 0,
                      )
                    }
                    className="w-32 px-3 py-2 border border-gray-300 rounded text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                    min="0"
                    step="0.01"
                    onWheel={(e) => e.target.blur()}
                  />
                </td>
                <td className="px-6 py-4 text-right">
                  <span className="inline-block px-3 py-2 bg-gray-50 border border-gray-200 rounded text-gray-600">
                    {runoffCoefficients.carpark}
                  </span>
                </td>
                <td className="px-6 py-4 text-right text-gray-900">
                  {calculateEquivalentArea(
                    data.catchmentAreas.carpark,
                    runoffCoefficients.carpark,
                  )}
                </td>
              </tr>

              <tr className="border-b border-gray-200">
                <td className="px-6 py-4 text-gray-900">Landscaping</td>
                <td className="px-6 py-4 text-right">
                  <input
                    type="number"
                    value={data.catchmentAreas.landscaping || ""}
                    onChange={(e) =>
                      updateCatchmentArea(
                        "landscaping",
                        parseFloat(e.target.value) || 0,
                      )
                    }
                    onWheel={(e) => e.target.blur()}
                    className="w-32 px-3 py-2 border border-gray-300 rounded text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                    min="0"
                    step="0.01"
                  />
                </td>
                <td className="px-6 py-4 text-right">
                  <span className="inline-block px-3 py-2 bg-gray-50 border border-gray-200 rounded text-gray-600">
                    {runoffCoefficients.landscaping}
                  </span>
                </td>
                <td className="px-6 py-4 text-right text-gray-900">
                  {calculateEquivalentArea(
                    data.catchmentAreas.landscaping,
                    runoffCoefficients.landscaping,
                  )}
                </td>
              </tr>

              <tr className="bg-blue-50">
                <td className="px-6 py-4 text-gray-900">
                  Total Equivalent Area
                </td>
                <td className="px-6 py-4"></td>
                <td className="px-6 py-4"></td>
                <td className="px-6 py-4 text-right text-blue-600">
                  {calculateTotalEquivalentArea()}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {data.calculationType === "infiltration" && (
        <section className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
          <h3 className="text-gray-900 mb-6 pb-3 border-b border-gray-200">
            Soil & Discharge
          </h3>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm text-gray-700 mb-2">
                Soil Permeability (Reference)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={data.soilPermeability}
                  onChange={(e) =>
                    updateData({
                      soilPermeability: parseFloat(e.target.value) || 0,
                    })
                  }
                  onWheel={(e) => e.target.blur()}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="0"
                />
                <span className="px-3 py-2 bg-gray-50 border border-gray-300 rounded text-gray-600 text-sm">
                  m/day
                </span>
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-700 mb-2">
                Detention Tank Discharge Allowance⁶
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={data.dischargeAllowance}
                  onChange={(e) =>
                    updateData({
                      dischargeAllowance: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="flex-1 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="0"
                  onWheel={(e) => e.target.blur()}
                  step="0.1"
                />
                <span className="px-3 py-2 bg-gray-50 border border-gray-300 rounded text-gray-600 text-sm">
                  L/s
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Footer Actions */}
      <div className="flex justify-between">
        <button
          onClick={handleReset}
          className="px-6 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Reset Inputs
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
