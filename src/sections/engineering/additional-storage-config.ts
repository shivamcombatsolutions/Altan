export const SOAKWELL_SIZES = [
  '600x600',
  '600x900',
  '900x600',
  '900x900',
  '900x1200',
  '1200x600',
  '1200x900',
  '1200x1200',
  '1200x1500',
  '1500x600',
  '1500x900',
  '1500x1200',
  '1500x1500',
  '1800x600',
  '1800x900',
  '1800x1200',
  '1800x1500',
  '1800x1800',
] as const;

export const PIPE_DIAMETERS = [
  '1500mm',
  '1200mm',
  '1050mm',
  '900mm',
  '750mm',
  '600mm',
  '525mm',
  '450mm',
  '375mm',
  '300mm',
  '225mm',
  '150mm',
  '90mm',
] as const;

export const DEFAULT_SOAKWELL = {
  id: 'soakwell-1',
  size: '',
  quantity: 0,
};

export const DEFAULT_PIPE = {
  id: 'pipe-1',
  diameter: '',
  quantity: 0,
};

export function getSoakwellVolume(size: string) {
  const match = size.match(/(\d+)x(\d+)/);

  if (!match) return 0;

  const diameterMm = Number(match[1]);
  const heightMm = Number(match[2]);
  const radiusM = diameterMm / 2000;
  const heightM = heightMm / 1000;

  return Math.PI * radiusM * radiusM * heightM;
}

export function getPipeVolume(diameter: string) {
  const match = diameter.match(/(\d+)mm/);

  if (!match) return 0;

  const radiusM = Number(match[1]) / 2000;

  return Math.PI * radiusM * radiusM;
}
