import type { EventConfig, OrganizerDrawSession, ParticipantInvite } from '../types';
import { THEMES } from './themes';

export function formatBudget(event: EventConfig): string | null {
  const cur = event.currency || '$';
  const min = event.budgetMin?.trim();
  const max = event.budgetMax?.trim();
  if (min && max) return `${cur} ${min} – ${cur} ${max}`;
  if (max) return `Hasta ${cur} ${max}`;
  if (min) return `Desde ${cur} ${min}`;
  return null;
}

export function formatEventDate(dateStr?: string, timeStr?: string): string | null {
  if (!dateStr?.trim()) return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    const formatted = dt.toLocaleDateString('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const capitalized = formatted.charAt(0).toUpperCase() + formatted.slice(1);
    return timeStr?.trim() ? `${capitalized} · ${timeStr.trim()} hs` : capitalized;
  }
  return timeStr?.trim() ? `${dateStr} · ${timeStr}` : dateStr;
}

export function buildGroupWhatsAppMessage(session: OrganizerDrawSession): string {
  const budget = formatBudget(session.event);
  const dateLabel = formatEventDate(session.event.date, session.event.time);
  const lines = [
    `🎁 *${session.event.title}*`,
    `¡Ya está listo nuestro sorteo secreto de intercambio de regalos!`,
    '',
  ];
  if (dateLabel) lines.push(`📅 *Fecha:* ${dateLabel}`);
  if (session.event.location) lines.push(`📍 *Lugar:* ${session.event.location}`);
  if (budget) lines.push(`💰 *Presupuesto:* ${budget}`);
  if (session.event.rules) lines.push(`📌 *Reglas:* ${session.event.rules}`);
  lines.push(
    '',
    `🔐 *¿Cómo saber a quién te tocó regalar?*`,
    `1️⃣ Abre este enlace del sorteo:`,
    session.shareUrl,
    `2️⃣ Selecciona tu nombre en la lista.`,
    `3️⃣ Ingresa tu *código secreto personal* (te lo envío por privado).`,
    '',
    `🛡️ Sello oficial del sorteo: *${session.seal}* (100% cifrado y sin trampas).`
  );
  return lines.join('\n');
}

export function buildPersonalInviteMessage(
  session: OrganizerDrawSession,
  invite: ParticipantInvite,
  mode: 'code-only' | 'direct-link'
): string {
  const budget = formatBudget(session.event);
  const dateLabel = formatEventDate(session.event.date, session.event.time);

  if (mode === 'code-only') {
    const lines = [
      `🎁 Hola *${invite.name}*!`,
      `Aquí tienes tu *código secreto personal* para *${session.event.title}*:`,
      '',
      `🔑 Tu clave secreta: *${invite.code}*`,
      '',
      `👉 Abre el enlace del sorteo que está en el grupo, elige tu nombre (*${invite.name}*) y escribe esta clave en privado.`,
      `🤫 ¡No compartas tu clave con nadie para mantener la sorpresa!`,
    ];
    return lines.join('\n');
  }

  const lines = [
    `🎁 Hola *${invite.name}*!`,
    `Te invito a descubrir a quién te tocó regalar en *${session.event.title}*.`,
    '',
  ];
  if (dateLabel) lines.push(`📅 ${dateLabel}`);
  if (budget) lines.push(`💰 Presupuesto: ${budget}`);
  lines.push(
    '',
    `🔐 *Tu sobre privado (solo para ti):*`,
    invite.personalUrl,
    '',
    `🔑 Por si lo necesitas, tu código personal es: *${invite.code}*`,
    `🤫 Ábrelo cuando nadie esté mirando tu pantalla. Sello oficial: ${session.seal}`
  );
  return lines.join('\n');
}

