import { NavigationPageBuilder } from '@/components/admin/navigation-page-builder';

export default async function AdminNavigationPageBuilder({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <NavigationPageBuilder menuId={id} />;
}
