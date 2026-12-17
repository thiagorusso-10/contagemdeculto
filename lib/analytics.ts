import { Campus, Report } from '../types';
import { getReportInaKids, getReportTotal } from './summary';
import { formatServiceTime } from './utils';

export type AnalyticsPeriod = '8' | '12' | 'all';

export interface AnalyticsTrendPoint {
  date: string; // DD/MM
  fullDate: string; // YYYY-MM-DD
  total: number;
  adults: number;
  inaKids: number;
  visitors: number;
  volunteers: number;
  morningTotal: number;
  nightTotal: number;
  index: number;
}

export interface CampusComparisonItem {
  campus: Campus;
  total: number;
  sharePercent: number;
  previousTotal: number;
  growthPercent: number | null;
  isPending: boolean;
}

export interface ExecutiveSummary {
  activeTotal: number;
  previousTotal: number;
  growthPercent: number | null;
  averageTotal: number;
  vsAveragePercent: number | null;
  peakTotal: number;
  peakDateLabel: string | null;
  adults: number;
  inaKids: number;
  visitors: number;
  volunteers: number;
  visitorPercent: number;
  volunteerPercent: number;
}

export interface ShiftSplit {
  morningTotal: number;
  nightTotal: number;
  morningPercent: number;
  nightPercent: number;
  hasBothShifts: boolean;
}

export interface ExecutiveAnalyticsResult {
  hasData: boolean;
  trend: AnalyticsTrendPoint[];
  activeDate: string | null;
  activeDateLabel: string | null;
  isLatestSelected: boolean;
  latestDate: string | null;
  previousDate: string | null;
  previousDateLabel: string | null;
  summary: ExecutiveSummary;
  shiftSplit: ShiftSplit;
  campusComparison: CampusComparisonItem[];
  pendingCampuses: Campus[];
  submittedCampusCount: number;
  totalCampusCount: number;
}

interface BuildExecutiveAnalyticsInput {
  reports: Report[];
  campuses: Campus[];
  selectedCampusId?: string;
  period: AnalyticsPeriod;
  selectedDate?: string | null;
}

interface DailyAccumulator {
  total: number;
  adults: number;
  inaKids: number;
  visitors: number;
  volunteers: number;
  morningTotal: number;
  nightTotal: number;
}

