import React from 'react';
import { Inbox, LogIn, Palette, User, Users } from 'lucide-react';

interface MobileTabBarProps {
  activeView: 'generator' | 'identity';
  onChangeView: (view: 'generator' | 'identity') => void;
  isSignedIn: boolean;
  isTeamManager: boolean;
  onOpenTeam: () => void;
  onOpenAccount: () => void;
  onSignIn: () => void;
}

export const MobileTabBar: React.FC<MobileTabBarProps> = ({
  activeView,
  onChangeView,
  isSignedIn,
  isTeamManager,
  onOpenTeam,
  onOpenAccount,
  onSignIn,
}) => {
  const tabs = [
    { label: 'Bandeja', icon: Inbox, onClick: () => onChangeView('generator'), isCurrent: activeView === 'generator' },
    { label: 'Identidad', icon: Palette, onClick: () => onChangeView('identity'), isCurrent: activeView === 'identity' },
    ...(isTeamManager ? [{ label: 'Equipo', icon: Users, onClick: onOpenTeam, isCurrent: false }] : []),
    isSignedIn
      ? { label: 'Cuenta', icon: User, onClick: onOpenAccount, isCurrent: false }
      : { label: 'Ingresar', icon: LogIn, onClick: onSignIn, isCurrent: false },
  ];

  return (
    <nav
      aria-label="Navegación principal"
      className="tab-bar fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-brand-navy/15 bg-white"
    >
      {tabs.map(({ label, icon: Icon, onClick, isCurrent }) => (
        <button
          key={label}
          type="button"
          onClick={onClick}
          aria-current={isCurrent ? 'page' : undefined}
          className={`flex h-16 min-w-16 flex-1 cursor-pointer flex-col items-center justify-center gap-1 text-xs ${
            isCurrent ? 'font-bold text-brand-ink' : 'font-medium text-brand-navy/80'
          }`}
        >
          <span className={`flex h-7 w-14 items-center justify-center rounded-full ${isCurrent ? 'bg-brand-primary' : ''}`}>
            <Icon className="h-5 w-5" />
          </span>
          {label}
        </button>
      ))}
    </nav>
  );
};
