'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { requireSuperAdmin } from '@/lib/dal';
import { MAINTENANCE_SETTING_KEY } from '@/lib/maintenance';

export async function setMaintenanceMode(enabled: boolean) {
  const session = await requireSuperAdmin();
  const value = enabled === true ? 'true' : 'false';

  await prisma.$transaction([
    prisma.siteSettings.upsert({
      where: { key: MAINTENANCE_SETTING_KEY },
      update: { value },
      create: { key: MAINTENANCE_SETTING_KEY, value },
    }),
    prisma.auditLog.create({
      data: {
        employeeId: session.employeeId,
        action: enabled === true ? 'MAINTENANCE_MODE_ENABLED' : 'MAINTENANCE_MODE_DISABLED',
        entityType: 'SiteSettings',
        entityId: MAINTENANCE_SETTING_KEY,
      },
    }),
  ]);

  revalidatePath('/admin/overview-db');
  return { success: true };
}
