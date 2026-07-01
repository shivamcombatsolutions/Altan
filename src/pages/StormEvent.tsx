import React from "react";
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

export function StormEvent() {
  const { data, updateData } = useAppData();

  const aepOptions = ["63%", "50%", "20%", "10%", "5%", "2%", "1%", "0.5%"];

  // Calculate ARI from AEP
  const calculateARI = (aep: string) => {
    const probability = parseFloat(aep) / 100;
    const ari = 1 / probability;
    return ari.toFixed(1);
  };

  return (
    <div className="flex h-full">
      {/* Center Panel */}
      <div className="flex-1 bg-[#F5F7FA] p-6 overflow-y-auto">
        <ScrollArea className="h-full">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Storm Event Parameters */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-[#003A8F] mb-4">
                Storm Event Selection
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Annual Exceedance Probability (AEP) *</Label>
                  <Select
                    value={data.annualExceedanceProbability}
                    onValueChange={(value) =>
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
                    onValueChange={(value) =>
                      updateData({ maxStormDuration: parseInt(value) || 60 })
                    }
                  >
                    <SelectTrigger className="bg-white border-[#E0E4E8]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[
                        1, 2, 3, 4, 5, 10, 15, 20, 25, 30, 45, 60, 90, 120, 180,
                        270, 360, 540, 720, 1080, 1440, 1800, 2160, 2880, 4320,
                        5760, 7200, 8640, 10080,
                      ].map((min) => (
                        <SelectItem key={min} value={`${min}`}>
                          {min} minutes
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-[#4A5568]">
                    Suggested durations: 1-10080 minutes
                  </p>
                </div>
              </div>

              {/* Visual ARI Indicator */}
              {/* <div className="mt-6 p-4 bg-[#E6F2FF] rounded border border-[#4DA6FF]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-[#003A8F]">Selected Design Event</span>
                  <span className="text-lg font-semibold text-[#003A8F]">
                    {calculateARI(data.annualExceedanceProbability)} Year ARI
                  </span>
                </div>
                <div className="text-xs text-[#4A5568]">
                  {data.annualExceedanceProbability} probability of exceedance per year
                </div>
              </div> */}
            </Card>

            {/* Climate Change Allowance */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-[#003A8F] mb-4">
                Climate Change Allowance
              </h3>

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
                    onValueChange={([value]) =>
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

            {/* IFD Calculation Preview */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-[#003A8F] mb-4">
                Rainfall Intensity Formula
              </h3>

              <div className="bg-[#F5F7FA] p-4 rounded border border-[#E0E4E8] font-mono text-sm">
                <div className="mb-2 text-[#4A5568]">I = K / (t + C)^n</div>
                <div className="space-y-1 text-xs text-[#4A5568]">
                  <div>Where:</div>
                  <div>• I = Rainfall intensity (mm/hr)</div>
                  <div>• K = Regional constant (modified by allowance)</div>
                  <div>• t = Duration (minutes)</div>
                  <div>• C, n = IFD parameters for {data.rainfallLocation}</div>
                </div>
              </div>

              {data.rainfallIntensityAllowance > 0 && (
                <div className="mt-4 p-3 bg-[#FFF7E6] rounded border border-[#F59E0B]">
                  <div className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 bg-[#F59E0B] rounded-full mt-1.5"></div>
                    <div className="text-sm text-[#4A5568]">
                      Climate allowance of {data.rainfallIntensityAllowance}%
                      applied to base intensity calculations
                    </div>
                  </div>
                </div>
              )}
            </Card>

            {/* Engineering Notes */}
            <Card className="p-6 bg-[#E6F2FF] border-[#4DA6FF]">
              <h4 className="font-semibold text-[#003A8F] mb-2 flex items-center gap-2">
                <span className="w-2 h-2 bg-[#4DA6FF] rounded-full"></span>
                Engineering Guidance
              </h4>
              <ul className="space-y-2 text-sm text-[#4A5568]">
                <li>
                  • AEP selection should align with local authority requirements
                </li>
                <li>
                  • Typical commercial developments use 10% AEP (10 year ARI)
                </li>
                <li>
                  • Critical infrastructure may require 1% AEP (100 year ARI)
                </li>
                <li>
                  • Storm duration affects peak flow - longer durations reduce
                  intensity
                </li>
                <li>
                  • Climate change allowances are mandatory in many
                  jurisdictions
                </li>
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
              Current Configuration
            </h3>
            <div className="space-y-3">
              <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                <div className="text-xs text-[#4A5568] mb-1">Design Event</div>
                <div className="text-sm font-medium text-[#003A8F]">
                  {data.annualExceedanceProbability} AEP
                </div>
                <div className="text-xs text-[#4A5568] mt-1">
                  ({calculateARI(data.annualExceedanceProbability)} year ARI)
                </div>
              </div>

              <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                <div className="text-xs text-[#4A5568] mb-1">Duration</div>
                <div className="text-sm font-medium text-[#003A8F]">
                  {data.maxStormDuration} minutes
                </div>
              </div>

              <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                <div className="text-xs text-[#4A5568] mb-1">
                  Climate Allowance
                </div>
                <div className="text-sm font-medium text-[#003A8F]">
                  +{data.rainfallIntensityAllowance}%
                </div>
              </div>

              <div className="p-3 bg-[#F5F7FA] rounded border border-[#E0E4E8]">
                <div className="text-xs text-[#4A5568] mb-1">IFD Dataset</div>
                <div className="text-sm font-medium text-[#003A8F]">
                  {data.ifdDataset}
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-[#E0E4E8] pt-6">
            <h3 className="font-semibold text-[#003A8F] mb-3">
              AEP Reference Table
            </h3>
            <div className="overflow-hidden rounded border border-[#E0E4E8]">
              <table className="w-full text-xs">
                <thead className="bg-[#F5F7FA]">
                  <tr>
                    <th className="px-2 py-2 text-left font-medium text-[#4A5568]">
                      AEP
                    </th>
                    <th className="px-2 py-2 text-right font-medium text-[#4A5568]">
                      ARI (years)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E0E4E8]">
                  {aepOptions.map((aep) => (
                    <tr
                      key={aep}
                      className={
                        aep === data.annualExceedanceProbability
                          ? "bg-[#E6F2FF]"
                          : ""
                      }
                    >
                      <td className="px-2 py-2 text-[#1A202C]">{aep}</td>
                      <td className="px-2 py-2 text-right font-medium text-[#003A8F]">
                        {calculateARI(aep)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="border-t border-[#E0E4E8] pt-6">
            <h3 className="font-semibold text-[#003A8F] mb-3">
              Common Applications
            </h3>
            <div className="space-y-3 text-sm text-[#4A5568]">
              <div className="p-2 bg-[#F5F7FA] rounded">
                <div className="font-medium text-[#003A8F]">Residential</div>
                <div className="text-xs">10-20% AEP typical</div>
              </div>
              <div className="p-2 bg-[#F5F7FA] rounded">
                <div className="font-medium text-[#003A8F]">Commercial</div>
                <div className="text-xs">5-10% AEP typical</div>
              </div>
              <div className="p-2 bg-[#F5F7FA] rounded">
                <div className="font-medium text-[#003A8F]">Industrial</div>
                <div className="text-xs">2-5% AEP typical</div>
              </div>
              <div className="p-2 bg-[#F5F7FA] rounded">
                <div className="font-medium text-[#003A8F]">
                  Critical Infrastructure
                </div>
                <div className="text-xs">0.5-1% AEP required</div>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
