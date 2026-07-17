import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { MainLayout } from "@/components/layout/main-layout";
import { ParkingLayoutRenderer } from "@/components/parking/layouts/parking-layout-renderer";
import { ParkingSpot } from "@/types/parking";
import { PARKING_SPOT_STATUS } from "@/utils/constants";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useNavigate } from "react-router-dom";
import { CREATE_LAYOUT } from "@/graphql/mutations";
import { GET_LAYOUT_PRESETS } from "@/graphql/queries";
import { LayoutPreset } from "@/types/layout";
import { ParkingLayoutEngine } from "@/lib/layout-engine";
import {
    isDoubleAisleConfig,
    getConfigTotalSpots,
    getDoubleAisleSummary,
    CAPABILITY_LABELS,
} from "@/lib/double-aisle";
import { extractGraphQLError, getErrorTitle } from "@/lib/error-handler";
import { Loader2, ArrowLeft, Check } from "lucide-react";

/** Type-aware preview of a preset's structure for the builder cards. */
const PresetPreview = ({ preset }: { preset: LayoutPreset }) => {
    if (isDoubleAisleConfig(preset.config)) {
        const summary = getDoubleAisleSummary(preset.config);
        return (
            <div className="space-y-1.5 text-sm">
                <PreviewRow label="Zones" value={String(summary.zoneCount)} />
                <PreviewRow label="Driving aisles" value={String(summary.aisleCount)} />
                <PreviewRow label="Entries / Exits" value={`${summary.entryCount} / ${summary.exitCount}`} />
                {summary.capabilities.length > 0 && (
                    <div className="pt-2 border-t">
                        <p className="text-xs text-muted-foreground mb-1">Capabilities</p>
                        {summary.capabilities.map((c) => (
                            <PreviewRow
                                key={c.capability}
                                label={CAPABILITY_LABELS[c.capability]}
                                value={`${c.count} spots`}
                            />
                        ))}
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="space-y-2 text-sm">
            {preset.config.sections.map((section) => (
                <PreviewRow key={section.name} label={section.label} value={`${section.spots} spots`} />
            ))}
        </div>
    );
};

const PreviewRow = ({ label, value }: { label: string; value: string }) => (
    <div className="flex justify-between">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{value}</span>
    </div>
);

/** Synthetic all-available spots so the preview shows the layout's real shape. */
function buildPreviewSpots(total: number): ParkingSpot[] {
    return Array.from({ length: total }, (_, i) => ({
        id: `preview-${i + 1}`,
        spotNumber: i + 1,
        status: PARKING_SPOT_STATUS.AVAILABLE,
    }));
}

const LayoutBuilder = () => {
    const { toast } = useToast();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [selectedPreset, setSelectedPreset] = useState<LayoutPreset | null>(
        null
    );
    const [layoutName, setLayoutName] = useState("");

    const { data: presetsData, loading: loadingPresets } = useQuery<{
        layoutPresets: LayoutPreset[];
    }>(GET_LAYOUT_PRESETS);

    const [createLayout, { loading: creating }] = useMutation(CREATE_LAYOUT);

    const presets = presetsData?.layoutPresets || ParkingLayoutEngine.getPresetTemplates();

    const previewSpots = useMemo(
        () =>
            selectedPreset
                ? buildPreviewSpots(getConfigTotalSpots(selectedPreset.config))
                : [],
        [selectedPreset]
    );

    const handleSelectPreset = (preset: LayoutPreset) => {
        setSelectedPreset(preset);
        setLayoutName(preset.name);
    };

    const handleCreateLayout = async () => {
        if (!selectedPreset || !layoutName.trim()) {
            toast({
                title: "Validation Error",
                description: "Please select a preset and enter a layout name",
                variant: "destructive",
            });
            return;
        }

        try {
            await createLayout({
                variables: {
                    tenantId: user?.tenant?.id,
                    name: layoutName,
                    layoutType: selectedPreset.layout_type,
                    config: selectedPreset.config,
                },
            });

            toast({
                title: "Layout Created",
                description: "Your new layout has been created successfully.",
            });

            navigate("/layouts");
        } catch (error: unknown) {
            const { message, code } = extractGraphQLError(error);
            toast({
                title: getErrorTitle(code),
                description: message,
                variant: "destructive",
            });
        }
    };

    if (loadingPresets) {
        return (
            <MainLayout>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
            </MainLayout>
        );
    }

    return (
        <MainLayout>
            <div className="p-6 lg:p-8 space-y-8 max-w-6xl pt-16 lg:pt-6">
                {/* Header */}
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => navigate("/layouts")}
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-heading font-bold">
                            Create New Layout
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            Choose a preset template to get started
                        </p>
                    </div>
                </div>

                {/* Step 1: Choose Preset */}
                <div className="space-y-4">
                    <h2 className="text-xl font-semibold">
                        Step 1: Choose a Template
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {presets.map((preset) => {
                            const totalSpots = getConfigTotalSpots(preset.config);
                            const isSelected =
                                selectedPreset?.layout_type ===
                                preset.layout_type;

                            return (
                                <Card
                                    key={preset.layout_type}
                                    className={`cursor-pointer transition-all ${
                                        isSelected
                                            ? "border-primary ring-2 ring-primary"
                                            : "hover:border-primary/50"
                                    }`}
                                    onClick={() => handleSelectPreset(preset)}
                                >
                                    <CardHeader>
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <CardTitle className="text-lg">
                                                    {preset.name}
                                                </CardTitle>
                                                <CardDescription>
                                                    {totalSpots} parking spots
                                                </CardDescription>
                                            </div>
                                            {isSelected && (
                                                <Check className="w-5 h-5 text-primary" />
                                            )}
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        <PresetPreview preset={preset} />
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                </div>

                {/* Step 2: Preview */}
                {selectedPreset && (
                    <div className="space-y-4">
                        <h2 className="text-xl font-semibold">Step 2: Preview</h2>
                        <Card>
                            <CardContent className="pt-6">
                                <div
                                    className="pointer-events-none"
                                    aria-label={`Preview of ${selectedPreset.name}`}
                                >
                                    <ParkingLayoutRenderer
                                        spots={previewSpots}
                                        onSpotClick={() => undefined}
                                        layoutType={selectedPreset.layout_type}
                                        config={selectedPreset.config}
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* Step 3: Name Layout */}
                {selectedPreset && (
                    <div className="space-y-4">
                        <h2 className="text-xl font-semibold">
                            Step 3: Name Your Layout
                        </h2>
                        <Card>
                            <CardContent className="pt-6 space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="layoutName">
                                        Layout Name
                                    </Label>
                                    <Input
                                        id="layoutName"
                                        placeholder="e.g., Main Parking Lot"
                                        value={layoutName}
                                        onChange={(e) =>
                                            setLayoutName(e.target.value)
                                        }
                                    />
                                    <p className="text-sm text-muted-foreground">
                                        Choose a descriptive name for this
                                        layout
                                    </p>
                                </div>

                                <div className="flex gap-4 pt-4">
                                    <Button
                                        variant="outline"
                                        onClick={() => navigate("/layouts")}
                                        disabled={creating}
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        onClick={handleCreateLayout}
                                        disabled={
                                            creating || !layoutName.trim()
                                        }
                                    >
                                        {creating ? (
                                            <>
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                Creating...
                                            </>
                                        ) : (
                                            "Create Layout"
                                        )}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}
            </div>
        </MainLayout>
    );
};

export default LayoutBuilder;
