import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { format } from "date-fns";

interface ReservationLike {
  id: string;
  guest_first_name: string;
  guest_last_name: string;
  guest_mobile_number: string;
  start_datetime: string;
  end_datetime: string;
  spot_id?: string | null;
  total_amount?: number | null;
  checked_out: boolean;
}

interface JsPdfWithLastTable extends jsPDF {
  lastAutoTable?: { finalY: number };
}

export interface ReportData {
  reportType: "comprehensive";
  dateRange: {
    start: Date;
    end: Date;
  };
  summary: {
    totalRevenue: number;
    activeReservations: number;
    totalReservations: number;
    occupancyPercentage: number;
    averageDurationHours: number;
  };
  revenueByDay: { date: string; revenue: number }[];
  spotUsage: { spot_number: number; usage_count: number; revenue: number }[];
  longTermParkers: ReservationLike[];
  reservations: ReservationLike[];
}

export const generateReportFilename = (type: string, format: string) => {
  const dateStr = new Date().toISOString().split("T")[0];
  // Map format to proper file extension
  const extension = format === 'excel' ? 'xlsx' : format;
  return `parking_report_${type}_${dateStr}.${extension}`;
};

export const exportToPDF = (data: ReportData, filename: string) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  // Title
  doc.setFontSize(22);
  doc.setTextColor(40, 40, 40);
  doc.text("Comprehensive Parking Report", 14, 22);

  doc.setFontSize(11);
  doc.setTextColor(100, 100, 100);
  doc.text(
    `Period: ${format(data.dateRange.start, "MMM d, yyyy")} - ${format(
      data.dateRange.end,
      "MMM d, yyyy"
    )}`,
    14,
    30
  );

  // 1. Summary Statistics
  doc.setFontSize(14);
  doc.setTextColor(0, 0, 0);
  doc.text("Executive Summary", 14, 45);

  const summaryData = [
    ["Total Revenue", `$${data.summary.totalRevenue.toFixed(2)}`],
    ["Total Reservations", data.summary.totalReservations.toString()],
    ["Occupancy Rate", `${data.summary.occupancyPercentage.toFixed(1)}%`],
    ["Avg Duration", `${data.summary.averageDurationHours.toFixed(1)} hrs`],
    ["Long-Term Parkers", data.longTermParkers.length.toString()],
  ];

  autoTable(doc, {
    startY: 50,
    head: [["Metric", "Value"]],
    body: summaryData,
    theme: 'striped',
    headStyles: { fillColor: [66, 66, 66] },
    columnStyles: { 0: { fontStyle: 'bold' } },
    margin: { left: 14, right: 14 },
  });

  let currentY = ((doc as JsPdfWithLastTable).lastAutoTable?.finalY ?? 65) + 15;

  // 2. Daily Revenue Table
  doc.text("Daily Revenue Trend", 14, currentY);
  const revenueRows = data.revenueByDay.map(d => [d.date, `$${d.revenue.toFixed(2)}`]);
  
  autoTable(doc, {
    startY: currentY + 5,
    head: [["Date", "Revenue"]],
    body: revenueRows,
    theme: 'grid',
    headStyles: { fillColor: [41, 128, 185] },
  });

  currentY = ((doc as JsPdfWithLastTable).lastAutoTable?.finalY ?? currentY) + 15;

  // 3. Top Spot Usage
  // Check if we need a new page
  if (currentY > 200) {
      doc.addPage();
      currentY = 20;
  }
  
  doc.text("Top Parking Spots Usage", 14, currentY);
  const spotRows = data.spotUsage.slice(0, 10).map(s => [
      `Spot #${s.spot_number}`,
      s.usage_count.toString(),
      `$${s.revenue.toFixed(2)}`
  ]);

  autoTable(doc, {
    startY: currentY + 5,
    head: [["Spot Number", "Usage Count", "Revenue"]],
    body: spotRows,
    theme: 'grid',
    headStyles: { fillColor: [39, 174, 96] },
  });
  
  currentY = ((doc as JsPdfWithLastTable).lastAutoTable?.finalY ?? currentY) + 15;

  // 4. Long Term Parkers
  if (data.longTermParkers.length > 0) {
    if (currentY > 200) {
        doc.addPage();
        currentY = 20;
    }
    doc.text("Long-Term Parkers (>3 Days)", 14, currentY);
    const longTermRows = data.longTermParkers.map(r => [
        `${r.guest_first_name} ${r.guest_last_name}`,
        format(new Date(r.start_datetime), "MMM d HH:mm"),
        format(new Date(r.end_datetime), "MMM d HH:mm"),
        `$${(r.total_amount || 0).toFixed(2)}`
    ]);

    autoTable(doc, {
        startY: currentY + 5,
        head: [["Guest", "Start", "End", "Amount"]],
        body: longTermRows,
        theme: 'striped',
        headStyles: { fillColor: [192, 57, 43] },
    });
    currentY = ((doc as JsPdfWithLastTable).lastAutoTable?.finalY ?? currentY) + 15;
  }

  // 5. Full Reservation List (Start on new page)
  doc.addPage();
  doc.text("Full Reservation Log", 14, 20);
  
  const allReservationRows = data.reservations.map((res) => [
    `${res.guest_first_name} ${res.guest_last_name}`,
    res.guest_mobile_number,
    format(new Date(res.start_datetime), "MM/dd HH:mm"),
    format(new Date(res.end_datetime), "MM/dd HH:mm"),
    res.spot_id ? `#${res.spot_id}` : 'N/A', // Assuming spot_id matches spot number or close enough for report
    `$${(res.total_amount || 0).toFixed(2)}`,
    res.checked_out ? "Out" : "In",
  ]);

  autoTable(doc, {
    startY: 25,
    head: [["Guest Name", "Mobile", "Start", "End", "Spot", "Amount", "Status"]],
    body: allReservationRows,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [44, 62, 80] },
  });

  doc.save(filename);
};

