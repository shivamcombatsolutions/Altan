export interface IFDRow {
  id: string;
  Duration: number;
  "63%": number;
  "50%": number;
  "20%": number;
  "10%": number;
  "5%": number;
  "2%": number;
  "1%": number;
}

export interface IFDRegion {
  regionName: string;
  enabled: boolean;
  latitude: string;
  longitude: string;
}

const mockLookup: Array<{latMin:number; latMax:number; lonMin:number; lonMax:number; rows:IFDRow[]}> = [
  {
    latMin: -90,
    latMax: 90,
    lonMin: -180,
    lonMax: 180,
    rows: [
      {id: 'row-1', Duration: 1, '63%': 145, '50%': 130, '20%': 110, '10%': 95, '5%': 85, '2%': 72, '1%': 63},
      {id: 'row-2', Duration: 2, '63%': 110, '50%': 100, '20%': 85, '10%': 75, '5%': 68, '2%': 60, '1%': 54},
      {id: 'row-3', Duration: 3, '63%': 93, '50%': 84, '20%': 73, '10%': 64, '5%': 58, '2%': 52, '1%': 48},
      {id: 'row-4', Duration: 6, '63%': 63, '50%': 57, '20%': 50, '10%': 44, '5%': 40, '2%': 35, '1%': 32},
      {id: 'row-5', Duration: 12, '63%': 41, '50%': 37, '20%': 32, '10%': 28, '5%': 25, '2%': 22, '1%': 20},
    ]
  }
];

export async function fetchIFDDataByCoordinates(latitude: number, longitude: number): Promise<IFDRow[]> {
  // Replace with real API call if available.
  const region = mockLookup.find((r) =>
    latitude >= r.latMin && latitude <= r.latMax && longitude >= r.lonMin && longitude <= r.lonMax
  );

  await new Promise((r) => setTimeout(r, 500));
  return region ? [...region.rows.map((item) => ({...item, id: `${item.id}-${latitude}-${longitude}`}))] : [];
}

export const IFD_COLUMNS = [
  'Duration',
  '63%',
  '50%',
  '20%',
  '10%',
  '5%',
  '2%',
  '1%'
] as const;
