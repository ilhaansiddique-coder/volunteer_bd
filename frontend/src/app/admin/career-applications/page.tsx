import { AdminCareerApplications } from '@/components/admin/admin-career-applications';

export default async function CareerApplicationsPage({ searchParams }: {
  searchParams: Promise<{ circularId?: string }>;
}) {
  const { circularId } = await searchParams;
  return <AdminCareerApplications initialCircularId={circularId} />;
}
