import { Download, Printer, QrCode as QrCodeIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

interface QRCodeDisplayProps {
  qrCode: string;
  reservationId: string;
  guestName: string;
  spotNumber?: number;
}

export function QRCodeDisplay({ qrCode, reservationId, guestName, spotNumber }: QRCodeDisplayProps) {
  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = qrCode;
    link.download = `reservation-${reservationId}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Parking Reservation QR Code</title>
            <style>
              body {
                font-family: Arial, sans-serif;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                min-height: 100vh;
                margin: 0;
                padding: 20px;
              }
              .qr-container {
                text-align: center;
                border: 2px solid #333;
                padding: 30px;
                border-radius: 8px;
              }
              h1 {
                margin: 0 0 10px 0;
                font-size: 24px;
              }
              p {
                margin: 5px 0;
                color: #666;
              }
              img {
                margin: 20px 0;
                max-width: 300px;
              }
              @media print {
                body {
                  padding: 0;
                }
              }
            </style>
          </head>
          <body>
            <div class="qr-container">
              <h1>Parking Reservation</h1>
              <p><strong>Guest:</strong> ${guestName}</p>
              ${spotNumber ? `<p><strong>Spot:</strong> #${spotNumber}</p>` : ''}
              <p><strong>Reservation ID:</strong> ${reservationId}</p>
              <img src="${qrCode}" alt="Reservation QR Code" />
              <p>Scan this QR code to view reservation details</p>
            </div>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 250);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center gap-2">
          <QrCodeIcon className="w-5 h-5" />
          <CardTitle>Reservation QR Code</CardTitle>
        </div>
        <CardDescription>
          Scan this QR code to quickly access reservation details
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-center p-4 bg-white rounded-lg border">
          <img 
            src={qrCode} 
            alt="Reservation QR Code" 
            className="w-64 h-64"
          />
        </div>
        
        <Separator />
        
        <div className="space-y-2 text-sm text-muted-foreground">
          <p><strong>Guest:</strong> {guestName}</p>
          {spotNumber && <p><strong>Parking Spot:</strong> #{spotNumber}</p>}
          <p><strong>Reservation ID:</strong> {reservationId}</p>
        </div>
        
        <div className="flex gap-2 pt-2">
          <Button 
            variant="outline" 
            className="flex-1"
            onClick={handleDownload}
          >
            <Download className="w-4 h-4 mr-2" />
            Download
          </Button>
          <Button 
            variant="outline" 
            className="flex-1"
            onClick={handlePrint}
          >
            <Printer className="w-4 h-4 mr-2" />
            Print
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
