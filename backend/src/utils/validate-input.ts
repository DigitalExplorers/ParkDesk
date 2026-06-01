import { BadRequestError } from "./errors";

type FieldLimit = { value: string | null | undefined; max: number };

export function validateStringLengths(fields: Record<string, FieldLimit>): void {
    for (const [field, { value, max }] of Object.entries(fields)) {
        if (value && value.length > max) {
            throw new BadRequestError(
                `${field} must not exceed ${max} characters`
            );
        }
    }
}
