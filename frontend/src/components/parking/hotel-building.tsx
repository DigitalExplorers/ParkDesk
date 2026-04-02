import { Building2, DoorOpen, Utensils, Dumbbell, Waves } from "lucide-react";

export const HotelBuilding = () => {
    return (
        <div className="building-block rounded-2xl p-6 min-w-[300px] min-h-[200px] flex flex-col items-center justify-center gap-4">
            <Building2 className="w-12 h-12 text-primary" />
            <h2 className="text-xl font-bold text-foreground">Grand Hotel</h2>

            {/* Building sections */}
            <div className="flex gap-6 text-muted-foreground">
                <div className="flex flex-col items-center gap-1">
                    <DoorOpen className="w-5 h-5" />
                    <span className="text-xs">Lobby</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                    <Utensils className="w-5 h-5" />
                    <span className="text-xs">Restaurant</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                    <Dumbbell className="w-5 h-5" />
                    <span className="text-xs">Gym</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                    <Waves className="w-5 h-5" />
                    <span className="text-xs">Pool</span>
                </div>
            </div>
        </div>
    );
};
