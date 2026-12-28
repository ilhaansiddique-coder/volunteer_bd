import { ReportLibrary } from '@/components/report-library';

export function FinancialReports({ lang, embedded = false }: { lang: 'en' | 'bn'; embedded?: boolean }) {
  return <ReportLibrary lang={lang} kind="financial" embedded={embedded} />;
}
