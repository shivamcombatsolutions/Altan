import { KeyboardEvent, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Minus, Plus } from 'lucide-react';
import {
  GoogleMap,
  Marker,
  useJsApiLoader,
  Autocomplete,
} from '@react-google-maps/api';

type SearchResult = {
  place_id: string;
  display_name: string;
  lat: string;
  lon: string;
};

export type SelectedLocation = {
  address: string;
  lat: number;
  lon: number;
};

type LocationPickerDialogProps = {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
  onSelect: (location: SelectedLocation) => void;
};

const DEFAULT_CENTER = {
  lat: -31.9523,
  lon: 115.8613,
};

const PIN_CURSOR = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='36' viewBox='0 0 24 36'%3E%3Cpath d='M12 0C5.4 0 0 5.4 0 12c0 9 12 24 12 24s12-15 12-24C24 5.4 18.6 0 12 0z' fill='%23E53935'/%3E%3Ccircle cx='12' cy='12' r='5' fill='white'/%3E%3C/svg%3E") 12 35, crosshair`;

function createSelectionFromCoords(lat: number, lon: number, label: string): SearchResult {
  return {
    place_id: `map-${Date.now()}`,
    display_name: label,
    lat: String(lat),
    lon: String(lon),
  };
}

export default function LocationPickerDialog({
  open,
  initialQuery = '',
  onClose,
  onSelect,
}: LocationPickerDialogProps) {
  const googleMapRef = useRef<google.maps.Map | null>(null);
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selectedResult, setSelectedResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [mapLoading, setMapLoading] = useState(false);
  const [error, setError] = useState('');
  const [zoom, setZoom] = useState(15);
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [marker, setMarker] = useState<{ lat: number; lon: number } | null>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const placesServiceRef = useRef<google.maps.places.PlacesService | null>(null);

  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
    libraries: ['places'],
  });

  useEffect(() => {
    if (!open) return;
    setQuery(initialQuery);
  }, [initialQuery, open]);

  const getPlacesService = () => {
    const existing = placesServiceRef.current;
    if (existing) return existing;

    const service = new window.google.maps.places.PlacesService(document.createElement('div'));
    placesServiceRef.current = service;
    return service;
  };

  const handleSearch = async () => {
    if (!query.trim()) {
      setError('Enter an address or suburb to search.');
      setResults([]);
      return;
    }

    if (!isLoaded || !window.google?.maps?.places) {
      setError('Google Maps is still loading. Please try again.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const autocompleteService = new window.google.maps.places.AutocompleteService();
      const predictions = await new Promise<google.maps.places.AutocompletePrediction[]>((resolve, reject) => {
        autocompleteService.getPlacePredictions({ input: query }, (items, status) => {
          if (status === window.google.maps.places.PlacesServiceStatus.ZERO_RESULTS) {
            resolve([]);
            return;
          }

          if (status !== window.google.maps.places.PlacesServiceStatus.OK || !items) {
            reject(new Error(`Location search failed (${status}).`));
            return;
          }

          resolve(items.slice(0, 8));
        });
      });

      if (!predictions.length) {
        setSelectedResult(null);
        setMarker(null);
        setResults([]);
        setError('No locations found. Try a suburb, street, or postcode.');
        return;
      }

      const placesService = getPlacesService();
      const details = await Promise.all(
        predictions.map(
          (prediction) =>
            new Promise<SearchResult | null>((resolve) => {
              placesService.getDetails(
                {
                  placeId: prediction.place_id,
                  fields: ['geometry', 'formatted_address', 'name'],
                },
                (place, status) => {
                  if (status !== window.google.maps.places.PlacesServiceStatus.OK || !place) {
                    resolve(null);
                    return;
                  }

                  const location = place.geometry?.location;
                  if (!location) {
                    resolve(null);
                    return;
                  }

                  resolve({
                    place_id: prediction.place_id,
                    display_name:
                      place.formatted_address || place.name || prediction.description || query,
                    lat: String(location.lat()),
                    lon: String(location.lng()),
                  });
                }
              );
            })
        )
      );

      const nextResults = details.filter(Boolean) as SearchResult[];

      setResults(nextResults);

      if (nextResults.length) {
        const firstResult = nextResults[0];
        const lat = Number(firstResult.lat);
        const lon = Number(firstResult.lon);

        setSelectedResult(firstResult);
        setCenter({ lat, lon });
        setMarker({ lat, lon });
      } else {
        setSelectedResult(null);
        setMarker(null);
        setError('No locations found. Try a suburb, street, or postcode.');
      }
    } catch (searchError: any) {
      setError(searchError?.message || 'Unable to search for locations right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleSearch();
    }
  };

  const handleUseLocation = () => {
    if (!selectedResult) return;
    onSelect({
      address: selectedResult.display_name,
      lat: Number(selectedResult.lat),
      lon: Number(selectedResult.lon),
    });
    onClose();
  };

  const handleResultSelect = (result: SearchResult) => {
    const lat = Number(result.lat);
    const lon = Number(result.lon);

    setSelectedResult(result);
    setCenter({ lat, lon });
    setMarker({ lat, lon });
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg">
      <DialogTitle>Select Project Location</DialogTitle>

      <DialogContent dividers>
        <Stack spacing={3}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'flex-end' }}>
            {isLoaded ? (
              <Grid sx={{ width: '100%' }} container spacing={1} alignItems="center">
                <Grid size={{ xs: 12, md: 10 }}>
                  <Autocomplete
                    options={{
                      fields: ['place_id', 'formatted_address', 'name', 'geometry'],
                    }}
                    onLoad={(autocomplete) => {
                      autocompleteRef.current = autocomplete;
                    }}
                    onPlaceChanged={() => {
                      const place = autocompleteRef.current?.getPlace();
                      const location = place?.geometry?.location;
                      if (!location || !place?.place_id) return;

                      const lat = location.lat();
                      const lng = location.lng();
                      const displayName = place.formatted_address || place.name || query;

                      const nextSelection: SearchResult = {
                        place_id: place.place_id,
                        display_name: displayName,
                        lat: String(lat),
                        lon: String(lng),
                      };

                      setQuery(displayName);
                      setSelectedResult(nextSelection);
                      setCenter({ lat, lon: lng });
                      setMarker({ lat, lon: lng });
                      setResults((prev) => {
                        const withoutDuplicate = prev.filter((item) => item.place_id !== nextSelection.place_id);
                        return [nextSelection, ...withoutDuplicate].slice(0, 8);
                      });
                    }}
                  >
                    <TextField
                      fullWidth
                      label="Search location"
                      placeholder="Search address, suburb, or postcode"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      onKeyDown={handleKeyDown}
                      sx={{ flex: 1 }}
                    />
                  </Autocomplete>
                </Grid>
                <Grid size={{ xs: 12, md: 2 }}>
                  <Button
                    fullWidth
                    variant="contained"
                    color="primary"
                    onClick={handleSearch}
                    disabled={loading}
                    sx={{ minWidth: { sm: '100%' }, height: '56px', textAlign: {sm: 'right'}}}
                  >
                    {loading ? 'Searching...' : 'Search'}
                  </Button>
                </Grid>

              </Grid>
            ) : (
              <Grid sx={{ width: '100%' }} container spacing={1} alignItems="center">

                <Grid size={{ xs: 12, md: 10 }}>

                  <TextField
                    fullWidth
                    label="Search location"
                    placeholder="Search address, suburb, or postcode"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={handleKeyDown}
                    sx={{ flex: 1 }}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 2 }}>

                  <Button
                    fullWidth
                    variant="contained"
                    color="primary"
                    onClick={handleSearch}
                    disabled={loading}
                    sx={{ maxWidth: { sm: '100%' }, height: '56px' }}
                  >
                    {loading ? 'Searching...' : 'Search'}
                  </Button>
                </Grid>
              </Grid>

            )}
          </Stack>

          {error && <Alert severity="warning">{error}</Alert>}

          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5}>
            <Box
              sx={{
                width: { xs: '100%', md: 360 },
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
                overflow: 'hidden',
                bgcolor: 'background.paper',
              }}
            >
              <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                <Typography variant="subtitle2" color="text.secondary">
                  Search Results
                </Typography>
              </Box>

              <List disablePadding sx={{ maxHeight: 360, overflowY: 'auto' }}>
                {results.map((result) => (
                  <ListItemButton
                    key={result.place_id}
                    selected={selectedResult?.place_id === result.place_id}
                    onClick={() => handleResultSelect(result)}
                    sx={{ alignItems: 'flex-start', py: 1.5 }}
                  >
                    <ListItemText
                      primary={result.display_name}
                      secondary={`${Number(result.lat).toFixed(5)}, ${Number(result.lon).toFixed(5)}`}
                    />
                  </ListItemButton>
                ))}

                {!results.length && !loading && (
                  <Box sx={{ p: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      Search for a location or click directly on the map to drop a pin and use that address.
                    </Typography>
                  </Box>
                )}
              </List>
            </Box>

            <Box sx={{ flexGrow: 1 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  Click on the map to drop a pin
                </Typography>

                <Stack direction="row" spacing={1}>
                  <IconButton
                    size="small"
                    onClick={() => setZoom((prev) => Math.max(prev - 1, 3))}
                    disabled={zoom <= 3}
                  >
                    <Minus size={18} />
                  </IconButton>
                  <Typography variant="body2" sx={{ minWidth: 52, textAlign: 'center', alignSelf: 'center' }}>
                    Zoom {zoom}
                  </Typography>
                  <IconButton
                    size="small"
                    onClick={() => setZoom((prev) => Math.min(prev + 1, 19))}
                    disabled={zoom >= 19}
                  >
                    <Plus size={18} />
                  </IconButton>
                </Stack>
              </Stack>

              <Box sx={{ position: 'relative' }}>
                {!isLoaded && (
                  <Stack
                    alignItems="center"
                    justifyContent="center"
                    sx={{
                      height: 360,
                      borderRadius: 2,
                      border: '1px solid',
                      borderColor: 'divider',
                    }}
                  >
                    <CircularProgress size={28} />
                  </Stack>
                )}

                {isLoaded && (
                  <GoogleMap
                    mapContainerStyle={{
                      width: '100%',
                      height: '360px',
                      borderRadius: '12px',
                    }}
                    center={{
                      lat: center.lat,
                      lng: center.lon,
                    }}
                    zoom={zoom}
                    onLoad={(map) => {
                      googleMapRef.current = map;
                      placesServiceRef.current = new window.google.maps.places.PlacesService(map);
                    }}
                    onZoomChanged={() => {
                      const nextZoom = googleMapRef.current?.getZoom();
                      if (typeof nextZoom === 'number') setZoom(nextZoom);
                    }}
                    onClick={(e) => {
                      if (!e.latLng) return;

                      const lat = e.latLng.lat();
                      const lng = e.latLng.lng();
                      setMarker({ lat, lon: lng });
                      setCenter({ lat, lon: lng });
                      setMapLoading(true);
                      setError('');

                      const geocoder = new window.google.maps.Geocoder();
                      geocoder.geocode({ location: { lat, lng } }, (geocodeResults, status) => {
                        const label =
                          status === 'OK' && geocodeResults?.[0]?.formatted_address
                            ? geocodeResults[0].formatted_address
                            : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

                        const nextSelection = createSelectionFromCoords(lat, lng, label);
                        setSelectedResult(nextSelection);
                        setResults((prev) => {
                          const withoutDuplicate = prev.filter((item) => item.place_id !== nextSelection.place_id);
                          return [nextSelection, ...withoutDuplicate].slice(0, 8);
                        });
                        setMapLoading(false);
                      });
                    }}
                    options={{
                      fullscreenControl: false,
                      streetViewControl: false,
                      mapTypeControl: false,
                      clickableIcons: false,
                      mapTypeId: 'satellite',
                      draggableCursor: PIN_CURSOR,
                    }}
                  >
                    {marker && (
                      <Marker
                        position={{
                          lat: marker.lat,
                          lng: marker.lon,
                        }}
                      />
                    )}
                  </GoogleMap>
                )}

                {mapLoading && (
                  <Stack
                    alignItems="center"
                    justifyContent="center"
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: 2,
                      bgcolor: 'rgba(255,255,255,0.45)',
                      pointerEvents: 'none',
                    }}
                  >
                    <CircularProgress size={28} />
                  </Stack>
                )}
              </Box>

              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                {selectedResult
                  ? selectedResult.display_name
                  : 'Search or click anywhere on the map to choose the project location.'}
              </Typography>
            </Box>
          </Stack>
        </Stack>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button onClick={handleUseLocation} variant="contained" color="primary" disabled={!selectedResult}>
          Use Selected Location
        </Button>
      </DialogActions>
    </Dialog>
  );
}
