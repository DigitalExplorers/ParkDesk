import { ParkingSpot } from '@/types/parking';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Car, Phone, Home, Calendar, CreditCard, LogOut, Edit, ArrowRightLeft, Ban, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { PARKING_SPOT_STATUS } from '@/utils/constants';

interface SpotDetailSheetProps {
  spot: ParkingSpot | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCheckOut?: (spot: ParkingSpot) => void;
  onEdit?: (spot: ParkingSpot) => void;
  onReassign?: (spot: ParkingSpot) => void;
  onStatusChange?: (spot: ParkingSpot, newStatus: string) => void;
  isAdmin?: boolean;
}

const statusBadgeVariants = {
  [PARKING_SPOT_STATUS.AVAILABLE]: 'bg-spot-available text-primary-foreground',
  [PARKING_SPOT_STATUS.OCCUPIED]: 'bg-spot-occupied text-primary-foreground',
  [PARKING_SPOT_STATUS.RESERVED]: 'bg-spot-reserved text-primary',
  [PARKING_SPOT_STATUS.OUT_OF_SERVICE]: 'bg-spot-out-of-service text-primary-foreground',
};

export function SpotDetailSheet({ spot, open, onOpenChange, onCheckOut, onEdit, onReassign, onStatusChange, isAdmin }: SpotDetailSheetProps) {
  if (!spot) return null;

  const reservation = spot.reservation;



  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-3 font-heading">
            <span className="text-2xl">Spot #{spot.spotNumber}</span>
            <Badge className={statusBadgeVariants[spot.status]}>
              {spot.status.replace('-', ' ').toUpperCase()}
            </Badge>
          </SheetTitle>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {reservation ? (
            <>
              {/* Guest Info */}
              <div className="space-y-4">
                <h3 className="font-heading font-semibold text-lg">Guest Information</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                      <span className="text-primary-foreground font-semibold">
                        {reservation.guestFirstName[0]}{reservation.guestLastName[0]}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium">{reservation.guestFirstName} {reservation.guestLastName}</p>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {reservation.guestMobileNumber}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Home className="w-4 h-4 text-muted-foreground" />
                    <span>Room {reservation.roomNumber}</span>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Vehicle Info */}
              <div className="space-y-4">
                <h3 className="font-heading font-semibold text-lg">Vehicle Details</h3>
                <div className="bg-secondary rounded-lg p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <Car className="w-5 h-5 text-primary" />
                    <span className="font-medium">
                      {reservation.vehicleColor} {reservation.vehicleMake} {reservation.vehicleModel}
                    </span>
                  </div>
                  <p className="text-lg font-mono font-bold tracking-wider break-all">
                    {reservation.licensePlate}
                  </p>
                </div>
              </div>

              <Separator />

              {/* Duration & Billing */}
              <div className="space-y-4">
                <h3 className="font-heading font-semibold text-lg">Reservation Details</h3>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span>
                      {format(reservation.startDatetime, 'MMM d, h:mm a')} → {format(reservation.endDatetime, 'MMM d, h:mm a')}
                    </span>
                  </div>
                  {reservation.totalAmount != null && (
                    <div className="flex items-center gap-2 text-sm">
                      <CreditCard className="w-4 h-4 text-muted-foreground" />
                      <span>
                        {reservation.checkedOut ? 'Final Total' : 'Estimated Total'}: <strong>${reservation.totalAmount.toFixed(2)}</strong>
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <Separator />

              {/* Actions */}
              <div className="flex flex-col gap-2">
                {(spot.status === PARKING_SPOT_STATUS.OCCUPIED || spot.status === PARKING_SPOT_STATUS.RESERVED) && (
                  <Button 
                    onClick={() => onCheckOut?.(spot)}
                    className="w-full"
                    variant="default"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Check Out Guest
                  </Button>
                )}
                <div className="flex gap-2">
                  <Button 
                    onClick={() => onEdit?.(spot)}
                    variant="outline" 
                    className="flex-1"
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                  <Button 
                    variant="outline" 
                    className="flex-1"
                    onClick={() => onReassign?.(spot)}
                  >
                    <ArrowRightLeft className="w-4 h-4 mr-2" />
                    Reassign
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <Car className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                {spot.status === PARKING_SPOT_STATUS.AVAILABLE 
                  ? 'This spot is available for booking'
                  : 'This spot is currently out of service'}
              </p>
              {spot.status === PARKING_SPOT_STATUS.AVAILABLE && (
                <Button className="mt-4" onClick={() => onEdit?.(spot)}>
                  Create Reservation
                </Button>
              )}
            </div>
          )}

          {/* Admin Controls for Spot Status */}
          {isAdmin && !reservation && (
             <div className="pt-4 border-t">
               <h4 className="text-sm font-semibold mb-3">Admin Controls</h4>
               
               {spot.status === PARKING_SPOT_STATUS.AVAILABLE && (
                 <Button 
                   variant="destructive" 
                   className="w-full"
                   onClick={() => onStatusChange?.(spot, PARKING_SPOT_STATUS.OUT_OF_SERVICE)}
                 >
                   <Ban className="w-4 h-4 mr-2" />
                   Mark Out of Service
                 </Button>
               )}

               {spot.status === PARKING_SPOT_STATUS.OUT_OF_SERVICE && (
                 <Button 
                   className="w-full bg-green-600 hover:bg-green-700"
                   onClick={() => onStatusChange?.(spot, PARKING_SPOT_STATUS.AVAILABLE)}
                 >
                   <CheckCircle className="w-4 h-4 mr-2" />
                   Mark Available
                 </Button>
               )}
             </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
