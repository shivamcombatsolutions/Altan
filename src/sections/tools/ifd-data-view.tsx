import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  fetchIFDDataByCoordinates,
  IFD_COLUMNS,
  IFDRegion,
  IFDRow,
} from "../../utils/ifdDataService";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Switch } from "../../components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../../components/ui/alert-dialog";
import {
  UploadCloud,
  RefreshCcw,
  Save,
  Plus,
  Trash2,
  ArrowUpDown,
} from "lucide-react";
import * as XLSX from "xlsx";

const defaultIFDRows: IFDRow[] = [
  {
    id: "0",
    Duration: 1,
    "63%": 145,
    "50%": 130,
    "20%": 110,
    "10%": 95,
    "5%": 85,
    "2%": 72,
    "1%": 63,
  },
];

const DURATION_OPTIONS_MINUTES = [
  1, 2, 3, 4, 5, 10, 15, 20, 25, 30, 45, 60, 90, 120, 180, 270, 360, 540, 720,
  1080, 1440, 1800, 2160, 2880, 4320, 5760, 7200, 8640, 10080,
] as const;

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeNumber(value: unknown): number {
  if (value === null || value === undefined || value === "") return 0;
  const n = Number(String(value).replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : 0;
}

function parseIFDFromSheet(rows: (string | number | null)[][]): IFDRow[] {
  if (rows.length === 0) return [];
  const header = rows[0].map((v) => String(v ?? "").trim());
  if (
    header.length < IFD_COLUMNS.length ||
    IFD_COLUMNS.some((col, idx) => header[idx] !== col)
  ) {
    throw new Error(
      "File headers do not match required IFD columns exactly: Duration, 63%, 50%, 20%, 10%, 5%, 2%, 1%",
    );
  }

  const mapped: IFDRow[] = [];
  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    if (
      row.every(
        (cell) =>
          cell === null || cell === undefined || String(cell).trim() === "",
      )
    )
      continue;
    mapped.push({
      id: makeId(),
      Duration: normalizeNumber(row[0]),
      "63%": normalizeNumber(row[1]),
      "50%": normalizeNumber(row[2]),
      "20%": normalizeNumber(row[3]),
      "10%": normalizeNumber(row[4]),
      "5%": normalizeNumber(row[5]),
      "2%": normalizeNumber(row[6]),
      "1%": normalizeNumber(row[7]),
    });
  }
  return mapped;
}

