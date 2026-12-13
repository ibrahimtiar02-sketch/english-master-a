import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { DeviceInfoProNative } from '@modules/device-info';
import { InfoCard } from '@/components/InfoCard';
import { SectionScaffold } from '@/components/SectionScaffold';
import { useAppTheme } from '@/hooks/useAppTheme';

export function SecurityScreen() {
  const { dict, language } = useAppTheme();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['security-info'],
    queryFn: () => DeviceInfoProNative.getSecurityInfo(),
  });

  const state = isLoading ? 'Loading' : isError ? 'Error' : data ? 'Success' : 'Empty';

  return (
    <SectionScaffold
      title={dict.tabs.security}
      subtitle={data ? `Security Patch: ${data.securityPatch ?? 'N/A'}` : undefined}
      state={state}
      errorMessage={error instanceof Error ? error.message : undefined}
      onRetry={() => void refetch()}
    >
      {data && (
        <>
          <InfoCard
            title={language === 'ar' ? 'حالة أمان الجهاز' : 'Device Security Posture'}
            rows={[
              {
                label: language === 'ar' ? 'قفل الشاشة مفعّل' : 'Screen Lock Configured',
                value: data.isDeviceSecure ? dict.core.yes : dict.core.no,
                accent: data.isDeviceSecure,
              },
              {
                label: language === 'ar' ? 'تشفير التخزين' : 'Storage Encryption',
                value: data.encryptionStatus,
              },
              {
                label: language === 'ar' ? 'التصحيح الأمني لنظام Android' : 'Android Security Patch',
                value: data.securityPatch ?? dict.availability.NotAvailable,
              },
              {
                label: language === 'ar' ? 'إصدار Android' : 'Android Version',
                value: `${data.androidVersion} (API ${data.apiLevel})`,
              },
              {
                label: language === 'ar' ? 'عتاد البصمة/الوجه' : 'Biometric Hardware',
                value: data.biometricHardwareAvailable ? dict.core.yes : dict.core.no,
              },
              {
                label: language === 'ar' ? 'تصحيح USB (ADB)' : 'USB Debugging (ADB)',
                value: data.adbEnabled ? (language === 'ar' ? 'مفعّل' : 'Enabled') : (language === 'ar' ? 'معطّل' : 'Disabled'),
              },
              {
                label: language === 'ar' ? 'Google Play Services' : 'Google Play Services',
                value: data.playServicesInstalled
                  ? (language === 'ar' ? 'مثبّتة (فقط)' : 'Installed (Only)')
                  : (language === 'ar' ? 'غير متوفرة' : 'Missing'),
              },
              {
                label: language === 'ar' ? 'التحقق عبر Play Integrity' : 'Play Integrity Attestation',
                value: data.playIntegrityVerified
                  ? (language === 'ar' ? 'تم التحقق' : 'Verified')
                  : data.playIntegrityStatus,
              },
            ]}
            footerNote={
              language === 'ar'
                ? 'تنبيه: وجود خدمات Google Play لا يعني التحقق من Play Integrity؛ التحقق الفعلي يتطلب خادم مصادقة وتبادل رموز التوثيق.'
                : 'Disclaimer: Presence of Google Play Services does not equal Play Integrity verification; true attestation requires server-side token verification.'
            }
          />

          <InfoCard
            title={language === 'ar' ? 'حالة صلاحيات التطبيق' : 'App Permission States'}
            rows={data.permissionStates.map((p) => ({
              label: p.name,
              value: p.status,
              accent: p.status === 'Granted',
            }))}
          />
        </>
      )}
    </SectionScaffold>
  );
}
