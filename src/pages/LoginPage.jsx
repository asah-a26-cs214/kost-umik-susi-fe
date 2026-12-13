import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';
import { login } from '../api/auth';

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
    <main className="min-h-screen bg-[#F4F7FE] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-[420px]">
        <section
          aria-labelledby="login-heading"
          className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-[var(--shadow-card)]"
        >
          {/* Identitas Brand */}
          <div className="flex items-center gap-3">
            <img
              src="/logo-kost-umik-susi.webp"
              alt="Logo Kost Umik Susi"
              width={44}
              height={44}
              className="w-11 h-11 shrink-0 rounded-2xl object-cover shadow-2xs"
            />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#0F1E4B] leading-tight">
                Kost Umik Susi
              </p>
              <p className="text-xs text-[#475569] mt-0.5">Panel pengelola</p>
            </div>
          </div>

          {/* Judul */}
          <div className="mt-6">
            <h1
              id="login-heading"
              className="text-2xl font-extrabold text-[#0F1E4B] tracking-tight"
            >
              Masuk pengelola
            </h1>
            <p className="mt-1.5 text-sm text-[#475569]">
              Masuk untuk memperbarui data dan foto kamar.
            </p>
          </div>

          {/* Form Login */}
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-bold text-[#0F1E4B] mb-1.5"
              >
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
                className="w-full min-h-12 rounded-xl border border-[#94A3B8] bg-[#EEF4FF]/60 focus:bg-white focus:border-[#2563EB] px-3.5 py-2.5 text-sm text-[#0F1E4B] placeholder:text-[#64748B] transition-colors disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-bold text-[#0F1E4B] mb-1.5"
              >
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
                  className="w-full min-h-12 rounded-xl border border-[#94A3B8] bg-[#EEF4FF]/60 focus:bg-white focus:border-[#2563EB] pl-3.5 pr-12 py-2.5 text-sm text-[#0F1E4B] placeholder:text-[#64748B] transition-colors disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  aria-pressed={showPassword}
                  className="absolute right-1 min-w-11 min-h-11 inline-flex items-center justify-center rounded-lg text-[#475569] hover:text-[#0F1E4B] hover:bg-[#E2E8F0]/60 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Eye className="w-5 h-5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#991B1B]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-12 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{loading ? 'Memproses...' : 'Masuk'}</span>
            </button>
          </form>

          {/* Bantuan Lupa Kata Sandi (interaktif nyata tanpa tautan mati) */}
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowResetHelp((prev) => !prev)}
              aria-expanded={showResetHelp}
              aria-controls="reset-password-help"
              className="min-h-11 inline-flex items-center text-sm font-bold text-[#1D4ED8] hover:text-[#1E40AF] hover:underline underline-offset-2 transition-colors"
            >
              Lupa kata sandi?
            </button>

            {showResetHelp && (
              <div
                id="reset-password-help"
                className="mt-2 rounded-xl bg-[#EEF4FF] border border-[#DCE7FF] p-3.5 text-xs text-[#334155] leading-relaxed"
              >
                Pengaturan ulang kata sandi akun pengelola dilakukan oleh admin teknis melalui perintah server. Hubungi pengelola sistem jika Anda kesulitan masuk.
              </div>
            )}
          </div>
        </section>

        {/* Catatan & Tautan Katalog di Bawah Kartu */}
        <div className="mt-5 px-1 space-y-1">
          <p className="text-xs text-[#475569]">
            Halaman ini hanya untuk pengelola Kost Umik Susi.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 min-h-11 text-sm font-bold text-[#1D4ED8] hover:text-[#1E40AF] hover:underline underline-offset-2 transition-colors"
          >
            <span>Lihat katalog kamar</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </main>
  );
}
