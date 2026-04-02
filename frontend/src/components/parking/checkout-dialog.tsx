import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { AlertCircle, DollarSign, Clock, CheckCircle } from 'lucide-react';
import { ParkingSpot } from '@/types/parking';

interface CheckoutDialogProps {
  spot: ParkingSpot | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function CheckoutDialog({ spot, open, onOpenChange, onConfirm }: CheckoutDialogProps) {
  const [finalAmount, setFinalAmount] = useState<number>(0);
  const [lateFee, setLateFee] = useState<number>(0);
  const [isLate, setIsLate] = useState<boolean>(false);

  useEffect(() => {
    if (!spot?.reservation) return;

    const reservation = spot.reservation;
    const originalAmount = reservation.totalAmount || 0;
    const scheduledEnd = new Date(reservation.endDatetime);
    const currentTime = new Date();

    // Calculate overtime
    const overtimeMs = currentTime.getTime() - scheduledEnd.getTime();
    const overtimeHours = overtimeMs / (1000 * 60 * 60);

    // Grace period: 1 hour
    const GRACE_PERIOD_HOURS = 1;
    const billableOvertimeHours = Math.max(0, overtimeHours - GRACE_PERIOD_HOURS);

    // Calculate late fee (hourly rate, default $5/hour)
    const hourlyRate = 5; // TODO: Get from reservation or settings
    const calculatedLateFee = billableOvertimeHours > 0 ? billableOvertimeHours * hourlyRate : 0;

    setLateFee(calculatedLateFee);
    setFinalAmount(originalAmount + calculatedLateFee);
    setIsLate(overtimeHours > GRACE_PERIOD_HOURS);
  }, [spot]);

  if (!spot?.reservation) return null;

  const reservation = spot.reservation;
  const originalAmount = reservation.totalAmount || 0;
  const scheduledEnd = new Date(reservation.endDatetime);
  const isWithinGracePeriod = !isLate && new Date() > scheduledEnd;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl font-heading">Checkout Confirmation</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Guest Info */}
          <div className="bg-muted p-3 rounded-lg">
            <p className="font-semibold">{reservation.guestFirstName} {reservation.guestLastName}</p>
            <p className="text-sm text-muted-foreground">Spot #{spot.spotNumber}</p>
          </div>

          <Separator />

          {/* Billing Breakdown */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Original Amount</span>
              <span className="font-medium">${originalAmount.toFixed(2)}</span>
            </div>

            {isWithinGracePeriod && (
              <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 p-2 rounded">
                <CheckCircle className="w-4 h-4" />
                <span>Within grace period - no late fee</span>
              </div>
            )}

            {isLate && (
              <>
                <div className="flex justify-between items-center text-orange-600">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    <span className="text-sm">Late Fee</span>
                  </div>
                  <span className="font-medium">+${lateFee.toFixed(2)}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Checked out after scheduled time (1-hour grace period applied)
                </p>
              </>
            )}

            <Separator />

            <div className="flex justify-between items-center text-lg font-bold">
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-primary" />
                <span>Total to Collect</span>
              </div>
              <span className="text-primary">${finalAmount.toFixed(2)}</span>
            </div>
          </div>

          {/* Time Info */}
          <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg">
            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-blue-600 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-blue-900">Scheduled End: {scheduledEnd.toLocaleString()}</p>
                <p className="text-blue-700">Current Time: {new Date().toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={onConfirm} className="min-w-32">
            Confirm Checkout
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
