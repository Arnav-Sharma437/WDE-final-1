/**
 * Transactional email through Resend (Vercel Marketplace integration "Resend"): plain HTTPS, no SDK.
 *
 *   RESEND_API_KEY        provided by the integration (server-side only)
 *   EMAIL_FROM            sender, e.g. "Studio We Do Effects <bookings@wedoeffects.co.uk>". Until the studio's
 *                         domain is verified in Resend, Resend's shared test sender is used, and Resend then
 *                         delivers only to the Resend account owner's address.
 *   STUDIO_NOTIFY_EMAIL   where studio notifications go (default: the studio's contact address)
 *
 * Every attempt is written to email_log with Resend's id or its error, so delivery can be checked. Without an
 * API key nothing is sent and the log says "skipped": the site never claims an email went out when it did not.
 * Sending never blocks or fails a booking or a payment.
 */
import { contact } from '../src/content/site.ts'
import { isDemo, sql, T } from './db.ts'

const TEST_SENDER = 'Studio We Do Effects <onboarding@resend.dev>'
export const studioInbox = () => process.env.STUDIO_NOTIFY_EMAIL || 'aarnavsharma437@gmail.com'
export const siteUrl = (req?: Request) => (process.env.SITE_URL || (req ? new URL(req.url).origin : 'https://wde-uk-website.vercel.app')).replace(/\/$/, '')

export type Mail = { to: string; subject: string; template: string; ref?: string; heading: string; paragraphs: string[]; rows?: [string, string][]; action?: { label: string; href: string } }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Brand colours only (Deep Navy, Sapphire, Electric Blue, Cool Grey, white); system fonts in email clients. */
function html(m: Mail) {
  const rows = (m.rows ?? []).map(([k, v]) => `<tr><td style="padding:6px 16px 6px 0;color:#5b6272;font-size:13px;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;color:#07152E;font-size:14px">${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('')
  return `<!doctype html><html lang="en-GB"><body style="margin:0;background:#f3f5f8;font-family:Manrope,Segoe UI,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f8;padding:24px 0"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:6px;overflow:hidden">
<tr><td style="background:#07152E;padding:22px 28px;color:#ffffff;font-size:13px;letter-spacing:3px">STUDIO WE DO EFFECTS</td></tr>
<tr><td style="height:3px;background:#123FA8"></td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font-family:Georgia,serif;font-weight:400;font-size:24px;color:#07152E">${esc(m.heading)}</h1>
${m.paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.55;color:#1d2433">${esc(p)}</p>`).join('')}
${rows ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 18px;border-top:1px solid #e3e6ec;width:100%">${rows}</table>` : ''}
${m.action ? `<p style="margin:22px 0"><a href="${esc(m.action.href)}" style="display:inline-block;background:#123FA8;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:4px;font-size:15px">${esc(m.action.label)}</a></p>` : ''}
<p style="margin:24px 0 0;font-size:12px;color:#5b6272">Studio We Do Effects · ${esc(contact.email)} · ${esc(contact.phone)}</p>
</td></tr></table></td></tr></table></body></html>`
}

const text = (m: Mail) => [m.heading, '', ...m.paragraphs, '', ...(m.rows ?? []).map(([k, v]) => `${k}: ${v}`), ...(m.action ? ['', `${m.action.label}: ${m.action.href}`] : [])].join('\n')

async function log(m: Mail, status: 'sent' | 'failed' | 'skipped', providerId: string | null, error: string | null) {
  await sql()`insert into ${T('email_log')} (to_address, template, subject, related_ref, status, provider_id, error) values (${m.to}, ${m.template}, ${m.subject}, ${m.ref ?? null}, ${status}, ${providerId}, ${error})`.catch((e) => console.error('email_log', e))
}

export async function sendMail(m: Mail): Promise<'sent' | 'failed' | 'skipped'> {
  // Demo bookings never email anyone (the log shows what would have been sent).
  if (isDemo()) {
    await log(m, 'skipped', null, 'demo mode: not sent')
    return 'skipped'
  }
  const key = process.env.RESEND_API_KEY
  if (!key) {
    await log(m, 'skipped', null, 'RESEND_API_KEY is not configured')
    return 'skipped'
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `${m.template}:${m.ref ?? ''}:${m.to}`.slice(0, 256) },
      body: JSON.stringify({ from: process.env.EMAIL_FROM || TEST_SENDER, to: [m.to], reply_to: contact.email, subject: m.subject, html: html(m), text: text(m) }),
      signal: AbortSignal.timeout(8000),
    })
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string }
    if (!res.ok || !body.id) {
      await log(m, 'failed', null, `${res.status} ${body.name ?? ''} ${body.message ?? ''}`.trim().slice(0, 500))
      return 'failed'
    }
    await log(m, 'sent', body.id, null)
    return 'sent'
  } catch (e) {
    await log(m, 'failed', null, String((e as Error).message).slice(0, 500))
    return 'failed'
  }
}

/** Sends several emails; never throws. */
export const sendAll = (mails: Mail[]) => Promise.all(mails.map((m) => sendMail(m).catch(() => 'failed' as const)))