export function openWhatsAppShare(message: string): void {
  const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function downloadCalendarIcs(
  event: EventConfig,
  recipientName: string,
  recipientWishlist?: string
): void {
  if (!event.date) return;
  const [y, m, d] = event.date.split('-').map(Number);
  if (!y || !m || !d) return;

  const pad = (n: number) => String(n).padStart(2, '0');
  let dtStart: string;
  let dtEnd: string;

  if (event.time && /^\d{2}:\d{2}$/.test(event.time)) {
    const [hh, mm] = event.time.split(':').map(Number);
    dtStart = `${y}${pad(m)}${pad(d)}T${pad(hh)}${pad(mm)}00`;
    const endH = (hh + 2) % 24;
    dtEnd = `${y}${pad(m)}${pad(d)}T${pad(endH)}${pad(mm)}00`;
  } else {
    dtStart = `${y}${pad(m)}${pad(d)}`;
    dtEnd = `${y}${pad(m)}${pad(d + 1)}`;
  }

  const budget = formatBudget(event);
  const descParts = [
    `Intercambio de regalos: ${event.title}`,
    `Te tocó regalarle a: ${recipientName}`,
  ];
  if (recipientWishlist) descParts.push(`Pistas / Gustos: ${recipientWishlist}`);
  if (budget) descParts.push(`Presupuesto: ${budget}`);
  if (event.rules) descParts.push(`Reglas: ${event.rules}`);

  const escapeIcs = (s: string) =>
    s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

  const isDateOnly = !event.time;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SobreSecreto//IntercambioRegalos//ES',
    'BEGIN:VEVENT',
    `UID:sobre-${Date.now()}@sobresecreto.app`,
    isDateOnly ? `DTSTART;VALUE=DATE:${dtStart}` : `DTSTART:${dtStart}`,
    isDateOnly ? `DTEND;VALUE=DATE:${dtEnd}` : `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcs(`🎁 ${event.title}`)}`,
    `DESCRIPTION:${escapeIcs(descParts.join('\n'))}`,
    ...(event.location ? [`LOCATION:${escapeIcs(event.location)}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `intercambio-${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Generates a private PNG keepsake card on an HTML5 Canvas for the participant to save.
 */
export function downloadReminderCardPng(params: {
  giverName: string;
  recipientName: string;
  recipientWishlist?: string;
  event: EventConfig;
  seal: string;
}): void {
  const { giverName, recipientName, recipientWishlist, event, seal } = params;
  const theme = THEMES[event.theme] || THEMES.festivo;

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background parchment
  ctx.fillStyle = '#FAF6F0';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer decorative frame
  ctx.strokeStyle = theme.gold;
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, canvas.width - 96, canvas.height - 96);

  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(64, 64, canvas.width - 128, canvas.height - 128);

  // Header band
  ctx.fillStyle = theme.primary;
  ctx.fillRect(96, 108, canvas.width - 192, 160);

  ctx.fillStyle = theme.gold;
  ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RECORDATORIO CONFIDENCIAL', canvas.width / 2, 165);

  ctx.fillStyle = '#FAF6F0';
  ctx.font = '700 42px Georgia, serif';
  ctx.fillText(truncateText(event.title, 34), canvas.width / 2, 228);

  // Giver line
  ctx.fillStyle = '#555E58';
  ctx.font = '500 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`Hola ${giverName}, tu amigo secreto es:`, canvas.width / 2, 365);

  // Highlight card for recipient
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, 120, 410, canvas.width - 240, 270, 28);
  ctx.fill();
  ctx.strokeStyle = theme.gold;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = theme.accent;
  ctx.font = '700 72px Georgia, serif';
  ctx.fillText(truncateText(recipientName, 20), canvas.width / 2, 540);

  ctx.fillStyle = '#6B726E';
  ctx.font = '500 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('¡Guarda el secreto hasta el día de entrega!', canvas.width / 2, 622);

  // Details section
  let y = 755;
  ctx.textAlign = 'left';

  const drawDetail = (label: string, value: string) => {
    ctx.fillStyle = theme.primary;
    ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(label.toUpperCase(), 130, y);
    y += 38;

    ctx.fillStyle = '#2A302C';
    ctx.font = '400 28px "Plus Jakarta Sans", system-ui, sans-serif';
    const lines = wrapText(ctx, value, canvas.width - 260);
    for (const line of lines.slice(0, 3)) {
      ctx.fillText(line, 130, y);
      y += 38;
    }
    y += 22;
  };

  if (recipientWishlist) {
    drawDetail('Pistas / Gustos de regalo', recipientWishlist);
  }
  const dateLabel = formatEventDate(event.date, event.time);
  if (dateLabel) drawDetail('Fecha', dateLabel);
  if (event.location) drawDetail('Lugar', event.location);
  const budget = formatBudget(event);
  if (budget) drawDetail('Presupuesto', budget);
  if (event.rules) drawDetail('Reglas', event.rules);

  // Footer seal
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7A827D';
  ctx.font = '500 22px monospace';
  ctx.fillText(`SELLO OFICIAL: ${seal} · SOBRE SECRETO (AES-256)`, canvas.width / 2, 1255);

  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `sobre-secreto-${giverName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  a.click();
}

export function downloadOrganizerBackupTxt(session: OrganizerDrawSession): void {
  const lines = [
    `========================================================`,
    `RESPALDO DE CÓDIGOS (SIN RESULTADOS) - ${session.event.title}`,
    `========================================================`,
    `Sello oficial del sorteo: ${session.seal}`,
    `Enlace general del grupo:`,
    session.shareUrl,
    ``,
    `IMPORTANTE: Este archivo NO contiene a quién le tocó regalar a quién.`,
    `Solo contiene los códigos de acceso para reenviarlos si alguien pierde el suyo.`,
    ``,
    `PARTICIPANTES:`,
    ...session.invites.map(
      (inv, i) =>
        `${i + 1}. ${inv.name} | Código: ${inv.code}\n   Enlace directo: ${inv.personalUrl}`
    ),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `respaldo-codigos-${session.seal.toLowerCase()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export function printSecretCodeCards(session: OrganizerDrawSession): void {
  const escapeHtml = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const cardsHtml = session.invites
    .map(
      (inv) => `
      <div class="card">
        <div class="eyebrow">${escapeHtml(session.event.title)}</div>
        <div class="name">Para: <strong>${escapeHtml(inv.name)}</strong></div>
        <div class="code-box">
          <span>Tu código secreto personal</span>
          <div class="code">${escapeHtml(inv.code)}</div>
        </div>
        <div class="footer">
          Entra al enlace del grupo, selecciona tu nombre e ingresa este código en privado.<br/>
          Sello oficial: <strong>${escapeHtml(session.seal)}</strong>
        </div>
      </div>`
    )
    .join('');

  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) return;
  win.document.write(`<!doctype html>
  <html lang="es">
    <head>
      <meta charset="utf-8" />
      <title>Tarjetas de Códigos - ${escapeHtml(session.event.title)}</title>
      <style>
        body { font-family: system-ui, -apple-system, sans-serif; padding: 24px; color: #1f2421; background: #fff; }
        h1 { font-size: 20px; margin: 0 0 6px; }
        p.note { font-size: 13px; color: #555; margin: 0 0 20px; }
        .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
        .card { border: 2px dashed #c8a258; border-radius: 12px; padding: 16px; page-break-inside: avoid; }
        .eyebrow { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #143d32; font-weight: 700; }
        .name { font-size: 18px; margin: 8px 0 12px; }
        .code-box { background: #faf6f0; border: 1px solid #e2d5bf; border-radius: 8px; padding: 10px; text-align: center; }
        .code-box span { font-size: 11px; color: #666; display: block; }
        .code { font-family: ui-monospace, monospace; font-size: 26px; font-weight: 800; letter-spacing: 0.12em; color: #c83e3b; margin-top: 4px; }
        .footer { font-size: 11px; color: #555; margin-top: 10px; line-height: 1.4; }
        @media print { .no-print { display: none; } body { padding: 8px; } }
      </style>
    </head>
    <body>
      <div class="no-print" style="margin-bottom:16px; display:flex; justify-content:space-between; align-items:center;">
        <div>
          <h1>Tarjetas recortables de códigos secretos</h1>
          <p class="note">Recorta y entrega cada tarjeta doblada a su dueño. No contiene resultados, solo la llave secreta.</p>
        </div>
        <button onclick="window.print()" style="padding:10px 18px; background:#143d32; color:#fff; border:0; border-radius:8px; cursor:pointer; font-weight:600;">Imprimir tarjetas</button>
      </div>
      <div class="grid">${cardsHtml}</div>
    </body>
  </html>`);
  win.document.close();
}

function truncateText(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
