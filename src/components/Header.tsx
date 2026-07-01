import React from 'react';

type HeaderProps = {
  projectName: string;
  rainfallLocation: string;
  currentScreen: number;
};

const screenTitles = [
  '',
  'Storm Event & Project Inputs',
  'Additional Storage Volumes',
  'Atlan Module Configuration',
  'Design Check',
  'Hydrograph — Volume Over Time',
  'Hydrograph Calculation Table',
];

export function Header({ projectName, rainfallLocation, currentScreen }: HeaderProps) {
  return (
    <header className="bg-white border-b border-gray-200 px-8 py-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-gray-900">{screenTitles[currentScreen]}</h2>
          <div className="flex items-center gap-4 mt-1">
            <p className="text-sm text-gray-500">{projectName}</p>
            <span className="text-gray-300">|</span>
            <p className="text-sm text-gray-500">Location: {rainfallLocation}</p>
            <span className="text-gray-300">|</span>
            <p className="text-sm text-gray-500">Calculator: ATLAN Stormwater v2.0</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs bg-green-50 text-green-700 border border-green-200">
            Draft
          </span>
        </div>
      </div>
    </header>
  );
}