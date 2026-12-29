import type { Metadata } from 'next';
import {
  isAdminPasswordConfigured,
  isRequestAdminAuthenticated,
} from '@/lib/admin-auth';
import { getSupabaseAdminConfig } from '@/lib/supabase-server';
import { AdminCabinet } from '@/components/admin/AdminCabinet';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Кабінет майстрині | OLENIA',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const authenticated = await isRequestAdminAuthenticated();
  const adminConfigured = isAdminPasswordConfigured();
  const serviceKeyConfigured = getSupabaseAdminConfig().isConfigured;

  return (
    <AdminCabinet
      initialAuthenticated={authenticated}
      initialAdminConfigured={adminConfigured}
      initialServiceKeyConfigured={serviceKeyConfigured}
    />
  );
}
