import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  Calendar,
  CheckCircle2,
  ClipboardPaste,
  Coins,
  Gift,
  Heart,
  Loader2,
  Lock,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type {
  EventConfig,
  ExclusionRule,
  OrganizerDrawSession,
  ParticipantInput,
  ThemeId,
} from '../types';
import { CURRENCIES, THEMES } from '../lib/themes';
import { generateDrawAssignments } from '../lib/draw';
import { createEncryptedDraw } from '../lib/crypto';
import { Avatar } from './Avatar';

interface CreateWizardProps {
  onComplete: (session: OrganizerDrawSession, relaxedMutualPairs: boolean) => void;
  onCancel: () => void;
}

function makeId(): string {
  return Math.random().toString(36).slice(2, 10);
}

const SAMPLE_PARTICIPANTS: ParticipantInput[] = [
  { id: 's1', name: 'Sofía Martínez', wishlist: 'Café de especialidad, tazas bonitas o libros' },
  { id: 's2', name: 'Mateo Rojas', wishlist: 'Accesorios tech, termo o chocolates oscuros' },
  { id: 's3', name: 'Valentina Cruz', wishlist: 'Velas aromáticas, plantas suculentas, color verde' },
  { id: 's4', name: 'Lucas Paredes', wishlist: 'Juegos de mesa, calcetines divertidos talla 42' },
  { id: 's5', name: 'Camila Vega', wishlist: 'Libretas artesanales, té verde o bufanda' },
];

