import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function describeError(err: any): string {
  const code = err?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
    return 'El correo o la contraseña no coinciden. Si todavía no creaste tu contraseña, tocá “Crear o recuperar contraseña”.';
  }
  if (code === 'auth/network-request-failed') return 'No hay conexión a internet. Revisá la señal y volvé a intentar.';
  if (code === 'auth/invalid-email') return 'El correo no tiene un formato válido.';
  if (code === 'auth/too-many-requests') return 'Demasiados intentos. Esperá unos minutos y volvé a probar.';
  return 'No pudimos completar la operación. Volvé a intentar.';
}

const inputClass =
  'h-13 w-full rounded-xl border border-brand-navy/30 bg-white px-4 text-base text-brand-ink placeholder-brand-navy/50 focus:border-brand-primary-deep focus:outline-2 focus:outline-brand-primary';

/**
 * Access to Titular is by invitation: there is no public sign-up. Invited people create their password from the
 * emailed link, or request it again here.
 */
export const LoginForm: React.FC = () => {
  const { loginWithEmail, sendPasswordSetupEmail } = useAuth();
  const [mode, setMode] = useState<'login' | 'password'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const switchMode = (next: 'login' | 'password') => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setIsLoading(true);
    try {
      if (mode === 'login') {
        // The app replaces this screen as soon as the session starts.
        await loginWithEmail(email.trim(), password);
      } else {
        await sendPasswordSetupEmail(email);
        // Neutral on purpose: never reveal whether an address has an account.
        setNotice(`Si ${email.trim()} tiene acceso a Titular, te va a llegar un correo con el enlace para crear tu contraseña.`);
      }
    } catch (err) {
      console.error('Auth error:', err);
      setError(describeError(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      {mode === 'password' && (
        <div className="mb-4">
          <h2 className="text-lg text-brand-ink">Crear o recuperar contraseña</h2>
          <p className="mt-0.5 text-sm text-brand-navy">Te mandamos un enlace al correo con el que te invitó tu medio.</p>
        </div>
      )}

      {error && (
        <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div role="status" className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="login-email" className="mb-1 block text-sm font-semibold text-brand-ink">
            Correo
          </label>
          <input
            id="login-email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="redaccion@tumedio.com"
            className={inputClass}
          />
        </div>

        {mode === 'login' && (
          <div>
            <label htmlFor="login-password" className="mb-1 block text-sm font-semibold text-brand-ink">
              Contraseña
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={isPasswordVisible ? 'text' : 'password'}
                autoComplete="current-password"
                autoCapitalize="none"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputClass} pr-13`}
              />
              <button
                type="button"
                onClick={() => setIsPasswordVisible((visible) => !visible)}
                aria-label={isPasswordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute inset-y-0 right-0 flex w-13 cursor-pointer items-center justify-center rounded-xl text-brand-navy/80"
              >
                {isPasswordVisible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="flex h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary text-base font-bold text-brand-ink hover:bg-brand-primary-hover disabled:opacity-60"
        >
          {isLoading && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
          {mode === 'login' ? (isLoading ? 'Ingresando' : 'Ingresar') : isLoading ? 'Enviando' : 'Enviarme el enlace'}
        </button>
      </form>

      <button
        type="button"
        onClick={() => switchMode(mode === 'login' ? 'password' : 'login')}
        className="mt-1 h-12 w-full cursor-pointer text-sm font-semibold text-brand-navy underline underline-offset-4"
      >
        {mode === 'login' ? 'Crear o recuperar contraseña' : 'Volver a ingresar'}
      </button>
    </div>
  );
};
