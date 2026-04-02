import { CheckCircle2, Car, Clock, CircleOff } from 'lucide-react';

const legendItems = [
  { status: 'Available', color: 'bg-spot-available', icon: CheckCircle2 },
  { status: 'Occupied', color: 'bg-spot-occupied', icon: Car },
  { status: 'Reserved', color: 'bg-spot-reserved', icon: Clock },
  { status: 'Out of Service', color: 'bg-spot-out-of-service', icon: CircleOff },
];

export function SpotLegend() {
  return (
    <div className="flex flex-wrap gap-4 md:gap-6">
      {legendItems.map(({ status, color, icon: Icon }) => (
        <div key={status} className="flex items-center gap-2">
          <div className={`w-4 h-4 rounded ${color}`} />
          <Icon className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">{status}</span>
        </div>
      ))}
    </div>
  );
}