export const CreateWizard: React.FC<CreateWizardProps> = ({ onComplete, onCancel }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [event, setEvent] = useState<EventConfig>({
    title: '',
    date: '',
    time: '',
    location: '',
    budgetMin: '',
    budgetMax: '',
    currency: 'Bs',
    rules: '',
    organizerName: '',
    theme: 'festivo',
    avoidMutualPairs: true,
  });

  const [participants, setParticipants] = useState<ParticipantInput[]>([
    { id: makeId(), name: '', wishlist: '' },
    { id: makeId(), name: '', wishlist: '' },
    { id: makeId(), name: '', wishlist: '' },
  ]);

  const [newName, setNewName] = useState('');
  const [newWishlist, setNewWishlist] = useState('');
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const [exclusions, setExclusions] = useState<ExclusionRule[]>([]);
  const [exFrom, setExFrom] = useState('');
  const [exTo, setExTo] = useState('');
  const [exMutual, setExMutual] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const validParticipants = useMemo(
    () => participants.filter((p) => p.name.trim().length > 0),
    [participants]
  );

  const duplicateNames = useMemo(() => {
    const seen = new Map<string, number>();
    for (const p of validParticipants) {
      const key = p.name.trim().toLowerCase();
      seen.set(key, (seen.get(key) || 0) + 1);
    }
    return Array.from(seen.entries())
      .filter(([, count]) => count > 1)
      .map(([name]) => name);
  }, [validParticipants]);

  // Live feasibility check on Step 3
  const feasibility = useMemo(() => {
    if (validParticipants.length < 3 || duplicateNames.length > 0) {
      return { possible: false, reason: 'Agrega al menos 3 participantes con nombres únicos.' };
    }
    return generateDrawAssignments(validParticipants, exclusions, event.avoidMutualPairs);
  }, [validParticipants, exclusions, event.avoidMutualPairs, duplicateNames.length]);

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;

    // Replace first empty slot if any, otherwise append
    const emptyIdx = participants.findIndex((p) => !p.name.trim());
    if (emptyIdx !== -1) {
      setParticipants((prev) =>
        prev.map((p, idx) =>
          idx === emptyIdx ? { ...p, name: trimmed, wishlist: newWishlist.trim() } : p
        )
      );
    } else {
      setParticipants((prev) => [
        ...prev,
        { id: makeId(), name: trimmed, wishlist: newWishlist.trim() },
      ]);
    }
    setNewName('');
    setNewWishlist('');
    setErrorMsg(null);
  };

  const handleBulkImport = () => {
    const rawNames = bulkText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (rawNames.length === 0) return;

    const existingFilled = participants.filter((p) => p.name.trim().length > 0);
    const existingLower = new Set(existingFilled.map((p) => p.name.trim().toLowerCase()));
    const additions: ParticipantInput[] = [];

    for (const raw of rawNames) {
      // Allow optional "Nombre - gustos" syntax
      const [namePart, ...rest] = raw.split(/\s[-–:]\s/);
      const cleanName = namePart.trim();
      if (!cleanName || existingLower.has(cleanName.toLowerCase())) continue;
      existingLower.add(cleanName.toLowerCase());
      additions.push({
        id: makeId(),
        name: cleanName,
        wishlist: rest.join(' - ').trim(),
      });
    }

    setParticipants([...existingFilled, ...additions]);
    setBulkText('');
    setShowBulkPaste(false);
    setErrorMsg(null);
  };

  const handleLoadSample = () => {
    if (!event.title.trim()) {
      setEvent((prev) => ({
        ...prev,
        title: 'Intercambio de Regalos 2026',
        budgetMax: prev.budgetMax || '150',
        rules: prev.rules || 'Traer el regalo envuelto y con una pequeña pista en la tarjeta.',
      }));
    }
    setParticipants(SAMPLE_PARTICIPANTS.map((p) => ({ ...p, id: makeId() })));
    setExclusions([]);
    setErrorMsg(null);
  };

  const handleRemoveParticipant = (id: string) => {
    setParticipants((prev) => prev.filter((p) => p.id !== id));
    setExclusions((prev) => prev.filter((ex) => ex.fromId !== id && ex.toId !== id));
  };

  const handleAddExclusion = () => {
    if (!exFrom || !exTo || exFrom === exTo) return;
    const already = exclusions.some(
      (ex) =>
        (ex.fromId === exFrom && ex.toId === exTo) ||
        (ex.mutual && ex.fromId === exTo && ex.toId === exFrom)
    );
    if (already) return;
    setExclusions((prev) => [
      ...prev,
      { id: makeId(), fromId: exFrom, toId: exTo, mutual: exMutual },
    ]);
    setExFrom('');
    setExTo('');
  };

  const goNextStep = () => {
    setErrorMsg(null);
    if (step === 1) {
      if (!event.title.trim()) {
        setErrorMsg('Ponle un nombre a tu intercambio (ej. "Navidad Familia Pérez").');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (validParticipants.length < 3) {
        setErrorMsg(
          'Necesitas al menos 3 participantes para que haya verdadera sorpresa en el sorteo.'
        );
        return;
      }
      if (duplicateNames.length > 0) {
        setErrorMsg(
          `Hay nombres repetidos (${duplicateNames.join(', ')}). Agrega apellido o apodo para diferenciarlos.`
        );
        return;
      }
      setStep(3);
    }
  };

  const handleCreateDraw = async () => {
    setErrorMsg(null);
    if (!feasibility.possible) {
      setErrorMsg(feasibility.reason || 'Revisa las exclusiones antes de sortear.');
      return;
    }

    setSubmitting(true);
    try {
      // Tiny delay so the user feels the cryptographic sealing feedback smoothly
      const baseUrl = `${window.location.origin}${window.location.pathname}`;
      const { session, relaxedMutualPairs } = await createEncryptedDraw(
        event,
        validParticipants,
        exclusions,
        baseUrl
      );
      onComplete(session, relaxedMutualPairs);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ocurrió un error al crear el sorteo.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedTheme = THEMES[event.theme];

  return (
    <div className="max-w-3xl mx-auto py-6 sm:py-10 space-y-6 animate-fade-up">
      {/* Header & Stepper */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5D6660] hover:text-[#143D32] mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al inicio
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#143D32]">
            Crear sorteo secreto
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {[
            { num: 1 as const, label: 'Evento' },
            { num: 2 as const, label: 'Personas' },
            { num: 3 as const, label: 'Sellar' },
          ].map((item, idx) => {
            const active = step === item.num;
            const done = step > item.num;
            return (
              <React.Fragment key={item.num}>
                <button
                  type="button"
                  onClick={() => {
                    if (item.num < step) setStep(item.num);
                  }}
                  disabled={item.num > step}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                    active
                      ? 'bg-[#143D32] text-[#FAF6F0] shadow-sm'
                      : done
                        ? 'bg-[#E3EFE8] text-[#143D32] cursor-pointer hover:bg-[#D5E7DD]'
                        : 'bg-white/60 text-[#8B948E] border border-[#E6DCC8]'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1E7A56]" />
                  ) : (
                    <span>{item.num}</span>
                  )}
                  <span>{item.label}</span>
                </button>
                {idx < 2 && <div className="w-4 h-px bg-[#D9CEB8]" />}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Main Card */}
      <div className="paper-card rounded-[1.75rem] border border-[#E6DCC8] p-5 sm:p-8 space-y-6">
        {errorMsg && (
          <div className="rounded-2xl bg-[#FDF0EF] border border-[#F2C3C1] text-[#A22B29] px-4 py-3 text-sm flex items-start gap-2.5 animate-shake">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* STEP 1: EVENT DETAILS */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-bold text-[#143D32] flex items-center gap-2">
                <Gift className="w-5 h-5 text-[#C83E3B]" />
                1. Cuéntanos sobre tu intercambio
              </h2>
              <p className="text-sm text-[#5B645E]">
                Esta información aparecerá en la portada del sorteo y dentro del sobre de cada
                participante.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#1F2421] mb-1.5">
                  Nombre del intercambio <span className="text-[#C83E3B]">*</span>
                </label>
                <input
                  type="text"
                  value={event.title}
                  onChange={(e) => setEvent({ ...event, title: e.target.value })}
                  placeholder="Ej. Intercambio Navideño Familia Pérez 2026"
                  maxLength={70}
                  className="w-full px-4 py-3 rounded-xl bg-white border border-[#DCD1BC] focus:border-[#143D32] focus:ring-2 focus:ring-[#143D32]/15 outline-none text-sm sm:text-base"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#1F2421] mb-1.5 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#6B756F]" />
                    Fecha de entrega <span className="text-xs font-normal text-[#7B847E]">(opcional)</span>
                  </label>
                  <input
                    type="date"
                    value={event.date}
                    onChange={(e) => setEvent({ ...event, date: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#DCD1BC] focus:border-[#143D32] focus:ring-2 focus:ring-[#143D32]/15 outline-none text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#1F2421] mb-1.5">
                    Hora <span className="text-xs font-normal text-[#7B847E]">(opcional)</span>
                  </label>
                  <input
                    type="time"
                    value={event.time}
                    onChange={(e) => setEvent({ ...event, time: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#DCD1BC] focus:border-[#143D32] focus:ring-2 focus:ring-[#143D32]/15 outline-none text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#1F2421] mb-1.5 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#6B756F]" />
                    Lugar <span className="text-xs font-normal text-[#7B847E]">(opcional)</span>
                  </label>
                  <input
                    type="text"
                    value={event.location}
                    onChange={(e) => setEvent({ ...event, location: e.target.value })}
                    placeholder="Ej. Casa de la abuela / Oficina Piso 3"
                    maxLength={70}
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#DCD1BC] focus:border-[#143D32] focus:ring-2 focus:ring-[#143D32]/15 outline-none text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#1F2421] mb-1.5">
                    Organizado por <span className="text-xs font-normal text-[#7B847E]">(opcional)</span>
                  </label>
                  <input
                    type="text"
                    value={event.organizerName}
                    onChange={(e) => setEvent({ ...event, organizerName: e.target.value })}
                    placeholder="Ej. Andrea"
                    maxLength={40}
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#DCD1BC] focus:border-[#143D32] focus:ring-2 focus:ring-[#143D32]/15 outline-none text-sm"
                  />
                </div>
              </div>

              {/* Budget */}
              <div>
                <label className="block text-sm font-semibold text-[#1F2421] mb-1.5 flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-[#6B756F]" />
                  Presupuesto sugerido{' '}
                  <span className="text-xs font-normal text-[#7B847E]">(opcional)</span>
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <select
                    value={event.currency}
                    onChange={(e) => setEvent({ ...event, currency: e.target.value })}
                    className="px-3 py-2.5 rounded-xl bg-white border border-[#DCD1BC] focus:border-[#143D32] outline-none text-sm font-medium"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={event.budgetMin}
                    onChange={(e) => setEvent({ ...event, budgetMin: e.target.value })}
                    placeholder="Mínimo (ej. 50)"
                    maxLength={12}
                    className="px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD1BC] focus:border-[#143D32] outline-none text-sm"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={event.budgetMax}
                    onChange={(e) => setEvent({ ...event, budgetMax: e.target.value })}
                    placeholder="Máximo (ej. 150)"
                    maxLength={12}
                    className="px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD1BC] focus:border-[#143D32] outline-none text-sm"
                  />
                </div>
              </div>

              {/* Rules */}
              <div>
                <label className="block text-sm font-semibold text-[#1F2421] mb-1.5">
                  Reglas o notas para el grupo{' '}
                  <span className="text-xs font-normal text-[#7B847E]">(opcional)</span>
                </label>
                <textarea
                  rows={2}
                  value={event.rules}
                  onChange={(e) => setEvent({ ...event, rules: e.target.value })}
                  placeholder="Ej. Regalo envuelto sin nombre, incluir una tarjeta con pista..."
                  maxLength={220}
                  className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#DCD1BC] focus:border-[#143D32] focus:ring-2 focus:ring-[#143D32]/15 outline-none text-sm resize-none"
                />
              </div>

              {/* Theme Picker */}
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-[#1F2421]">
                  Estilo visual del sobre
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(Object.keys(THEMES) as ThemeId[]).map((tid) => {
                    const t = THEMES[tid];
                    const active = event.theme === tid;
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => setEvent({ ...event, theme: tid })}
                        className={`text-left p-3 rounded-2xl border-2 transition-all cursor-pointer ${
                          active
                            ? 'border-[#143D32] bg-white shadow-md scale-[1.01]'
                            : 'border-[#E6DCC8] bg-white/60 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-2">
                          <span
                            className="w-5 h-5 rounded-full shadow-inner"
                            style={{ backgroundColor: t.primary }}
                          />
                          <span
                            className="w-4 h-4 rounded-full"
                            style={{ backgroundColor: t.accent }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full"
                            style={{ backgroundColor: t.gold }}
                          />
                        </div>
                        <div className="text-xs font-bold text-[#1F2421] leading-tight">
                          {t.name}
                        </div>
                        <div className="text-[11px] text-[#6A736D] mt-0.5">{t.badge}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: PARTICIPANTS */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#143D32] flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#C83E3B]" />
                  2. ¿Quiénes participan? ({validParticipants.length})
                </h2>
                <p className="text-sm text-[#5B645E]">
                  Mínimo 3 personas. Opcionalmente agrega gustos o talla para ayudar a quien le
                  toque regalarles.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowBulkPaste((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#F3ECE0] hover:bg-[#EAE0CE] text-[#143D32] cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  Pegar lista
                </button>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#E9F2EE] hover:bg-[#DAE8E1] text-[#143D32] cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Ejemplo
                </button>
              </div>
            </div>

            {/* Bulk Paste Panel */}
            {showBulkPaste && (
              <div className="rounded-2xl bg-[#F8F3EA] border border-[#E3D7BF] p-4 space-y-3 animate-fade-up">
                <label className="block text-xs font-bold text-[#143D32]">
                  Pega los nombres (uno por línea o separados por coma). También puedes escribir{' '}
                  <span className="font-mono-code">Nombre - gustos</span>:
                </label>
                <textarea
                  rows={4}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={'Ana Pérez - café y libros\nCarlos Gómez - chocolates\nLucía Torres'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD1BC] outline-none text-sm"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBulkPaste(false)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#5D6660] hover:bg-black/5 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkImport}
                    className="px-4 py-1.5 rounded-lg text-xs font-bold bg-[#143D32] text-white hover:bg-[#0F2F26] cursor-pointer"
                  >
                    Agregar nombres
                  </button>
                </div>
              </div>
            )}

            {/* Quick Add Form */}
            <form
              onSubmit={handleAddSingle}
              className="rounded-2xl bg-[#F9F5EE] border border-[#E5DAC4] p-3.5 grid sm:grid-cols-12 gap-2.5"
            >
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nombre del participante..."
                maxLength={42}
                className="sm:col-span-5 px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD1BC] focus:border-[#143D32] outline-none text-sm"
              />
              <input
                type="text"
                value={newWishlist}
                onChange={(e) => setNewWishlist(e.target.value)}
                placeholder="Gustos / pistas (opcional)"
                maxLength={120}
                className="sm:col-span-5 px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD1BC] focus:border-[#143D32] outline-none text-sm"
              />
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#143D32] hover:bg-[#0F2F26] text-white text-sm font-bold cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Añadir</span>
              </button>
            </form>

            {/* Editable Participants List */}
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {participants.map((p, idx) => {
                const isDup =
                  p.name.trim().length > 0 &&
                  duplicateNames.includes(p.name.trim().toLowerCase());
                return (
                  <div
                    key={p.id}
                    className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-3 rounded-2xl border transition-colors ${
                      isDup
                        ? 'bg-[#FDF0EF] border-[#E8A5A3]'
                        : 'bg-white border-[#EAE1CF] hover:border-[#D6C8AD]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 sm:w-[44%]">
                      {p.name.trim() ? (
                        <Avatar name={p.name} size="sm" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-[#EFE9DC] text-[#8A918C] flex items-center justify-center text-xs font-bold shrink-0">
                          {idx + 1}
                        </div>
                      )}
                      <input
                        type="text"
                        value={p.name}
                        onChange={(e) =>
                          setParticipants((prev) =>
                            prev.map((item) =>
                              item.id === p.id ? { ...item, name: e.target.value } : item
                            )
                          )
                        }
                        placeholder={`Participante ${idx + 1}`}
                        maxLength={42}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-transparent border border-transparent focus:border-[#DCD1BC] focus:bg-[#FAF6F0] outline-none text-sm font-semibold text-[#1F2421]"
                      />
                    </div>

                    <div className="flex items-center gap-2 flex-1">
                      <Heart className="w-3.5 h-3.5 text-[#C83E3B]/70 shrink-0 hidden sm:block" />
                      <input
                        type="text"
                        value={p.wishlist || ''}
                        onChange={(e) =>
                          setParticipants((prev) =>
                            prev.map((item) =>
                              item.id === p.id ? { ...item, wishlist: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Pistas de regalo: talla, color, gustos (opcional)"
                        maxLength={120}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-transparent focus:border-[#DCD1BC] focus:bg-white outline-none text-xs sm:text-sm text-[#4B554F]"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveParticipant(p.id)}
                        disabled={participants.length <= 1}
                        title="Quitar participante"
                        className="p-2 rounded-lg text-[#9A8F7E] hover:text-[#C83E3B] hover:bg-[#FDF0EF] disabled:opacity-30 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() =>
                setParticipants((prev) => [...prev, { id: makeId(), name: '', wishlist: '' }])
              }
              className="w-full py-2.5 rounded-xl border-2 border-dashed border-[#D8CCB4] hover:border-[#143D32] text-xs sm:text-sm font-semibold text-[#5A655F] hover:text-[#143D32] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Agregar otra fila
            </button>
          </div>
        )}

        {/* STEP 3: EXCLUSIONS & SEAL */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-xl font-bold text-[#143D32] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#C83E3B]" />
                3. Reglas anti-trampas y exclusiones
              </h2>
              <p className="text-sm text-[#5B645E]">
                Opcionalmente impide que parejas o familiares directos se toquen entre sí, y revisa
                el resumen antes de sellar los sobres.
              </p>
            </div>

            {/* Avoid mutual pairs toggle */}
            <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#F6FAF8] border border-[#D4E6DC] cursor-pointer">
              <input
                type="checkbox"
                checked={event.avoidMutualPairs}
                onChange={(e) => setEvent({ ...event, avoidMutualPairs: e.target.checked })}
                className="mt-1 w-4 h-4 accent-[#143D32] rounded cursor-pointer"
              />
              <div>
                <div className="text-sm font-bold text-[#143D32]">
                  Evitar parejas cruzadas (A ↔ B)
                </div>
                <div className="text-xs text-[#4F5D56] mt-0.5">
                  Si son 4 o más personas, evita que Ana le regale a Luis y al mismo tiempo Luis le
                  regale a Ana, haciendo la cadena más sorpresiva.
                </div>
              </div>
            </label>

            {/* Exclusions Builder */}
            <div className="rounded-2xl bg-[#FAF6F0] border border-[#E5DAC4] p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#143D32]">
                <Ban className="w-4 h-4 text-[#C83E3B]" />
                <span>Exclusiones (quién no puede regalarle a quién)</span>
              </div>

              <div className="grid sm:grid-cols-12 gap-2.5 items-center">
                <select
                  value={exFrom}
                  onChange={(e) => setExFrom(e.target.value)}
                  className="sm:col-span-4 px-3 py-2.5 rounded-xl bg-white border border-[#DCD1BC] text-sm outline-none"
                >
                  <option value="">Selecciona persona...</option>
                  {validParticipants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setExMutual((m) => !m)}
                  title="Cambiar entre exclusión mutua o en una sola dirección"
                  className="sm:col-span-2 px-2.5 py-2.5 rounded-xl bg-white border border-[#DCD1BC] text-xs font-bold text-[#143D32] hover:bg-[#EFE9DC] cursor-pointer"
                >
                  {exMutual ? '↔ Mutuo' : '→ Solo a'}
                </button>

                <select
                  value={exTo}
                  onChange={(e) => setExTo(e.target.value)}
                  className="sm:col-span-4 px-3 py-2.5 rounded-xl bg-white border border-[#DCD1BC] text-sm outline-none"
                >
                  <option value="">No puede tocar a...</option>
                  {validParticipants
                    .filter((p) => p.id !== exFrom)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>

                <button
                  type="button"
                  onClick={handleAddExclusion}
                  disabled={!exFrom || !exTo || exFrom === exTo}
                  className="sm:col-span-2 py-2.5 px-3 rounded-xl bg-[#143D32] text-white text-xs font-bold disabled:opacity-40 hover:bg-[#0F2F26] cursor-pointer"
                >
                  Agregar
                </button>
              </div>

              {exclusions.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {exclusions.map((ex) => {
                    const fromName =
                      validParticipants.find((p) => p.id === ex.fromId)?.name || '?';
                    const toName = validParticipants.find((p) => p.id === ex.toId)?.name || '?';
                    return (
                      <span
                        key={ex.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#DFD4BC] text-xs font-semibold text-[#1F2421]"
                      >
                        <span>
                          {fromName} {ex.mutual ? '↔' : '↛'} {toName}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setExclusions((prev) => prev.filter((item) => item.id !== ex.id))
                          }
                          className="text-[#9A8F7E] hover:text-[#C83E3B] cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Live Feasibility Badge */}
            <div
              className={`rounded-2xl p-4 border flex items-start gap-3 ${
                feasibility.possible
                  ? 'bg-[#E9F4EE] border-[#BFE0CE] text-[#143D32]'
                  : 'bg-[#FDF0EF] border-[#F2C3C1] text-[#A22B29]'
              }`}
            >
              {feasibility.possible ? (
                <CheckCircle2 className="w-5 h-5 text-[#1B7A54] shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-[#C83E3B] shrink-0 mt-0.5" />
              )}
              <div className="text-xs sm:text-sm">
                {feasibility.possible ? (
                  <>
                    <div className="font-bold">
                      ¡Combinación verificada! Listo para sellar {validParticipants.length} sobres
                      cifrados.
                    </div>
                    <div className="opacity-85 mt-0.5">
                      Al pulsar el botón, los resultados se cifrarán con AES-256-GCM en tu
                      navegador y <strong>nunca se mostrarán en pantalla</strong> (Modo Ciego).
                    </div>
                  </>
                ) : (
                  <div className="font-semibold">{feasibility.reason}</div>
                )}
              </div>
            </div>

            {/* Mini Visual Summary */}
            <div
              className="rounded-2xl p-4 text-white flex flex-wrap items-center justify-between gap-3"
              style={{ backgroundColor: selectedTheme.primary }}
            >
              <div>
                <div className="text-[11px] uppercase tracking-wider opacity-75">
                  Resumen del evento
                </div>
                <div className="font-display text-lg font-bold">{event.title}</div>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-white/15 font-semibold">
                  {validParticipants.length} personas
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/15 font-semibold">
                  Tema: {selectedTheme.name}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Wizard Footer Navigation */}
        <div className="pt-4 border-t border-[#ECE2CF] flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setStep((s) => (s === 3 ? 2 : 1));
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-[#4B554F] hover:bg-[#F1EAE0] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Anterior
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={goNextStep}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#143D32] hover:bg-[#0F2F26] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer"
            >
              <span>Siguiente paso</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCreateDraw}
              disabled={submitting || !feasibility.possible}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#C83E3B] hover:bg-[#B03230] text-white font-bold text-sm sm:text-base shadow-lg shadow-[#C83E3B]/25 transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Cifrando sobres (AES-256)...</span>
                </>
              ) : (
                <>
                  <Lock className="w-5 h-5" />
                  <span>Sellar y Realizar Sorteo Secreto</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
