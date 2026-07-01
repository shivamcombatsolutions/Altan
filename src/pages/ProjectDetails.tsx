import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { MenuItem } from "@mui/material";
import { useForm } from "react-hook-form";
import { ArrowLeft, ArrowRight, Check, Info } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { FormProvider, RHFTextField } from "../components/hook-form";
import { useAppData } from "../context/DataContext";

type NumericFieldValue = number | "";

type ProjectDetailsFormValues = {
  siteAddress: string;
  council: string;
  region: string;
  calculationType: string;
  knowsVolume: string;
  roofArea: NumericFieldValue;
  roadArea: NumericFieldValue;
  groundArea: NumericFieldValue;
  detentionVolume: NumericFieldValue;
  availableLength: NumericFieldValue;
  availableWidth: NumericFieldValue;
  availableDepth: NumericFieldValue;
  riskLevel: string;
  spillCapacity: NumericFieldValue;
};

function toStoredValue(value: unknown) {
  return value === undefined || value === null ? "" : String(value);
}

const regions = [
  {
    value: "NSW-Moss-Vale-Wingecarribee",
    label: "NSW - (Moss Vale) Wingecarribee",
    region: "New South Wales",
  },
  { value: "NSW-Albury", label: "NSW - Albury", region: "New South Wales" },
  { value: "NSW-Armidale", label: "NSW - Armidale", region: "New South Wales" },
  { value: "NSW-Ballina", label: "NSW - Ballina", region: "New South Wales" },
  {
    value: "NSW-Batemans-Bay-Eurobodalla",
    label: "NSW - Bateman's Bay (Eurobodalla)",
    region: "New South Wales",
  },
  { value: "NSW-Bathurst", label: "NSW - Bathurst", region: "New South Wales" },
  {
    value: "NSW-Blacktown",
    label: "NSW - Blacktown",
    region: "New South Wales",
  },
  {
    value: "NSW-Blue-Mountains",
    label: "NSW - Blue Mountains",
    region: "New South Wales",
  },
  {
    value: "NSW-Broken-Hill",
    label: "NSW - Broken Hill",
    region: "New South Wales",
  },
  {
    value: "NSW-Byron-Bay",
    label: "NSW - Byron Bay",
    region: "New South Wales",
  },
  { value: "NSW-Camden", label: "NSW - Camden", region: "New South Wales" },
  {
    value: "NSW-Campbelltown",
    label: "NSW - Campbelltown",
    region: "New South Wales",
  },
  { value: "NSW-Sydney", label: "NSW - Sydney", region: "New South Wales" },
  {
    value: "NSW-Newcastle",
    label: "NSW - Newcastle",
    region: "New South Wales",
  },
  {
    value: "NSW-Wollongong",
    label: "NSW - Wollongong",
    region: "New South Wales",
  },
  {
    value: "NSW-CentralCoast",
    label: "NSW - Central Coast",
    region: "New South Wales",
  },
  { value: "QLD-Brisbane", label: "QLD - Brisbane", region: "Queensland" },
  { value: "QLD-GoldCoast", label: "QLD - Gold Coast", region: "Queensland" },
  {
    value: "QLD-SunshineCoast",
    label: "QLD - Sunshine Coast",
    region: "Queensland",
  },
  { value: "QLD-Townsville", label: "QLD - Townsville", region: "Queensland" },
  { value: "QLD-Cairns", label: "QLD - Cairns", region: "Queensland" },
  { value: "VIC-Melbourne", label: "VIC - Melbourne", region: "Victoria" },
  { value: "VIC-Geelong", label: "VIC - Geelong", region: "Victoria" },
  { value: "VIC-Ballarat", label: "VIC - Ballarat", region: "Victoria" },
  { value: "VIC-Bendigo", label: "VIC - Bendigo", region: "Victoria" },
  { value: "SA-Adelaide", label: "SA - Adelaide", region: "South Australia" },
  {
    value: "SA-MountGambier",
    label: "SA - Mount Gambier",
    region: "South Australia",
  },
  { value: "WA-Perth", label: "WA - Perth", region: "Western Australia" },
  {
    value: "WA-Fremantle",
    label: "WA - Fremantle",
    region: "Western Australia",
  },
  { value: "WA-Bunbury", label: "WA - Bunbury", region: "Western Australia" },
  {
    value: "WA-Geraldton",
    label: "WA - Geraldton",
    region: "Western Australia",
  },
  { value: "TAS-Hobart", label: "TAS - Hobart", region: "Tasmania" },
  { value: "TAS-Launceston", label: "TAS - Launceston", region: "Tasmania" },
  { value: "NT-Darwin", label: "NT - Darwin", region: "Northern Territory" },
  {
    value: "ACT-Canberra",
    label: "ACT - Canberra",
    region: "Australian Capital Territory",
  },
];

