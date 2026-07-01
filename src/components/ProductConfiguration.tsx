// import React, { useState, useEffect } from 'react';
// import { AppData } from '../App';

// type ProductConfigurationProps = {
//   data: AppData;
//   updateData: (data: Partial<AppData>) => void;
//   onNext: () => void;
//   onBack: () => void;
// };

// export function ProductConfiguration({ data, updateData, onNext, onBack }: ProductConfigurationProps) {
//   const [showVolumePopup, setShowVolumePopup] = useState(false);

//   useEffect(() => {
//     if (data.systemType === 'Infiltration' && data.moduleType === 'MegaVault') {
//       updateData({ moduleType: 'AtlanCube' });
//     }
//   }, [data.systemType]);

//   const getModuleDimensions = () => {
//     const moduleType = data.moduleType;
//     const stackConfig = data.stackConfiguration;

//     const baseDimensions = {
//       AtlanCube: {
//         length: 2.4,
//         width: { Half: 0.6, Single: 1.2, Double: 2.4, Triple: 3.6 },
//         depth: { Half: 0.6, Single: 1.2, Double: 2.4, Triple: 3.6 },
//       },
//       MegaVault: {
//         length: 3.0,
//         width: { Half: 0.75, Single: 1.5, Double: 3.0, Triple: 4.5 },
//         depth: { Half: 0.75, Single: 1.5, Double: 3.0, Triple: 4.5 },
//       },
//     };

//     const dims = baseDimensions[moduleType as keyof typeof baseDimensions] || baseDimensions.AtlanCube;
//     const width = dims.width[stackConfig as keyof typeof dims.width] || dims.width.Single;
//     const depth = dims.depth[stackConfig as keyof typeof dims.depth] || dims.depth.Single;

//     return { length: dims.length, width, depth };
//   };

//   const calculateVoidRatio = () => (data.moduleType === 'AtlanCube' ? 95 : 92);

//   const calculateGrossVolume = () => {
//     const dims = getModuleDimensions();
//     const length = data.lengthConstraint > 0 ? data.lengthConstraint : dims.length;
//     return (length * dims.width * dims.depth).toFixed(2);
//   };

//   const calculateNetVolume = () => {
//     const grossVolume = parseFloat(calculateGrossVolume());
//     return (grossVolume * (calculateVoidRatio() / 100)).toFixed(2);
//   };

//   const calculateInfiltrativeArea = () => {
//     const dims = getModuleDimensions();
//     const length = data.lengthConstraint > 0 ? data.lengthConstraint : dims.length;
//     const baseArea = length * dims.width;
//     if (data.includeHalfHeightPeripheral) {
//       const perimeterLength = 2 * (length + dims.width);
//       const halfHeightArea = perimeterLength * (dims.depth / 2);
//       return (baseArea + halfHeightArea).toFixed(2);
//     }
//     return baseArea.toFixed(2);
//   };

//   const dims = getModuleDimensions();

//   return (
//     <div className="max-w-5xl mx-auto p-8">

//       {/* Section 1 - Product Selection */}
//       <section className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
//         <h3 className="text-gray-900 mb-6 pb-3 border-b border-gray-200">Product Selection</h3>
//         <div className="grid grid-cols-3 gap-6">
//           <div>
//             <label className="block text-sm text-gray-700 mb-2">System Type</label>
//             <select
//               value={data.systemType}
//               onChange={(e) => updateData({ systemType: e.target.value })}
//               className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
//             >
//               <option value="Detention">Detention</option>
//               <option value="Infiltration">Infiltration</option>
//               <option value="Combined">Combined</option>
//             </select>
//           </div>

//           <div>
//             <label className="block text-sm text-gray-700 mb-2">Module Type</label>
//             <select
//               value={data.moduleType}
//               onChange={(e) => updateData({ moduleType: e.target.value })}
//               className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
//             >
//               <option value="AtlanCube">AtlanCube</option>
//               {data.systemType !== 'Infiltration' && (
//                 <option value="MegaVault">MegaVault</option>
//               )}
//             </select>
//           </div>

//           <div>
//             <label className="block text-sm text-gray-700 mb-2">Stack Configuration</label>
//             <select
//               value={data.stackConfiguration}
//               onChange={(e) => updateData({ stackConfiguration: e.target.value })}
//               className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
//             >
//               <option value="Half">Half</option>
//               <option value="Single">Single</option>
//               <option value="Double">Double</option>
//               <option value="Triple">Triple</option>
//             </select>
//           </div>
//         </div>
//       </section>

//       {/* Section 2 - Dimensional Constraints (enlarged) */}
//       <section className="bg-white border border-gray-200 rounded-lg p-10 mb-6">
//         <h3 className="text-xl font-semibold text-gray-900 mb-8 pb-4 border-b border-gray-200">Dimensional Constraints</h3>

//         <div className="grid grid-cols-2 gap-8">
//           <div>
//             <label className="block text-base text-gray-700 mb-3">Length Constraint (Optional)</label>
//             <div className="flex gap-2">
//               <input
//                 type="number"
//                 value={data.lengthConstraint || ''}
//                 onChange={(e) => updateData({ lengthConstraint: parseFloat(e.target.value) || 0 })}
//                 className="flex-1 px-4 py-3 text-base border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
//                 placeholder="Leave blank for default"
//                 min="0"
//                 step="0.1"
//               />
//               <span className="px-4 py-3 bg-gray-50 border border-gray-300 rounded text-gray-600 text-base">m</span>
//             </div>
//             <p className="text-sm text-gray-500 mt-2">Specify custom length or leave blank for default module length</p>
//           </div>
//         </div>

