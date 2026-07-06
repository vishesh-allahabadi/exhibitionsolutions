import { prisma } from './prisma';

export async function eventAnalytics(eventId: string) {
  const [visitors, booths, scans, leads, boothRows] = await Promise.all([
    prisma.visitor.count({ where: { eventId } }),
    prisma.booth.count({ where: { eventId } }),
    prisma.scan.count({ where: { eventId } }),
    prisma.lead.count({ where: { eventId } }),
    prisma.booth.findMany({
      where: { eventId },
      include: { _count: { select: { scans: true, leads: true } } },
      orderBy: { createdAt: 'asc' }
    })
  ]);

  const topBooths = [...boothRows]
    .sort((a, b) => b._count.leads - a._count.leads || b._count.scans - a._count.scans)
    .slice(0, 10);

  const categoryMap = new Map<string, { category: string; booths: number; leads: number; scans: number }>();
  for (const booth of boothRows) {
    const current = categoryMap.get(booth.category) || { category: booth.category, booths: 0, leads: 0, scans: 0 };
    current.booths += 1;
    current.leads += booth._count.leads;
    current.scans += booth._count.scans;
    categoryMap.set(booth.category, current);
  }

  return {
    visitors,
    booths,
    scans,
    leads,
    boothRows,
    topBooths,
    categories: Array.from(categoryMap.values()).sort((a, b) => b.leads - a.leads)
  };
}

export function engagementScore(scans: number, leads: number) {
  return Math.min(100, Math.round(scans * 2 + leads * 8));
}
