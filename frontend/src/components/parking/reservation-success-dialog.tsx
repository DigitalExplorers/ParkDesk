import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle2 } from 'lucide-react';
import { QRCodeDisplay } from './qr-code-display';

interface ReservationSuccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reservation: {
    id: string;
    guest_first_name: string;
    guest_last_name: string;
    qr_code?: string;
    spot_id?: string;
  };
  spotNumber?: number;
}

export function ReservationSuccessDialog({ 
  open, 
  onOpenChange, 
  reservation,
  spotNumber 
}: ReservationSuccessDialogProps) {
  const guestName = `${reservation.guest_first_name} ${reservation.guest_last_name}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 text-green-600">
            <CheckCircle2 className="w-6 h-6" />
            <DialogTitle className="text-2xl font-heading">Reservation Created!</DialogTitle>
          </div>
        </DialogHeader>

        <div className="space-y-4 pt-4">
          <p className="text-sm text-muted-foreground">
            Your parking reservation has been successfully created for <strong>{guestName}</strong>.
          </p>

          {reservation.qr_code && (
            <QRCodeDisplay
              qrCode={reservation.qr_code}
              reservationId={reservation.id}
              guestName={guestName}
              spotNumber={spotNumber}
            />
          )}

          <Button 
            onClick={() => onOpenChange(false)} 
            className="w-full"
          >
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
