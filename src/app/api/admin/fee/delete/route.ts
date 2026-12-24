import { getPrisma, getD1 } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { getSiteSettings, updateSiteSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { studentId, month, year } = body;

    if (!studentId || !month || !year) {
      return NextResponse.json(
        { success: false, error: 'Missing studentId, month, or year.' },
        { status: 400 }
      );
    }

    const feeKey = `${studentId}_${month}_${year}`;

    // 1. Persist deletion key in site settings (synced to Cloudflare D1 SystemSettings)
    const settings = await getSiteSettings();
    const existingDeleted: string[] = Array.isArray(settings.deletedFeeKeys) ? settings.deletedFeeKeys : [];
    if (!existingDeleted.includes(feeKey)) {
      await updateSiteSettings({
        deletedFeeKeys: [...existingDeleted, feeKey]
      });
    }

    // 2. Also remove from FeePayment table if direct D1 or Prisma is available
    const d1 = getD1();
    if (d1) {
      try {
        await d1.prepare('DELETE FROM FeePayment WHERE studentId = ? AND month = ? AND year = ?')
          .bind(studentId, month, Number(year))
          .run();
      } catch (e) {
        console.error('D1 delete fee error:', e);
      }
    } else {
      try {
        const prisma = getPrisma();
        await prisma.feePayment.deleteMany({
          where: { studentId, month, year: Number(year) }
        });
      } catch (e) {
        // Ignore if Prisma DB not present on serverless
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting fee record:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to delete fee record' },
      { status: 500 }
    );
  }
}
