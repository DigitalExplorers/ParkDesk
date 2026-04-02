const DEFAULT_PARKING_RATE = 20;

export const PARKING_SPOT_STATUS = {
  AVAILABLE: 'AVAILABLE',
  OCCUPIED: 'OCCUPIED',
  RESERVED: 'RESERVED',
  OUT_OF_SERVICE: 'OUT_OF_SERVICE',
} as const;

export const UI_SPOT_STATUS = {
  ...PARKING_SPOT_STATUS,
  DISABLED: 'disabled',
} as const;

export type BackendSpotStatus = typeof PARKING_SPOT_STATUS[keyof typeof PARKING_SPOT_STATUS];

export type ParkingSpotStatusType = typeof UI_SPOT_STATUS[keyof typeof UI_SPOT_STATUS];

export { DEFAULT_PARKING_RATE };