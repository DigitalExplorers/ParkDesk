/**
 * Billing Calculator Utility
 * 
 * Centralized logic for calculating parking fees based on different billing modes
 * and handling late departure charges.
 */

const GRACE_PERIOD_HOURS = 1;
const HOURS_PER_DAY = 24;
const MS_PER_HOUR = 60 * 60 * 1000;

export enum BillingMode {
    DAILY = 'DAILY',
    HOURLY = 'HOURLY'
}

/**
 * Calculate total using flat daily rate (rounds up partial days)
 * @param startDate - Reservation start datetime
 * @param endDate - Reservation end datetime
 * @param dailyRate - Daily rate amount
 * @returns Total amount for daily billing
 */
export function calculateDailyRate(
    startDate: Date,
    endDate: Date,
    dailyRate: number
): number {
    const durationMs = endDate.getTime() - startDate.getTime();
    const durationDays = durationMs / (HOURS_PER_DAY * MS_PER_HOUR);

    // Round up partial days (e.g., 1.5 days = 2 days charged)
    const billableDays = Math.max(1, Math.ceil(durationDays));

    return billableDays * dailyRate;
}

/**
 * Calculate total using prorated hourly rate
 * @param startDate - Reservation start datetime
 * @param endDate - Reservation end datetime
 * @param hourlyRate - Hourly rate amount
 * @returns Total amount for hourly billing
 */
export function calculateHourlyRate(
    startDate: Date,
    endDate: Date,
    hourlyRate: number
): number {
    const durationMs = endDate.getTime() - startDate.getTime();
    const durationHours = durationMs / MS_PER_HOUR;

    // Minimum 1 hour charge
    const billableHours = Math.max(1, durationHours);

    return billableHours * hourlyRate;
}

/**
 * Calculate late fee for checkout beyond scheduled time
 * Uses hourly rate for both DAILY and HOURLY billing modes
 * Includes 1-hour grace period
 * 
 * @param scheduledEnd - Scheduled end datetime
 * @param actualEnd - Actual checkout datetime
 * @param hourlyRate - Hourly rate for late fees
 * @returns Late fee amount (0 if within grace period)
 */
export function calculateLateFee(
    scheduledEnd: Date,
    actualEnd: Date,
    hourlyRate: number
): number {
    const overtimeMs = actualEnd.getTime() - scheduledEnd.getTime();

    // No late fee if checked out early or on time
    if (overtimeMs <= 0) {
        return 0;
    }

    const overtimeHours = overtimeMs / MS_PER_HOUR;

    // Apply grace period
    const billableOvertimeHours = Math.max(0, overtimeHours - GRACE_PERIOD_HOURS);

    return billableOvertimeHours * hourlyRate;
}

/**
 * Calculate total amount for a reservation
 * @param startDate - Reservation start datetime
 * @param endDate - Reservation end datetime (scheduled)
 * @param billingMode - DAILY or HOURLY billing mode
 * @param dailyRate - Daily rate amount
 * @param hourlyRate - Hourly rate amount
 * @param actualCheckoutDate - Optional actual checkout datetime (for late fees)
 * @returns Object with baseAmount, lateFee, and totalAmount
 */
export function calculateTotalAmount(
    startDate: Date,
    endDate: Date,
    billingMode: BillingMode,
    dailyRate: number,
    hourlyRate: number,
    actualCheckoutDate?: Date
): {
    baseAmount: number;
    lateFee: number;
    totalAmount: number;
} {
    // Calculate base amount based on billing mode
    const baseAmount = billingMode === BillingMode.DAILY
        ? calculateDailyRate(startDate, endDate, dailyRate)
        : calculateHourlyRate(startDate, endDate, hourlyRate);

    // Calculate late fee if actual checkout provided
    const lateFee = actualCheckoutDate
        ? calculateLateFee(endDate, actualCheckoutDate, hourlyRate)
        : 0;

    const totalAmount = baseAmount + lateFee;

    return {
        baseAmount,
        lateFee,
        totalAmount
    };
}

/**
 * Calculate duration in days (for display purposes)
 */
export function getDurationInDays(startDate: Date, endDate: Date): number {
    const durationMs = endDate.getTime() - startDate.getTime();
    return durationMs / (HOURS_PER_DAY * MS_PER_HOUR);
}

/**
 * Calculate duration in hours (for display purposes)
 */
export function getDurationInHours(startDate: Date, endDate: Date): number {
    const durationMs = endDate.getTime() - startDate.getTime();
    return durationMs / MS_PER_HOUR;
}
