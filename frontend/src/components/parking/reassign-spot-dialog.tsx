import { useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { ArrowRightLeft, AlertCircle } from 'lucide-react';
import { ParkingSpot, GuestParkingRecord } from '@/types/graphql-types';
import { UPDATE_RESERVATION } from '@/graphql/mutations'; // I need to ensure this is exported
import { extractGraphQLError } from '@/lib/error-handler';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface ReassignSpotDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reservation: {
    id: string;
    spotId: string;
    spotNumber: number;
    startDatetime: Date;
    endDatetime: Date;
    guestName: string;
  } | null;
  allSpots: ParkingSpot[];
  allReservations: GuestParkingRecord[];
  onSuccess: () => void;
}

export function ReassignSpotDialog({ 
  open, 
  onOpenChange, 
  reservation, 
  allSpots, 
  allReservations,
  onSuccess 
}: ReassignSpotDialogProps) {
  const [selectedSpotId, setSelectedSpotId] = useState<string>('');
  const { toast } = useToast();
  const [updateReservation, { loading }] = useMutation(UPDATE_RESERVATION);

  if (!reservation) return null;

  // Filter spots available during the reservation time
  const availableSpots = allSpots.filter(spot => {
    // Exclude the current spot
    if (spot.id === reservation.spotId) return false;

    // Exclude out of service spots
    if (spot.status === 'OUT_OF_SERVICE') return false;

    // Check for overlaps with other active reservations
    const hasOverlap = allReservations.some(res => {
      // Skip the current reservation itself
      if (res.id === reservation.id) return false;
      // Skip if reservation is for a different spot
      if (res.spot_id !== spot.id) return false;
      // Skip if checked out
      if (res.checked_out) return false;

      const resStart = new Date(res.start_datetime);
      const resEnd = new Date(res.end_datetime);
      const myStart = reservation.startDatetime;
      const myEnd = reservation.endDatetime;

      // Check overlap: (StartA < EndB) and (EndA > StartB)
      return (resStart < myEnd) && (resEnd > myStart);
    });

    return !hasOverlap;
  });

  const handleReassign = async () => {
    if (!selectedSpotId) return;

    try {
      await updateReservation({
        variables: {
          id: reservation.id,
          parkingSpotId: selectedSpotId
        }
      });

      toast({
        title: "Reservation Reassigned",
        description: `Reservation moved to spot #${allSpots.find(s => s.id === selectedSpotId)?.spot_number}.`,
      });

      onSuccess();
      onOpenChange(false);
      setSelectedSpotId('');
    } catch (error) {
      const { message } = extractGraphQLError(error);
      toast({
        title: "Reassignment Failed",
        description: message,
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5" />
            Reassign Spot
          </DialogTitle>
          <DialogDescription>
            Move <strong>{reservation.guestName}</strong> from Spot #{reservation.spotNumber} to another available spot.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-4">
            <div className="bg-muted p-3 rounded-md text-sm space-y-1">
                <p><strong>Time:</strong> {format(reservation.startDatetime, 'MMM d, h:mm a')} - {format(reservation.endDatetime, 'MMM d, h:mm a')}</p>
            </div>

            <div className="space-y-2">
                <Label>Select New Spot</Label>
                <Select value={selectedSpotId} onValueChange={setSelectedSpotId}>
                <SelectTrigger>
                    <SelectValue placeholder="Select a spot..." />
                </SelectTrigger>
                <SelectContent>
                    {availableSpots.length === 0 ? (
                        <div className="p-2 text-sm text-muted-foreground text-center">No other spots available for this time</div>
                    ) : (
                        availableSpots.map(spot => (
                            <SelectItem key={spot.id} value={spot.id}>
                                Spot #{spot.spot_number}
                            </SelectItem>
                        ))
                    )}
                </SelectContent>
                </Select>
            </div>
            
            {availableSpots.length > 0 && !selectedSpotId && (
                 <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-50 p-2 rounded">
                    <AlertCircle className="w-4 h-4" />
                    Please select a spot to proceed.
                 </div>
            )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleReassign} disabled={!selectedSpotId || loading}>
            {loading ? 'Reassigning...' : 'Confirm Reassignment'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