function formatShortDate(isoDate: string): string {
  const [, month, day] = isoDate.split('-');
  return `${day}/${month}`;
}

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function buildExecutiveAnalytics({
  reports,
  campuses,
  selectedCampusId,
  period,
  selectedDate,
}: BuildExecutiveAnalyticsInput): ExecutiveAnalyticsResult {
  const normalizedCampusId = selectedCampusId || undefined;
  const scopedReports = normalizedCampusId
    ? reports.filter(r => r.campusId === normalizedCampusId)
    : reports;

  if (scopedReports.length === 0) {
    return {
      hasData: false,
      trend: [],
      activeDate: null,
      activeDateLabel: null,
      isLatestSelected: true,
      latestDate: null,
      previousDate: null,
      previousDateLabel: null,
      summary: {
        activeTotal: 0,
        previousTotal: 0,
        growthPercent: null,
        averageTotal: 0,
        vsAveragePercent: null,
        peakTotal: 0,
        peakDateLabel: null,
        adults: 0,
        inaKids: 0,
        visitors: 0,
        volunteers: 0,
        visitorPercent: 0,
        volunteerPercent: 0,
      },
      shiftSplit: {
        morningTotal: 0,
        nightTotal: 0,
        morningPercent: 0,
        nightPercent: 0,
        hasBothShifts: false,
      },
      campusComparison: [],
      pendingCampuses: [],
      submittedCampusCount: 0,
      totalCampusCount: normalizedCampusId ? 1 : campuses.length,
    };
  }

  const dailyMap: Record<string, DailyAccumulator> = {};

  for (const report of scopedReports) {
    if (!dailyMap[report.date]) {
      dailyMap[report.date] = {
        total: 0,
        adults: 0,
        inaKids: 0,
        visitors: 0,
        volunteers: 0,
        morningTotal: 0,
        nightTotal: 0,
      };
    }

    const total = getReportTotal(report);
    const inaKids = getReportInaKids(report);
    const shiftLabel = formatServiceTime(report.time || '19:00');
    const isMorning = shiftLabel.includes('MANHÃ');

    dailyMap[report.date].total += total;
    dailyMap[report.date].adults += report.attendance.adults || 0;
    dailyMap[report.date].inaKids += inaKids;
    dailyMap[report.date].visitors += report.attendance.visitors || 0;
    dailyMap[report.date].volunteers += report.attendance.volunteers || 0;

    if (isMorning) {
      dailyMap[report.date].morningTotal += total;
    } else {
      dailyMap[report.date].nightTotal += total;
    }
  }

  const sortedDates = Object.keys(dailyMap).sort((a, b) => a.localeCompare(b));
  const periodDates =
    period === '8'
      ? sortedDates.slice(-8)
      : period === '12'
        ? sortedDates.slice(-12)
        : sortedDates;

  const trend: AnalyticsTrendPoint[] = periodDates.map((isoDate, index) => {
    const entry = dailyMap[isoDate];
    return {
      date: formatShortDate(isoDate),
      fullDate: isoDate,
      total: entry.total,
      adults: entry.adults,
      inaKids: entry.inaKids,
      visitors: entry.visitors,
      volunteers: entry.volunteers,
      morningTotal: entry.morningTotal,
      nightTotal: entry.nightTotal,
      index,
    };
  });

  const latestDate = periodDates[periodDates.length - 1];
  const activeDate =
    selectedDate && periodDates.includes(selectedDate) ? selectedDate : latestDate;
  const activeEntry = dailyMap[activeDate];

  const fullIndex = sortedDates.indexOf(activeDate);
  const previousDate = fullIndex > 0 ? sortedDates[fullIndex - 1] : null;
  const previousTotal = previousDate ? dailyMap[previousDate].total : 0;

  const growthPercent =
    previousDate && previousTotal > 0
      ? Math.round(((activeEntry.total - previousTotal) / previousTotal) * 100)
      : null;

  const periodTotalSum = trend.reduce((acc, item) => acc + item.total, 0);
  const averageTotal = trend.length > 0 ? Math.round(periodTotalSum / trend.length) : 0;
  const vsAveragePercent =
    averageTotal > 0
      ? Math.round(((activeEntry.total - averageTotal) / averageTotal) * 100)
      : null;

  let peakPoint = trend[0];
  for (const point of trend) {
    if (point.total > peakPoint.total) {
      peakPoint = point;
    }
  }

  const visitorPercent =
    activeEntry.total > 0 ? roundOneDecimal((activeEntry.visitors / activeEntry.total) * 100) : 0;
  const volunteerPercent =
    activeEntry.total > 0 ? roundOneDecimal((activeEntry.volunteers / activeEntry.total) * 100) : 0;

  const shiftTotal = activeEntry.morningTotal + activeEntry.nightTotal;
  const morningPercent =
    shiftTotal > 0 ? Math.round((activeEntry.morningTotal / shiftTotal) * 100) : 0;
  const nightPercent = shiftTotal > 0 ? 100 - morningPercent : 0;

  const campusComparison: CampusComparisonItem[] = [];
  const pendingCampuses: Campus[] = [];
  let submittedCampusCount = normalizedCampusId ? 1 : 0;

  if (!normalizedCampusId && campuses.length > 0) {
    const activeReports = reports.filter(r => r.date === activeDate);
    const prevReports = previousDate ? reports.filter(r => r.date === previousDate) : [];

    for (const campus of campuses) {
      const campusActiveTotal = activeReports
        .filter(r => r.campusId === campus.id)
        .reduce((sum, r) => sum + getReportTotal(r), 0);

      const campusPrevTotal = prevReports
        .filter(r => r.campusId === campus.id)
        .reduce((sum, r) => sum + getReportTotal(r), 0);

      const isPending = campusActiveTotal === 0;
      if (isPending) {
        pendingCampuses.push(campus);
      } else {
        submittedCampusCount += 1;
      }

      const campusGrowth =
        !isPending && campusPrevTotal > 0
          ? Math.round(((campusActiveTotal - campusPrevTotal) / campusPrevTotal) * 100)
          : null;

      const sharePercent =
        activeEntry.total > 0 ? roundOneDecimal((campusActiveTotal / activeEntry.total) * 100) : 0;

      campusComparison.push({
        campus,
        total: campusActiveTotal,
        sharePercent,
        previousTotal: campusPrevTotal,
        growthPercent: campusGrowth,
        isPending,
      });
    }

    campusComparison.sort((a, b) => {
      if (a.isPending !== b.isPending) return a.isPending ? 1 : -1;
      return b.total - a.total;
    });
  }

  return {
    hasData: true,
    trend,
    activeDate,
    activeDateLabel: formatShortDate(activeDate),
    isLatestSelected: activeDate === latestDate,
    latestDate,
    previousDate,
    previousDateLabel: previousDate ? formatShortDate(previousDate) : null,
    summary: {
      activeTotal: activeEntry.total,
      previousTotal,
      growthPercent,
      averageTotal,
      vsAveragePercent,
      peakTotal: peakPoint.total,
      peakDateLabel: peakPoint.date,
      adults: activeEntry.adults,
      inaKids: activeEntry.inaKids,
      visitors: activeEntry.visitors,
      volunteers: activeEntry.volunteers,
      visitorPercent,
      volunteerPercent,
    },
    shiftSplit: {
      morningTotal: activeEntry.morningTotal,
      nightTotal: activeEntry.nightTotal,
      morningPercent,
      nightPercent,
      hasBothShifts: activeEntry.morningTotal > 0 && activeEntry.nightTotal > 0,
    },
    campusComparison,
    pendingCampuses,
    submittedCampusCount,
    totalCampusCount: normalizedCampusId ? 1 : campuses.length,
  };
}
