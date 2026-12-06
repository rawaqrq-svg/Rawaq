import { verifyLatestRestore } from './verify-restore';

verifyLatestRestore({ actorName: 'GitHub Actions (اختبار الاستعادة الشهري)' })
  .then(async (result) => {
    console.log('Monthly Restore Test Result:', JSON.stringify(result, null, 2));
    const { prisma } = await import('../../src/lib/db');
    await prisma.$disconnect().catch(() => {});
    process.exit(result.success ? 0 : 1);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
