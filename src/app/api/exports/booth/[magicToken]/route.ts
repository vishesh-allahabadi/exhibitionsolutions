import { NextResponse } from 'next/server';
import { boothDashboardIsActive } from '@/lib/access';
import { boothIdForMagicToken } from '@/lib/booth-access';
import { buildBoothLeadWorkbook } from '@/lib/exports';
import { prisma } from '@/lib/prisma';
import { withRequestLog } from '@/lib/telemetry';

export async function GET(request: Request, context: { params: Promise<{ magicToken: string }> }) {
  return withRequestLog(request, '/api/exports/booth/[magicToken]', async () => {
    const { magicToken } = await context.params;
    const boothId = await boothIdForMagicToken(magicToken);
    const booth = boothId ? await prisma.booth.findUnique({ where: { id: boothId } }) : null;
    if (!booth || !boothDashboardIsActive(booth)) {
      return NextResponse.json({ error: 'Booth dashboard link is invalid or expired' }, { status: 404 });
    }
    const buffer = await buildBoothLeadWorkbook(booth.id);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'content-disposition': `attachment; filename="booth-${booth.boothNumber || booth.id}-leads.xlsx"`
      }
    });
  });
}
