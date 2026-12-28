import { ReportLibrary } from '@/components/report-library';

export function AnnualReports({ lang, embedded = false }: { lang: 'en' | 'bn'; embedded?: boolean }) {
  return <ReportLibrary lang={lang} kind="annual" embedded={embedded} />;
}
