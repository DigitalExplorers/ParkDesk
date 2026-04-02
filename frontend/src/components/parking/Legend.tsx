import { Car, Clock, Ban, Check } from "lucide-react";

const legendItems = [
    { status: "Available", icon: Check, colorClass: "bg-spot-available" },
    { status: "Occupied", icon: Car, colorClass: "bg-spot-occupied" },
    { status: "Reserved", icon: Clock, colorClass: "bg-spot-reserved" },
    { status: "Out of Service", icon: Ban, colorClass: "bg-spot-disabled" },
];

export const Legend = () => {
    return (
        <div className="flex flex-wrap gap-4 items-center justify-center p-4 bg-card rounded-xl border border-border">
            {legendItems.map((item) => (
                <div key={item.status} className="flex items-center gap-2">
                    <div
                        className={`w-6 h-6 rounded flex items-center justify-center ${item.colorClass}`}
                    >
                        <item.icon className="w-3 h-3 text-foreground" />
                    </div>
                    <span className="text-sm text-muted-foreground">
                        {item.status}
                    </span>
                </div>
            ))}
        </div>
    );
};
