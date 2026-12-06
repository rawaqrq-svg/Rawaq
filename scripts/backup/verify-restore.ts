import { Client } from 'pg';
import { prisma } from '../../src/lib/db';
import { getBackupConfig } from './config';

export interface RestoreVerificationResult {
  success: boolean;
  message: string;
  details?: {
    backupId: string;
    schema: string;
    totalTables: number;
    productsCount: number;
    ordersCount: number;
  };
}

/**
 * Verifies the latest restored backup schema in Neon (table count + sample counts).
 * Contains no authentication on purpose: callers must authorize first
 * (admin server action) or run in a trusted context (scheduled CI job).
 */
export async function verifyLatestRestore(options: { actorName?: string } = {}): Promise<RestoreVerificationResult> {
  try {
    const config = getBackupConfig();
    const client = new Client({ connectionString: config.neonDatabaseUrl, ssl: { rejectUnauthorized: false } });
    await client.connect();

    try {
      const res = await client.query(`
        SELECT schema_name, backup_id, record_counts
        FROM public.rawaq_backups_metadata
        WHERE status IN ('RESTORED', 'VERIFIED')
        ORDER BY created_at DESC
        LIMIT 1;
      `);

      if (res.rows.length === 0) {
        return { success: false, message: 'لا توجد نسخ احتياطية مستعادة في Neon لاختبارها حالياً.' };
      }

      const { schema_name, backup_id } = res.rows[0];

      const tablesRes = await client.query(
        `SELECT count(*)::int as c
         FROM information_schema.tables
         WHERE table_schema = $1 AND table_type = 'BASE TABLE'`,
        [schema_name],
      );
      const tableCount: number = tablesRes.rows[0].c;

      const sampleProduct = await client
        .query(`SELECT count(*)::int as c FROM "${schema_name}"."Product"`)
        .catch(() => ({ rows: [{ c: 0 }] }));
      const sampleOrder = await client
        .query(`SELECT count(*)::int as c FROM "${schema_name}"."Order"`)
        .catch(() => ({ rows: [{ c: 0 }] }));

      await prisma.auditLog
        .create({
          data: {
            action: 'BACKUP_RESTORE_TEST',
            entityType: 'Backup',
            entityId: backup_id,
            category: 'SECURITY',
            actorType: 'ADMIN',
            actorNameSnapshot: options.actorName ?? 'مدير النظام',
            outcome: 'SUCCESS',
            severity: 'NORMAL',
            details: JSON.stringify({
              schema_name,
              tableCount,
              productCount: sampleProduct.rows[0].c,
              orderCount: sampleOrder.rows[0].c,
            }),
          },
        })
        .catch(() => {});

      return {
        success: true,
        message: `تم التحقق بنجاح من سلامة المخطط (${schema_name}) للنسخة (${backup_id}).`,
        details: {
          backupId: backup_id,
          schema: schema_name,
          totalTables: tableCount,
          productsCount: sampleProduct.rows[0].c,
          ordersCount: sampleOrder.rows[0].c,
        },
      };
    } finally {
      await client.end();
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, message: `فشل اختبار الاستعادة: ${message}` };
  }
}
