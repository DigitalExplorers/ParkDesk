import { useQuery, useMutation } from "@apollo/client/react";
import { useState } from "react";
import { ParkingLayoutRenderer } from "@/components/parking/layouts/parking-layout-renderer";
import { SpotLegend } from "@/components/parking/spot-legend";
import { DashboardStats } from "@/components/parking/dashboard-stats";
import { SpotDetailSheet } from "@/components/parking/spot-detail-sheet";
import { ReservationForm } from "@/components/parking/reservation-form";
import { ReservationSuccessDialog } from "@/components/parking/reservation-success-dialog";
import { CheckoutDialog } from "@/components/parking/checkout-dialog";
import { ReassignSpotDialog } from "@/components/parking/reassign-spot-dialog";
import type { ReservationFormSubmitData } from "@/components/parking/reservation-form";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui/button";
import { PlusCircle, RefreshCw, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import {
    GET_PARKING_SPOTS,
    GET_RESERVATIONS,
    GET_SYSTEM_SETTINGS,
    GET_ACTIVE_LAYOUT,
} from "@/graphql/queries";
import { CREATE_RESERVATION, CHECKOUT_RESERVATION, UPDATE_RESERVATION, UPDATE_PARKING_SPOT } from "@/graphql/mutations";
import {
    ParkingSpot as GraphQLParkingSpot,
    GuestParkingRecord,
    SystemSettings,
    ParkingSpotStatus,
} from "@/types/graphql-types";
import { ParkingSpot, SpotStatus } from "@/types/parking";
import type { ParkingLayoutConfig, LayoutType } from "@/types/layout";
import { extractGraphQLError, getErrorTitle } from "@/lib/error-handler";
import { PARKING_SPOT_STATUS, DEFAULT_PARKING_RATE } from "@/utils/constants";

const mapGraphQLSpotStatus = (status: ParkingSpotStatus): SpotStatus => {
    const statusMap = {
        [ParkingSpotStatus.AVAILABLE]: PARKING_SPOT_STATUS.AVAILABLE,
        [ParkingSpotStatus.OCCUPIED]: PARKING_SPOT_STATUS.OCCUPIED,
        [ParkingSpotStatus.RESERVED]: PARKING_SPOT_STATUS.RESERVED,
        [ParkingSpotStatus.OUT_OF_SERVICE]: PARKING_SPOT_STATUS.OUT_OF_SERVICE,
    };
    return statusMap[status];
};

const Dashboard = () => {
    const [selectedSpot, setSelectedSpot] = useState<ParkingSpot | null>(null);
    const [sheetOpen, setSheetOpen] = useState(false);
    const [reservationFormOpen, setReservationFormOpen] = useState(false);
    const [successDialogOpen, setSuccessDialogOpen] = useState(false);
    const [checkoutDialogOpen, setCheckoutDialogOpen] = useState(false);
    const [reassignDialogOpen, setReassignDialogOpen] = useState(false);
    const [spotToCheckout, setSpotToCheckout] = useState<ParkingSpot | null>(null);
    const [spotToReassign, setSpotToReassign] = useState<ParkingSpot | null>(null);
    const [editingReservation, setEditingReservation] = useState<ReservationFormSubmitData | null>(null);
    const [createdReservation, setCreatedReservation] = useState<GuestParkingRecord | null>(null);
    const { toast } = useToast();
    const { user } = useAuth();

    const tenantId = user?.tenant?.id || "";

    const {
        data: spotsData,
        loading: spotsLoading,
        refetch: refetchSpots,
    } = useQuery<{ parkingSpots: GraphQLParkingSpot[] }>(GET_PARKING_SPOTS, {
        variables: { tenant_id: tenantId },
        skip: !tenantId, // Skip query if no tenant_id
    });
    const {
        data: reservationsData,
        loading: reservationsLoading,
        refetch: refetchReservations,
    } = useQuery<{ reservations: GuestParkingRecord[] }>(GET_RESERVATIONS);
    const { data: settingsData } = useQuery<{ systemSettings: SystemSettings }>(
        GET_SYSTEM_SETTINGS
    );

    const {
        data: layoutData,
        loading: layoutLoading,
    } = useQuery<{ activeLayout: { layout_type: LayoutType; config: ParkingLayoutConfig } }>(GET_ACTIVE_LAYOUT, {
        variables: { tenant_id: tenantId },
        skip: !tenantId,
    });

    const [createReservationMutation] = useMutation<{ createReservation: GuestParkingRecord }>(CREATE_RESERVATION);
    const [updateReservationMutation] = useMutation<{ updateReservation: GuestParkingRecord }>(UPDATE_RESERVATION);

    const [checkoutReservationMutation] = useMutation(CHECKOUT_RESERVATION);
    const [updateParkingSpotMutation] = useMutation(UPDATE_PARKING_SPOT);

    // Combine spots with their reservations
    // TODO: Optimize this mapping for large datasets
    const spots: ParkingSpot[] = (spotsData?.parkingSpots || []).map((spot) => {
        const reservation = (reservationsData?.reservations || []).find(
            (res) => res.spot_id === spot.id && !res.checked_out
        );

        return {
            id: spot.id,
            spotNumber: spot.spot_number,
            status: reservation
                ? new Date(reservation.start_datetime) > new Date()
                    ? "RESERVED"
                    : "OCCUPIED"
                : mapGraphQLSpotStatus(spot.status),
            reservation: reservation
                ? {
                      id: reservation.id,
                      guestFirstName: reservation.guest_first_name,
                      guestLastName: reservation.guest_last_name,
                      guestMobileNumber: reservation.guest_mobile_number,
                      reservationNumber: reservation.reservation_number,
                      roomNumber: reservation.room_number,
                      vehicleMake: reservation.vehicle_make,
                      vehicleModel: reservation.vehicle_model,
                      vehicleColor: reservation.vehicle_color,
                      licensePlate: reservation.license_plate,
                      startDatetime: new Date(reservation.start_datetime),
                      endDatetime: new Date(reservation.end_datetime),
                      spotId: reservation.spot_id || spot.id,
                      totalAmount: reservation.total_amount,
                      checkedOut: reservation.checked_out,
                      billingMode: reservation.billing_mode as 'DAILY' | 'HOURLY',
                  }
                : undefined,
        };
    });

    const availableSpots = spots.filter(
        (s) => s.status === PARKING_SPOT_STATUS.AVAILABLE
    );

    // When editing, we need to include the current spot even if it's occupied
    const formSpots = editingReservation
        ? [
              ...availableSpots,
              spots.find((s) => s.id === editingReservation.spotId),
          ].filter((s): s is ParkingSpot => !!s)
          // Dedup just in case
          .filter((v, i, a) => a.findIndex((t) => t.id === v.id) === i)
          .sort((a, b) => a.spotNumber - b.spotNumber)
        : availableSpots;

    const handleSpotClick = (spot: ParkingSpot) => {
        setSelectedSpot(spot);
        setSheetOpen(true);
    };

    const handleCheckOut = async (spot: ParkingSpot) => {
        setSpotToCheckout(spot);
        setCheckoutDialogOpen(true);
    };

    const handleConfirmCheckout = async () => {
        if (!spotToCheckout?.reservation) return;

        try {
            await checkoutReservationMutation({
                variables: { 
                    id: spotToCheckout.reservation.id,
                    actualCheckoutDatetime: new Date().toISOString()
                },
            });

            setCheckoutDialogOpen(false);
            setSheetOpen(false);
            toast({
                title: "Guest Checked Out",
                description: `Spot #${spotToCheckout.spotNumber} is now available.`,
            });

            refetchSpots();
            refetchReservations();
        } catch (error: unknown) {
            const { message, code } = extractGraphQLError(error);
            toast({
                title: getErrorTitle(code),
                description: message,
                variant: "destructive",
            });
        }
    };

    const handleCreateReservation = (spot: ParkingSpot) => {
        setSelectedSpot(spot);
        setEditingReservation(null); // Clear editing state
        setSheetOpen(false);
        setReservationFormOpen(true);
    };

    const handleEditReservation = (spot: ParkingSpot) => {
        if (!spot.reservation) return;
        
        setSelectedSpot(spot);
        setEditingReservation({
            id: spot.reservation.id,
            guestFirstName: spot.reservation.guestFirstName,
            guestLastName: spot.reservation.guestLastName,
            guestMobileNumber: spot.reservation.guestMobileNumber,
            reservationNumber: spot.reservation.reservationNumber,
            roomNumber: spot.reservation.roomNumber,
            vehicleMake: spot.reservation.vehicleMake,
            vehicleModel: spot.reservation.vehicleModel,
            vehicleColor: spot.reservation.vehicleColor,
            licensePlate: spot.reservation.licensePlate,
            startDatetime: new Date(spot.reservation.startDatetime).toISOString(),
            endDatetime: new Date(spot.reservation.endDatetime).toISOString(),
            spotId: spot.id,
            billingMode: spot.reservation.billingMode || 'DAILY',
        });
        setSheetOpen(false);
        setReservationFormOpen(true);
    };

    const handleReassignSpot = (spot: ParkingSpot) => {
        setSpotToReassign(spot);
        setSheetOpen(false);
        setReassignDialogOpen(true);
    };

    const handleSpotStatusChange = async (spot: ParkingSpot, newStatus: string) => {
        try {
            await updateParkingSpotMutation({
                variables: {
                    id: spot.id,
                    status: newStatus,
                },
            });

            const statusText = newStatus === PARKING_SPOT_STATUS.AVAILABLE ? "Available" : "Out of Service";
            toast({
                title: "Spot Status Updated",
                description: `Spot #${spot.spotNumber} is now ${statusText}.`,
            });
            
            setSheetOpen(false);
            refetchSpots();
        } catch (error: unknown) {
            const { message, code } = extractGraphQLError(error);
            toast({
                title: getErrorTitle(code),
                description: message,
                variant: "destructive",
            });
        }
    };

    const handleReservationSubmit = async (data: ReservationFormSubmitData) => {
        try {
            if (data.id) {
                // Update existing reservation
                await updateReservationMutation({
                    variables: {
                        id: data.id,
                        guestFirstName: data.guestFirstName,
                        guestLastName: data.guestLastName,
                        guestMobileNumber: data.guestMobileNumber,
                        reservationNumber: data.reservationNumber || null,
                        roomNumber: data.roomNumber || null,
                        vehicleMake: data.vehicleMake || null,
                        vehicleModel: data.vehicleModel || null,
                        vehicleColor: data.vehicleColor || null,
                        licensePlate: data.licensePlate || null,
                        startDatetime: data.startDatetime,
                        endDatetime: data.endDatetime,
                        parkingSpotId: data.spotId, // Changed from parkingSpotId to spotId as per form data
                        // checkedOut status handling if needed
                        billingMode: data.billingMode || 'DAILY',
                    },
                });

                toast({
                    title: "Reservation Updated",
                    description: "Guest details have been updated successfully.",
                });
                setReservationFormOpen(false);
            } else {
                // Create new reservation
                // TODO: Think of mandatory and optional fields
                const result = await createReservationMutation({
                    variables: {
                        guestFirstName: data.guestFirstName,
                        guestLastName: data.guestLastName,
                        guestMobileNumber: data.guestMobileNumber,
                        reservationNumber: data.reservationNumber || null,
                        roomNumber: data.roomNumber || null,
                        vehicleMake: data.vehicleMake || null,
                        vehicleModel: data.vehicleModel || null,
                        vehicleColor: data.vehicleColor || null,
                        licensePlate: data.licensePlate || null,
                        startDatetime: data.startDatetime,
                        endDatetime: data.endDatetime,
                        parkingSpotId: data.spotId,
                        checkedOut: false,
                        billingMode: data.billingMode || 'DAILY',
                    },
                });

                const reservation = result.data?.createReservation;
                if (reservation) {
                    setCreatedReservation(reservation);
                    setReservationFormOpen(false);
                    setSuccessDialogOpen(true);
                }
            }

            refetchSpots();
            refetchReservations();
        } catch (error: unknown) {
            const { message, code } = extractGraphQLError(error);
            toast({
                title: getErrorTitle(code),
                description: message,
                variant: "destructive",
            });
        }
    };

    const handleRefresh = () => {
        refetchSpots();
        refetchReservations();
        toast({
            title: "Dashboard Refreshed",
            description: "Parking data has been updated.",
        });
    };

    const loading = spotsLoading || reservationsLoading || layoutLoading;
    const pricePerDay =
        settingsData?.systemSettings?.price_per_day || DEFAULT_PARKING_RATE;
    const totalSpots =
        settingsData?.systemSettings?.total_spots || spots.length;

    return (
        <MainLayout>
            <div className="p-6 lg:p-8 space-y-8 pt-16 lg:pt-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-heading font-bold">
                            Parking Dashboard
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            Manage {totalSpots} parking spots • ${pricePerDay}
                            /day
                        </p>
                    </div>
                    <div className="flex gap-3">
                        <Button
                            variant="outline"
                            onClick={handleRefresh}
                            disabled={loading}
                        >
                            <RefreshCw
                                className={`w-4 h-4 mr-2 ${
                                    loading ? "animate-spin" : ""
                                }`}
                            />
                            Refresh
                        </Button>
                        <Button
                            onClick={() => setReservationFormOpen(true)}
                            disabled={loading}
                        >
                            <PlusCircle className="w-4 h-4 mr-2" />
                            New Reservation
                        </Button>
                    </div>
                </div>

                {/* Stats */}
                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                ) : (
                    <>
                        <DashboardStats spots={spots} />

                        {/* Parking Grid Section */}
                        <div className="space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                <h2 className="text-xl font-heading font-semibold">
                                    Parking Spots
                                </h2>
                                <SpotLegend />
                            </div>

                            <div className="bg-card rounded-xl p-6 shadow-card max-h-[70vh] overflow-auto">
                                <ParkingLayoutRenderer
                                    spots={spots}
                                    onSpotClick={handleSpotClick}
                                    layoutType={layoutData?.activeLayout?.layout_type}
                                    config={layoutData?.activeLayout?.config}
                                />
                            </div>
                        </div>
                    </>
                )}

                {/* Spot Detail Sheet */}
                <SpotDetailSheet
                    spot={selectedSpot}
                    open={sheetOpen}
                    onOpenChange={setSheetOpen}
                    onCheckOut={handleCheckOut}
                    onEdit={selectedSpot?.status === 'AVAILABLE' ? handleCreateReservation : handleEditReservation}
                    onReassign={handleReassignSpot}
                    onStatusChange={handleSpotStatusChange}
                    isAdmin={user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN'}
                />

                {/* Reservation Form */}
                <ReservationForm
                    open={reservationFormOpen}
                    onOpenChange={setReservationFormOpen}
                    availableSpots={formSpots}
                    selectedSpot={selectedSpot}
                    initialData={editingReservation}
                    onSubmit={handleReservationSubmit}
                />

                {/* Reservation Success Dialog with QR Code */}
                {createdReservation && (
                    <ReservationSuccessDialog
                        open={successDialogOpen}
                        onOpenChange={setSuccessDialogOpen}
                        reservation={createdReservation}
                        spotNumber={spots.find(s => s.id === createdReservation.spot_id)?.spotNumber}
                    />
                )}

                {/* Checkout Confirmation Dialog */}
                <CheckoutDialog
                    spot={spotToCheckout}
                    open={checkoutDialogOpen}
                    onOpenChange={setCheckoutDialogOpen}
                    onConfirm={handleConfirmCheckout}
                />

                {/* Reassign Dialog */}
                {spotToReassign?.reservation && (
                    <ReassignSpotDialog
                        open={reassignDialogOpen}
                        onOpenChange={setReassignDialogOpen}
                        reservation={{
                            id: spotToReassign.reservation.id,
                            spotId: spotToReassign.id,
                            spotNumber: spotToReassign.spotNumber,
                            startDatetime: spotToReassign.reservation.startDatetime,
                            endDatetime: spotToReassign.reservation.endDatetime,
                            guestName: `${spotToReassign.reservation.guestFirstName} ${spotToReassign.reservation.guestLastName}`,
                        }}
                        allSpots={spotsData?.parkingSpots || []}
                        allReservations={reservationsData?.reservations || []}
                        onSuccess={() => {
                            refetchSpots();
                            refetchReservations();
                        }}
                    />
                )}
            </div>
        </MainLayout>
    );
};

export default Dashboard;