export const exportToExcel = (data: ReportData, filename: string) => {
  try {
    const wb = XLSX.utils.book_new();

    // 1. Summary Sheet
    const summaryData = [
      ["Comprehensive Report"],
      ["Start Date", format(data.dateRange.start, "yyyy-MM-dd")],
      ["End Date", format(data.dateRange.end, "yyyy-MM-dd")],
      [],
      ["Metric", "Value"],
      ["Total Revenue", data.summary.totalRevenue],
      ["Total Reservations", data.summary.totalReservations],
      ["Occupancy Rate", data.summary.occupancyPercentage / 100], // Excel percentage format friendly
      ["Avg Duration (Hours)", data.summary.averageDurationHours],
      ["Long-Term Parkers", data.longTermParkers.length]
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, "Summary");

    // 2. Daily Revenue Sheet
    const wsDaily = XLSX.utils.json_to_sheet(data.revenueByDay);
    XLSX.utils.book_append_sheet(wb, wsDaily, "Daily Revenue");

    // 3. Spot Usage Sheet
    const wsSpots = XLSX.utils.json_to_sheet(data.spotUsage);
    XLSX.utils.book_append_sheet(wb, wsSpots, "Spot Usage");

    // 4. Long Term Sheet
    if (data.longTermParkers.length > 0) {
        const longTermFormatted = data.longTermParkers.map(r => ({
            Guest: `${r.guest_first_name} ${r.guest_last_name}`,
            Mobile: r.guest_mobile_number,
            Start: r.start_datetime,
            End: r.end_datetime,
            Amount: r.total_amount
        }));
        const wsLongTerm = XLSX.utils.json_to_sheet(longTermFormatted);
        XLSX.utils.book_append_sheet(wb, wsLongTerm, "Long Term Parkers");
    }

    // 5. All Reservations Sheet
    const allReservationsFormatted = data.reservations.map(r => ({
        ...r,
        guest_name: `${r.guest_first_name} ${r.guest_last_name}`
    }));
    const wsAll = XLSX.utils.json_to_sheet(allReservationsFormatted);
    XLSX.utils.book_append_sheet(wb, wsAll, "All Reservations");

    // Validate workbook
    if (!wb.SheetNames || wb.SheetNames.length === 0) {
      throw new Error("Workbook has no sheets");
    }

    // Try to write the file
    try {
      XLSX.writeFile(wb, filename);
    } catch (writeError) {
      // Fallback: Use blob download method
      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = filename;
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  } catch (error) {
    console.error("Excel export failed:", error);
    throw error; // Re-throw to be caught by the calling function
  }
};

export const exportToCSV = (data: ReportData, filename: string) => {
    // For CSV, comprehensive structured data is hard to represent in a single file.
    // We will export the main Reservations list but properly flattened.
    // Ideally, for CSV user just wants the raw data dump.
    
    const headers = [
        "Guest Name", "Mobile", "Start Date", "End Date", "Spot ID", "Amount", "Status", "Is Long Term"
    ];

    const isLongTermMap = new Set(data.longTermParkers.map(l => l.id));

    const rows = data.reservations.map(res => [
        `"${res.guest_first_name} ${res.guest_last_name}"`,
        `"${res.guest_mobile_number}"`,
        `"${res.start_datetime}"`,
        `"${res.end_datetime}"`,
        `"${res.spot_id || ''}"`,
        (res.total_amount || 0).toFixed(2),
        `"${res.checked_out ? "Checked Out" : "Active"}"`,
        isLongTermMap.has(res.id) ? "Yes" : "No"
    ]);

    const csvContent = [
        headers.join(","),
        ...rows.map(r => r.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", filename);
        link.style.visibility = "hidden";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
};
