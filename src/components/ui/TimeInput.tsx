import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";

interface TimeInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  required?: boolean;
}

export function TimeInput({ 
  value, 
  onChange, 
  placeholder, 
  className = "",
  required = false,
  ...props 
}: TimeInputProps) {
  const [isEmpty, setIsEmpty] = useState(!value);
  const [currentHour, setCurrentHour] = useState<string>("");

  useEffect(() => {
    setIsEmpty(!value);
  }, [value]);

  useEffect(() => {
    // Obter a hora atual e arredondar para hora inteira
    const now = new Date();
    const hours = now.getHours();
    const timeString = `${hours.toString().padStart(2, '0')}:00`;
    setCurrentHour(timeString);
  }, []);

  return (
    <div className="relative">
      <Input
        type="time"
        value={value}
        onChange={(e) => {
          onChange(e);
          setIsEmpty(!e.target.value);
        }}
        className={`cursor-pointer ${className}`}
        onClick={(e) => e.currentTarget.showPicker()}
        data-placeholder-visible={isEmpty ? "true" : "false"}
        placeholder={placeholder || currentHour}
        required={required}
        {...props}
      />
      {isEmpty && (
        <div 
          className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground text-sm"
          onClick={(e) => {
            const inputElement = e.currentTarget.parentElement?.querySelector('input');
            if (inputElement) {
              inputElement.showPicker();
            }
          }}
        >
          {placeholder || currentHour}
        </div>
      )}
    </div>
  );
} 