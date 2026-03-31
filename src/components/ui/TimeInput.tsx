import React, { useRef } from "react";

interface TimeInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
}

export function TimeInput({
  value,
  onChange,
  className = "",
  required = false,
  style,
  ...props
}: TimeInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClick = () => {
    try {
      inputRef.current?.showPicker();
    } catch {
      inputRef.current?.focus();
    }
  };

  return (
    <input
      ref={inputRef}
      type="time"
      value={value}
      onChange={onChange}
      required={required}
      onClick={handleClick}
      className={`cursor-pointer outline-none transition-all duration-200 ${className}`}
      style={{
        backgroundColor: 'var(--bg-input)',
        border: '1px solid var(--border-default)',
        color: value ? 'var(--text-primary)' : 'var(--text-muted)',
        borderRadius: '0.75rem',
        padding: '0 0.75rem',
        height: '3rem',
        fontSize: '0.875rem',
        width: '100%',
        colorScheme: 'light dark',
        ...style,
      }}
      onFocus={e => {
        e.currentTarget.style.borderColor = 'rgba(236,105,47,0.5)';
        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(236,105,47,0.1)';
      }}
      onBlur={e => {
        e.currentTarget.style.borderColor = 'var(--border-default)';
        e.currentTarget.style.boxShadow = 'none';
      }}
      {...props}
    />
  );
}
