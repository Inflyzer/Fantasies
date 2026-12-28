import React, { useState } from 'react';
import { supabase } from './Client';

interface PasswordInputProps {
  value: string;
  placeholder: string;
  show: boolean;
  onToggle: () => void;
  onChange: (val: string) => void;
  marginBottom?: number;
}

function PasswordInput({
  value,
  placeholder,
  show,
  onToggle,
  onChange,
  marginBottom = 18,
}: PasswordInputProps) {
  return (
    <div className="input-wrapper" style={{ marginBottom }}>
      <input
        className="input password-input"
        type={show ? 'text' : 'password'}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <button type="button" className="eye-btn" onClick={onToggle} aria-label="Показать пароль">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          {show ? (
            <>
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </>
          ) : (
            <>
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </>
          )}
        </svg>
      </button>
    </div>
  );
}

function formatAuthError(message: string): string {
  const msg = message.toLowerCase();
  if (msg.includes('invalid login credentials')) return 'Неверный логин, почта или пароль';
  if (msg.includes('user already registered')) return 'Эта почта уже зарегистрирована';
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Слишком много попыток. Попробуйте позже';
  }
  if (msg.includes('invalid email') || msg.includes('unable to validate email')) {
    return 'Введите корректный адрес электронной почты';
  }
  return 'Ошибка авторизации: ' + message;
}

export default function Auth({ themeClass = 'ptheme-malachite' }: { themeClass?: string }) {
  const [isReg, setIsReg] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [pass, setPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');

    const rawInput = identifier.trim();
    if (!rawInput) {
      return setErr(isReg ? 'Введите почту' : 'Введите почту или логин');
    }

    if (pass.length < 6) return setErr('Пароль должен быть от 6 символов');
    if (isReg && pass !== confirmPass) return setErr('Пароли не совпадают');

    if (isReg) {
      const cleanEmail = rawInput.toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return setErr('Введите корректный адрес электронной почты');
      }
      setLoading(true);
      const res = await supabase.auth.signUp({ email: cleanEmail, password: pass });
      setLoading(false);
      if (res.error) setErr(formatAuthError(res.error.message));
      return;
    }

    setLoading(true);
    let targetEmail = rawInput.toLowerCase();

    if (!rawInput.includes('@')) {
      const { data: resolvedEmail, error: rpcErr } = await supabase.rpc('get_email_by_login', {
        p_login: rawInput,
      });

      if (rpcErr) {
        setLoading(false);
        return setErr('Ошибка проверки логина: ' + rpcErr.message);
      }

      if (!resolvedEmail || typeof resolvedEmail !== 'string') {
        setLoading(false);
        return setErr('Неверный логин, почта или пароль');
      }

      targetEmail = resolvedEmail.trim().toLowerCase();
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setLoading(false);
      return setErr('Введите корректный адрес электронной почты');
    }

    const res = await supabase.auth.signInWithPassword({ email: targetEmail, password: pass });
    setLoading(false);

    if (res.error) setErr(formatAuthError(res.error.message));
  };

  const toggleMode = () => {
    setIsReg((prev) => !prev);
    setErr('');
    setConfirmPass('');
    setShowPass(false);
  };

  return (
    <div className={`page ${themeClass}`}>
      <form className="glass-box" onSubmit={handleSubmit}>
        <h2 className="box-title">{isReg ? 'Регистрация' : 'Вход'}</h2>

        <input
          className="input"
          type={isReg ? 'email' : 'text'}
          autoComplete={isReg ? 'email' : 'username'}
          autoCapitalize="none"
          autoCorrect="off"
          placeholder={isReg ? 'Почта' : 'Почта или логин'}
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
        />

        <PasswordInput
          value={pass}
          placeholder="Пароль (от 6 символов)"
          show={showPass}
          onToggle={() => setShowPass((p) => !p)}
          onChange={setPass}
          marginBottom={isReg ? 12 : 18}
        />

        {isReg && (
          <PasswordInput
            value={confirmPass}
            placeholder="Повторите пароль"
            show={showPass}
            onToggle={() => setShowPass((p) => !p)}
            onChange={setConfirmPass}
          />
        )}

        <button type="submit" className="btn-pink" disabled={loading}>
          {loading ? 'Загрузка...' : isReg ? 'Создать аккаунт' : 'Войти'}
        </button>

        {err && <p className="error-text">{err}</p>}

        <div className="auth-switch">
          {isReg ? 'Уже есть аккаунт? ' : 'Нет аккаунта? '}
          <b onClick={toggleMode}>{isReg ? 'Войти' : 'Зарегистрироваться'}</b>
        </div>
      </form>
    </div>
  );
}
