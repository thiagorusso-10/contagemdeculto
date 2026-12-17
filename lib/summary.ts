import { Campus, Report } from '../types';
import { formatServiceTime } from './utils';

export interface CampusSubmissionItem {
  campus: Campus;
  reportsCount: number;
  totalPeople: number;
  reports: Report[];
}

export interface CampusSubmissionStatus {
  submitted: CampusSubmissionItem[];
  pending: Campus[];
}

export interface DashboardOverview {
  latestDate: string | null;
  latestDateLabel: string | null;
  previousDate: string | null;
  previousDateLabel: string | null;
  totalPeople: number;
  adults: number;
  inaKids: number;
  visitors: number;
  volunteers: number;
  previousTotal: number;
  growthPercent: number | null;
}

export function getDashboardOverview(reports: Report[]): DashboardOverview {
  if (reports.length === 0) {
    return {
      latestDate: null,
      latestDateLabel: null,
      previousDate: null,
      previousDateLabel: null,
      totalPeople: 0,
      adults: 0,
      inaKids: 0,
      visitors: 0,
      volunteers: 0,
      previousTotal: 0,
      growthPercent: null,
    };
  }

  const uniqueDates = Array.from(new Set(reports.map(r => r.date))).sort((a, b) => b.localeCompare(a));
  const latestDate = uniqueDates[0];
  const previousDate = uniqueDates[1] || null;

  const formatShort = (iso: string) => {
    const [, month, day] = iso.split('-');
    return `${day}/${month}`;
  };

  const latestReports = reports.filter(r => r.date === latestDate);
  const totals = latestReports.reduce(
    (acc, r) => {
      acc.adults += r.attendance.adults || 0;
      acc.inaKids += getReportInaKids(r);
      acc.visitors += r.attendance.visitors || 0;
      acc.volunteers += r.attendance.volunteers || 0;
      acc.totalPeople += getReportTotal(r);
      return acc;
    },
    { totalPeople: 0, adults: 0, inaKids: 0, visitors: 0, volunteers: 0 }
  );

  const previousTotal = previousDate
    ? reports
        .filter(r => r.date === previousDate)
        .reduce((sum, r) => sum + getReportTotal(r), 0)
    : 0;

  const growthPercent =
    previousDate && previousTotal > 0
      ? Math.round(((totals.totalPeople - previousTotal) / previousTotal) * 100)
      : null;

  return {
    latestDate,
    latestDateLabel: formatShort(latestDate),
    previousDate,
    previousDateLabel: previousDate ? formatShort(previousDate) : null,
    ...totals,
    previousTotal,
    growthPercent,
  };
}

export function getReportInaKids(report: Report): number {
  return (report.attendance.kids || 0) + (report.attendance.teens || 0);
}

export function getReportTotal(report: Report): number {
  return (
    (report.attendance.adults || 0) +
    getReportInaKids(report) +
    (report.attendance.visitors || 0) +
    (report.attendance.volunteers || 0)
  );
}

export function getLatestServiceDate(reports: Report[]): string | null {
  if (reports.length === 0) return null;
  return reports.reduce(
    (latest, r) => (r.date > latest ? r.date : latest),
    reports[0].date
  );
}

export function getCampusSubmissionStatus(
  campuses: Campus[],
  reports: Report[],
  referenceDate: string | null
): CampusSubmissionStatus {
  if (!referenceDate || campuses.length === 0) {
    return { submitted: [], pending: campuses };
  }

  const reportsOnDate = reports.filter(r => r.date === referenceDate);
  const submitted: CampusSubmissionItem[] = [];
  const pending: Campus[] = [];

  for (const campus of campuses) {
    const campusReports = reportsOnDate
      .filter(r => r.campusId === campus.id)
      .sort((a, b) => a.time.localeCompare(b.time));

    if (campusReports.length > 0) {
      const totalPeople = campusReports.reduce((sum, r) => sum + getReportTotal(r), 0);
      submitted.push({
        campus,
        reportsCount: campusReports.length,
        totalPeople,
        reports: campusReports,
      });
    } else {
      pending.push(campus);
    }
  }

  return { submitted, pending };
}

function formatShortShift(time: string): string {
  const label = formatServiceTime(time);
  return label.includes('MANHÃ') ? 'Manhã' : 'Noite';
}

export function buildWhatsAppSummary(
  campuses: Campus[],
  reports: Report[],
  referenceDate?: string | null
): string {
  const targetDate = referenceDate ?? getLatestServiceDate(reports);
  if (!targetDate) return '';

  const reportsOnDate = reports.filter(r => r.date === targetDate);
  if (reportsOnDate.length === 0) return '';

  const [year, month, day] = targetDate.split('-');
  const formattedDate = `${day}/${month}/${year}`;

  const totals = reportsOnDate.reduce(
    (acc, r) => {
      acc.adults += r.attendance.adults || 0;
      acc.inaKids += getReportInaKids(r);
      acc.visitors += r.attendance.visitors || 0;
      acc.volunteers += r.attendance.volunteers || 0;
      acc.people += getReportTotal(r);
      return acc;
    },
    { people: 0, adults: 0, inaKids: 0, visitors: 0, volunteers: 0 }
  );

  const { submitted, pending } = getCampusSubmissionStatus(campuses, reports, targetDate);

  const fmt = (n: number) => n.toLocaleString('pt-BR');

  const lines: string[] = [
    '📊 *RESUMO DE CULTOS — INA*',
    `📅 Data: ${formattedDate}`,
    '',
    `👥 *TOTAL GERAL: ${fmt(totals.people)} pessoas*`,
    `• Adultos: ${fmt(totals.adults)}`,
    `• INA KIDS: ${fmt(totals.inaKids)}`,
    `• Visitantes: ${fmt(totals.visitors)}`,
    `• Voluntários: ${fmt(totals.volunteers)}`,
  ];

  if (submitted.length > 0) {
    lines.push('', '📍 *Por Campus:*');
    for (const item of submitted) {
      if (item.reports.length > 1) {
        const shifts = item.reports
          .map(r => `${formatShortShift(r.time)}: ${fmt(getReportTotal(r))}`)
          .join(' | ');
        lines.push(`• ${item.campus.name}: ${fmt(item.totalPeople)} (${shifts})`);
      } else {
        lines.push(`• ${item.campus.name}: ${fmt(item.totalPeople)}`);
      }
    }
  }

  if (pending.length > 0) {
    const pendingNames = pending.map(c => c.name).join(', ');
    lines.push('', `⏳ _Pendentes nesta data: ${pendingNames}_`);
  } else if (campuses.length > 0) {
    lines.push('', `✅ _Todos os ${campuses.length} campus lançados._`);
  }

  return lines.join('\n');
}
