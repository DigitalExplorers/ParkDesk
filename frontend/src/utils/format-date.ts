import { format } from "date-fns";

export const safeFormatDate = (
    dateString: string,
    formatStr: string
): string => {
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) {
            return "Invalid Date";
        }
        return format(date, formatStr);
    } catch (error) {
        return "Invalid Date";
    }
};