export function IFDDataView() {
  const navigate = useNavigate();

  const [region, setRegion] = useState<IFDRegion>({
    regionName: "Default Region",
    enabled: true,
    latitude: "0.0",
    longitude: "0.0",
  });
  const [ifdRows, setIfdRows] = useState<IFDRow[]>(defaultIFDRows);
  const [status, setStatus] = useState<string>(
    "Enter coordinates or upload a file.",
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [rowToDelete, setRowToDelete] = useState<string | null>(null);
  const [sortField, setSortField] = useState<keyof IFDRow>("Duration");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const sortedIFDRows = useMemo(() => {
    const rows = [...ifdRows];
    rows.sort((a, b) => {
      const aValue = a[sortField] as number;
      const bValue = b[sortField] as number;
      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
    return rows;
  }, [ifdRows, sortField, sortDirection]);

  const handleSort = (field: keyof IFDRow) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const handleRegionChange = (
    field: keyof IFDRegion,
    value: string | boolean,
  ) => {
    setRegion((prev) => ({ ...prev, [field]: value }));
  };

  const handleCoordinateFetch = async () => {
    const lat = Number(region.latitude);
    const lon = Number(region.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      setStatus("Latitude and longitude must be valid numbers.");
      return;
    }
    setStatus("Fetching IFD data for coordinates...");
    try {
      const values = await fetchIFDDataByCoordinates(lat, lon);
      if (values.length > 0) {
        setIfdRows(values);
        setStatus(`Loaded ${values.length} rows from coordinate lookup.`);
      } else {
        setStatus("No regional IFD data found for those coordinates.");
      }
    } catch (error) {
      console.error(error);
      setStatus("Error fetching IFD data by coordinates.");
    }
  };

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const data = await file.arrayBuffer();
    let parsed: IFDRow[] = [];
    const ext = file.name.split(".").pop()?.toLowerCase();

    try {
      if (ext === "xlsx" || ext === "xls") {
        const workbook = XLSX.read(data, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet, {
          header: 1,
          raw: false,
        }) as (string | number | null)[][];
        parsed = parseIFDFromSheet(rows);
      } else if (ext === "csv") {
        const csvText = new TextDecoder("utf-8").decode(data);
        const rows = csvText
          .split("\n")
          .map((line) => line.replace(/\r$/, ""))
          .filter(Boolean)
          .map((line) => line.split(",").map((cell) => cell.trim()));
        parsed = parseIFDFromSheet(rows);
      } else {
        throw new Error("Unsupported file type.");
      }

      if (parsed.length === 0) {
        setStatus("File parsed but no valid rows found.");
      } else {
        setIfdRows(parsed);
        setStatus(`Loaded ${parsed.length} IFD rows from file.`);
      }
    } catch (error: any) {
      console.error(error);
      setStatus(`Upload error: ${error.message ?? "Invalid IFD format"}`);
    } finally {
      event.target.value = "";
    }
  };

  const addRow = () => {
    const maxDuration = ifdRows.reduce(
      (max, row) => Math.max(max, row.Duration),
      0,
    );
    setIfdRows((prev) => [
      ...prev,
      {
        id: makeId(),
        Duration: maxDuration + 1,
        "63%": 0,
        "50%": 0,
        "20%": 0,
        "10%": 0,
        "5%": 0,
        "2%": 0,
        "1%": 0,
      },
    ]);
    setStatus("Added new IFD row.");
  };

  const deleteRow = (id: string) => {
    setRowToDelete(id);
  };

  const handleConfirmDeleteRow = () => {
    if (!rowToDelete) return;

    setIfdRows((prev) => prev.filter((r) => r.id !== rowToDelete));
    setStatus("Row removed.");
    setRowToDelete(null);
  };

  const updateRow = (id: string, field: keyof IFDRow, value: string) => {
    const normalized = normalizeNumber(value);
    setIfdRows((prev) =>
      prev.map((row) =>
        row.id === id ? { ...row, [field]: normalized } : row,
      ),
    );
  };

  const handleSave = async () => {
    setIsSaving(true);
    setStatus("Saving dataset to local storage...");
    try {
      const store = {
        region,
        rows: ifdRows,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem("ifd-region-data", JSON.stringify(store));
      setStatus("IFD dataset is saved. (Local storage snapshot)");
      setIsPreviewMode(false);
    } catch (err) {
      console.error(err);
      setStatus("Save failed.");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePreview = () => {
    setIsPreviewMode(true);
    setStatus(
      "Preview mode enabled. Confirm values and click Save in Database.",
    );
  };

  const handleBackToEdit = () => {
    setIsPreviewMode(false);
    setStatus("Edit mode active.");
  };

  const chartData = sortedIFDRows.map((row) => ({
    Duration: row.Duration,
    "63%": row["63%"],
    "50%": row["50%"],
    "20%": row["20%"],
    "10%": row["10%"],
    "5%": row["5%"],
    "2%": row["2%"],
    "1%": row["1%"],
  }));

  return (
    <div className="min-h-screen bg-[#F5F7FA] p-6">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">IFD Data Management</h1>
        <Button variant="secondary" onClick={() => navigate("/dashboard")}>
          Back to Dashboard
        </Button>
      </div>

      <Card className="p-5 mb-4">
        <h2 className="font-semibold text-lg mb-3">Regional IFD Metadata</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
          <label className="flex flex-col gap-1">
            Region Name
            <Input
              value={region.regionName}
              onChange={(e) => handleRegionChange("regionName", e.target.value)}
              placeholder="Region name"
            />
          </label>

          <label className="flex flex-col gap-1">
            Latitude
            <Input
              value={region.latitude}
              onChange={(e) => handleRegionChange("latitude", e.target.value)}
              placeholder="Latitude"
            />
          </label>

          <label className="flex flex-col gap-1">
            Longitude
            <Input
              value={region.longitude}
              onChange={(e) => handleRegionChange("longitude", e.target.value)}
              placeholder="Longitude"
            />
          </label>
        </div>
        <div className="flex items-center gap-3">
          <Switch
            checked={region.enabled}
            onCheckedChange={(checked: boolean) =>
              handleRegionChange("enabled", checked)
            }
          />
          <span>{region.enabled ? "Enabled" : "Disabled"}</span>
          <Button
            onClick={handleCoordinateFetch}
            className="bg-[#0B5CFF] hover:bg-[#0047FF] text-white"
          >
            <RefreshCcw className="w-4 h-4 mr-2" /> Fetch IFD from coordinates
          </Button>
        </div>
      </Card>

      <Card className="p-5 mb-4">
        <h2 className="font-semibold text-lg mb-3">Upload IFD Table</h2>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 cursor-pointer bg-white border border-[#E0E4E8] px-3 py-2 rounded-lg hover:bg-[#F5F7FA]">
            <UploadCloud className="w-4 h-4" />
            Select .xlsx or .csv
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleFile}
            />
          </label>
          <span className="text-sm text-[#4A5568]">
            Headers must be exactly: Duration, 63%, 50%, 20%, 10%, 5%, 2%, 1%
          </span>
        </div>
      </Card>

      <Card className="p-5 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-lg">IFD Table (m/day)</h2>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={addRow}>
              <Plus className="w-4 h-4 mr-1" /> Add Row
            </Button>
            <Button
              size="sm"
              onClick={handlePreview}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Save className="w-4 h-4 mr-1" /> Preview and Save
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                {IFD_COLUMNS.map((col) => (
                  <th
                    key={col}
                    className="px-2 py-2 border bg-[#F1F5F9] text-left cursor-pointer"
                    onClick={() => handleSort(col as keyof IFDRow)}
                  >
                    <div className="inline-flex items-center gap-1">
                      {col}
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                ))}
                <th className="px-2 py-2 border bg-[#F1F5F9]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sortedIFDRows.map((row) => (
                <tr key={row.id} className="hover:bg-[#F8FAFC]">
                  {IFD_COLUMNS.map((col) => (
                    <td key={`${row.id}-${col}`} className="px-2 py-2 border">
                      {col === "Duration" ? (
                        <select
                          value={row.Duration}
                          onChange={(e) =>
                            updateRow(row.id, "Duration", e.target.value)
                          }
                          className="w-full rounded-md border border-input bg-input px-2 py-1 text-sm"
                        >
                          {DURATION_OPTIONS_MINUTES.map((option) => (
                            <option key={option} value={option}>
                              {option} mins
                            </option>
                          ))}
                          {!DURATION_OPTIONS_MINUTES.includes(
                            row.Duration as (typeof DURATION_OPTIONS_MINUTES)[number],
                          ) && (
                            <option key="custom" value={row.Duration}>
                              {row.Duration} mins (custom)
                            </option>
                          )}
                        </select>
                      ) : (
                        <Input
                          type="number"
                          value={row[col as keyof IFDRow] as number}
                          min={0}
                          step={0.01}
                          onChange={(e) =>
                            updateRow(
                              row.id,
                              col as keyof IFDRow,
                              e.target.value,
                            )
                          }
                          className="w-full"
                          onWheel={(e) => e.target.blur()}
                        />
                      )}
                    </td>
                  ))}
                  <td className="px-2 py-2 border">
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => deleteRow(row.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {isPreviewMode && (
        <Card className="p-5 mb-4 border-2 border-blue-500">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-lg">Preview IFD Table (m/day)</h2>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={handleBackToEdit}>
                Back to Edit
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={isSaving}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <Save className="w-4 h-4 mr-1" /> Save in Database
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  {IFD_COLUMNS.map((col) => (
                    <th
                      key={`preview-${col}`}
                      className="px-2 py-2 border bg-[#F1F5F9] text-left"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedIFDRows.map((row) => (
                  <tr key={`preview-${row.id}`} className="hover:bg-[#F8FAFC]">
                    {IFD_COLUMNS.map((col) => (
                      <td
                        key={`preview-${row.id}-${col}`}
                        className="px-2 py-2 border"
                      >
                        {row[col as keyof IFDRow]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Card className="p-5 mb-4">
        <h2 className="font-semibold text-lg mb-3">IFD Curves (m/day)</h2>
        <div className="h-[340px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 10, right: 25, left: 0, bottom: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="Duration"
                label={{
                  value: "Duration (minutes)",
                  position: "insideBottom",
                  offset: -5,
                }}
              />
              <YAxis
                label={{
                  value: "Intensity (m/day)",
                  angle: -90,
                  position: "insideLeft",
                }}
              />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="63%"
                name="63%"
                stroke="#1f77b4"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="50%"
                name="50%"
                stroke="#ff7f0e"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="20%"
                name="20%"
                stroke="#2ca02c"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="10%"
                name="10%"
                stroke="#d62728"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="5%"
                name="5%"
                stroke="#9467bd"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="2%"
                name="2%"
                stroke="#8c564b"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="1%"
                name="1%"
                stroke="#e377c2"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="text-sm text-[#4A5568] pt-2">{status}</div>

      <AlertDialog
        open={Boolean(rowToDelete)}
        onOpenChange={(open) => !open && setRowToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete IFD Record</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this record?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>No</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={handleConfirmDeleteRow}
            >
              Yes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
