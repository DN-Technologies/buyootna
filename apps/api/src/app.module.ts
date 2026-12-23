import { ObservabilityModule } from './core/observability/observability.module';
import { OtpFeedModule } from './core/otp-feed/otp-feed.module';
import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { I18nModule } from 'nestjs-i18n';
import * as path from 'path';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './core/prisma/prisma.module';
import { TrustSignalsModule } from './core/trust-signals/trust-signals.module';
import { UsersModule } from './features/users/users.module';
import { AuthModule } from './features/auth/auth.module';
import { RecoveryModule } from './features/recovery/recovery.module';
import { StorageModule } from './core/storage/storage.module';
import { TwilioModule } from './core/twilio/twilio.module';
import { MailModule } from './core/mail/mail.module';
import { GeoIpModule } from './core/geoip/geoip.module';
import { EmailOtpModule } from './core/email-otp/email-otp.module';
import { PhoneRegistrationModule } from './core/phone-registration/phone-registration.module';
import { OtpRateLimiterModule } from './core/otp-rate-limiter/otp-rate-limiter.module';
import { PropertiesModule } from './features/properties/properties.module';
import { SearchModule } from './features/search/search.module';
import { MediaModule } from './media/media.module';
import { ReelsModule } from './features/reels/reels.module';
import { StoriesModule } from './features/stories/stories.module';
import { BusinessStoriesModule } from './features/business-stories/business-stories.module';
import { ProvidersModule } from './features/providers/providers.module';
import { BlocksModule } from './features/blocks/blocks.module';
import { HttpExceptionFilter } from './core/filters/http-exception.filter';
import { MessageLanguageInterceptor } from './core/i18n/message-language.interceptor';
import { FavoritesModule } from './features/favorites/favorites.module';
import { ChatModule } from './features/chat/chat.module';
import { MapModule } from './features/map/map.module';
import { FaqModule } from './features/faq/faq.module';
import { SettingsModule } from './features/settings/settings.module';
import { NotificationsModule } from './features/notifications/notifications.module';
import { SavedLocationsModule } from './features/saved-locations/saved-locations.module';
import { DevicesModule } from './features/devices/devices.module';
import { PlansModule } from './features/plans/plans.module';
import { CompanySubscriptionsModule } from './features/company-subscriptions/company-subscriptions.module';
import { InvoicesModule } from './features/invoices/invoices.module';
import { PaymentsModule } from './features/payments/payments.module';
import { ReviewsModule } from './features/reviews/reviews.module';
import { AdminModule } from './features/admin/admin.module';
import { AdminAnalyticsModule } from './features/admin/analytics/admin-analytics.module';
import { AdminExportsModule } from './features/admin/exports/admin-exports.module';
import { AnalyticsModule } from './features/analytics/analytics.module';
import { AdminAccessModule } from './features/admin/access/admin-access.module';
import { IdentitiesModule } from './features/identities/identities.module';
import { ReportsModule } from './features/reports/reports.module';
import { CompaniesModule } from './features/company/companies/companies.module';
import { CompanyRequestsModule } from './features/company/company-requests/company-requests.module';
import { CompanyModule } from './features/company/company.module';
import { CompanyClientsModule } from './features/company-clients/company-clients.module';
import { OfficeModule } from './features/office/office.module';
import { AlertsModule } from './features/alerts/alerts.module';
import { DocsPortalModule } from './features/docs-portal/docs-portal.module';
import { TestingPortalModule } from './features/testing-portal/testing-portal.module';
import { PulseModule } from './features/pulse/pulse.module';
import { HealthModule } from './core/health/health.module';
import { JobsModule } from './core/jobs/jobs.module';
import { AdminSystemModule } from './features/admin/system/admin-system.module';
import { AdminAlertsModule } from './features/admin/alerts/admin-alerts.module';
import { FeatureFlagsModule } from './features/feature-flags/feature-flags.module';
import { SentryGlobalFilter, SentryModule } from '@sentry/nestjs/setup';

@Module({
  imports: [
    // Sentry (src/instrument.ts); inert without SENTRY_DSN
    SentryModule.forRoot(),
    ScheduleModule.forRoot(),
    // Records every @Cron run (JobRun) for «صحة النظام»
    JobsModule,
    I18nModule.forRoot({
      fallbackLanguage: 'ar',
      loaderOptions: {
        path: path.join(__dirname, '/i18n/'),
        watch: true,
      },
      // No resolvers: the language is X-App-Language only, read by
      // HttpExceptionFilter and MessageLanguageInterceptor (core/i18n)
      resolvers: [],
    }),
    PrismaModule,
    // Global: the admin permissions guard and the audit log, for every /admin controller
    AdminAccessModule,
    HealthModule,
    FeatureFlagsModule,
    ObservabilityModule,
    OtpFeedModule,
    TrustSignalsModule,
    TwilioModule,
    MailModule,
    GeoIpModule,
    EmailOtpModule,
    PhoneRegistrationModule,
    OtpRateLimiterModule,
    // CompanyModule/OfficeModule declare more specific `/users/*` routes
    // (companies, offices, etc.) than UsersModule's catch-all `GET /:id` --
    // they must be registered before UsersModule so Nest's router matches
    // the specific routes first instead of the catch-all shadowing them.
    CompanyModule,
    CompanyClientsModule,
    OfficeModule,
    UsersModule,
    AuthModule,
    RecoveryModule,
    PropertiesModule,
    SearchModule,
    StorageModule,
    MediaModule,
    FavoritesModule,
    ChatModule,
    MapModule,
    FaqModule,
    SettingsModule,
    NotificationsModule,
    SavedLocationsModule,
    StoriesModule,
    BusinessStoriesModule,
    ProvidersModule,
    ReelsModule,
    BlocksModule,
    DevicesModule,
    PlansModule,
    CompanySubscriptionsModule,
    InvoicesModule,
    PaymentsModule,
    ReviewsModule,
    AdminModule,
    AdminAnalyticsModule,
    AdminExportsModule,
    AnalyticsModule,
    IdentitiesModule,
    CompaniesModule,
    ReportsModule,
    CompanyRequestsModule,
    AlertsModule,
    DocsPortalModule,
    TestingPortalModule,
    PulseModule,
    AdminSystemModule,
    AdminAlertsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // First, so it only gets what HttpExceptionFilter doesn't (unexpected
    // errors: reported to Sentry when it's on, then Nest's usual 500)
    {
      provide: APP_FILTER,
      useClass: SentryGlobalFilter,
    },
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    // A successful answer's `message` in the app's language
    {
      provide: APP_INTERCEPTOR,
      useClass: MessageLanguageInterceptor,
    },
  ],
})
export class AppModule {}
