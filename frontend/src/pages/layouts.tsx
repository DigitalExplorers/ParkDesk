import { useQuery, useMutation } from "@apollo/client/react";
import { useState } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    LayoutGrid,
    Plus,
    Check,
    Trash2,
    Loader2,
    Edit,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import {
    GET_PARKING_LAYOUTS,
    GET_ACTIVE_LAYOUT,
} from "@/graphql/queries";
import {
    SET_ACTIVE_LAYOUT,
    DELETE_LAYOUT,
} from "@/graphql/mutations";
import { ParkingLayout } from "@/types/layout";
import { extractGraphQLError, getErrorTitle } from "@/lib/error-handler";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useNavigate } from "react-router-dom";

const Layouts = () => {
    const { toast } = useToast();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [layoutToDelete, setLayoutToDelete] = useState<string | null>(null);

    const { data, loading, refetch } = useQuery<{
        parkingLayouts: ParkingLayout[];
    }>(GET_PARKING_LAYOUTS, {
        variables: { tenant_id: user?.tenant?.id },
        skip: !user?.tenant?.id,
    });

    const [setActiveLayout, { loading: activating }] = useMutation(
        SET_ACTIVE_LAYOUT
    );

    const [deleteLayout, { loading: deleting }] = useMutation(DELETE_LAYOUT);

    const handleActivateLayout = async (layoutId: string) => {
        try {
            await setActiveLayout({
                variables: { id: layoutId },
            });

            toast({
                title: "Layout Activated",
                description: "The layout has been activated successfully.",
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

    const handleDeleteLayout = async () => {
        if (!layoutToDelete) return;

        try {
            await deleteLayout({
                variables: { id: layoutToDelete },
            });

            toast({
                title: "Layout Deleted",
                description: "The layout has been deleted successfully.",
            });

            setLayoutToDelete(null);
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

    const getLayoutTypeLabel = (type: string) => {
        switch (type) {
            case "GRID":
                return "Grid";
            case "U_SHAPE":
                return "U-Shape";
            case "DOUBLE_AISLE":
                return "Smart Double-Aisle";
            case "CUSTOM":
                return "Custom";
            default:
                return type;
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

    const layouts = data?.parkingLayouts || [];
    const activeLayout = layouts.find((l) => l.is_active);

    return (
        <MainLayout>
            <div className="p-6 lg:p-8 space-y-8 max-w-6xl pt-16 lg:pt-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-heading font-bold">
                            Parking Layouts
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            Manage parking lot configurations and layouts
                        </p>
                    </div>
                    <Button
                        onClick={() => navigate("/layout-builder")}
                        size="lg"
                    >
                        <Plus className="w-4 h-4 mr-2" />
                        Create Layout
                    </Button>
                </div>

                {/* Active Layout Info */}
                {activeLayout && (
                    <Card className="border-primary/50 bg-primary/5">
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle className="flex items-center gap-2">
                                            <Check className="w-5 h-5 text-primary" />
                                            Active Layout
                                        </CardTitle>
                                        <CardDescription>
                                            Currently in use for parking operations
                                        </CardDescription>
                                    </div>
                                    <Badge variant="default" className="text-sm">
                                        {activeLayout.total_spots} Spots
                                    </Badge>
                                </div>
                            </CardHeader>
                        <CardContent>
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="font-semibold text-lg">
                                        {activeLayout.name}
                                    </h3>
                                    <p className="text-sm text-muted-foreground">
                                        {getLayoutTypeLabel(
                                            activeLayout.layout_type
                                        )}{" "}
                                        Layout
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* All Layouts Grid */}
                <div>
                    <h2 className="text-xl font-semibold mb-4">All Layouts</h2>
                    {layouts.length === 0 ? (
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center py-12">
                                <LayoutGrid className="w-12 h-12 text-muted-foreground mb-4" />
                                <h3 className="text-lg font-semibold mb-2">
                                    No Layouts Found
                                </h3>
                                <p className="text-muted-foreground text-center mb-4">
                                    Create your first parking layout to get
                                    started
                                </p>
                                <Button
                                    onClick={() => navigate("/layout-builder")}
                                >
                                    <Plus className="w-4 h-4 mr-2" />
                                    Create Layout
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {layouts.map((layout) => (
                                <Card
                                    key={layout.id}
                                    className={
                                        layout.is_active
                                            ? "border-primary/50"
                                            : ""
                                    }
                                >
                                    <CardHeader>
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <CardTitle className="text-lg">
                                                    {layout.name}
                                                </CardTitle>
                                                <CardDescription>
                                                    {getLayoutTypeLabel(
                                                        layout.layout_type
                                                    )}{" "}
                                                    Layout
                                                </CardDescription>
                                            </div>
                                            {layout.is_active && (
                                                <Badge variant="default">
                                                    Active
                                                </Badge>
                                            )}
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="flex items-center justify-between text-sm">
                                            <span className="text-muted-foreground">
                                                Total Spots
                                            </span>
                                            <span className="font-semibold">
                                                {layout.total_spots}
                                            </span>
                                        </div>

                                        <div className="flex gap-2">
                                            {!layout.is_active && (
                                                <Button
                                                    variant="default"
                                                    size="sm"
                                                    className="flex-1"
                                                    onClick={() =>
                                                        handleActivateLayout(
                                                            layout.id
                                                        )
                                                    }
                                                    disabled={activating}
                                                >
                                                    {activating ? (
                                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                    ) : (
                                                        <Check className="w-4 h-4 mr-2" />
                                                    )}
                                                    Activate
                                                </Button>
                                            )}
                                            {!layout.is_active && (
                                                <Button
                                                    variant="destructive"
                                                    size="sm"
                                                    onClick={() =>
                                                        setLayoutToDelete(
                                                            layout.id
                                                        )
                                                    }
                                                    disabled={deleting}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Delete Confirmation Dialog */}
            <AlertDialog
                open={!!layoutToDelete}
                onOpenChange={() => setLayoutToDelete(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Layout</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete this layout? This
                            action cannot be undone and will delete all
                            associated parking spots.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeleteLayout}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </MainLayout>
    );
};

export default Layouts;
