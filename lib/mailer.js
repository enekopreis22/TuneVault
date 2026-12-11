/* Outgoing mail over SMTP (your own domain's mail server). */
import nodemailer from 'nodemailer';

export function createMailer(env) {
  const host = env.SMTP_HOST || '';
  const port = parseInt(env.SMTP_PORT || '587', 10);
  const secure = env.SMTP_SECURE ? /^(1|true|yes)$/i.test(env.SMTP_SECURE) : port === 465;
  const from = env.SMTP_FROM || env.SMTP_USER || '';
  const configured = !!(host && from);

  const transport = configured
    ? nodemailer.createTransport({
      host, port, secure,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS || '' } : undefined,
      connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000,
    })
    : null;

  async function send({ to, subject, heading, intro, code, button, footer, siteName = 'TuneVault' }) {
    if (!transport) throw new Error('Email is not configured on this server (SMTP settings missing in .env)');
    const text = [
      heading, '', intro,
      code ? `\n${code}\n` : '',
      button ? `${button.label}: ${button.url}` : '',
      '', footer || `— ${siteName}`,
    ].join('\n');
    const html = layout({ heading, intro, code, button, footer, siteName });
    await transport.sendMail({ from, to, subject, text, html });
  }

  return {
    configured,
    describe: configured ? `${host}:${port}${secure ? ' (TLS)' : ''} as ${from}` : 'not configured',
    async verify() {
      if (!transport) throw new Error('SMTP is not configured');
      await transport.verify();
    },
    send,
  };
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function layout({ heading, intro, code, button, footer, siteName }) {
  return `<!doctype html><html><body style="margin:0;background:#0f0f0f;padding:32px 12px;font-family:Roboto,Segoe UI,Arial,sans-serif">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
  <table role="presentation" width="100%" style="max-width:460px;background:#1c1c1c;border-radius:16px;border:1px solid #2a2a2a" cellspacing="0" cellpadding="0">
    <tr><td style="padding:28px 28px 8px">
      <div style="font-size:18px;color:#fff"><span style="display:inline-block;width:22px;height:22px;border-radius:50%;background:#ff0033;vertical-align:-5px;margin-right:8px"></span>${esc(siteName)}</div>
    </td></tr>
    <tr><td style="padding:12px 28px 4px">
      <h1 style="margin:0 0 10px;color:#fff;font-size:22px">${esc(heading)}</h1>
      <p style="margin:0;color:#bdbdbd;font-size:15px;line-height:1.55">${esc(intro)}</p>
    </td></tr>
    ${code ? `<tr><td style="padding:20px 28px 4px"><div style="font-size:34px;letter-spacing:10px;font-weight:700;color:#fff;background:#0f0f0f;border-radius:12px;padding:16px;text-align:center;font-family:Consolas,monospace">${esc(code)}</div></td></tr>` : ''}
    ${button ? `<tr><td style="padding:22px 28px 4px"><a href="${esc(button.url)}" style="display:inline-block;background:#fff;color:#000;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">${esc(button.label)}</a>
      <p style="margin:14px 0 0;color:#8a8a8a;font-size:12px;word-break:break-all">Or open: ${esc(button.url)}</p></td></tr>` : ''}
    <tr><td style="padding:22px 28px 26px;color:#8a8a8a;font-size:12.5px;line-height:1.5">${esc(footer || "If you didn't expect this email, you can ignore it.")}</td></tr>
  </table></td></tr></table></body></html>`;
}
