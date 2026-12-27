import React from 'react';
import isotype from '../assets/titular-studio-isotipo.png';
import titularStudioLogo from '../assets/titular-studio-logo.png';
import { HERMES_CARD_FORMATS, HERMES_OFFICIAL_TEMPLATES, HermesCardFormat } from '../data/hermesOfficialTemplates';
import { SAMPLE_NEWS } from '../data/sampleNews';
import { HermesCardCanvas } from './HermesCardCanvas';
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

/** `height` is in units of `--unit`, which the showcase derives from its own size. */
const ShowcaseCard: React.FC<{ format: HermesCardFormat; height: number }> = ({ format, height: shownHeight }) => {
  const { width, height } = HERMES_CARD_FORMATS.find((item) => item.id === format)!;
  return (
    <div
      className="welcome-card flex shrink-0 overflow-hidden rounded-lg shadow-raised"
      style={{ height: `calc(var(--unit) * ${shownHeight})`, aspectRatio: `${width} / ${height}` }}
    >
      <ScaledCard ratio={height / width} canEnlarge>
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

/** Entrance for people without a session: what Titular does, and the sign-in on the same screen. */
export const WelcomeScreen: React.FC = () => {
  return (
    <div className="flex min-h-dvh flex-col bg-brand-primary text-brand-ink lg:flex-row-reverse">
      {/* Phones: just the brand color; the screen is for the logo and the form */}
      <div aria-hidden="true" className="welcome-band h-[calc(15dvh+env(safe-area-inset-top))] shrink-0 md:hidden" />

      {/* From tablets up: one news item in its two main formats, as large as the space allows */}
      <div aria-hidden="true" className="welcome-showcase pointer-events-none hidden min-h-40 flex-1 md:flex select-none lg:min-h-dvh">
        <div className="flex w-full items-start justify-center gap-[calc(var(--unit)*4)] overflow-hidden pt-[calc(1.25rem+env(safe-area-inset-top))] lg:items-center lg:pt-0">
          <ShowcaseCard format="instagram-feed" height={62} />
          <ShowcaseCard format="instagram-story" height={80} />
        </div>
      </div>

      <main className="safe-bottom relative -mt-6 flex flex-1 flex-col justify-center rounded-t-3xl bg-brand-primary-soft px-5 pt-4 md:mt-0 md:flex-none lg:w-[42%] lg:min-w-[30rem] lg:shrink-0 lg:rounded-none lg:px-14 lg:pt-3 xl:px-20">
        <div className="mx-auto w-full max-w-md xl:max-w-lg">
          <img
            src={titularStudioLogo}
            alt="Titular Studio"
            width={1153}
            height={431}
            className="mx-auto h-auto w-[20rem] max-w-full md:w-[23rem] lg:mx-0 lg:w-full"
          />
          <h1 className="mt-1 text-balance text-center text-xl leading-snug md:text-2xl text-brand-ink lg:mt-3 lg:text-left lg:text-[1.75rem] lg:leading-tight lg:tracking-tight">
            La forma más rápida de publicar noticias en redes sociales
          </h1>
          <div className="mt-7 md:mt-5 lg:mt-7">
            <LoginForm />
          </div>
          <p className="mt-2 hidden text-center text-sm text-brand-navy lg:block">El acceso es por invitación de tu medio.</p>
        </div>
      </main>
    </div>
  );
};

/** Shown while the session is being checked on a device where nobody had signed in. */
export const SplashScreen: React.FC = () => (
  <div role="status" aria-label="Cargando Titular" className="flex min-h-dvh items-center justify-center bg-brand-primary-soft">
    <img src={titularStudioLogo} alt="" width={1153} height={431} className="h-auto w-72 lg:w-96" />
  </div>
);
