import React, { useState } from 'react';
import { Download } from 'lucide-react';
import isotype from '../assets/titular-studio-isotipo.png';
import titularStudioLogo from '../assets/titular-studio-logo.png';
import { HERMES_CARD_FORMATS, HERMES_OFFICIAL_TEMPLATES, HermesCardFormat } from '../data/hermesOfficialTemplates';
import { SAMPLE_NEWS } from '../data/sampleNews';
import { HermesCardCanvas } from './HermesCardCanvas';
import { InstallSheet } from './mobile/InstallSheet';
import { ScaledCard } from './mobile/ScaledCard';
import { LoginForm } from './LoginForm';

/** The brand colors on an official template: what a newsroom gets, drawn by the real card engine. */
const SHOWCASE_STYLE = {
  ...HERMES_OFFICIAL_TEMPLATES[0].defaultCustomization,
  primaryColor: '#E98E5D',
  secondaryColor: '#343C52',
  lineColor: '#E98E5D',
  categoryColor: '#1C1C1C',
};

const ShowcaseCard: React.FC<{ format: HermesCardFormat; className: string }> = ({ format, className }) => {
  const { width, height } = HERMES_CARD_FORMATS.find((item) => item.id === format)!;
  return (
    <div className={`welcome-card absolute flex overflow-hidden rounded-lg shadow-raised ${className}`} style={{ aspectRatio: `${width} / ${height}` }}>
      <ScaledCard ratio={height / width}>
        <HermesCardCanvas
          customization={SHOWCASE_STYLE}
          format={format}
          category="Tecnología"
          headline="Capacitan gratis a pymes en inteligencia artificial"
          subtitle="Más de 120 empresas de la provincia ya se anotaron."
          imageUrl={SAMPLE_NEWS[0].mainImage}
          logoUrl={isotype}
          mediaName="Tu medio"
          websiteText="TUMEDIO.COM"
        />
      </ScaledCard>
    </div>
  );
};

interface WelcomeScreenProps {
  /** Present when the app can be installed; on iPhone it opens the steps. */
  install: 'prompt' | 'ios-steps' | null;
  onPromptInstall: () => void;
}

/** Entrance for people without a session: what Titular does, and the sign-in on the same screen. */
export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ install, onPromptInstall }) => {
  const [isInstallOpen, setIsInstallOpen] = useState(false);

  return (
    <div className="flex min-h-dvh flex-col bg-brand-primary-soft text-brand-ink lg:flex-row">
      <section aria-label="Qué es Titular" className="safe-top relative flex flex-1 flex-col overflow-hidden lg:min-h-dvh">
        <div className="relative z-10 flex h-16 items-center justify-between gap-3 px-5 lg:h-24 lg:px-12">
          <img src={titularStudioLogo} alt="Titular Studio" width={1153} height={431} className="h-12 w-auto lg:h-16" />
          {install && (
            <button
              type="button"
              onClick={() => (install === 'prompt' ? onPromptInstall() : setIsInstallOpen(true))}
              className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-brand-navy/25 bg-white px-3.5 text-sm font-semibold text-brand-ink"
            >
              <Download className="h-4 w-4" aria-hidden="true" /> Instalar
            </button>
          )}
        </div>

        <div className="relative z-10 px-5 pt-1 lg:max-w-2xl lg:px-12 lg:pt-6">
          <h1 className="text-[1.75rem] leading-[1.12] tracking-tight text-brand-ink lg:text-5xl">
            La forma más rápida de publicar noticias en redes sociales
          </h1>
          <p className="mt-2 hidden max-w-lg text-lg leading-relaxed text-brand-navy lg:mt-4 lg:block">
            Pegás el link de la nota y Titular arma la placa y los textos con la identidad de tu medio.
          </p>
        </div>

        {/* One news item in its two main formats; the form or the edge of the screen crops them. */}
        <div aria-hidden="true" className="pointer-events-none relative mt-5 min-h-28 flex-1 select-none lg:mt-10">
          <ShowcaseCard format="instagram-feed" className="left-5 top-0 w-[56%] max-w-72 lg:left-12 lg:w-[46%] lg:max-w-md" />
          <ShowcaseCard format="instagram-story" className="right-5 top-6 w-[32%] max-w-44 lg:left-[54%] lg:right-auto lg:top-14 lg:w-[30%] lg:max-w-72" />
        </div>
      </section>

      <main className="safe-bottom relative z-10 rounded-t-3xl bg-white px-5 pt-6 shadow-raised lg:flex lg:w-[30rem] lg:shrink-0 lg:flex-col lg:justify-center lg:rounded-none lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <h2 className="hidden text-2xl text-brand-ink lg:block">Ingresá a tu medio</h2>
          <p className="mb-6 mt-1 hidden text-sm text-brand-navy lg:block">El acceso es por invitación de tu medio.</p>
          <LoginForm />
        </div>
      </main>

      <InstallSheet isOpen={isInstallOpen} onClose={() => setIsInstallOpen(false)} />
    </div>
  );
};

/** Shown while the session is being checked on a device where nobody had signed in. */
export const SplashScreen: React.FC = () => (
  <div role="status" aria-label="Cargando Titular" className="flex min-h-dvh items-center justify-center bg-brand-primary-soft">
    <img src={titularStudioLogo} alt="" width={1153} height={431} className="h-20 w-auto" />
  </div>
);
