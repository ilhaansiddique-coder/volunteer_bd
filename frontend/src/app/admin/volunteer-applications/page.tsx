import { AdminCareerApplications } from '@/components/admin/admin-career-applications';

export default async function VolunteerApplicationsPage({ searchParams }: {
  searchParams: Promise<{ circularId?: string }>;
}) {
  const { circularId } = await searchParams;
  return <AdminCareerApplications initialCircularId={circularId} kind="volunteer" />;
}
