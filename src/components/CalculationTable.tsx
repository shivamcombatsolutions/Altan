import React, { useState } from 'react';
import { AppData } from '../App';
import { calculateHydrographData } from '../utils/hydrographCalculations';

type CalculationTableProps = {
  data: AppData;
  onBack: () => void;
};

export function CalculationTable({ data, onBack }: CalculationTableProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const tableData = calculateHydrographData(data);
  
  const rowsPerPage = 30;
  const totalPages = Math.ceil(tableData.length / rowsPerPage);
  const startIdx = (currentPage - 1) * rowsPerPage;
  const endIdx = startIdx + rowsPerPage;
  const currentData = tableData.slice(startIdx, endIdx);

  // Find peak net volume for highlighting
  const peakNetVolume = Math.max(...tableData.map(d => d.netVolume));

  return (
    <div className="max-w-7xl mx-auto p-8">
      {/* Header Metadata */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-gray-500">© ATLAN</p>
            <p className="text-sm text-gray-700 mt-1">Rainfall Location: {data.rainfallLocation}</p>
            <p className="text-sm text-gray-700">Calculator: ATLAN Stormwater Sizing Calculator v2.0</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-700">Page {currentPage} of {totalPages}</p>
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        </div>
        
        <div className="bg-amber-50 border border-amber-200 rounded p-3 mt-4">
          <p className="text-xs text-gray-700">
            <strong>Disclaimer:</strong> Please contact your ATLAN representative regarding this tool.
          </p>
        </div>
      </div>

      {/* Calculation Table */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden mb-6">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="sticky top-0 bg-gray-50 border-b-2 border-gray-300">
              <tr>
                <th className="px-4 py-3 text-left text-sm text-gray-700 border-r border-gray-200">Minutes</th>
                <th className="px-4 py-3 text-left text-sm text-gray-700 border-r border-gray-200">Minutes Selected</th>
                <th className="px-4 py-3 text-right text-sm text-gray-700 border-r border-gray-200">Rainfall Intensity<br />(mm/min)</th>
                <th className="px-4 py-3 text-right text-sm text-gray-700 border-r border-gray-200">Inflow Volume<br />(L)</th>
                <th className="px-4 py-3 text-right text-sm text-gray-700 border-r border-gray-200">Drainage⁵<br />(L)</th>
                <th className="px-4 py-3 text-right text-sm text-gray-700 border-r border-gray-200">Orifice Discharge⁶<br />(L)</th>
                <th className="px-4 py-3 text-right text-sm text-gray-700">Net Volume<br />(L)</th>
              </tr>
            </thead>
            <tbody>
              {currentData.map((row, idx) => {
                const isPeak = row.netVolume === peakNetVolume && row.netVolume > 0;
                const isZero = row.netVolume === 0;
                
                return (
                  <tr
                    key={idx}
                    className={`border-b border-gray-100 ${
                      isPeak
                        ? 'bg-green-50'
                        : isZero
                        ? 'text-gray-400'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <td className="px-4 py-2 text-sm text-gray-900 border-r border-gray-100">{row.minutes}</td>
                    <td className="px-4 py-2 text-sm text-gray-900 border-r border-gray-100">{row.minutesSelected}</td>
                    <td className="px-4 py-2 text-sm text-right font-mono border-r border-gray-100">
                      {row.rainfallIntensity.toFixed(4)}
                    </td>
                    <td className="px-4 py-2 text-sm text-right font-mono border-r border-gray-100">
                      {row.inflowVolume.toFixed(2)}
                    </td>
                    <td className="px-4 py-2 text-sm text-right font-mono border-r border-gray-100">
                      {row.drainage.toFixed(2)}
                    </td>
                    <td className="px-4 py-2 text-sm text-right font-mono border-r border-gray-100">
                      {row.orificeDischarge.toFixed(2)}
                    </td>
                    <td className={`px-4 py-2 text-sm text-right font-mono ${
                      isPeak ? 'text-green-700' : ''
                    }`}>
                      {row.netVolume.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footnotes Panel */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 mb-6">
        <h4 className="text-sm text-gray-900 mb-3">Engineering Footnotes</h4>
        <div className="space-y-2 text-xs text-gray-600">
          <p><strong>¹</strong> Suggested runoff coefficients: Roof (0.9), Carpark (0.85), Landscaping (0.3)</p>
          <p><strong>²</strong> Tank total dimensions: L × W × D (gross volume before void ratio)</p>
          <p><strong>³</strong> Infiltrative area: Base area plus optional half-height peripheral area</p>
          <p><strong>⁴</strong> Volume provided: Sum of Atlan module net storage + additional storage volumes</p>
          <p><strong>⁵</strong> Drainage: Calculated based on soil permeability and infiltrative area over time</p>
          <p><strong>⁶</strong> Orifice outlet discharge: Governed by local shire requirements and detention tank specifications</p>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex justify-between">
        <button
          onClick={onBack}
          className="px-6 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Back to Hydrograph
        </button>
        
        <button
          className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
        >
          Export to PDF
        </button>
      </div>
    </div>
  );
}