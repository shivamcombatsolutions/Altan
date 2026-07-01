import React from 'react';

interface Tank3DProps {
  rows: number;
  columns: number;
  stacks: number;
  length: number;
  width: number;
  height: number;
  backfillDepth: number;
}

export function StormwaterTank3D({
  rows,
  columns,
  stacks,
  length,
  width,
  height,
  backfillDepth,
}: Tank3DProps) {
  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#E6F2FF] to-[#F5F7FA] rounded-lg overflow-hidden flex items-center justify-center">
      <div className="text-center space-y-4 p-8">
        <div className="text-6xl">🏗️</div>
        <h3 className="text-xl font-semibold text-[#003A8F]">3D Tank Visualization</h3>
        <div className="text-sm text-gray-600 space-y-1">
          <p>Configuration: {columns} × {rows} × {stacks} modules</p>
          <p>Dimensions: {length} × {width} × {height} mm</p>
          <p>Backfill Depth: {backfillDepth} mm</p>
        </div>
        <p className="text-xs text-gray-500 max-w-md">
          3D visualization temporarily disabled. Tank specifications are displayed above.
        </p>
      </div>
    </div>
  );
}
