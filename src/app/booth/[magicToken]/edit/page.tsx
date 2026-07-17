import { notFound } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { Field, TextArea } from '@/components/Form';
import { Button } from '@/components/Button';
import { prisma } from '@/lib/prisma';
import { boothDashboardIsActive } from '@/lib/access';
import { boothIdForMagicToken } from '@/lib/booth-access';

export default async function BoothEditPage({ params }: { params: Promise<{ magicToken: string }> }) {
  const { magicToken } = await params;
  const boothId = await boothIdForMagicToken(magicToken);
  const booth = boothId ? await prisma.booth.findUnique({ where: { id: boothId }, include: { event: true } }) : null;
  if (!booth || !boothDashboardIsActive(booth)) notFound();
  return (
    <DashboardShell title="Edit booth profile" subtitle={`${booth.companyName} · ${booth.event.name}`} organiserNav={false}>
      <Card>
        <CardHeader eyebrow="Booth profile" title="Update catalog and contact details" description="These details appear on the public booth QR page." />
        <form action={`/api/booth/${magicToken}/edit`} method="post" className="grid gap-4 sm:grid-cols-2">
          <Field label="Contact person" name="contactPerson" required defaultValue={booth.contactPerson} />
          <Field label="Phone" name="phone" defaultValue={booth.phone || ''} />
          <Field label="Catalog URL" name="catalogUrl" defaultValue={booth.catalogUrl || ''} className="sm:col-span-2" />
          <Field label="Website" name="website" defaultValue={booth.website || ''} className="sm:col-span-2" />
          <div className="sm:col-span-2"><TextArea label="Company description" name="profileDescription" defaultValue={booth.profileDescription || ''} /></div>
          <div className="sm:col-span-2"><Button>Save changes</Button></div>
        </form>
      </Card>
    </DashboardShell>
  );
}
