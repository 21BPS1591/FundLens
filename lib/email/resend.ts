// ============================================================
// Resend email sender. Plain HTTP call so it works in API routes and scripts.
// Until a sending domain is verified in Resend, set RESEND_FROM to a verified
// address (the default onboarding sender only delivers to the account owner).
// ============================================================

export interface EmailMessage {
  to: string
  subject: string
  html: string
  text?: string
}

export interface SendResult {
  ok: boolean
  id?: string
  error?: string
}

export async function sendEmail(msg: EmailMessage): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY
  if (!key) return { ok: false, error: 'RESEND_API_KEY not set' }
  const from = process.env.RESEND_FROM ?? 'FundLens <onboarding@resend.dev>'

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: msg.to,
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
      }),
    })
    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string }
    if (!res.ok) return { ok: false, error: data.message ?? `HTTP ${res.status}` }
    return { ok: true, id: data.id }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'send failed' }
  }
}

/** Wrap factual alert content in a minimal, compliant email shell. */
export function alertEmailHtml(opts: {
  fundName: string
  headline: string
  body: string
}): string {
  return `<!doctype html><html><body style="font-family:Arial,Helvetica,sans-serif;color:#0a0a0a;max-width:560px;margin:0 auto;padding:16px">
  <h2 style="font-size:18px;margin:0 0 4px">FundLens Alert</h2>
  <p style="color:#555;font-size:13px;margin:0 0 16px">${escapeHtml(opts.fundName)}</p>
  <div style="border:1px solid #e5e5e5;border-radius:8px;padding:16px">
    <p style="font-weight:600;margin:0 0 8px">${escapeHtml(opts.headline)}</p>
    <p style="margin:0;font-size:14px;line-height:1.5">${escapeHtml(opts.body)}</p>
  </div>
  <p style="color:#888;font-size:11px;line-height:1.5;margin-top:16px">
    FundLens provides analytics and research only. This is not investment advice.
    Mutual fund investments are subject to market risks. You receive this because you
    enabled alerts for this fund in your FundLens watchlist.
  </p>
</body></html>`
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  )
}
