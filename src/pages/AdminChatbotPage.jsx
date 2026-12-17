import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getAdminChatAnswers } from '../api/admin';
import { getAdminErrorMessage } from '../utils/adminError';
import {
  CHAT_ANSWERS_EMPTY_FALLBACK_MESSAGE,
  CHAT_ANSWERS_EMPTY_MESSAGE,
  CHAT_ANSWERS_NOTE,
  CHAT_ANSWERS_TITLE,
  filterChatAnswers,
  formatConfidenceLabel,
  formatWibDateTime,
  intentLabel,
  sourceTypeLabel,
} from '../utils/chatAnswers';
import { getChatAnswersDemoData } from '../utils/panelDemo';
import DemoBanner from '../components/panel/DemoBanner';
import MarkdownAnswerText from '../components/MarkdownAnswerText';
import { InfoIcon, LoadingIcon, RotateIcon } from '../components/ui/Icons';
import { buttonClass } from '../components/ui/buttonClass';

export default function AdminChatbotPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isDemo = searchParams.get('demo') === '1';
  const onlyFallback = searchParams.get('fallback') === '1';

  const [state, setState] = useState({
    loadedKey: null,
    error: '',
    answers: [],
    meta: null,
  });
  const [reloadToken, setReloadToken] = useState(0);

  const demoData = useMemo(() => (isDemo ? getChatAnswersDemoData() : null), [isDemo]);
  const requestKey = `live-${reloadToken}`;
  const isLoading = !isDemo && state.loadedKey !== requestKey;

  useEffect(() => {
    if (isDemo) return undefined;
    let active = true;
    async function load() {
      try {
        const result = await getAdminChatAnswers();
        if (active) {
          setState({
            loadedKey: requestKey,
            error: '',
            answers: result.answers,
            meta: result.meta,
          });
        }
      } catch (err) {
        if (active) {
          setState({
            loadedKey: requestKey,
            error: getAdminErrorMessage(err, 'Riwayat jawaban chatbot belum bisa dimuat.'),
            answers: [],
            meta: null,
          });
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [isDemo, requestKey]);

  const allAnswers = useMemo(
    () => (isDemo ? demoData?.answers || [] : state.answers),
    [isDemo, demoData, state.answers],
  );
  const fallbackAnswers = useMemo(() => filterChatAnswers(allAnswers, true), [allAnswers]);
  const visibleAnswers = onlyFallback ? fallbackAnswers : allAnswers;

  function setFallbackFilter(nextOnlyFallback) {
    const next = new URLSearchParams(searchParams);
    if (nextOnlyFallback) {
      next.set('fallback', '1');
    } else {
      next.delete('fallback');
    }
    setSearchParams(next, { replace: true });
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
      {isDemo && <DemoBanner returnTo={onlyFallback ? '/admin/chatbot?fallback=1' : '/admin/chatbot'} />}

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-[24px] leading-8 font-bold tracking-tight text-ink">
            {CHAT_ANSWERS_TITLE}
          </h1>
          <p data-testid="chat-answers-note" className="max-w-2xl text-sm leading-6 text-ink-2">
            {CHAT_ANSWERS_NOTE}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {!isDemo && (
            <Link
              to={onlyFallback ? '/admin/chatbot?fallback=1&demo=1' : '/admin/chatbot?demo=1'}
              className={buttonClass({ variant: 'outline', size: 'md' })}
            >
              <span>Lihat mode demo</span>
            </Link>
          )}
          <Link
            to={isDemo ? '/admin/indikator?demo=1' : '/admin/indikator'}
            className={buttonClass({ variant: 'outline', size: 'md' })}
          >
            <span>Indikator usaha</span>
          </Link>
          <Link to="/admin/faq" className={buttonClass({ variant: 'outline', size: 'md' })}>
            <span>Kelola biaya &amp; aturan</span>
          </Link>
        </div>
      </header>

      {/* Filter tab Semua vs Hanya fallback */}
      <div
        role="tablist"
        aria-label="Saring riwayat jawaban chatbot"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={!onlyFallback}
          onClick={() => setFallbackFilter(false)}
          className={
            !onlyFallback
              ? 'on-primary inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-surface'
              : 'inline-flex min-h-11 items-center gap-2 rounded-xl border border-control-line bg-surface px-4 text-sm font-semibold text-ink-2 hover:bg-page hover:text-ink'
          }
        >
          <span>Semua jawaban</span>
          {!isLoading && !state.error && (
            <span className="tabular-nums">({allAnswers.length})</span>
          )}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={onlyFallback}
          onClick={() => setFallbackFilter(true)}
          className={
            onlyFallback
              ? 'on-primary inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-surface'
              : 'inline-flex min-h-11 items-center gap-2 rounded-xl border border-control-line bg-surface px-4 text-sm font-semibold text-ink-2 hover:bg-page hover:text-ink'
          }
        >
          <span>Hanya fallback</span>
          {!isLoading && !state.error && (
            <span className="tabular-nums">({fallbackAnswers.length})</span>
          )}
        </button>
      </div>

      {isLoading ? (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-card-line bg-surface p-6 text-sm font-medium text-ink-2 shadow-card"
        >
          <LoadingIcon className="h-5 w-5 animate-spin text-primary" />
          <span>Memuat riwayat jawaban chatbot…</span>
        </div>
      ) : !isDemo && state.error ? (
        <div className="space-y-4 rounded-2xl border border-card-line bg-surface p-6 text-center shadow-card">
          <span
            aria-hidden="true"
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-error-bg text-error-ink"
          >
            <InfoIcon className="h-6 w-6" />
          </span>
          <div className="space-y-1">
            <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
              Riwayat jawaban chatbot belum bisa dimuat
            </h2>
            <p role="alert" className="text-sm text-ink-2">
              {state.error}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReloadToken((n) => n + 1)}
            className={buttonClass({ variant: 'primary', size: 'md' })}
          >
            <RotateIcon className="h-4 w-4" />
            <span>Coba lagi</span>
          </button>
        </div>
      ) : visibleAnswers.length === 0 ? (
        <div
          data-testid="chat-answers-empty"
          className="space-y-3 rounded-2xl border border-card-line bg-surface p-5 shadow-card"
        >
          <p className="text-sm font-semibold text-ink">
            {onlyFallback ? CHAT_ANSWERS_EMPTY_FALLBACK_MESSAGE : CHAT_ANSWERS_EMPTY_MESSAGE}
          </p>
          {onlyFallback && allAnswers.length > 0 && (
            <button
              type="button"
              onClick={() => setFallbackFilter(false)}
              className={buttonClass({ variant: 'outline', size: 'md' })}
            >
              Tampilkan semua jawaban
            </button>
          )}
        </div>
      ) : (
        <ol className="space-y-3" data-testid="chat-answers-list">
          {visibleAnswers.map((answer) => {
            const isFallback = Boolean(answer.is_fallback || answer.source_type === 'fallback');
            const confidenceText = formatConfidenceLabel(answer.confidence);
            return (
              <li
                key={answer.id}
                data-testid="chat-answer"
                data-fallback={isFallback ? 'true' : 'false'}
                className={`space-y-2.5 rounded-2xl border bg-surface p-4 shadow-card ${
                  isFallback ? 'border-status-unconfirmed-ink/35' : 'border-card-line'
                }`}
              >
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-ink-3">
                  <span className="font-semibold text-ink-2 tabular-nums">
                    {formatWibDateTime(answer.created_at, answer.day_wib)}
                  </span>
                  {isFallback ? (
                    <span
                      data-testid="chat-answer-fallback-badge"
                      className="inline-flex items-center rounded-full bg-status-unconfirmed-bg px-2.5 py-0.5 font-semibold text-status-unconfirmed-ink"
                    >
                      Fallback / dialihkan
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-status-available-bg px-2.5 py-0.5 font-semibold text-status-available-ink">
                      Terjawab
                    </span>
                  )}
                  <span className="rounded-full border border-control-line px-2.5 py-0.5 font-semibold text-ink">
                    {answer.intent_label || intentLabel(answer.intent)}
                  </span>
                  <span>{answer.source_type_label || sourceTypeLabel(answer.source_type)}</span>
                  {confidenceText && <span className="tabular-nums">{confidenceText}</span>}
                </div>

                <MarkdownAnswerText
                  content={answer.answer_text}
                  testId="chat-answer-text"
                  maxWidthClass="max-w-none"
                  className="text-sm leading-6 break-words [overflow-wrap:anywhere] text-ink"
                />
              </li>
            );
          })}
        </ol>
      )}
    </main>
  );
}