const calculationTypes = ["Infiltration System", "Detention System"];

export function ProjectDetails() {
  const navigate = useNavigate();
  const { data, updateData } = useAppData();
  const [user, setUser] = useState<any>(null);
  const [calculatorType, setCalculatorType] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  const methods = useForm<ProjectDetailsFormValues>({
    mode: "onChange",
    defaultValues: {
      siteAddress: data.siteAddress || "",
      council: data.council || "",
      region: data.calculatorRegion || "",
      calculationType: data.calculationType || "Detention System",
      knowsVolume: data.knowsVolume || "no",
      roofArea: "",
      roadArea: "",
      groundArea: "",
      detentionVolume: "",
      availableLength: "",
      availableWidth: "",
      availableDepth: "",
      riskLevel: "Medium",
      spillCapacity: "",
    },
  });

  const values = methods.watch();

  useEffect(() => {
    const storedUser = localStorage.getItem("atlan_user");
    const storedCategory = localStorage.getItem("atlan_selected_category");

    if (!storedUser || !storedCategory) {
      navigate("/calculator-selection");
      return;
    }

    setUser(JSON.parse(storedUser));
    setSelectedCategory(storedCategory);
    setCalculatorType(storedCategory);
  }, [navigate]);

  const handleContinue = methods.handleSubmit((formData) => {
    updateData({
      siteAddress: formData.siteAddress,
      council: formData.council,
      calculatorRegion: formData.region,
      calculationType: formData.calculationType,
      systemType:
        formData.calculationType === "Infiltration System"
          ? "Infiltration"
          : "Detention",
      knowsVolume: formData.knowsVolume,
      roofArea: toStoredValue(formData.roofArea),
      roadArea: toStoredValue(formData.roadArea),
      groundArea: toStoredValue(formData.groundArea),
      detentionVolume: toStoredValue(formData.detentionVolume),
      availableLength: toStoredValue(formData.availableLength),
      availableWidth: toStoredValue(formData.availableWidth),
      availableDepth: toStoredValue(formData.availableDepth),
      riskLevel: formData.riskLevel,
      spillCapacity: toStoredValue(formData.spillCapacity),
    });

    navigate("/project/storm-event");
  });

  const handleBack = () => {
    navigate("/calculator-selection");
  };

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      <header className="bg-white border-b border-[#E0E4E8]">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#003A8F] rounded-lg flex items-center justify-center">
                <Info className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-lg text-[#003A8F]">
                  Atlan Stormwater
                </h1>
                <p className="text-xs text-[#4A5568]">
                  Project Setup - {calculatorType}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-[#2BB673] rounded-full flex items-center justify-center text-white text-sm font-semibold">
                <Check className="w-4 h-4" />
              </div>
              <span className="text-sm text-[#4A5568]">Calculator</span>
            </div>
            <div className="w-12 h-0.5 bg-[#003A8F]"></div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-[#003A8F] rounded-full flex items-center justify-center text-white text-sm font-semibold">
                2
              </div>
              <span className="text-sm font-medium text-[#003A8F]">
                Project Details
              </span>
            </div>
            <div className="w-12 h-0.5 bg-[#E0E4E8]"></div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-[#E0E4E8] rounded-full flex items-center justify-center text-[#4A5568] text-sm font-semibold">
                3
              </div>
              <span className="text-sm text-[#4A5568]">Engineering</span>
            </div>
          </div>
        </div>

        <Card className="p-8">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-[#003A8F] mb-2">
              Project Information
            </h2>
            <p className="text-[#4A5568]">
              Enter the basic details for your {calculatorType} stormwater
              project
            </p>
          </div>

          <FormProvider methods={methods} onSubmit={handleContinue}>
            <div className="space-y-8">
              <div className="grid md:grid-cols-2 gap-6">
                <RHFTextField
                  name="siteAddress"
                  label="Site Address *"
                  placeholder="e.g., 123 Main Street, Brisbane QLD"
                />

                <RHFTextField
                  name="council"
                  label="Council *"
                  placeholder="e.g., Brisbane City Council"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <RHFTextField name="region" label="Region (Location) *" select>
                  <MenuItem value="">Select region...</MenuItem>
                  {regions.map((region) => (
                    <MenuItem key={region.value} value={region.value}>
                      {region.label}
                    </MenuItem>
                  ))}
                </RHFTextField>
              </div>

              {selectedCategory === "stormwater-treatment" && (
                <div className="border-t border-[#E0E4E8] pt-6">
                  <h3 className="text-lg font-semibold text-[#003A8F] mb-4">
                    Catchment Areas
                  </h3>
                  <div className="grid md:grid-cols-3 gap-6">
                    <RHFTextField
                      name="roofArea"
                      type="number"
                      label="Roof Area (m2)"
                      placeholder="e.g., 500"
                      inputProps={{ min: 0, step: 0.1 }}
                      onWheel={(e) => e.target.blur()}
                    />
                    <RHFTextField
                      name="roadArea"
                      type="number"
                      label="Road Area (m2)"
                      placeholder="e.g., 300"
                      inputProps={{ min: 0, step: 0.1 }}
                      onWheel={(e) => e.target.blur()}
                    />
                    <RHFTextField
                      name="groundArea"
                      type="number"
                      label="Ground Area (m2)"
                      placeholder="e.g., 200"
                      inputProps={{ min: 0, step: 0.1 }}
                      onWheel={(e) => e.target.blur()}
                    />
                  </div>
                </div>
              )}

              {selectedCategory === "detention-retention-infiltration" && (
                <div className="border-t border-[#E0E4E8] pt-6">
                  <h3 className="text-lg font-semibold text-[#003A8F] mb-4">
                    System Parameters
                  </h3>

                  <div className="grid md:grid-cols-2 gap-6 mb-6">
                    <RHFTextField
                      name="knowsVolume"
                      label="Do you know the volume? *"
                      select
                    >
                      <MenuItem value="yes">Yes</MenuItem>
                      <MenuItem value="no">No</MenuItem>
                    </RHFTextField>

                    <RHFTextField
                      name="calculationType"
                      label="Calculation Type *"
                      select
                    >
                      {calculationTypes.map((type) => (
                        <MenuItem key={type} value={type}>
                          {type}
                        </MenuItem>
                      ))}
                    </RHFTextField>
                  </div>

                  {values.knowsVolume === "yes" && (
                    <div className="grid md:grid-cols-2 gap-6">
                      <RHFTextField
                        name="detentionVolume"
                        type="number"
                        label="Detention Volume (m3)"
                        placeholder="e.g., 1000"
                        inputProps={{ min: 0, step: 0.1 }}
                        onWheel={(e) => e.target.blur()}
                      />
                      <div className="col-span-1"></div>
                      <RHFTextField
                        name="availableLength"
                        type="number"
                        label="Available Length (m)"
                        placeholder="e.g., 20"
                        inputProps={{ min: 0, step: 0.1 }}
                        onWheel={(e) => e.target.blur()}
                      />
                      <RHFTextField
                        name="availableWidth"
                        type="number"
                        label="Available Width (m)"
                        placeholder="e.g., 10"
                        inputProps={{ min: 0, step: 0.1 }}
                        onWheel={(e) => e.target.blur()}
                      />
                      <RHFTextField
                        name="availableDepth"
                        type="number"
                        label="Available Depth (m)"
                        placeholder="e.g., 2"
                        inputProps={{ min: 0, step: 0.1 }}
                        onWheel={(e) => e.target.blur()}
                      />
                    </div>
                  )}
                </div>
              )}

              {selectedCategory === "hydrocarbon-treatment" && (
                <div className="border-t border-[#E0E4E8] pt-6">
                  <h3 className="text-lg font-semibold text-[#003A8F] mb-4">
                    Hydrocarbon Parameters
                  </h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    <RHFTextField name="riskLevel" label="Risk Level *" select>
                      <MenuItem value="High">High Risk</MenuItem>
                      <MenuItem value="Medium">Medium Risk</MenuItem>
                    </RHFTextField>

                    <RHFTextField
                      name="spillCapacity"
                      type="number"
                      label="Minimum Spill Capacity (L)"
                      placeholder="e.g., 5000"
                      inputProps={{ min: 0, step: 1 }}
                      onWheel={(e) => e.target.blur()}
                    />
                  </div>
                </div>
              )}

              <div className="bg-[#E6F2FF] border border-[#4DA6FF] rounded-lg p-4">
                <p className="text-sm text-[#003A8F]">
                  <strong>Tip:</strong> All fields marked with{" "}
                  <span className="text-red-500">*</span> are required to
                  proceed to the engineering workflow.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between mt-8 pt-6 border-t border-[#E0E4E8]">
              <Button
                type="button"
                onClick={handleBack}
                variant="outline"
                className="border-[#E0E4E8] px-6 h-12"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>

              <Button
                type="submit"
                disabled={!values.siteAddress || !values.region}
                className="bg-[#003A8F] hover:bg-[#002F73] text-white px-8 h-12 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Start Engineering Workflow
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </FormProvider>
        </Card>
      </main>
    </div>
  );
}
