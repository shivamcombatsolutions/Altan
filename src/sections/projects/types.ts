export interface Project {
  id: string;
  name: string;
  calculatorType: string;
  location: string;
  createdAt: string;
  lastModified: string;
  status: 'draft' | 'complete';
  knownVolume: boolean;
  moduleType: 'string';
  rainfallLocation: 'string';
}
