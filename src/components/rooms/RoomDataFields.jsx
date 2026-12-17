import { BanknoteIcon, LockIcon } from '../ui/Icons';
import {
  chipClass,
  fieldErrorClass,
  fieldHintClass,
  fieldLabelClass,
  textAreaClass,
  textFieldClass,
} from '../ui/buttonClass';
import { ROOM_LIMITS } from '../../utils/adminValidation';

const HOUSE_CHOICE_OPTIONS = [
  ['depan', 'Rumah depan'],
  ['belakang', 'Rumah belakang'],
];

const COOLING_CHOICE_OPTIONS = [
  ['yes', 'Ada AC'],
  ['no', 'Tanpa AC'],
];

export const CODE_LOCKED_NOTE = 'Kode tidak bisa diubah setelah kamar dibuat.';

function TextField({
  id,
  label,
  hint = '',
  name,
  value,
  error = '',
  disabled = false,
  inputMode = undefined,
  autoCapitalize = undefined,
  placeholder = '',
  maxLength = undefined,
  icon = null,
  onChange,
}) {
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-error` : '']
    .filter(Boolean)
    .join(' ');

  return (
    <div className="space-y-1">
      <label htmlFor={id} className={fieldLabelClass}>
        {label}
      </label>
      <div className="relative">
        {icon && (
          <span
            data-field-icon={name}
            className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-ink-2"
          >
            {icon}
          </span>
        )}
        <input
          id={id}
          name={name}
          type="text"
          value={value}
          disabled={disabled}
          inputMode={inputMode}
          autoCapitalize={autoCapitalize}
          autoComplete="off"
          placeholder={placeholder}
          maxLength={maxLength}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          onChange={(e) => onChange(e.target.value)}
          className={icon ? `${textFieldClass} pl-11` : textFieldClass}
        />
      </div>
      {hint && (
        <p id={`${id}-hint`} className={fieldHintClass}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" data-field-error={name} className={fieldErrorClass}>
          {error}
        </p>
      )}
    </div>
  );
}

function ChoiceChips({ legend, name, options, value, error = '', disabled = false, onChange }) {
  return (
    <fieldset className="space-y-2" disabled={disabled}>
      <legend className={fieldLabelClass}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([option, label]) => (
          <label
            key={option}
            data-choice-chip={name}
            className={`relative ${chipClass({ active: value === option })}`}
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              className="absolute inset-0 cursor-pointer appearance-none rounded-full disabled:cursor-not-allowed"
            />
            {label}
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" data-field-error={name} className={fieldErrorClass}>
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function LockedCodeBox({ code }) {
  return (
    <div className="space-y-1.5">
      <p className={fieldLabelClass}>Kode kamar</p>
      <p className="flex min-h-12 items-center gap-2 rounded-xl border border-card-line bg-primary-soft px-3.5 text-base font-semibold text-ink">
        <LockIcon className="h-5 w-5 shrink-0 text-primary-strong" />
        <span data-testid="room-code">{code}</span>
      </p>
      <p className={fieldHintClass}>{CODE_LOCKED_NOTE}</p>
    </div>
  );
}

export default function RoomDataFields({
  mode = 'edit',
  code = '',
  values,
  errors = {},
  disabled = false,
  onChange,
  onCoolingChange,
}) {
  return (
    <>
      {mode === 'create' ? (
        <TextField
          id="room-code"
          label="Kode kamar"
          hint="Huruf A-Z, angka, dan tanda hubung (-). Kode tidak bisa diubah setelah kamar dibuat."
          name="code"
          value={values.code}
          error={errors.code}
          disabled={disabled}
          autoCapitalize="characters"
          placeholder="Contoh: D-01"
          maxLength={20}
          onChange={(val) => onChange('code', val)}
        />
      ) : (
        <LockedCodeBox code={code} />
      )}

      <TextField
        id="room-type"
        label="Tipe kamar"
        hint="Tipe boleh sama untuk beberapa kamar."
        name="room_type"
        value={values.room_type}
        error={errors.room_type}
        disabled={disabled}
        placeholder="Contoh: Kamar AC"
        maxLength={50}
        onChange={(val) => onChange('room_type', val)}
      />

      <TextField
        id="room-price"
        label="Harga per bulan (rupiah)"
        hint="Angka saja, boleh dengan titik ribuan. Maksimal Rp6.000.000."
        name="price_monthly"
        value={values.price_monthly}
        error={errors.price_monthly}
        disabled={disabled}
        inputMode="numeric"
        placeholder="Contoh: 850.000"
        icon={<BanknoteIcon className="h-5 w-5" />}
        onChange={(val) => onChange('price_monthly', val)}
      />

      <TextField
        id="room-size"
        label="Ukuran kamar (m², opsional)"
        hint={`Dipakai di halaman kamar publik dan perkiraan harga pasar. Maksimal ${ROOM_LIMITS.MAX_SIZE_M2} m².`}
        name="size_m2"
        value={values.size_m2}
        error={errors.size_m2}
        disabled={disabled}
        inputMode="decimal"
        placeholder="Contoh: 9"
        onChange={(val) => onChange('size_m2', val)}
      />

      <ChoiceChips
        legend="Letak kamar"
        name="house"
        options={HOUSE_CHOICE_OPTIONS}
        value={values.house}
        error={errors.house}
        disabled={disabled}
        onChange={(val) => onChange('house', val)}
      />

      <ChoiceChips
        legend="Pendingin"
        name="has_ac"
        options={COOLING_CHOICE_OPTIONS}
        value={values.has_ac ? 'yes' : 'no'}
        error={errors.has_ac}
        disabled={disabled}
        onChange={(val) => {
          const nextAc = val === 'yes';
          if (onCoolingChange) {
            onCoolingChange(nextAc);
          } else {
            onChange('has_ac', nextAc);
          }
        }}
      />

      <div className="space-y-1">
        <label htmlFor="room-description" className={fieldLabelClass}>
          Deskripsi (opsional)
        </label>
        <textarea
          id="room-description"
          name="description"
          rows={3}
          maxLength={2000}
          value={values.description}
          disabled={disabled}
          placeholder="Catatan tambahan tentang fasilitas atau kondisi kamar…"
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? 'room-desc-error' : undefined}
          onChange={(e) => onChange('description', e.target.value)}
          className={textAreaClass}
        />
        {errors.description && (
          <p id="room-desc-error" role="alert" data-field-error="description" className={fieldErrorClass}>
            {errors.description}
          </p>
        )}
      </div>
    </>
  );
}
