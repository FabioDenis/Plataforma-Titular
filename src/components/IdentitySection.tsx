import React, { useState } from 'react';
import {
  Building2,
  Upload,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Globe,
  Loader2,
  AlertCircle,
  LayoutTemplate,
  Sparkles,
  ExternalLink,
  Instagram,
  AtSign,
  PanelBottom,
} from 'lucide-react';
import {
  OrganizationIdentity,
  OrgType,
  DEFAULT_TRIAL_PUBLICATION_LIMIT,
} from '../types';
import { useOrganization } from '../hooks/useOrganization';
import { HermesTemplatesGallery } from './HermesTemplatesGallery';
import { BrandStripTab } from './BrandStripControls';
import { SocialIcon } from './SocialIcons';
import type { BrandStripFields } from '../utils/brandStrip';
import {
  normalizeSocialHandle,
  rawSocialHandle,
  withSocialHandle,
  type IdentitySocialNetwork,
  type SocialNetwork,
} from '../utils/socialHandles';

const SOCIAL_INPUTS: { network: IdentitySocialNetwork; label: string; placeholder: string }[] = [
  { network: 'facebook', label: 'Página de Facebook', placeholder: '@tumedio o facebook.com/tumedio' },
  { network: 'x', label: 'Usuario de X (Twitter)', placeholder: '@tumedio' },
  { network: 'tiktok', label: 'Usuario de TikTok', placeholder: '@tumedio' },
  { network: 'youtube', label: 'Canal de YouTube', placeholder: '@tumedio o link del canal' },
  { network: 'whatsapp', label: 'WhatsApp (número o canal)', placeholder: '+54 9 11 1234-5678 o link del canal' },
];

/** How a handle will read on the card, shown only when it differs from what was typed. */
const SocialPreviewHint: React.FC<{ network: SocialNetwork; value: string }> = ({ network, value }) => {
  const shown = normalizeSocialHandle(network, value);
  if (!shown || shown === value.trim()) return null;
  return <p className="mt-1 text-[10.5px] text-brand-navy/60">En la placa: {shown}</p>;
};

interface IdentitySectionProps {
  currentIdentity?: OrganizationIdentity;
  /** Resolves to false when the identity could not be saved. */
  onUpdateIdentity: (updated: OrganizationIdentity) => Promise<boolean>;
  allIdentities?: OrganizationIdentity[];
  onSelectIdentity?: (identity: OrganizationIdentity | string) => void;
  onCreateNewIdentity?: (name: string, orgType: OrgType) => void;

  identities?: OrganizationIdentity[];
  activeIdentityId?: string;
  onCreateIdentity?: (identity: OrganizationIdentity) => void;
  onDeleteIdentity?: (id: string) => void;
}

