import { ParkingSpot } from '@/types/parking';
import { Card, CardContent } from '@/components/ui/card';
import { Car, CheckCircle2, Clock, CircleOff, DollarSign } from 'lucide-react';
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@apollo/client/react";
import { GET_DASHBOARD_STATS } from "@/graphql/queries";
import { ComprehensiveReport, Role } from "@/types/graphql-types";
import { PARKING_SPOT_STATUS } from "@/utils/constants";

interface DashboardStatsProps {
  spots: ParkingSpot[];
}

export function DashboardStats({ spots }: DashboardStatsProps) {
  const { role } = useAuth();

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const { data: reportData } = useQuery<{ comprehensiveReport: ComprehensiveReport }>(
      GET_DASHBOARD_STATS,
      {
          variables: { 
              start: startOfDay.toISOString(),
              end: endOfDay.toISOString()
          },
      }
  );

  const stats = {
      total: spots.length,
      available: spots.filter((s) => s.status === PARKING_SPOT_STATUS.AVAILABLE).length,
      occupied: spots.filter((s) => s.status === PARKING_SPOT_STATUS.OCCUPIED).length,
      reserved: spots.filter((s) => s.status === PARKING_SPOT_STATUS.RESERVED).length,
      outOfService: spots.filter((s) => s.status === PARKING_SPOT_STATUS.OUT_OF_SERVICE).length,
  };

  const dailyRevenue = reportData?.comprehensiveReport?.total_revenue || 0;
  const activeSpots = stats.total - stats.outOfService;
  const occupancyRate =
      activeSpots > 0 ? Math.round((stats.occupied / activeSpots) * 100) : 0;

  const statCards = [
      {
          label: "Available",
          value: stats.available,
          icon: CheckCircle2,
          color: "text-spot-available",
          bg: "bg-spot-available/10",
      },
      {
          label: "Occupied",
          value: stats.occupied,
          icon: Car,
          color: "text-spot-occupied",
          bg: "bg-spot-occupied/10",
      },
      {
          label: "Reserved",
          value: stats.reserved,
          icon: Clock,
          color: "text-spot-reserved",
          bg: "bg-spot-reserved/10",
      },
      {
          label: "Out of Service",
          value: stats.outOfService,
          icon: CircleOff,
          color: "text-spot-out-of-service",
          bg: "bg-spot-out-of-service/10",
      },
  ];

  const showRevenue = role === Role.ADMIN || role === Role.SUPER_ADMIN;

  return (
      <div
          className={`grid grid-cols-2 md:grid-cols-4 ${
              showRevenue ? "lg:grid-cols-6" : "lg:grid-cols-5"
          } gap-4`}
      >
          {statCards.map(({ label, value, icon: Icon, color, bg }) => (
              <Card key={label} className="shadow-card">
                  <CardContent className="p-4">
                      <div
                          className={`w-10 h-10 rounded-lg ${bg} flex items-center justify-center mb-3`}
                      >
                          <Icon className={`w-5 h-5 ${color}`} />
                      </div>
                      <p className="text-2xl font-heading font-bold">{value}</p>
                      <p className="text-sm text-muted-foreground">{label}</p>
                  </CardContent>
              </Card>
          ))}

          {showRevenue && (
              <Card className="shadow-card">
                  <CardContent className="p-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                          <DollarSign className="w-5 h-5 text-primary" />
                      </div>
                      <p className="text-2xl font-heading font-bold">
                          ${dailyRevenue.toFixed(2)}
                      </p>
                      <p className="text-sm text-muted-foreground">
                          Today's Revenue
                      </p>
                  </CardContent>
              </Card>
          )}

          <Card className="shadow-card">
              <CardContent className="p-4">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                      <span className="text-primary font-bold">%</span>
                  </div>
                  <p className="text-2xl font-heading font-bold">
                      {occupancyRate}%
                  </p>
                  <p className="text-sm text-muted-foreground">
                      Occupancy Rate
                  </p>
              </CardContent>
          </Card>
      </div>
  );
}
