import { TextInput } from '@mantine/core';
import { useState } from 'react';

interface FieldProps {
  name: 'email' | 'password';
  value: string;
  error?: string | undefined;
  disabled: boolean;
  onChange: (value: string) => void;
}
export function Field({ name, value, error, disabled, onChange }: FieldProps) {
  const [visible, setVisible] = useState(false);
  const password = name === 'password';
  const input = (
    <TextInput
      unstyled
      classNames={{ input: 'form-input' }}
      attributes={{
        input: {
          'aria-invalid': Boolean(error),
          'aria-describedby': password ? 'password-hint password-error' : 'email-error',
        },
      }}
      id={name}
      name={name}
      type={password ? (visible ? 'text' : 'password') : 'email'}
      autoComplete={password ? 'current-password' : 'username'}
      inputMode={password ? undefined : 'email'}
      placeholder={password ? 'Введи пароль' : 'you@example.com'}
      required
      minLength={password ? 8 : undefined}
      maxLength={password ? 72 : 254}
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
      }}
      disabled={disabled}
      aria-invalid={Boolean(error)}
      aria-describedby={password ? 'password-hint password-error' : 'email-error'}
    />
  );
  return (
    <div className="field">
      <label htmlFor={name}>{password ? 'Пароль' : 'Электронная почта'}</label>
      {password ? (
        <div className="password-wrap">
          {input}
          <button
            className="password-toggle"
            type="button"
            disabled={disabled}
            aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
            aria-pressed={visible}
            onClick={() => {
              setVisible((current) => !current);
            }}
          >
            {visible ? 'Скрыть' : 'Показать'}
          </button>
        </div>
      ) : (
        input
      )}
      {password && (
        <p id="password-hint" className="field-hint">
          8-72 символа: A-Z, a-z и цифра.
        </p>
      )}
      <p id={`${name}-error`} className="field-error">
        {error}
      </p>
    </div>
  );
}