export const IdentitySection: React.FC<IdentitySectionProps> = ({
  currentIdentity: passedCurrentIdentity,
  onUpdateIdentity,
  allIdentities: passedAllIdentities,
  identities: passedIdentities,
  activeIdentityId,
}) => {
  const { organization, loading, error, updateOrganization } = useOrganization();

  const allIdentities = passedAllIdentities || passedIdentities || [];
  const currentIdentity =
    passedCurrentIdentity ||
    allIdentities.find((i) => i.id === activeIdentityId) ||
    allIdentities[0];

  const [activeTab, setActiveTab] = useState<'profile' | 'logo' | 'strip' | 'editorial' | 'templates'>('profile');
  const [notification, setNotification] = useState<string | null>(null);

  // Unsaved strip, kept here so that changing tabs does not lose it.
  const [stripDraft, setStripDraft] = useState<{ identityId: string; fields: BrandStripFields } | null>(null);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <div className="flex flex-col items-center justify-center p-8 rounded-lg border border-brand-navy/15 bg-white space-y-3">
          <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
          <p className="text-xs text-brand-navy/60">
            Cargando información de la organización...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <div className="flex flex-col items-center justify-center p-8 rounded-lg border border-rose-200 bg-white space-y-3">
          <AlertCircle className="h-6 w-6 text-rose-600" />
          <p className="text-xs text-rose-600">
            No fue posible cargar la organización.
          </p>
        </div>
      </div>
    );
  }

  // A newsroom's identities arrive from Firestore (a new one is seeded on first open): wait instead of crashing.
  if (!currentIdentity) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <p className="text-xs text-brand-navy/60">Cargando la identidad del medio...</p>
      </div>
    );
  }

  // Active organization data derived from Firestore if available
  const orgName = organization?.name || currentIdentity.name;
  const logoUrl = organization?.logoUrl || currentIdentity.logoUrl;

  // Logo upload handler
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const newLogoUrl = event.target?.result as string;
        onUpdateIdentity({
          ...currentIdentity,
          logoUrl: newLogoUrl,
          updatedAt: 'Reciente',
        });
        if (organization?.id) {
          try {
            await updateOrganization({ logoUrl: newLogoUrl });
          } catch (err) {
            console.error('Error actualizando logo en Firestore:', err);
          }
        }
        showToast('Logo oficial actualizado correctamente.');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleOrgNameChange = async (newName: string) => {
    onUpdateIdentity({
      ...currentIdentity,
      name: newName,
    });
    if (organization?.id) {
      try {
        await updateOrganization({ name: newName });
      } catch (err) {
        console.error('Error actualizando nombre en Firestore:', err);
      }
    }
  };

  const stripFields = stripDraft?.identityId === currentIdentity.id ? stripDraft.fields : currentIdentity.brandStrip ?? {};
  const handleSaveStrip = async () => {
    const saved = await onUpdateIdentity({ ...currentIdentity, brandStrip: stripFields });
    if (!saved) return false;
    // Whatever was edited while saving stays as a draft.
    setStripDraft((draft) => (draft?.fields === stripFields ? null : draft));
    showToast('Zócalo guardado.');
    return true;
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 space-y-5 text-brand-ink">
      {/* Notification Toast */}
      {notification && (
        <div className="fixed bottom-24 lg:bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg bg-white border border-brand-navy/15 px-3.5 py-2.5 text-xs text-brand-ink shadow-raised animate-fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{notification}</span>
        </div>
      )}

      {/* HEADER: Organization Profile Banner */}
      <div className="rounded-lg border border-brand-navy/15 bg-white p-4 sm:p-5 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="relative group shrink-0">
              <div className="h-12 w-12 rounded-lg bg-brand-navy/5 border border-brand-navy/15 flex items-center justify-center overflow-hidden">
                {logoUrl ? (
                  <img src={logoUrl} alt={orgName} className="h-full w-full object-contain p-1" />
                ) : (
                  <Building2 className="h-5 w-5 text-brand-primary-deep" />
                )}
              </div>
              <label
                className="absolute inset-0 bg-brand-navy/80 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-[10px] font-semibold text-brand-ink text-center"
                title="Cambiar Logo"
              >
                Cargar
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-brand-ink tracking-tight">{orgName || 'Tu Medio Digital'}</h2>
                <span className="rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-medium text-emerald-700 flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-emerald-600" />
                  Verificado
                </span>
              </div>
              <p className="text-xs text-brand-navy/60 mt-0.5 font-normal">
                Configuración de marca, logotipo, gama cromática y normas de estilo editorial.
              </p>
            </div>
          </div>
        </div>

        {/* TABS NAVIGATION */}
        <div className="grid grid-cols-3 sm:grid-cols-5 lg:flex border-b border-brand-navy/10 gap-1 text-xs pt-1">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`flex flex-col lg:flex-row items-center max-lg:min-h-14 max-lg:justify-center max-lg:text-center gap-1.5 pb-2 px-1 lg:px-3 border-b-2 transition-colors cursor-pointer lg:whitespace-nowrap ${
              activeTab === 'profile'
                ? 'border-brand-primary text-brand-ink font-medium'
                : 'border-transparent text-brand-navy/60 hover:text-brand-navy'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Configuración</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('logo')}
            className={`flex flex-col lg:flex-row items-center max-lg:min-h-14 max-lg:justify-center max-lg:text-center gap-1.5 pb-2 px-1 lg:px-3 border-b-2 transition-colors cursor-pointer lg:whitespace-nowrap ${
              activeTab === 'logo'
                ? 'border-brand-primary text-brand-ink font-medium'
                : 'border-transparent text-brand-navy/60 hover:text-brand-navy'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Logo e Isotipo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('strip')}
            className={`flex flex-col lg:flex-row items-center max-lg:min-h-14 max-lg:justify-center max-lg:text-center gap-1.5 pb-2 px-1 lg:px-3 border-b-2 transition-colors cursor-pointer lg:whitespace-nowrap ${
              activeTab === 'strip'
                ? 'border-brand-primary text-brand-ink font-medium'
                : 'border-transparent text-brand-navy/60 hover:text-brand-navy'
            }`}
          >
            <PanelBottom className="h-3.5 w-3.5" />
            <span>Zócalo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('editorial')}
            className={`flex flex-col lg:flex-row items-center max-lg:min-h-14 max-lg:justify-center max-lg:text-center gap-1.5 pb-2 px-1 lg:px-3 border-b-2 transition-colors cursor-pointer lg:whitespace-nowrap ${
              activeTab === 'editorial'
                ? 'border-brand-primary text-brand-ink font-medium'
                : 'border-transparent text-brand-navy/60 hover:text-brand-navy'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Línea Editorial</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('templates')}
            className={`flex flex-col lg:flex-row items-center max-lg:min-h-14 max-lg:justify-center max-lg:text-center gap-1.5 pb-2 px-1 lg:px-3 border-b-2 transition-colors cursor-pointer lg:whitespace-nowrap ${
              activeTab === 'templates'
                ? 'border-brand-primary text-brand-ink font-medium'
                : 'border-transparent text-brand-navy/60 hover:text-brand-navy'
            }`}
          >
            <LayoutTemplate className="h-3.5 w-3.5" />
            <span>Plantillas</span>
          </button>
        </div>
      </div>

      {/* TAB 1: ORGANIZATION CONFIGURATION */}
      {activeTab === 'profile' && (
        <div className="rounded-lg border border-brand-navy/15 bg-white p-4 sm:p-5 space-y-4 shadow-sm">
          <div className="pb-2 border-b border-brand-navy/10">
            <h3 className="text-xs font-semibold text-brand-ink">Datos del Medio</h3>
            <p className="text-xs text-brand-navy/60 mt-0.5 font-normal">
              Defina los parámetros de marca y dominio web para personalizar sus publicaciones.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div>
              <label className="block text-brand-navy/80 font-medium mb-1">Nombre del Medio:</label>
              <input
                type="text"
                value={orgName}
                placeholder="Nombre de tu medio"
                onChange={(e) => handleOrgNameChange(e.target.value)}
                className="w-full rounded-md border border-brand-navy/20 bg-brand-navy/5 px-3 py-2 text-brand-ink font-normal focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-brand-navy/80 font-medium mb-1">Dominio Web Oficial:</label>
              <div className="relative">
                <Globe className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-brand-navy/50" />
                <input
                  type="text"
                  value={currentIdentity.websiteUrl || ''}
                  onChange={(e) =>
                    onUpdateIdentity({
                      ...currentIdentity,
                      websiteUrl: e.target.value,
                    })
                  }
                  placeholder="tumedio.com"
                  className="w-full rounded-md border border-brand-navy/20 bg-brand-navy/5 pl-8 pr-3 py-2 text-brand-ink font-normal focus:border-brand-primary focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-brand-navy/80 font-medium mb-1">Usuario de Instagram:</label>
              <div className="relative">
                <AtSign className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-brand-navy/50" />
                <input
                  type="text"
                  value={currentIdentity.instagramHandle || ''}
                  onChange={(e) =>
                    onUpdateIdentity({
                      ...currentIdentity,
                      instagramHandle: e.target.value,
                    })
                  }
                  placeholder="@tumedio"
                  className="w-full rounded-md border border-brand-navy/20 bg-brand-navy/5 pl-8 pr-3 py-2 text-brand-ink font-normal focus:border-brand-primary focus:outline-none"
                />
              </div>
              <SocialPreviewHint network="instagram" value={currentIdentity.instagramHandle || ''} />
            </div>
          </div>

          {/* OTHER SOCIAL ACCOUNTS (optional; shown on the card only when turned on in the editor) */}
          <div className="pt-3 border-t border-brand-navy/10">
            <h4 className="text-xs font-semibold text-brand-ink">Redes sociales del medio</h4>
            <p className="text-xs text-brand-navy/60 mt-0.5 font-normal">
              Opcionales. Podés pegar el link del perfil. Se muestran en el pie de la placa si lo activás en el editor
              (Tipografía › Más opciones: Redes en la placa).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            {SOCIAL_INPUTS.map(({ network, label, placeholder }) => {
              const value = rawSocialHandle(currentIdentity, network);
              return (
                <div key={network}>
                  <label htmlFor={`identity-social-${network}`} className="block text-brand-navy/80 font-medium mb-1">
                    {label}:
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-2.5 text-[11px] text-brand-navy/50">
                      <SocialIcon network={network} />
                    </span>
                    <input
                      id={`identity-social-${network}`}
                      type="text"
                      value={value}
                      onChange={(e) => onUpdateIdentity(withSocialHandle(currentIdentity, network, e.target.value))}
                      placeholder={placeholder}
                      className="w-full rounded-md border border-brand-navy/20 bg-brand-navy/5 pl-8 pr-3 py-2 text-brand-ink font-normal focus:border-brand-primary focus:outline-none"
                    />
                  </div>
                  <SocialPreviewHint network={network} value={value} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: LOGO & BRANDING ASSETS */}
      {activeTab === 'logo' && (
        <div className="rounded-lg border border-brand-navy/15 bg-white p-4 sm:p-5 space-y-4 shadow-sm">
          <div className="pb-2 border-b border-brand-navy/10">
            <h3 className="text-xs font-semibold text-brand-ink">Logo e Isotipo Oficial</h3>
            <p className="text-xs text-brand-navy/60 mt-0.5 font-normal">
              El logotipo cargado se insertará automáticamente en las placas generadas.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="h-20 w-20 rounded-lg bg-brand-navy/5 border border-brand-navy/15 flex items-center justify-center p-2 shrink-0">
              {currentIdentity.logoUrl ? (
                <img src={currentIdentity.logoUrl} alt={currentIdentity.name} className="h-full w-full object-contain" />
              ) : (
                <Building2 className="h-7 w-7 text-brand-navy/50" />
              )}
            </div>

            <div className="space-y-2 text-center sm:text-left">
              <label className="inline-flex items-center gap-2 rounded-md bg-brand-primary px-3.5 py-2 text-xs font-medium text-brand-ink cursor-pointer hover:bg-brand-primary-hover transition-colors shadow-xs">
                <Upload className="h-3.5 w-3.5" />
                <span>Cargar Logotipo Oficial (PNG / SVG)</span>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
              <p className="text-xs text-brand-navy/60 leading-relaxed font-normal">
                Recomendación: Archivo en formato PNG con fondo transparente en alta definición.
              </p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'strip' && (
        <BrandStripTab
          identity={currentIdentity}
          fields={stripFields}
          onChange={(fields) => setStripDraft({ identityId: currentIdentity.id, fields })}
          onSave={handleSaveStrip}
        />
      )}

      {/* TAB 4: EDITORIAL GUIDELINES */}
      {activeTab === 'editorial' && (
        <div className="rounded-lg border border-brand-navy/15 bg-white p-4 sm:p-5 space-y-4 shadow-sm">
          <div className="pb-2 border-b border-brand-navy/10">
            <h3 className="text-xs font-semibold text-brand-ink">Línea Editorial</h3>
            <p className="text-xs text-brand-navy/60 mt-0.5 font-normal">
              Instrucciones principales para la generación automática de epígrafes y llamadas a la acción.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div>
              <label className="block text-brand-navy/80 font-medium mb-1">Nivel de Formalidad:</label>
              <select
                value={currentIdentity.editorial.formalityLevel}
                onChange={(e) =>
                  onUpdateIdentity({
                    ...currentIdentity,
                    editorial: { ...currentIdentity.editorial, formalityLevel: e.target.value },
                  })
                }
                className="w-full rounded-md border border-brand-navy/20 bg-brand-navy/5 px-3 py-2 text-brand-ink font-normal focus:border-brand-primary focus:outline-none"
              >
                <option value="Alta">Alta (Informativo Institucional)</option>
                <option value="Media">Media (Divulgación General)</option>
                <option value="Informal">Informal (Comunicación Cercana)</option>
              </select>
            </div>

            <div>
              <label className="block text-brand-navy/80 font-medium mb-1">Llamado a la Acción (CTA):</label>
              <input
                type="text"
                value={currentIdentity.editorial.callToAction}
                onChange={(e) =>
                  onUpdateIdentity({
                    ...currentIdentity,
                    editorial: { ...currentIdentity.editorial, callToAction: e.target.value },
                  })
                }
                placeholder="Lee la nota completa en nuestro sitio web"
                className="w-full rounded-md border border-brand-navy/20 bg-brand-navy/5 px-3 py-2 text-brand-ink font-normal focus:border-brand-primary focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: HERMES OFFICIAL TEMPLATES */}
      {activeTab === 'templates' && (
        <div className="space-y-4">
          <HermesTemplatesGallery
            currentIdentity={currentIdentity}
            onUpdateIdentity={(updated) => {
              onUpdateIdentity(updated);
            }}
            showToast={(msg) => showToast(msg)}
          />
        </div>
      )}
    </div>
  );
};


