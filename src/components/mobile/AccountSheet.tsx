import React from 'react';
import { Download, LogOut, Settings, ShieldCheck, Users } from 'lucide-react';
import { BottomSheet } from './BottomSheet';

interface AccountSheetProps {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  organizationName: string;
  onOpenBranding: () => void;
  /** Present only for the manager of the newsroom. */
  onOpenTeam?: () => void;
  /** Present only for platform administrators. */
  onOpenAdmin?: () => void;
  /** Present when the app can be installed from here. */
  onInstall?: () => void;
  onSignOut: () => void;
}

export const AccountSheet: React.FC<AccountSheetProps> = ({
  isOpen,
  onClose,
  email,
  organizationName,
  onOpenBranding,
  onOpenTeam,
  onOpenAdmin,
  onInstall,
  onSignOut,
}) => {
  const options = [
    { label: 'Configurar organización', icon: Settings, action: onOpenBranding },
    ...(onOpenTeam ? [{ label: 'Equipo del medio', icon: Users, action: onOpenTeam }] : []),
    ...(onOpenAdmin ? [{ label: 'Panel de administrador', icon: ShieldCheck, action: onOpenAdmin }] : []),
    ...(onInstall ? [{ label: 'Instalar la app', icon: Download, action: onInstall }] : []),
    { label: 'Cerrar sesión', icon: LogOut, action: onSignOut },
  ];

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="Cuenta">
      <p className="text-sm font-semibold text-brand-ink">{organizationName}</p>
      <p className="mb-3 break-all text-sm text-brand-navy/80">{email}</p>
      <ul className="divide-y divide-brand-navy/10 border-t border-brand-navy/10">
        {options.map(({ label, icon: Icon, action }) => (
          <li key={label}>
            <button
              type="button"
              onClick={() => {
                onClose();
                action();
              }}
              className="flex min-h-14 w-full cursor-pointer items-center gap-3 text-left text-base font-medium text-brand-ink"
            >
              <Icon className="h-5 w-5 shrink-0 text-brand-navy/70" />
              {label}
            </button>
          </li>
        ))}
      </ul>
    </BottomSheet>
  );
};
