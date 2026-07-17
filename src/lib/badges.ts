import { PDFDocument, StandardFonts, rgb, type PDFPage, type PDFFont } from 'pdf-lib';
import QRCode from 'qrcode';
import { prisma } from './prisma';
import { absoluteUrl } from './qr';

const A4 = { width: 595.28, height: 841.89 };
const INDIVIDUAL = { width: 252, height: 162 };

function fitText(value: string, font: PDFFont, size: number, maxWidth: number) {
  if (font.widthOfTextAtSize(value, size) <= maxWidth) return value;
  let shortened = value;
  while (shortened.length > 1 && font.widthOfTextAtSize(`${shortened}...`, size) > maxWidth) {
    shortened = shortened.slice(0, -1);
  }
  return `${shortened}...`;
}

async function drawBadge(input: {
  document: PDFDocument;
  page: PDFPage;
  x: number;
  y: number;
  width: number;
  height: number;
  eventName: string;
  visitorName: string;
  company: string;
  designation: string;
  badgeUrl: string;
  font: PDFFont;
  bold: PDFFont;
}) {
  const { document, page, x, y, width, height, eventName, visitorName, company, designation, badgeUrl, font, bold } = input;
  page.drawRectangle({ x, y, width, height, color: rgb(1, 1, 1), borderColor: rgb(0.82, 0.85, 0.9), borderWidth: 1 });
  page.drawRectangle({ x, y: y + height - 30, width, height: 30, color: rgb(0.04, 0.39, 1) });
  page.drawText(fitText(eventName, bold, 10, width - 20), { x: x + 10, y: y + height - 20, size: 10, font: bold, color: rgb(1, 1, 1) });

  const qrData = await QRCode.toDataURL(badgeUrl, { width: 360, margin: 1, errorCorrectionLevel: 'M' });
  const qr = await document.embedPng(Buffer.from(qrData.split(',')[1], 'base64'));
  const qrSize = Math.min(88, height - 48);
  page.drawImage(qr, { x: x + width - qrSize - 10, y: y + 10, width: qrSize, height: qrSize });

  const textWidth = width - qrSize - 32;
  page.drawText(fitText(visitorName, bold, 16, textWidth), { x: x + 12, y: y + height - 58, size: 16, font: bold, color: rgb(0.06, 0.09, 0.16) });
  page.drawText(fitText(company, font, 10, textWidth), { x: x + 12, y: y + height - 77, size: 10, font, color: rgb(0.25, 0.3, 0.4) });
  page.drawText(fitText(designation, font, 9, textWidth), { x: x + 12, y: y + height - 94, size: 9, font, color: rgb(0.4, 0.45, 0.55) });
  page.drawText('Scan for visitor badge', { x: x + 12, y: y + 14, size: 7, font, color: rgb(0.4, 0.45, 0.55) });
}

export async function buildVisitorBadgePdf(eventId: string, visitorId?: string) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      visitors: {
        where: visitorId ? { id: visitorId } : undefined,
        orderBy: { name: 'asc' }
      }
    }
  });
  if (!event) throw new Error('Event not found');
  if (visitorId && event.visitors.length !== 1) throw new Error('Visitor not found');

  const document = await PDFDocument.create();
  document.setTitle(`${event.name} visitor badges`);
  const font = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);

  if (visitorId) {
    const visitor = event.visitors[0];
    const page = document.addPage([INDIVIDUAL.width, INDIVIDUAL.height]);
    await drawBadge({
      document,
      page,
      x: 0,
      y: 0,
      width: INDIVIDUAL.width,
      height: INDIVIDUAL.height,
      eventName: event.name,
      visitorName: visitor.name,
      company: visitor.company,
      designation: visitor.designation,
      badgeUrl: absoluteUrl(`/v/${visitor.badgeToken}`),
      font,
      bold
    });
  } else {
    const margin = 18;
    const gap = 10;
    const badgeWidth = (A4.width - margin * 2 - gap) / 2;
    const badgeHeight = (A4.height - margin * 2 - gap * 3) / 4;
    for (const [index, visitor] of event.visitors.entries()) {
      const slot = index % 8;
      if (slot === 0) document.addPage([A4.width, A4.height]);
      const page = document.getPages()[document.getPageCount() - 1];
      const column = slot % 2;
      const row = Math.floor(slot / 2);
      await drawBadge({
        document,
        page,
        x: margin + column * (badgeWidth + gap),
        y: A4.height - margin - (row + 1) * badgeHeight - row * gap,
        width: badgeWidth,
        height: badgeHeight,
        eventName: event.name,
        visitorName: visitor.name,
        company: visitor.company,
        designation: visitor.designation,
        badgeUrl: absoluteUrl(`/v/${visitor.badgeToken}`),
        font,
        bold
      });
    }
    if (event.visitors.length === 0) document.addPage([A4.width, A4.height]);
  }
  return document.save();
}
