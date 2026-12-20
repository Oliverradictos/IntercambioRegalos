import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Fingerprint,
  Gift,
  KeyRound,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';

interface LandingViewProps {
  onStartCreate: () => void;
  onLaunchDemo: () => void;
  demoLoading: boolean;
}

export const LandingView: React.FC<LandingViewProps> = ({
  onStartCreate,
  onLaunchDemo,
  demoLoading,
}) => {
  const [showTechDetails, setShowTechDetails] = useState(false);

  return (
    <div className="space-y-16 sm:space-y-24 pb-16">
      {/* Hero Section */}
      <section className="pt-8 sm:pt-14">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E9F2EE] border border-[#C8DED4] text-[#143D32] text-xs sm:text-sm font-semibold">
              <ShieldCheck className="w-4 h-4 text-[#C83E3B]" />
              <span>100% gratis · Sin registros · A prueba de trampas</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-bold text-[#143D32] leading-[1.08] tracking-tight">
              Tu intercambio de regalos, con la{' '}
              <span className="text-[#C83E3B] relative inline-block">
                sorpresa intacta
                <svg
                  className="absolute -bottom-1.5 left-0 w-full h-2.5 text-[#D49A3A]/70"
                  viewBox="0 0 200 12"
                  fill="none"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M2 9C48 2 142 1 198 8"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#4B554F] leading-relaxed max-w-xl">
              Crea un sorteo de amigo secreto en menos de un minuto. Cada participante abre el
              enlace, selecciona su nombre y destapa su sobre cifrado con su clave secreta.{' '}
              <strong className="text-[#1F2421]">
                Nadie —ni el organizador ni los curiosos— puede espiar a quién le tocó otra persona.
              </strong>
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={onStartCreate}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#143D32] hover:bg-[#0F2F26] text-[#FAF6F0] font-bold text-base shadow-lg shadow-[#143D32]/20 transition-all active:scale-[0.98] cursor-pointer"
              >
                <Sparkles className="w-5 h-5 text-[#F0C869]" />
                <span>Crear mi sorteo gratis</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onLaunchDemo}
                disabled={demoLoading}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-white hover:bg-[#F5EFE4] text-[#143D32] font-semibold text-base border border-[#DFD4BC] shadow-sm transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              >
                <Play className="w-4 h-4 text-[#C83E3B] fill-[#C83E3B]" />
                <span>{demoLoading ? 'Preparando ejemplo...' : 'Probar con un ejemplo'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs sm:text-sm text-[#5D6660]">
              <span className="inline-flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-[#D49A3A]" />
                Abre al instante (sin esperas)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[#143D32]" />
                Cifrado real AES-256-GCM
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#C83E3B]" />
                Exclusiones y pistas de regalo
              </span>
            </div>
          </div>

          {/* Interactive Envelope Preview Card */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-md">
              <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-[#D49A3A]/25 via-[#143D32]/15 to-[#C83E3B]/20 blur-xl" />
              <div className="relative rounded-[1.75rem] bg-[#143D32] text-[#FAF6F0] p-6 sm:p-7 border border-[#D49A3A]/50 shadow-2xl animate-float-slow">
                <div className="flex items-center justify-between text-xs text-[#D4CBB8] mb-5">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#F0C869]">
                    <Gift className="w-4 h-4" />
                    SOBRE CONFIDENCIAL
                  </span>
                  <span className="font-mono-code bg-white/10 px-2 py-0.5 rounded-md text-[11px]">
                    SELLO #A4F9-8B2C
                  </span>
                </div>

                {/* Stylized Envelope Graphic */}
                <div className="relative rounded-2xl bg-[#1C5143] border border-[#D49A3A]/40 p-5 overflow-hidden">
                  <div
                    className="absolute top-0 left-0 right-0 h-16 opacity-35"
                    style={{
                      background:
                        'linear-gradient(155deg, transparent 49%, rgba(212,154,58,0.45) 50%, transparent 51%), linear-gradient(205deg, transparent 49%, rgba(212,154,58,0.45) 50%, transparent 51%)',
                    }}
                  />
                  <div className="relative text-center py-3 space-y-3">
                    <div className="w-14 h-14 mx-auto rounded-full bg-[#C83E3B] wax-seal flex items-center justify-center border-2 border-[#F0C869]/60">
                      <Lock className="w-6 h-6 text-[#FAF6F0]" />
                    </div>
                    <div>
                      <div className="text-xs uppercase tracking-widest text-[#CFE0D8]">
                        Para:
                      </div>
                      <div className="font-display text-2xl font-bold text-white">
                        María Fernanda
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-2 bg-black/25 px-3.5 py-1.5 rounded-xl border border-white/10 text-xs">
                      <KeyRound className="w-3.5 h-3.5 text-[#F0C869]" />
                      <span className="font-mono-code tracking-widest text-[#FAF6F0]">
                        K7M-9P2
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 text-xs text-[#CFE0D8]">
                  <div className="flex items-center gap-2">
                    <EyeOff className="w-4 h-4 text-[#F0C869] shrink-0" />
                    <span>Solo se abre con tu llave personal</span>
                  </div>
                  <span className="px-2 py-1 rounded-lg bg-[#C83E3B] text-white font-semibold shrink-0">
                    Sin trampas
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Didactic 3-Step Guide */}
      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[#C83E3B]">
            Guía rápida y didáctica
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#143D32]">
            ¿Cómo funciona en 3 simples pasos?
          </h2>
          <p className="text-[#56605A] text-sm sm:text-base">
            Pensado para que desde tu abuela hasta tus compañeros de oficina lo entiendan al primer
            vistazo.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {[
            {
              step: '01',
              title: 'Arma el sorteo en 1 minuto',
              desc: 'Escribe el nombre del intercambio, presupuesto, fecha y los participantes. Puedes agregar gustos/pistas y excluir parejas o hermanos para que no se toquen.',
              badge: 'Sin crear cuentas',
            },
            {
              step: '02',
              title: 'Comparte el enlace y las llaves',
              desc: 'Mandás el enlace del sorteo al grupo (o muestras el QR) y con 1 clic en WhatsApp le envías a cada persona su clave secreta —sin que tú veas jamás los resultados.',
              badge: 'Modo ciego para el organizador',
            },
            {
              step: '03',
              title: 'Elige tu nombre y abre en privado',
              desc: 'Cada participante abre el link, selecciona su nombre, escribe su clave secreta y mantiene presionado el sobre para descubrir a quién le tocó regalar.',
              badge: 'Escudo anti-mirones',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="paper-card rounded-3xl p-6 border border-[#E6DCC8] flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-transform"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-3xl font-bold text-[#D49A3A]">
                    {item.step}
                  </span>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#E9F2EE] text-[#143D32]">
                    {item.badge}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-[#143D32]">{item.title}</h3>
                <p className="text-sm text-[#4F5852] leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Anti-Cheat Shield Section */}
      <section className="rounded-[2rem] bg-[#143D32] text-[#FAF6F0] p-6 sm:p-10 lg:p-12 shadow-xl relative overflow-hidden">
        <div
          className="absolute -right-24 -top-24 w-72 h-72 rounded-full opacity-15 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #D49A3A 0%, transparent 70%)' }}
        />

        <div className="relative space-y-8">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#F0C869]">
              <ShieldCheck className="w-4 h-4" />
              <span>Arquitectura Anti-Trampas</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
              ¿Por qué aquí nadie puede espiar a quién le tocó otro?
            </h2>
            <p className="text-[#CFE0D8] text-sm sm:text-base">
              En otros sorteos gratuitos cualquiera puede hacer clic en el nombre de otra persona o
              abrir el código fuente para ver la lista. Aquí cerramos todas esas puertas:
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                icon: Lock,
                title: 'Un candado por persona',
                body: 'Si Juan entra al enlace y selecciona "María", la página le pedirá el código secreto único de María. Sin esa clave, el sobre simplemente no se puede descifrar.',
              },
              {
                icon: EyeOff,
                title: 'Organizador en Modo Ciego',
                body: 'Quien organiza el sorteo también puede jugar sin arruinarse la sorpresa: nunca se muestran los resultados, los códigos van ocultos y se pueden destruir al terminar de repartir.',
              },
              {
                icon: Fingerprint,
                title: 'Sello oficial anti-manipulación',
                body: 'Cada sorteo genera una huella digital única (ej. #A4F9-8B2C). Todos verifican el mismo sello para confirmar que nadie repitió el sorteo a escondidas ni modificó el enlace.',
              },
              {
                icon: ShieldCheck,
                title: 'Inmune a curiosos técnicos',
                body: 'Aunque alguien abra las herramientas de desarrollador o analice el enlace, todos los sobres están cifrados con AES-256-GCM y tienen exactamente el mismo tamaño en bytes.',
              },
              {
                icon: KeyRound,
                title: 'Freno anti-adivinanza',
                body: 'Cada código tiene más de mil millones de combinaciones y deriva su llave con 150,000 rondas PBKDF2 + espera progresiva si alguien intenta adivinar claves.',
              },
              {
                icon: Gift,
                title: 'Protección contra mirones',
                body: 'Para ver el nombre hay que mantener presionado el sobre, existe un botón rápido de ocultar y la tarjeta se esconde sola si cambias de pestaña.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl bg-white/[0.07] border border-white/10 p-5 space-y-2.5"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#D49A3A]/20 text-[#F0C869] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-white">{feat.title}</h3>
                  <p className="text-xs sm:text-sm text-[#D1E0D9] leading-relaxed">{feat.body}</p>
                </div>
              );
            })}
          </div>

          {/* Expandable technical details */}
          <div className="pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowTechDetails((v) => !v)}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#F0C869] hover:text-white transition-colors cursor-pointer"
            >
              <span>Ver ficha criptográfica (para los más curiosos)</span>
              {showTechDetails ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {showTechDetails && (
              <div className="mt-4 rounded-2xl bg-black/25 border border-white/10 p-5 text-xs sm:text-sm text-[#D7E4DE] space-y-2 leading-relaxed animate-fade-up">
                <p>
                  • <strong>Aleatoriedad criptográfica:</strong> Se usa{' '}
                  <code className="text-[#F0C869]">crypto.getRandomValues()</code> con muestreo sin
                  sesgo (sin <code className="text-[#F0C869]">Math.random()</code>) y algoritmo de
                  desarreglo garantizado (nadie puede tocarse a sí mismo).
                </p>
                <p>
                  • <strong>Cifrado autenticado AES-256-GCM + AAD:</strong> Cada sobre cifra un
                  bloque fijo de 16 bytes (índice + relleno aleatorio) para evitar filtración por
                  longitud del nombre. Además, el ID del sorteo, índice y nombre se vinculan en AAD
                  para impedir intercambiar sobres entre personas.
                </p>
                <p>
                  • <strong>Privacidad de red (Zero-Server):</strong> Toda la carga comprimida viaja
                  en el fragmento <code className="text-[#F0C869]">#</code> de la URL, que los
                  navegadores nunca envían al servidor de hosting. Por eso es instantáneo, gratuito y
                  privado.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="text-center space-y-5 py-4">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#143D32]">
          ¿Listos para organizar el mejor intercambio?
        </h2>
        <p className="text-sm sm:text-base text-[#56605A] max-w-lg mx-auto">
          Ideal para Navidad, cumpleaños, oficina, universidad, familia o grupos de amigos. Sin
          anuncios, sin límites raros y sin tiempos de espera.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onStartCreate}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-[#C83E3B] hover:bg-[#AE312E] text-white font-bold shadow-lg shadow-[#C83E3B]/20 transition-all active:scale-[0.98] cursor-pointer"
          >
            <Gift className="w-5 h-5" />
            <span>Empezar mi sorteo ahora</span>
          </button>
        </div>
      </section>
    </div>
  );
};
