import { useLazyQuery } from "@apollo/client/react";
import { useState, useEffect } from "react";
import { format, subDays } from "date-fns";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    LineChart,
    Line,
} from "recharts";
import {
    CalendarIcon,
    Download,
    FileText,
    TrendingUp,
    DollarSign,
    ParkingCircle,
    Loader2,
    Clock,
    Users,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { GET_COMPREHENSIVE_REPORT } from "@/graphql/queries";
import { ComprehensiveReport, Role } from "@/types/graphql-types";
import { safeFormatDate } from "@/utils/format-date";
import { toast } from "sonner";
import {
    exportToPDF,
    exportToExcel,
    exportToCSV,
    generateReportFilename,
    type ReportData,
} from "@/utils/export-utils";

const Reports = () => {
    const { isAdmin, role } = useAuth();
    const [startDate, setStartDate] = useState<Date>();
    const [endDate, setEndDate] = useState<Date>();
    const [isStartDateOpen, setIsStartDateOpen] = useState(false);
    const [isEndDateOpen, setIsEndDateOpen] = useState(false);
    const [exportFormat, setExportFormat] = useState("pdf");

    const [getComprehensiveReport, { data, loading, error }] = useLazyQuery<{
        comprehensiveReport: ComprehensiveReport;
    }>(GET_COMPREHENSIVE_REPORT);

    // Initial Report Load (Optional: could load current month by default)
    // For now, let user pick date.

    useEffect(() => {
        if (error) {
            toast.error(`Failed to generate report: ${error.message}`);
        }
    }, [error]);

    useEffect(() => {
        if (!data && !loading && !error) {
            const end = new Date();
            const start = subDays(end, 7);
            
            // Only set if not already set (though initially they are undefined)
            if (!startDate) setStartDate(start);
            if (!endDate) setEndDate(end);

            getComprehensiveReport({
                variables: {
                    start: start.toISOString(),
                    end: end.toISOString(),
                },
            });
        }
    }, [data, loading, error, getComprehensiveReport, startDate, endDate]);

    const reportData = data?.comprehensiveReport;

    const handleGenerateReport = () => {
        if (!startDate || !endDate) {
            toast.error("Please select both start and end dates");
            return;
        }

        if (startDate > endDate) {
            toast.error("Start date must be before end date");
            return;
        }

        getComprehensiveReport({
            variables: {
                start: startDate.toISOString(),
                end: endDate.toISOString(),
            },
        });
    };

    const handleExportReport = async () => {
        if (!reportData || !startDate || !endDate) {
            toast.error("Please generate a report first");
            return;
        }

        const exportData: ReportData = {
            reportType: "comprehensive",
            dateRange: {
                start: startDate,
                end: endDate,
            },
            summary: {
                totalRevenue: reportData.total_revenue,
                activeReservations: reportData.active_reservations,
                totalReservations: reportData.total_reservations,
                occupancyPercentage: reportData.occupancy_percentage,
                averageDurationHours: reportData.average_duration_hours,
            },
            revenueByDay: reportData.revenue_by_day,
            spotUsage: reportData.spot_usage,
            longTermParkers: reportData.long_term_parkers,
            reservations: reportData.reservations,
        };

        try {
            const filename = generateReportFilename("comprehensive", exportFormat);

            switch (exportFormat) {
                case "pdf":
                    exportToPDF(exportData, filename);
                    break;
                case "excel":
                    exportToExcel(exportData, filename);
                    break;
                case "csv":
                    exportToCSV(exportData, filename);
                    break;
                default:
                    toast.error("Invalid export format");
                    return;
            }

            toast.success(`Report exported as ${exportFormat.toUpperCase()}`);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Unknown error";
            console.error("Export error:", error);
            toast.error(`Failed to export report: ${errorMessage}`);
        }
    };

    if (loading) {
        return (
            <MainLayout>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
            </MainLayout>
        );
    }

    return (
        <MainLayout>
            <div className="p-6 lg:p-8 space-y-8 pt-16 lg:pt-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-heading font-bold">
                            Comprehensive Reports
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            Generate detailed insights on revenue, occupancy, and usage.
                        </p>
                    </div>
                </div>

                {/* Filters - Admin Only */}
                {isAdmin && (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end border-b pb-6">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Start Date
                            </label>
                            <Popover open={isStartDateOpen} onOpenChange={setIsStartDateOpen}>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            "w-full justify-start text-left font-normal",
                                            !startDate &&
                                                "text-muted-foreground"
                                        )}
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {startDate
                                            ? format(startDate, "PPP")
                                            : "Pick a date"}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent
                                    className="w-auto p-0"
                                    align="start"
                                >
                                    <Calendar
                                        mode="single"
                                        selected={startDate}
                                        onSelect={(date) => {
                                            setStartDate(date);
                                            setIsStartDateOpen(false);
                                        }}
                                        initialFocus
                                        className="pointer-events-auto"
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                End Date
                            </label>
                            <Popover open={isEndDateOpen} onOpenChange={setIsEndDateOpen}>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            "w-full justify-start text-left font-normal",
                                            !endDate &&
                                                "text-muted-foreground"
                                        )}
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {endDate
                                            ? format(endDate, "PPP")
                                            : "Pick a date"}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent
                                    className="w-auto p-0"
                                    align="start"
                                >
                                    <Calendar
                                        mode="single"
                                        selected={endDate}
                                        onSelect={(date) => {
                                            setEndDate(date);
                                            setIsEndDateOpen(false);
                                        }}
                                        initialFocus
                                        className="pointer-events-auto"
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>

                        <Button
                            className="w-full"
                            onClick={handleGenerateReport}
                            disabled={loading}
                        >
                            Generate View
                        </Button>

                        <div className="flex gap-2">
                            <Select
                                value={exportFormat}
                                onValueChange={setExportFormat}
                            >
                                <SelectTrigger className="w-[100px]">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="pdf">PDF</SelectItem>
                                    <SelectItem value="excel">Excel</SelectItem>
                                    <SelectItem value="csv">CSV</SelectItem>
                                </SelectContent>
                            </Select>
                            <Button
                                className="w-full"
                                variant="secondary"
                                onClick={handleExportReport}
                                disabled={!reportData}
                            >
                                <Download className="w-4 h-4 mr-2" />
                                Export
                            </Button>
                        </div>
                    </div>
                )}

                {!reportData && !loading && (
                    <div className="text-center py-12 text-muted-foreground">
                        {isAdmin 
                            ? "Select a date range and click \"Generate View\" to see report data."
                            : "Generating report..."
                        }
                    </div>
                )}

                {reportData && (
                    <div className="space-y-8">
                        {/* Summary Stats */}
                        <div className={cn(
                            "grid grid-cols-1 gap-4",
                            isAdmin ? "md:grid-cols-2 lg:grid-cols-5" : "md:grid-cols-2"
                        )}>
                            {isAdmin && (
                                <Card className="shadow-card">
                                    <CardContent className="p-6">
                                        <div className="flex flex-col gap-1">
                                            <span className="text-sm text-muted-foreground">Total Revenue</span>
                                            <span className="text-2xl font-bold font-heading text-primary">
                                                ${reportData.total_revenue.toFixed(2)}
                                            </span>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                            <Card className="shadow-card">
                                <CardContent className="p-6">
                                    <div className="flex flex-col gap-1">
                                        <span className="text-sm text-muted-foreground">Occupancy Rate</span>
                                        <span className="text-2xl font-bold font-heading text-blue-600">
                                            {reportData.occupancy_percentage.toFixed(1)}%
                                        </span>
                                    </div>
                                </CardContent>
                            </Card>
                            {isAdmin && (
                                <Card className="shadow-card">
                                    <CardContent className="p-6">
                                        <div className="flex flex-col gap-1">
                                            <span className="text-sm text-muted-foreground">Reservations</span>
                                            <span className="text-2xl font-bold font-heading">
                                                {reportData.total_reservations}
                                            </span>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                            <Card className="shadow-card">
                                <CardContent className="p-6">
                                    <div className="flex flex-col gap-1">
                                        <span className="text-sm text-muted-foreground">Avg Duration</span>
                                        <span className="text-2xl font-bold font-heading">
                                            {reportData.average_duration_hours.toFixed(1)}h
                                        </span>
                                    </div>
                                </CardContent>
                            </Card>
                             {isAdmin && (
                                 <Card className="shadow-card">
                                    <CardContent className="p-6">
                                        <div className="flex flex-col gap-1">
                                            <span className="text-sm text-muted-foreground">Active Now</span>
                                            <span className="text-2xl font-bold font-heading">
                                                {reportData.active_reservations}
                                            </span>
                                        </div>
                                    </CardContent>
                                </Card>
                             )}
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                             {/* Revenue Trend - Admin Only */}
                            {isAdmin && (
                                <Card className="shadow-card">
                                    <CardHeader>
                                        <CardTitle className="font-heading">Revenue Trend</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="h-[300px]">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={reportData.revenue_by_day}>
                                                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                                    <XAxis dataKey="date" className="text-xs" tickFormatter={(val) => format(new Date(val), "MMM d")} />
                                                    <YAxis className="text-xs" />
                                                    <Tooltip 
                                                        labelFormatter={(label) => format(new Date(label), "MMM d, yyyy")}
                                                        formatter={(value: number) => [`$${value.toFixed(2)}`, "Revenue"]}
                                                        contentStyle={{ borderRadius: "8px" }}
                                                    />
                                                    <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                            
                            {/* Top Spots */}
                            <Card className={cn("shadow-card", !isAdmin && "lg:col-span-2")}>
                                <CardHeader>
                                    <CardTitle className="font-heading">Top Performing Spots</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="h-[300px] overflow-y-auto pr-2">
                                        <Table>
                                             <TableHeader>
                                                <TableRow>
                                                    <TableHead>Spot #</TableHead>
                                                    <TableHead className="text-right">Usage</TableHead>
                                                    {isAdmin && <TableHead className="text-right">Revenue</TableHead>}
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {reportData.spot_usage.slice(0, 10).map((spot) => (
                                                    <TableRow key={spot.spot_number}>
                                                        <TableCell className="font-medium">#{spot.spot_number}</TableCell>
                                                        <TableCell className="text-right">{spot.usage_count}</TableCell>
                                                        {isAdmin && (
                                                            <TableCell className="text-right text-green-600 font-medium">${spot.revenue.toFixed(2)}</TableCell>
                                                        )}
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                         {/* Long Term Parkers */}
                         <Card className="shadow-card">
                            <CardHeader>
                                <CardTitle className="font-heading flex items-center gap-2">
                                    <Clock className="w-5 h-5 text-orange-500" />
                                    Long-Term Parkers ({">"}3 Days)
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {reportData.long_term_parkers.length > 0 ? (
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Guest</TableHead>
                                                <TableHead>Start Date</TableHead>
                                                <TableHead>End Date</TableHead>
                                                {isAdmin && <TableHead className="text-right">Total Amount</TableHead>}
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {reportData.long_term_parkers.map((parker) => (
                                                <TableRow key={parker.id}>
                                                    <TableCell className="font-medium">
                                                        {parker.guest_first_name} {parker.guest_last_name}
                                                        <div className="text-xs text-muted-foreground">{parker.guest_mobile_number}</div>
                                                    </TableCell>
                                                    <TableCell>{safeFormatDate(parker.start_datetime, "MMM d, yyyy HH:mm")}</TableCell>
                                                    <TableCell>{safeFormatDate(parker.end_datetime, "MMM d, yyyy HH:mm")}</TableCell>
                                                    {isAdmin && (
                                                        <TableCell className="text-right font-medium">
                                                            ${(parker.total_amount || 0).toFixed(2)}
                                                        </TableCell>
                                                    )}
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                ) : (
                                    <div className="text-center py-8 text-muted-foreground">
                                        No long-term reservations found in this period.
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                )}
            </div>
        </MainLayout>
    );
};

export default Reports;
