import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CalendarPlus,
  Coins,
  Download,
  Eye,
  EyeOff,
  Gift,
  Heart,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type { DecodedDraw, OrganizerDrawSession, PublicParticipant } from '../types';
import {
  CODE_LENGTH,
  decodeDrawPayload,
  decryptEnvelope,
  formatSecretCode,
  normalizeSecretCode,
} from '../lib/crypto';
import { THEMES } from '../lib/themes';
import {
  downloadCalendarIcs,
  downloadReminderCardPng,
  formatBudget,
  formatEventDate,
} from '../lib/exportUtils';
import { Avatar } from './Avatar';
import { HoldEnvelopeButton } from './HoldEnvelopeButton';

interface RevealViewProps {
  encodedDraw: string;
  initialParticipantIndex?: number | null;
  initialCode?: string | null;
  demoSession?: OrganizerDrawSession | null;
  onGoHome: () => void;
}

type RevealStage = 'select' | 'unlock' | 'ready' | 'revealed';

function getDaysUntil(dateStr?: string): string | null {
  if (!dateStr) return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86_400_000);
  if (diffDays === 0) return '¡Es hoy!';
  if (diffDays === 1) return '¡Es mañana!';
  if (diffDays > 1) return `Faltan ${diffDays} días`;
  return null;
}

