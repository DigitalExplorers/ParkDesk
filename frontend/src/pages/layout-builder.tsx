import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { MainLayout } from "@/components/layout/main-layout";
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
import { LayoutPreset, LayoutType } from "@/types/layout";
import { ParkingLayoutEngine } from "@/lib/layout-engine";
import { extractGraphQLError, getErrorTitle } from "@/lib/error-handler";
import { Loader2, ArrowLeft, Check } from "lucide-react";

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
                            const totalSpots =
                                ParkingLayoutEngine.calculateTotalSpots(
                                    preset.config
                                );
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
                                        <div className="space-y-2 text-sm">
                                            {preset.config.sections.map(
                                                (section) => (
                                                    <div
                                                        key={section.name}
                                                        className="flex justify-between"
                                                    >
                                                        <span className="text-muted-foreground">
                                                            {section.label}
                                                        </span>
                                                        <span className="font-medium">
                                                            {section.spots}{" "}
                                                            spots
                                                        </span>
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                </div>

                {/* Step 2: Name Layout */}
                {selectedPreset && (
                    <div className="space-y-4">
                        <h2 className="text-xl font-semibold">
                            Step 2: Name Your Layout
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
