import { BackendSpotStatus } from '@/utils/constants';

export type SpotStatus = BackendSpotStatus;

export interface ParkingSpot {
  id: string;
  spotNumber: number;
  status: SpotStatus;
  reservation?: ParkingReservation;
}

export interface ParkingReservation {
  id: string;
  guestFirstName: string;
  guestLastName: string;
  guestMobileNumber: string;
  reservationNumber?: string;
  roomNumber?: string;
  vehicleMake?: string;
  vehicleModel?: string;
  vehicleColor?: string;
  licensePlate?: string;
  startDatetime: Date;
  endDatetime: Date;
  spotId: string;
  rate?: number;
  totalAmount?: number;
  checkedOut: boolean;
  billingMode?: 'DAILY' | 'HOURLY';
}

export interface DailyReport {
  date: string;
  spotsSold: number;
  revenue: number;
  occupancyPercentage: number;
}
