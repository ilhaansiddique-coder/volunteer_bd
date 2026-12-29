import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { SiteModule } from './modules/site/site.module';
import { CmsModule } from './modules/cms/cms.module';
import { SubmissionsModule } from './modules/submissions/submissions.module';
import { AuthModule } from './modules/auth/auth.module';
import { MembersModule } from './modules/members/members.module';
import { LandingModule } from './modules/landing/landing.module';
import { AdminModule } from './modules/admin/admin.module';
import { HealthModule } from './modules/health/health.module';
import { NavigationModule } from './modules/navigation/navigation.module';
import { CircularsModule } from './modules/circulars/circulars.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { FinancialReportsModule } from './modules/financial-reports/financial-reports.module';
import { AnnualReportsModule } from './modules/annual-reports/annual-reports.module';
import { GrantsExpenditureModule } from './modules/grants-expenditure/grants-expenditure.module';
import { NoticesModule } from './modules/notices/notices.module';
import { MediaCoverageModule } from './modules/media-coverage/media-coverage.module';
import { GalleryModule } from './modules/gallery/gallery.module';
import { ApprovalsModule } from './modules/approvals/approvals.module';
import { AdvisoryCouncilModule } from './modules/advisory-council/advisory-council.module';
import { GeoModule } from './modules/geo/geo.module';
import { GovernanceModule } from './modules/governance/governance.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),
    ConfigModule,
    DatabaseModule,
    HealthModule,
    SiteModule,
    CmsModule,
    SubmissionsModule,
    AuthModule,
    MembersModule,
    LandingModule,
    // Must precede AdminModule's generic /admin/:model routes.
    NavigationModule,
    CircularsModule,
    FeedbackModule,
    FinancialReportsModule,
    AnnualReportsModule,
    GrantsExpenditureModule,
    NoticesModule,
    MediaCoverageModule,
    GalleryModule,
    ApprovalsModule,
    // Must precede AdminModule's generic /admin/:model routes.
    GeoModule,
    AdvisoryCouncilModule,
    GovernanceModule,
    AdminModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
