import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Link2,
  Lock,
  MessageCircle,
  Printer,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { OrganizerDrawSession } from '../types';
import {
  buildGroupWhatsAppMessage,
  buildPersonalInviteMessage,
  downloadOrganizerBackupTxt,
  formatBudget,
  formatEventDate,
  openWhatsAppShare,
  printSecretCodeCards,
} from '../lib/exportUtils';
import { Avatar } from './Avatar';

interface OrganizerDashboardProps {
  session: OrganizerDrawSession;
  relaxedMutualPairs?: boolean;
  onUpdateSession: (updated: OrganizerDrawSession) => void;
  onOpenMyEnvelope: (url: string) => void;
  onCreateNew: () => void;
}

export const OrganizerDashboard: React.FC<OrganizerDashboardProps> = ({
  session,
  relaxedMutualPairs,
  onUpdateSession,
  onOpenMyEnvelope,
  onCreateNew,
}) => {
  const [inviteMode, setInviteMode] = useState<'code-only' | 'direct-link'>('code-only');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [revealedCodeIdx, setRevealedCodeIdx] = useState<number | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [confirmDestroy, setConfirmDestroy] = useState(false);

  const sentCount = session.invites.filter((i) => i.sent).length;
  const totalCount = session.invites.length;
  const allSent = sentCount === totalCount;

  useEffect(() => {
    if (!showQr || qrDataUrl) return;
    QRCode.toDataURL(session.shareUrl, {
      width: 280,
      margin: 2,
      color: { dark: '#143D32', light: '#FAF6F0' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [showQr, qrDataUrl, session.shareUrl]);

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2200);
  };

  const markSent = (index: number, value = true) => {
    onUpdateSession({
      ...session,
      invites: session.invites.map((inv) =>
        inv.index === index ? { ...inv, sent: value } : inv
      ),
    });
  };

  const handleDestroyCodes = () => {
    onUpdateSession({
      ...session,
      codesDestroyed: true,
      invites: session.invites.map((inv) => ({
        ...inv,
        code: '••••••',
        personalUrl: '',
      })),
    });
    setConfirmDestroy(false);
    setRevealedCodeIdx(null);
  };

  const dateLabel = formatEventDate(session.event.date, session.event.time);
  const budgetLabel = formatBudget(session.event);

  return (
    <div className="max-w-4xl mx-auto py-6 sm:py-10 space-y-6 animate-fade-up">
      {/* Top Success & Blind Mode Banner */}
      <div className="rounded-[1.75rem] bg-[#143D32] text-[#FAF6F0] p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#F0C869] text-xs font-bold">
              <ShieldCheck className="w-4 h-4" />
              <span>Modo Ciego Activo · Resultados cifrados y ocultos</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
              ¡Sorteo sellado! {session.event.title}
            </h1>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs sm:text-sm text-[#D1E0D9]">
              {dateLabel && <span>📅 {dateLabel}</span>}
              {session.event.location && <span>📍 {session.event.location}</span>}
              {budgetLabel && <span>💰 {budgetLabel}</span>}
            </div>
          </div>

          <div className="bg-black/25 border border-white/15 rounded-2xl px-4 py-3 text-center shrink-0">
            <div className="text-[10px] uppercase tracking-widest text-[#CFE0D8]">
              Sello oficial SHA-256
            </div>
            <div className="font-mono-code text-lg font-bold text-[#F0C869] mt-0.5">
              #{session.seal}
            </div>
          </div>
        </div>

        {relaxedMutualPairs && (
          <div className="mt-4 rounded-xl bg-[#D49A3A]/20 border border-[#D49A3A]/40 px-4 py-2.5 text-xs text-[#FBE9B7]">
            Nota: Debido a las exclusiones configuradas, se permitió alguna pareja recíproca para
            que el sorteo fuera matemáticamente posible.
          </div>
        )}
      </div>

      {/* STEP A: General Group Link */}
      <div className="paper-card rounded-[1.75rem] border border-[#E6DCC8] p-5 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#C83E3B]">
              Paso 1 de reparto
            </span>
            <h2 className="font-display text-xl font-bold text-[#143D32]">
              Comparte el enlace general en el grupo
            </h2>
            <p className="text-xs sm:text-sm text-[#56605A]">
              Todos abren este mismo enlace, seleccionan su nombre y colocan su clave secreta
              personal.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowQr((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F3ECE0] hover:bg-[#EAE0CE] text-[#143D32] text-xs font-bold shrink-0 cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            {showQr ? 'Ocultar QR' : 'Mostrar QR'}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            readOnly
            value={session.shareUrl}
            onFocus={(e) => e.target.select()}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#DFD4BC] font-mono-code text-xs text-[#424B45] outline-none"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => copyText(session.shareUrl, 'group-link')}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#143D32] hover:bg-[#0F2F26] text-white text-xs sm:text-sm font-bold cursor-pointer"
            >
              {copiedId === 'group-link' ? (
                <>
                  <Check className="w-4 h-4 text-[#7EE2B8]" />
                  <span>¡Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copiar link</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => openWhatsAppShare(buildGroupWhatsAppMessage(session))}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1E8E4E] hover:bg-[#177740] text-white text-xs sm:text-sm font-bold cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Enviar al grupo</span>
            </button>
          </div>
        </div>

        {showQr && (
          <div className="rounded-2xl bg-[#FAF6F0] border border-[#E5DAC4] p-5 flex flex-col sm:flex-row items-center gap-5 animate-fade-up">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Código QR del sorteo"
                className="w-44 h-44 rounded-xl border border-[#DFD4BC] bg-white p-2 shadow-sm"
              />
            ) : (
              <div className="w-44 h-44 rounded-xl bg-white flex items-center justify-center text-xs text-[#777]">
                Generando QR...
              </div>
            )}
            <div className="space-y-2 text-center sm:text-left">
              <h3 className="font-bold text-sm text-[#143D32]">
                Ideal si están todos reunidos en persona
              </h3>
              <p className="text-xs text-[#56605A] leading-relaxed max-w-sm">
                Cada persona escanea este código QR con la cámara de su celular para abrir el
                sorteo. Nadie podrá abrir el sobre de otro sin su código secreto.
              </p>
              {qrDataUrl && (
                <a
                  href={qrDataUrl}
                  download={`qr-sorteo-${session.seal.toLowerCase()}.png`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C83E3B] hover:underline"
                >
                  <Download className="w-3.5 h-3.5" />
                  Descargar imagen QR
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* STEP B: Individual Secret Keys */}
      <div className="paper-card rounded-[1.75rem] border border-[#E6DCC8] p-5 sm:p-7 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#C83E3B]">
              Paso 2 de reparto · {sentCount} de {totalCount} enviados
            </span>
            <h2 className="font-display text-xl font-bold text-[#143D32]">
              Envía a cada persona su llave secreta por privado
            </h2>
            <p className="text-xs sm:text-sm text-[#56605A]">
              Los códigos aparecen ocultos para que no los memorices por accidente. Solo pulsa
              WhatsApp o Copiar junto a cada nombre.
            </p>
          </div>

          {!session.codesDestroyed && (
            <div className="inline-flex rounded-xl bg-[#F3ECE0] p-1 self-start shrink-0">
              <button
                type="button"
                onClick={() => setInviteMode('code-only')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  inviteMode === 'code-only'
                    ? 'bg-white text-[#143D32] shadow-sm'
                    : 'text-[#626C66]'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                Solo código
              </button>
              <button
                type="button"
                onClick={() => setInviteMode('direct-link')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  inviteMode === 'direct-link'
                    ? 'bg-white text-[#143D32] shadow-sm'
                    : 'text-[#626C66]'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                Link directo 1-clic
              </button>
            </div>
          )}
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2.5 rounded-full bg-[#EFE8DA] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${(sentCount / Math.max(1, totalCount)) * 100}%`,
              backgroundColor: allSent ? '#1E8E4E' : '#D49A3A',
            }}
          />
        </div>

        {session.codesDestroyed ? (
          <div className="rounded-2xl bg-[#E9F2EE] border border-[#C6DED3] p-6 text-center space-y-3">
            <Lock className="w-8 h-8 text-[#143D32] mx-auto" />
            <h3 className="font-display text-lg font-bold text-[#143D32]">
              Códigos destruidos de este dispositivo (Modo 100% Ciego)
            </h3>
            <p className="text-xs sm:text-sm text-[#4F5D56] max-w-md mx-auto">
              Ya nadie en este navegador —ni siquiera tú como organizador— puede consultar las
              claves de los participantes. El enlace general del grupo sigue funcionando para todos.
            </p>
            <button
              type="button"
              onClick={() => onOpenMyEnvelope(session.shareUrl)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#143D32] text-white text-xs sm:text-sm font-bold hover:bg-[#0F2F26] cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              Ir a la página del sorteo para abrir mi sobre
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {session.invites.map((inv) => {
              const isCodeVisible = revealedCodeIdx === inv.index;
              const copyKey = `inv-${inv.index}`;
              const msg = buildPersonalInviteMessage(session, inv, inviteMode);

              return (
                <div
                  key={inv.index}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all ${
                    inv.sent
                      ? 'bg-[#F5FBF7] border-[#C9E5D5]'
                      : 'bg-white border-[#EAE0CE] hover:border-[#D7C8AE]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={inv.name} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm sm:text-base text-[#1F2421] truncate">
                          {inv.name}
                        </span>
                        {inv.sent && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCF3E5] text-[#146C3B] text-[10px] font-bold shrink-0">
                            <CheckCircle2 className="w-3 h-3" />
                            Enviado
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-mono-code text-xs text-[#66706A] tracking-wider">
                          {isCodeVisible ? inv.code : '•••-•••'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedCodeIdx(isCodeVisible ? null : inv.index)
                          }
                          className="text-[11px] text-[#7D8781] hover:text-[#143D32] inline-flex items-center gap-1 cursor-pointer"
                          title={isCodeVisible ? 'Ocultar código' : 'Ver código'}
                        >
                          {isCodeVisible ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        openWhatsAppShare(msg);
                        markSent(inv.index, true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1E8E4E] hover:bg-[#177740] text-white text-xs font-bold cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        copyText(msg, copyKey);
                        markSent(inv.index, true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F3ECE0] hover:bg-[#E8DEC9] text-[#143D32] text-xs font-bold cursor-pointer"
                    >
                      {copiedId === copyKey ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#1E8E4E]" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copiar
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenMyEnvelope(inv.personalUrl)}
                      title="Si este eres tú, abre tu propio sobre"
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-[#DFD4BC] hover:bg-[#FAF6F0] text-[#4E5953] text-xs font-semibold cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#D49A3A]" />
                      <span>Soy yo</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => markSent(inv.index, !inv.sent)}
                      title={inv.sent ? 'Marcar como pendiente' : 'Marcar como enviado'}
                      className={`p-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                        inv.sent
                          ? 'border-[#B6DFC7] bg-[#E3F5EA] text-[#146C3B]'
                          : 'border-[#E6DCC8] text-[#8E9792] hover:bg-[#FAF6F0]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Extra Organizer Tools */}
      <div className="paper-card rounded-[1.75rem] border border-[#E6DCC8] p-5 sm:p-6 space-y-4">
        <h3 className="font-bold text-sm text-[#143D32]">Herramientas útiles del organizador</h3>

        <div className="flex flex-wrap gap-2.5">
          {!session.codesDestroyed && (
            <>
              <button
                type="button"
                onClick={() => printSecretCodeCards(session)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#DFD4BC] hover:bg-[#FAF6F0] text-xs sm:text-sm font-semibold text-[#143D32] cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#C83E3B]" />
                Imprimir tarjetas de códigos
              </button>

              <button
                type="button"
                onClick={() => downloadOrganizerBackupTxt(session)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#DFD4BC] hover:bg-[#FAF6F0] text-xs sm:text-sm font-semibold text-[#143D32] cursor-pointer"
              >
                <FileText className="w-4 h-4 text-[#D49A3A]" />
                Respaldo .txt (sin resultados)
              </button>

              <button
                type="button"
                onClick={() => setConfirmDestroy(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FDF0EF] border border-[#F2C3C1] hover:bg-[#FCE2E0] text-xs sm:text-sm font-semibold text-[#A22B29] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Destruir códigos de mi dispositivo
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E9F2EE] hover:bg-[#DAE8E1] text-xs sm:text-sm font-semibold text-[#143D32] ml-auto cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Crear otro sorteo
          </button>
        </div>

        {confirmDestroy && (
          <div className="rounded-2xl bg-[#FDF0EF] border border-[#F2C3C1] p-4 space-y-3 animate-fade-up">
            <div className="flex items-start gap-2.5 text-[#8E2321]">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm">
                <strong>¿Seguro que quieres destruir todos los códigos de este dispositivo?</strong>
                <p className="mt-1 opacity-90">
                  Hazlo solo cuando todos hayan recibido su clave (o después de guardar tu propio
                  código). Una vez borrados, ni tú podrás volver a ver las llaves de nadie.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDestroy(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-[#56605A] hover:bg-black/5 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDestroyCodes}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#C83E3B] text-white hover:bg-[#AE312E] cursor-pointer"
              >
                Sí, destruir códigos ahora
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
