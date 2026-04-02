import { useQuery, useMutation } from "@apollo/client/react";
import { useState, useEffect } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DollarSign, ParkingCircle, Save, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { GET_SYSTEM_SETTINGS } from "@/graphql/queries";
import { UPDATE_SYSTEM_SETTINGS } from "@/graphql/mutations";
import { SystemSettings } from "@/types/graphql-types";
import { extractGraphQLError, getErrorTitle } from "@/lib/error-handler";
import { DEFAULT_PARKING_RATE } from "@/utils/constants";

const Settings = () => {
    const { toast } = useToast();
    const [pricePerDay, setPricePerDay] = useState<number>(DEFAULT_PARKING_RATE);
    const [pricePerHour, setPricePerHour] = useState<number>(5.00);

    const { data, loading, refetch } = useQuery<{
        systemSettings: SystemSettings;
    }>(GET_SYSTEM_SETTINGS);

    const [updateSettings, { loading: updating }] = useMutation(
        UPDATE_SYSTEM_SETTINGS
    );

    useEffect(() => {
        if (data?.systemSettings) {
            setPricePerDay(data.systemSettings.price_per_day);
            setPricePerHour(data.systemSettings.price_per_hour);
        }
    }, [data]);

    const handleSave = async () => {
        try {
            await updateSettings({
                variables: {
                    pricePerDay: parseFloat(pricePerDay.toString()),
                    pricePerHour: parseFloat(pricePerHour.toString()),
                },
            });

            toast({
                title: "Settings Saved",
                description: "Your changes have been saved successfully.",
            });

            refetch();
        } catch (error: unknown) {
            const { message, code } = extractGraphQLError(error);
            toast({
                title: getErrorTitle(code),
                description: message,
                variant: "destructive",
            });
        }
    };

    if (loading) {
        return (
            <MainLayout>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
            </MainLayout>
        );
    }

    const totalSpots = data?.systemSettings?.total_spots || 0;

    return (
        <MainLayout>
            <div className="p-6 lg:p-8 space-y-8 max-w-4xl pt-16 lg:pt-6">
                {/* Header */}
                <div>
                    <h1 className="text-3xl font-heading font-bold">
                        Settings
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Configure system settings and preferences (Admin Only)
                    </p>
                </div>

                {/* Pricing Settings */}
                <Card className="shadow-card">
                    <CardHeader>
                        <CardTitle className="font-heading flex items-center gap-2">
                            <DollarSign className="w-5 h-5" />
                            Pricing Configuration
                        </CardTitle>
                        <CardDescription>
                            Set parking rates
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="dailyRate">Daily Rate ($)</Label>
                                <Input
                                    id="dailyRate"
                                    type="number"
                                    value={pricePerDay}
                                    onChange={(e) =>
                                        setPricePerDay(
                                            parseFloat(e.target.value) || 0
                                        )
                                    }
                                    min="0"
                                    step="0.01"
                                    placeholder="20.00"
                                />
                                <p className="text-sm text-muted-foreground">
                                    Rate per day (24 hours)
                                </p>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="hourlyRate">Hourly Rate ($)</Label>
                                <Input
                                    id="hourlyRate"
                                    type="number"
                                    value={pricePerHour}
                                    onChange={(e) =>
                                        setPricePerHour(
                                            parseFloat(e.target.value) || 0
                                        )
                                    }
                                    min="0"
                                    step="0.01"
                                    placeholder="5.00"
                                />
                                <p className="text-sm text-muted-foreground">
                                    Rate per hour (or part thereof)
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Inventory Settings */}
                <Card className="shadow-card">
                    <CardHeader>
                        <CardTitle className="font-heading flex items-center gap-2">
                            <ParkingCircle className="w-5 h-5" />
                            Parking Inventory
                        </CardTitle>
                        <CardDescription>
                            View parking spot information
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="totalSpots">
                                Total Parking Spots
                            </Label>
                            <Input
                                id="totalSpots"
                                type="number"
                                value={totalSpots}
                                disabled
                                className="bg-muted"
                            />
                            <p className="text-sm text-muted-foreground">
                                This value is automatically calculated from the
                                actual number of parking spots in the system
                                (read-only)
                            </p>
                        </div>
                    </CardContent>
                </Card>

                {/* Save Button */}
                <div className="flex justify-end">
                    <Button onClick={handleSave} size="lg" disabled={updating}>
                        {updating ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Save className="w-4 h-4 mr-2" />
                                Save Changes
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </MainLayout>
    );
};

export default Settings;
