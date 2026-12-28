import { CareerApplicationForm } from '@/components/career-application-form';
import { getServerLang } from '@/lib/server-lang';

export default async function InternshipApplyPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, lang] = await Promise.all([params, getServerLang()]);
  return <CareerApplicationForm id={id} lang={lang} kind="internship" />;
}
