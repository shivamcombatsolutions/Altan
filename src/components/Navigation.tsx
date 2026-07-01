import React from 'react';
import { FileText, Droplets, Database, Box, CheckCircle, LineChart, Table } from 'lucide-react';

type NavigationProps = {
  currentScreen: number;
  onNavigate: (screen: number) => void;
};

const navItems = [
  { id: 1, label: 'Storm Event Inputs', icon: FileText },
  { id: 2, label: 'Additional Storage', icon: Database },
  { id: 3, label: 'Product Config', icon: Box },
  { id: 4, label: 'Design Check', icon: CheckCircle },
  { id: 5, label: 'Hydrograph', icon: LineChart },
  { id: 6, label: 'Calculation Table', icon: Table },
];

export function Navigation({ currentScreen, onNavigate }: NavigationProps) {
  return (
    <nav className="w-64 bg-white border-r border-gray-200 flex flex-col">
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-blue-600">ATLAN CUBE</h1>
        <p className="text-xs text-gray-500 mt-1">CPQ Engineering Application</p>
      </div>
      
      <div className="flex-1 py-6">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentScreen === item.id;
          const isAccessible = item.id <= currentScreen;
          
          return (
            <button
              key={item.id}
              onClick={() => isAccessible && onNavigate(item.id)}
              disabled={!isAccessible}
              className={`w-full flex items-center gap-3 px-6 py-3 transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-600 border-r-2 border-blue-600'
                  : isAccessible
                  ? 'text-gray-700 hover:bg-gray-50'
                  : 'text-gray-400 cursor-not-allowed'
              }`}
            >
              <Icon size={20} />
              <span className="text-sm">{item.label}</span>
            </button>
          );
        })}
      </div>
      
      <div className="p-6 border-t border-gray-200">
        <p className="text-xs text-gray-500">Phase 1: Engineering Configuration</p>
      </div>
    </nav>
  );
}