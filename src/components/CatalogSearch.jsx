import { useRef, useState } from 'react';
import {
  EXAMPLE_QUERY,
  SEARCH_UNCLEAR,
  criteriaToCatalogFilters,
  parseCatalogSearch,
  validateCatalogQuery,
} from '../utils/catalogSearch';
import { buttonClass } from './ui/buttonClass';
import { ArrowRightIcon, InfoIcon, SearchIcon } from './ui/Icons';

// Form pencarian dengan kalimat berdiri sendiri di atas form saringan biasa.
// Input sengaja tanpa atribut `name` agar teks bebas tidak pernah masuk ke URL.
export default function CatalogSearch({ onApplyFilters }) {
  const inputRef = useRef(null);
  const [message, setMessage] = useState('');

  const handleFillExample = () => {
    const field = inputRef.current;
    if (!field) return;
    field.value = EXAMPLE_QUERY;
    setMessage('');
    field.focus();
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const rawValue = inputRef.current?.value ?? '';
    const validation = validateCatalogQuery(rawValue);
    if (!validation.ok) {
      setMessage(validation.error);
      return;
    }

    const criteria = parseCatalogSearch(validation.query);
    const nextFilters = criteriaToCatalogFilters(criteria);
    if (!nextFilters) {
      setMessage(SEARCH_UNCLEAR);
      return;
    }

    setMessage('');
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    onApplyFilters(nextFilters);
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-labelledby="catalog-query-title"
      data-testid="catalog-sentence-form"
      className="space-y-2.5"
    >
      <h2 id="catalog-query-title" className="text-[18px] leading-[26px] font-semibold text-ink">
        Cari dengan kalimat
      </h2>

      <div className="flex items-center gap-2">
        <div className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-control-line bg-surface px-3 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink">
          <SearchIcon className="hidden h-5 w-5 shrink-0 text-primary-strong md:block" />
          <label className="sr-only" htmlFor="catalog-query">
            Kebutuhan kamar
          </label>
          <div className="relative min-w-0 flex-1">
            <input
              ref={inputRef}
              id="catalog-query"
              type="search"
              autoComplete="off"
              placeholder="Mis. kamar AC di bawah 1 juta"
              aria-describedby="catalog-query-help"
              onInput={() => {
                if (message) setMessage('');
              }}
              className="peer min-h-11 w-full bg-transparent text-base text-ink placeholder:text-transparent focus-visible:outline-none md:placeholder:text-ink-3"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 hidden items-center truncate text-base text-ink-3 max-md:peer-placeholder-shown:flex"
            >
              <span>
                Mis. <span className="max-[22rem]:hidden">kamar </span>AC
              </span>
            </span>
          </div>
        </div>

        <button
          type="submit"
          className={`${buttonClass({ variant: 'outline', size: 'lg' })} w-[74px] shrink-0 lg:w-32 lg:border-transparent lg:bg-primary lg:text-surface lg:hover:bg-primary-strong lg:hover:text-surface`}
        >
          Cari
        </button>
      </div>

      <div className="flex flex-col gap-2 text-[13px] leading-5 text-ink-2 md:flex-row md:items-center md:justify-between md:gap-5">
        <div className="flex flex-wrap items-center gap-2 md:shrink-0">
          <span>Coba</span>
          <button
            type="button"
            onClick={handleFillExample}
            data-testid="catalog-search-example"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary-soft px-3.5 font-medium text-primary-strong hover:underline max-[24rem]:px-2.5"
          >
            <span>{EXAMPLE_QUERY}</span>
            <ArrowRightIcon className="h-4 w-4 shrink-0 max-[24rem]:hidden" />
          </button>
        </div>

        <p id="catalog-query-help" className="md:text-right">
          Kalimat mengganti saringan. Jangan masukkan kontak pribadi.
        </p>
      </div>

      {message && (
        <p
          role="alert"
          data-testid="catalog-search-message"
          className="flex items-start gap-2 rounded-xl bg-unconfirmed-bg p-3 text-[13px] leading-5 text-unconfirmed-ink"
        >
          <InfoIcon className="h-[18px] w-[18px] shrink-0" />
          <span>{message}</span>
        </p>
      )}
    </form>
  );
}
