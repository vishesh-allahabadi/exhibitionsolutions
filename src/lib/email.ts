import { Resend } from 'resend';
import type { Prisma } from '@prisma/client';
import { prisma } from './prisma';
import { env } from './env';

type EmailInput = { to: string; subject: string; html: string; metadata?: Prisma.InputJsonValue };

export async function sendEmail(input: EmailInput) {
  const log = await prisma.emailLog.create({
    data: {
      to: input.to,
      subject: input.subject,
      bodyHtml: input.html,
      metadata: input.metadata || {},
      status: env.enableEmails ? 'QUEUED' : 'SKIPPED'
    }
  });

  if (!env.enableEmails || !env.resendApiKey) {
    await prisma.emailLog.update({ where: { id: log.id }, data: { status: 'SKIPPED' } });
    return { skipped: true };
  }

  try {
    const resend = new Resend(env.resendApiKey);
    const result = await resend.emails.send({ from: env.emailFrom, to: input.to, subject: input.subject, html: input.html });
    await prisma.emailLog.update({ where: { id: log.id }, data: { status: 'SENT', providerId: result.data?.id } });
    return { sent: true, id: result.data?.id };
  } catch (error) {
    await prisma.emailLog.update({ where: { id: log.id }, data: { status: 'FAILED', error: error instanceof Error ? error.message : String(error) } });
    return { sent: false, error };
  }
}

export async function retryEmailLog(logId: string) {
  const log = await prisma.emailLog.findUnique({ where: { id: logId } });
  if (!log?.bodyHtml) throw new Error('This legacy email log does not contain a retriable body');
  return sendEmail({
    to: log.to,
    subject: log.subject,
    html: log.bodyHtml,
    metadata: { retryOfEmailLogId: log.id }
  });
}

export function basicEmailShell(title: string, body: string) {
  return `<div style="font-family:Inter,Arial,sans-serif;background:#f8fafc;padding:24px"><div style="max-width:640px;margin:auto;background:white;border-radius:18px;padding:28px;border:1px solid #e5e7eb"><h1 style="font-size:24px;margin:0 0 12px;color:#111827">${title}</h1><div style="font-size:15px;line-height:1.6;color:#374151">${body}</div><p style="font-size:12px;color:#6b7280;margin-top:28px">Powered by Bigdoor Ai Labs Pte. Ltd</p></div></div>`;
}
