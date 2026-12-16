import { useState } from 'react';
import { Link } from 'react-router-dom';
import { login } from '../api/auth';
import { ArrowRightIcon, EyeIcon, EyeOffIcon, HomeIcon } from '../components/ui/Icons';
import {
  errorBoxClass,
  fieldLabelClass,
  primaryButtonClass,
  textButtonClass,
  textFieldClass,
} from '../components/ui/buttonClass';

export default function LoginPage({ onSuccess, initialMessage = '' }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showResetHelp, setShowResetHelp] = useState(false);
  const [error, setError] = useState(initialMessage);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      const admin = await login(email, password);
      onSuccess?.(admin);
    } catch (err) {
      setError(err?.message || 'Email atau kata sandi tidak valid.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-page px-5 py-10 text-ink">
      <div className="w-full max-w-[420px]">
        <section
          aria-labelledby="login-heading"
          className="rounded-[20px] border border-card-line bg-surface p-6 shadow-card sm:p-8"
        >
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-surface"
            >
              <HomeIcon className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="text-[15px] leading-5 font-bold text-ink" translate="no">
                Kost Umik Susi
              </p>
              <p className="mt-0.5 text-[12px] leading-4 text-ink-3">Panel pengelola</p>
            </div>
          </div>

          <div className="mt-6 space-y-1">
            <h1 id="login-heading" className="text-[26px] leading-[34px] font-bold text-ink">
              Masuk pengelola
            </h1>
            <p className="text-[14px] leading-5 text-ink-2">
              Masuk untuk memperbarui data dan foto kamar.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className={fieldLabelClass}>
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="email@contoh.com"
                disabled={loading}
                className={textFieldClass}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className={fieldLabelClass}>
                Kata sandi
              </label>
              <div className="relative flex items-center">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi"
                  disabled={loading}
                  className={`${textFieldClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  aria-pressed={showPassword}
                  className="absolute right-1 inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-2 transition-colors hover:bg-card-line/60 hover:text-ink"
                >
                  {showPassword ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className={errorBoxClass}>
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className={primaryButtonClass}>
              <span>{loading ? 'Memproses…' : 'Masuk'}</span>
            </button>
          </form>

          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowResetHelp((prev) => !prev)}
              aria-expanded={showResetHelp}
              aria-controls="reset-password-help"
              className={textButtonClass}
            >
              Lupa kata sandi?
            </button>

            {showResetHelp && (
              <div
                id="reset-password-help"
                className="mt-2 rounded-xl bg-primary-soft p-3.5 text-[13px] leading-5 text-ink-2"
              >
                Pengaturan ulang kata sandi akun pengelola dilakukan oleh admin teknis melalui perintah server. Hubungi pengelola sistem jika Anda kesulitan masuk.
              </div>
            )}
          </div>
        </section>

        <div className="mt-5 space-y-1 px-1">
          <p className="text-[12px] leading-4 text-ink-3">
            Halaman ini hanya untuk pengelola Kost Umik Susi.
          </p>
          <Link to="/" className={textButtonClass}>
            <span>Lihat katalog kamar</span>
            <ArrowRightIcon className="h-4 w-4 shrink-0" />
          </Link>
        </div>
      </div>
    </main>
  );
}