export const RevealView: React.FC<RevealViewProps> = ({
  encodedDraw,
  initialParticipantIndex,
  initialCode,
  demoSession,
  onGoHome,
}) => {
  const [draw, setDraw] = useState<DecodedDraw | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [stage, setStage] = useState<RevealStage>('select');
  const [search, setSearch] = useState('');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  // Progressive anti-brute-force cooldown
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  // Decrypted recipient kept ONLY in component state (never localStorage)
  const [recipient, setRecipient] = useState<PublicParticipant | null>(null);
  const [privacyShieldOn, setPrivacyShieldOn] = useState(false);

  // Decode draw from URL hash (component is keyed by URL params so state starts fresh)
  useEffect(() => {
    let cancelled = false;

    decodeDrawPayload(encodedDraw)
      .then(async (decoded) => {
        if (cancelled) return;
        setDraw(decoded);

        // If arrived via Direct Personal Link (?p=...&k=...), auto-verify silently
        // without showing the recipient yet (still requires Hold-to-Reveal!)
        if (
          initialParticipantIndex !== null &&
          initialParticipantIndex !== undefined &&
          initialParticipantIndex >= 0 &&
          initialParticipantIndex < decoded.participants.length
        ) {
          setSelectedIdx(initialParticipantIndex);
          if (initialCode && normalizeSecretCode(initialCode).length === CODE_LENGTH) {
            try {
              const rec = await decryptEnvelope(decoded, initialParticipantIndex, initialCode);
              if (!cancelled) {
                setRecipient(rec);
                setStage('ready');
              }
            } catch {
              if (!cancelled) {
                setStage('unlock');
                setUnlockError(
                  'El enlace directo no coincidió con el código. Ingresa tu clave secreta manualmente.'
                );
              }
            }
          } else {
            setStage('unlock');
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'No se pudo cargar este sorteo.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [encodedDraw, initialParticipantIndex, initialCode]);

  // Cooldown timer tick
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const id = setInterval(() => {
      setCooldownSeconds((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [cooldownSeconds]);

  // Auto-hide revealed recipient if user switches tabs / apps (anti-peeking)
  useEffect(() => {
    if (stage !== 'revealed') return;
    const onVisibility = () => {
      if (document.hidden) {
        setPrivacyShieldOn(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [stage]);

  const theme = draw ? THEMES[draw.event.theme] || THEMES.festivo : THEMES.festivo;

  const filteredParticipants = useMemo(() => {
    if (!draw) return [];
    const q = search.trim().toLowerCase();
    if (!q) return draw.participants;
    return draw.participants.filter((p) => p.name.toLowerCase().includes(q));
  }, [draw, search]);

  const selectedParticipant =
    draw && selectedIdx !== null ? draw.participants[selectedIdx] : null;

  const handleSelectParticipant = (idx: number) => {
    setSelectedIdx(idx);
    setCodeInput('');
    setUnlockError(null);
    setRecipient(null);
    setStage('unlock');
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draw || selectedIdx === null || cooldownSeconds > 0 || unlocking) return;

    const clean = normalizeSecretCode(codeInput);
    if (clean.length !== CODE_LENGTH) {
      setUnlockError('El código secreto debe tener 6 caracteres (ej. K7M-9P2).');
      setShakeKey((k) => k + 1);
      return;
    }

    setUnlocking(true);
    setUnlockError(null);
    try {
      const rec = await decryptEnvelope(draw, selectedIdx, clean);
      setFailedAttempts(0);
      setRecipient(rec);
      setStage('ready');
    } catch (err) {
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      setShakeKey((k) => k + 1);

      // Escalating cooldown starting on 3rd failed attempt
      if (nextFails >= 3) {
        const wait = Math.min(25, (nextFails - 2) * 4);
        setCooldownSeconds(wait);
      }

      setUnlockError(
        err instanceof Error
          ? err.message
          : 'Código incorrecto. Revisa que elegiste tu propio nombre.'
      );
    } finally {
      setUnlocking(false);
    }
  };

  const handleEnvelopeOpened = () => {
    setStage('revealed');
    setPrivacyShieldOn(false);
    try {
      confetti({
        particleCount: 85,
        spread: 72,
        origin: { y: 0.58 },
        colors: theme.confettiColors,
      });
    } catch {
      // Ignore confetti issues in restricted environments
    }
  };

  const handleForgetAndReset = () => {
    setRecipient(null);
    setCodeInput('');
    setSelectedIdx(null);
    setUnlockError(null);
    setPrivacyShieldOn(false);
    setStage('select');
  };

  if (loading) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center space-y-4">
        <Loader2 className="w-10 h-10 text-[#143D32] animate-spin mx-auto" />
        <p className="text-sm font-semibold text-[#56605A]">
          Verificando sello criptográfico del sorteo...
        </p>
      </div>
    );
  }

  if (loadError || !draw) {
    return (
      <div className="max-w-lg mx-auto py-14">
        <div className="paper-card rounded-3xl border border-[#F2C3C1] p-7 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#FDF0EF] text-[#C83E3B] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#143D32]">
            No pudimos abrir este enlace
          </h1>
          <p className="text-sm text-[#5A645E] leading-relaxed">
            {loadError ||
              'El enlace parece estar incompleto o fue alterado. Pide al organizador que te lo reenvíe completo.'}
          </p>
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#143D32] text-white text-sm font-bold hover:bg-[#0F2F26] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Ir al inicio
          </button>
        </div>
      </div>
    );
  }

  const dateLabel = formatEventDate(draw.event.date, draw.event.time);
  const budgetLabel = formatBudget(draw.event);
  const daysUntil = getDaysUntil(draw.event.date);

  return (
    <div className="max-w-2xl mx-auto py-6 sm:py-10 space-y-6 animate-fade-up">
      {/* Didactic Demo Helper Banner (only shown when user clicked "Probar con un ejemplo") */}
      {demoSession && demoSession.encodedDraw === encodedDraw && (
        <div className="rounded-2xl bg-[#FFF8E6] border border-[#E7C97B] p-4 space-y-2.5 text-xs sm:text-sm text-[#5C4410]">
          <div className="flex items-center gap-2 font-bold text-[#8A5F07]">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Modo Demostración Interactiva (¡intenta hacer trampa para probarlo!)</span>
          </div>
          <p className="text-xs leading-relaxed">
            Usa uno de estos códigos de ejemplo para abrir su sobre, o intenta usar el código de una
            persona en el nombre de otra para comprobar que el cifrado AES-256 bloquea las trampas:
          </p>
          <div className="flex flex-wrap gap-2">
            {demoSession.invites.slice(0, 4).map((inv) => (
              <button
                key={inv.index}
                type="button"
                onClick={() => {
                  setSelectedIdx(inv.index);
                  setCodeInput(inv.code);
                  setUnlockError(null);
                  setRecipient(null);
                  setStage('unlock');
                }}
                className="px-2.5 py-1 rounded-lg bg-white border border-[#E5CE8F] hover:bg-[#FAF1D4] text-[11px] font-semibold text-[#1F2421] cursor-pointer"
              >
                {inv.name}: <span className="font-mono-code font-bold text-[#C83E3B]">{inv.code}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Event Cover Header */}
      <div
        className="rounded-[1.75rem] text-[#FAF6F0] p-6 sm:p-7 shadow-xl relative overflow-hidden"
        style={{ backgroundColor: theme.primary }}
      >
        <div
          className="absolute -right-14 -top-14 w-48 h-48 rounded-full opacity-20 pointer-events-none"
          style={{ background: `radial-gradient(circle, ${theme.gold} 0%, transparent 70%)` }}
        />

        <div className="relative space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/15">
              <Gift className="w-3.5 h-3.5" style={{ color: theme.gold }} />
              Intercambio Secreto
            </span>

            <div className="flex items-center gap-2">
              {daysUntil && (
                <span
                  className="text-xs font-bold px-2.5 py-1 rounded-full text-white"
                  style={{ backgroundColor: theme.accent }}
                >
                  {daysUntil}
                </span>
              )}
              <span
                className="font-mono-code text-[11px] px-2.5 py-1 rounded-full bg-black/25 border border-white/15"
                title="Sello criptográfico SHA-256: todos los participantes deben ver este mismo código"
              >
                Sello #{draw.seal}
              </span>
            </div>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
            {draw.event.title}
          </h1>

          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs sm:text-sm text-white/85 pt-1">
            {dateLabel && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" style={{ color: theme.gold }} />
                {dateLabel}
              </span>
            )}
            {draw.event.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" style={{ color: theme.gold }} />
                {draw.event.location}
              </span>
            )}
            {budgetLabel && (
              <span className="inline-flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5" style={{ color: theme.gold }} />
                {budgetLabel}
              </span>
            )}
          </div>

          {draw.event.rules && (
            <div className="mt-2 rounded-xl bg-black/20 border border-white/10 px-3.5 py-2.5 text-xs text-white/90">
              <strong style={{ color: theme.gold }}>Reglas:</strong> {draw.event.rules}
            </div>
          )}
        </div>
      </div>

      {/* STAGE 1: SELECT YOUR NAME */}
      {stage === 'select' && (
        <div className="paper-card rounded-[1.75rem] border border-[#E6DCC8] p-5 sm:p-7 space-y-5 animate-fade-up">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#C83E3B]">
              Paso 1 de 2
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#143D32]">
              ¿Quién eres? Selecciona tu nombre
            </h2>
            <p className="text-xs sm:text-sm text-[#56605A]">
              Cada sobre está cerrado con cifrado AES-256. Solo podrás abrir el tuyo con tu código
              secreto personal.
            </p>
          </div>

          {draw.participants.length >= 8 && (
            <div className="relative">
              <Search className="w-4 h-4 text-[#828B85] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar tu nombre..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#DCD1BC] focus:border-[#143D32] outline-none text-sm"
              />
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            {filteredParticipants.map((p) => (
              <button
                key={p.index}
                type="button"
                onClick={() => handleSelectParticipant(p.index)}
                className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white border border-[#E6DCC8] hover:border-[#143D32] hover:shadow-md text-left transition-all active:scale-[0.99] group cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={p.name} size="md" />
                  <div className="min-w-0">
                    <div className="font-bold text-sm sm:text-base text-[#1F2421] truncate group-hover:text-[#143D32]">
                      {p.name}
                    </div>
                    <div className="text-[11px] text-[#757F79] flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      Sobre sellado
                    </div>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#143D32] bg-[#E9F2EE] group-hover:bg-[#143D32] group-hover:text-white px-2.5 py-1 rounded-lg transition-colors shrink-0">
                  Abrir
                </span>
              </button>
            ))}
          </div>

          {filteredParticipants.length === 0 && (
            <p className="text-center text-sm text-[#6E7771] py-4">
              No encontramos ningún participante llamado "{search}".
            </p>
          )}
        </div>
      )}

      {/* STAGE 2: ENTER PERSONAL SECRET CODE */}
      {stage === 'unlock' && selectedParticipant && (
        <div
          key={shakeKey}
          className={`paper-card rounded-[1.75rem] border border-[#E6DCC8] p-6 sm:p-8 space-y-6 ${
            unlockError ? 'animate-shake' : 'animate-fade-up'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setStage('select');
              setUnlockError(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E6761] hover:text-[#143D32] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            ¿No eres {selectedParticipant.name}? Cambiar nombre
          </button>

          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <Avatar name={selectedParticipant.name} size="lg" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#C83E3B]">
                Paso 2 de 2 · Verificación de identidad
              </span>
              <h2 className="font-display text-2xl font-bold text-[#143D32] mt-0.5">
                Hola, {selectedParticipant.name}
              </h2>
              <p className="text-xs sm:text-sm text-[#56605A] mt-1 max-w-md mx-auto">
                Escribe el código secreto de 6 caracteres que te envió el organizador para descifrar
                tu sobre.
              </p>
            </div>
          </div>

          <form onSubmit={handleUnlockSubmit} className="max-w-sm mx-auto space-y-4">
            <div className="relative">
              <KeyRound className="w-5 h-5 text-[#8A938D] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(formatSecretCode(e.target.value));
                  setUnlockError(null);
                }}
                placeholder="Ej. K7M-9P2"
                maxLength={7}
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white border-2 border-[#DCD1BC] focus:border-[#143D32] outline-none font-mono-code text-center text-2xl font-bold tracking-[0.2em] text-[#143D32] uppercase"
              />
            </div>

            {unlockError && (
              <div className="rounded-xl bg-[#FDF0EF] border border-[#F2C3C1] text-[#A22B29] px-3.5 py-2.5 text-xs sm:text-sm flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{unlockError}</span>
              </div>
            )}

            {cooldownSeconds > 0 && (
              <div className="rounded-xl bg-[#FFF6E5] border border-[#E7C97B] text-[#7D5508] px-3.5 py-2.5 text-xs text-center font-semibold">
                🛡️ Protección anti-trampas activa: espera {cooldownSeconds}s antes de intentar de
                nuevo.
              </div>
            )}

            <button
              type="submit"
              disabled={unlocking || cooldownSeconds > 0 || normalizeSecretCode(codeInput).length < CODE_LENGTH}
              className="w-full py-3.5 rounded-2xl text-white font-bold text-sm sm:text-base shadow-lg transition-all active:scale-[0.99] disabled:opacity-45 flex items-center justify-center gap-2 cursor-pointer"
              style={{ backgroundColor: theme.primary }}
            >
              {unlocking ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Descifrando sobre...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-5 h-5" style={{ color: theme.gold }} />
                  <span>Desbloquear mi sobre</span>
                </>
              )}
            </button>
          </form>

          <p className="text-[11px] text-center text-[#77817B]">
            Sin tu código personal es criptográficamente imposible abrir este sobre.
          </p>
        </div>
      )}

      {/* STAGE 3: PRIVACY SHIELD + HOLD TO REVEAL */}
      {stage === 'ready' && selectedParticipant && recipient && (
        <div
          className="rounded-[2rem] p-7 sm:p-10 text-center text-[#FAF6F0] shadow-2xl border-2 space-y-6 animate-fade-up relative overflow-hidden"
          style={{
            backgroundColor: theme.envelopeBg,
            borderColor: theme.envelopeBorder,
          }}
        >
          {/* Decorative Envelope Flap Lines */}
          <div
            className="absolute top-0 left-0 right-0 h-24 opacity-30 pointer-events-none"
            style={{
              background:
                'linear-gradient(158deg, transparent 49%, rgba(255,255,255,0.4) 50%, transparent 51%), linear-gradient(202deg, transparent 49%, rgba(255,255,255,0.4) 50%, transparent 51%)',
            }}
          />

          <div className="relative space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
              <UserCheck className="w-3.5 h-3.5" style={{ color: theme.gold }} />
              <span>Sobre verificado para {selectedParticipant.name}</span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-bold pt-1">
              ¿Nadie está mirando tu pantalla?
            </h2>
            <p className="text-xs sm:text-sm text-white/80 max-w-md mx-auto">
              Tu sobre ya está descifrado en memoria, pero permanece oculto para protegerte de
              miradas curiosas.
            </p>
          </div>

          <div className="relative py-3">
            <HoldEnvelopeButton theme={theme} onComplete={handleEnvelopeOpened} />
          </div>

          <button
            type="button"
            onClick={handleForgetAndReset}
            className="relative text-xs text-white/65 hover:text-white underline underline-offset-4 cursor-pointer"
          >
            Cancelar y volver a la lista
          </button>
        </div>
      )}

      {/* STAGE 4: REVEALED RESULT */}
      {stage === 'revealed' && selectedParticipant && recipient && (
        <div className="space-y-4 animate-reveal-pop">
          <div className="paper-card rounded-[2rem] border-2 border-[#D49A3A]/70 overflow-hidden shadow-2xl">
            {/* Top Ribbon */}
            <div
              className="px-6 py-4 text-white flex items-center justify-between gap-3"
              style={{ backgroundColor: theme.primary }}
            >
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
                <Sparkles className="w-4 h-4" style={{ color: theme.gold }} />
                <span>Sobre abierto · Solo para {selectedParticipant.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setPrivacyShieldOn((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
              >
                {privacyShieldOn ? (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    Mostrar
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    Ocultar
                  </>
                )}
              </button>
            </div>

            {privacyShieldOn ? (
              <div className="p-10 sm:p-12 text-center space-y-4 bg-[#FAF6F0]">
                <div className="w-16 h-16 rounded-full bg-[#143D32]/10 text-[#143D32] flex items-center justify-center mx-auto">
                  <EyeOff className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-xl font-bold text-[#143D32]">
                    Resultado oculto por privacidad
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5A645E]">
                    Cuando nadie esté mirando tu pantalla, toca el botón para volver a verlo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPrivacyShieldOn(false)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#143D32] text-white text-sm font-bold hover:bg-[#0F2F26] cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  Mostrar nuevamente
                </button>
              </div>
            ) : (
              <div className="p-6 sm:p-9 text-center space-y-6 bg-white">
                <div className="space-y-2">
                  <p className="text-xs sm:text-sm font-bold uppercase tracking-widest text-[#6D7771]">
                    ¡Te tocó regalarle a...!
                  </p>

                  <div className="py-5 px-4 rounded-3xl bg-[#FAF6F0] border-2 border-dashed border-[#D49A3A]/70 space-y-3">
                    <div className="flex justify-center">
                      <Avatar name={recipient.name} size="lg" />
                    </div>
                    <div
                      className="font-display text-3xl sm:text-5xl font-bold tracking-tight"
                      style={{ color: theme.accent }}
                    >
                      {recipient.name}
                    </div>
                  </div>
                </div>

                {recipient.wishlist && (
                  <div className="rounded-2xl bg-[#F5FAF7] border border-[#CDE3D6] p-4 text-left space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#143D32]">
                      <Heart className="w-3.5 h-3.5 text-[#C83E3B] fill-[#C83E3B]" />
                      Pistas y gustos de {recipient.name}
                    </div>
                    <p className="text-sm text-[#2A332E] leading-relaxed">{recipient.wishlist}</p>
                  </div>
                )}

                <p className="text-xs text-[#6B746E]">
                  🤫 Mantén el secreto hasta el día del intercambio. Si cambias de pestaña, esta
                  pantalla se ocultará automáticamente.
                </p>

                {/* Keepsake & Privacy Actions */}
                <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadReminderCardPng({
                        giverName: selectedParticipant.name,
                        recipientName: recipient.name,
                        recipientWishlist: recipient.wishlist,
                        event: draw.event,
                        seal: draw.seal,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#143D32] hover:bg-[#0F2F26] text-white text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Guardar tarjeta PNG
                  </button>

                  {draw.event.date && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadCalendarIcs(draw.event, recipient.name, recipient.wishlist)
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F3ECE0] hover:bg-[#E8DEC9] text-[#143D32] text-xs sm:text-sm font-bold cursor-pointer"
                    >
                      <CalendarPlus className="w-4 h-4" />
                      Añadir al calendario
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleForgetAndReset}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#DFD4BC] hover:bg-[#FAF6F0] text-[#56605A] text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Cerrar y olvidar
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="text-center text-[11px] text-[#757E78] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#143D32]" />
            <span>
              Sorteo verificado · Sello oficial{' '}
              <strong className="font-mono-code">#{draw.seal}</strong> · Descifrado localmente en tu
              dispositivo
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
