import partnerApplicationLayout from '../../../prisma/partner-application-layout.json';
import type { PageLayout } from './page-layout';
import { validatePageLayout } from './page-layout';

export function buildPartnerApplicationLayout(): PageLayout {
  const layout: unknown = partnerApplicationLayout;
  validatePageLayout(layout);
  return layout;
}