//         <div className="mt-8 pt-8 border-t border-gray-200">
//           <h4 className="text-base font-medium text-gray-700 mb-6">Module Dimensions (Read-Only)</h4>
//           <div className="grid grid-cols-3 gap-8">
//             <div>
//               <label className="block text-base text-gray-700 mb-3">Module Length</label>
//               <div className="flex gap-2">
//                 <input
//                   type="text"
//                   value={data.lengthConstraint > 0 ? data.lengthConstraint.toFixed(2) : dims.length.toFixed(2)}
//                   readOnly
//                   className="flex-1 px-4 py-3 text-base border border-gray-300 rounded bg-gray-50 text-gray-600"
//                 />
//                 <span className="px-4 py-3 bg-gray-50 border border-gray-300 rounded text-gray-600 text-base">m</span>
//               </div>
//             </div>

//             <div>
//               <label className="block text-base text-gray-700 mb-3">Module Width</label>
//               <div className="flex gap-2">
//                 <input
//                   type="text"
//                   value={dims.width.toFixed(2)}
//                   readOnly
//                   className="flex-1 px-4 py-3 text-base border border-gray-300 rounded bg-gray-50 text-gray-600"
//                 />
//                 <span className="px-4 py-3 bg-gray-50 border border-gray-300 rounded text-gray-600 text-base">m</span>
//               </div>
//             </div>

//             <div>
//               <label className="block text-base text-gray-700 mb-3">Module Depth</label>
//               <div className="flex gap-2">
//                 <input
//                   type="text"
//                   value={dims.depth.toFixed(2)}
//                   readOnly
//                   className="flex-1 px-4 py-3 text-base border border-gray-300 rounded bg-gray-50 text-gray-600"
//                 />
//                 <span className="px-4 py-3 bg-gray-50 border border-gray-300 rounded text-gray-600 text-base">m</span>
//               </div>
//             </div>
//           </div>
//         </div>
//       </section>

//       {/* Section 3 - Volume Results (popup trigger) */}
//       <section className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6 flex items-center justify-between">
//         <div>
//           <h3 className="text-gray-900 font-semibold text-lg">Volume Results</h3>
//           <p className="text-sm text-gray-500 mt-1">
//             Net Storage: <span className="text-blue-600 font-semibold">{calculateNetVolume()} m³</span>
//           </p>
//         </div>
//         <button
//           onClick={() => setShowVolumePopup(true)}
//           className="px-5 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors text-sm font-medium"
//         >
//           View Results
//         </button>
//       </section>

//       {/* Volume Results Popup */}
//       {showVolumePopup && (
//         <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
//           <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-lg mx-4">
//             <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-200">
//               <h3 className="text-xl font-semibold text-gray-900">Volume Results</h3>
//               <button
//                 onClick={() => setShowVolumePopup(false)}
//                 className="text-gray-400 hover:text-gray-600 text-2xl leading-none font-bold"
//               >
//                 ×
//               </button>
//             </div>

//             <div className="grid grid-cols-3 gap-4">
//               <div className="bg-blue-50 border border-blue-200 rounded-lg p-5 text-center">
//                 <p className="text-sm text-gray-600 mb-3">Gross Volume²</p>
//                 <p className="text-3xl font-bold text-gray-900">{calculateGrossVolume()}</p>
//                 <p className="text-sm text-gray-500 mt-2">m³</p>
//               </div>

//               <div className="bg-blue-50 border border-blue-200 rounded-lg p-5 text-center">
//                 <p className="text-sm text-gray-600 mb-3">Void Ratio</p>
//                 <p className="text-3xl font-bold text-gray-900">{calculateVoidRatio()}</p>
//                 <p className="text-sm text-gray-500 mt-2">%</p>
//               </div>

//               <div className="bg-blue-50 border border-blue-200 rounded-lg p-5 text-center">
//                 <p className="text-sm text-gray-600 mb-3">Net Storage Volume⁴</p>
//                 <p className="text-3xl font-bold text-blue-600">{calculateNetVolume()}</p>
//                 <p className="text-sm text-gray-500 mt-2">m³</p>
//               </div>
//             </div>

//             <div className="mt-6 pt-4 border-t border-gray-200 flex justify-end">
//               <button
//                 onClick={() => setShowVolumePopup(false)}
//                 className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
//               >
//                 Close
//               </button>
//             </div>
//           </div>
//         </div>
//       )}

//       {/* Infiltrative Area Section */}
//       <section className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
//         <h3 className="text-gray-900 mb-6 pb-3 border-b border-gray-200">Infiltrative Area³</h3>
//         <div className="grid grid-cols-2 gap-6">
//           <div>
//             <label className="flex items-center gap-3 cursor-pointer">
//               <input
//                 type="checkbox"
//                 checked={data.includeHalfHeightPeripheral}
//                 onChange={(e) => updateData({ includeHalfHeightPeripheral: e.target.checked })}
//                 className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
//               />
//               <span className="text-sm text-gray-700">Include half height peripheral</span>
//             </label>
//           </div>

//           <div>
//             <label className="block text-sm text-gray-700 mb-2">Calculated Infiltrative Area</label>
//             <div className="flex gap-2">
//               <input
//                 type="text"
//                 value={calculateInfiltrativeArea()}
//                 readOnly
//                 className="flex-1 px-3 py-2 border border-gray-300 rounded bg-gray-50 text-gray-600"
//               />
//               <span className="px-3 py-2 bg-gray-50 border border-gray-300 rounded text-gray-600 text-sm">m²</span>
//             </div>
//           </div>
//         </div>
//       </section>

//       {/* Footer Actions */}
//       <div className="flex justify-between">
//         <button
//           onClick={onBack}
//           className="px-6 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors"
//         >
//           Back
//         </button>
//         <button
//           onClick={onNext}
//           className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
//         >
//           Save & Continue
//         </button>
//       </div>
//     </div>
//   );
// }
