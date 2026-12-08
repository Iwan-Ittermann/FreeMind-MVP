import { useTranslation } from 'react-i18next';
import type { CampaignStat } from '@/lib/admin/campaign-stats';

export function EventMailOverview({ campaigns }: { campaigns: CampaignStat[] }) {
  const { t } = useTranslation();
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted text-muted-foreground">
          <tr>
            <th className="p-3 text-left">{t('admin.eventAdmin.campaign')}</th>
            <th className="p-3 text-right">{t('admin.eventAdmin.sent')}</th>
            <th className="p-3 text-right">{t('admin.eventAdmin.opened')}</th>
          </tr>
        </thead>
        <tbody>
          {campaigns.map((campaign) => (
            <tr key={campaign.key} className="border-t border-border text-foreground">
              <td className="p-3 break-all">{campaign.key}</td>
              <td className="p-3 text-right">{campaign.sent}</td>
              <td className="p-3 text-right">{campaign.opened}</td>
            </tr>
          ))}
          {campaigns.length === 0 && (
            <tr><td colSpan={3} className="p-6 text-center text-muted-foreground">{t('admin.userManagement.noMails')}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
