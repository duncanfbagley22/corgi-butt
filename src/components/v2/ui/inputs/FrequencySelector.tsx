"use client";

import React, { useId, useState } from "react";
import { clsx } from "clsx";

interface FrequencyOption {
  value: number;
  label: string;
}

interface FrequencySelectorProps {
label?: React.ReactNode;
  value?: number;
  onChange?: (value: number) => void;
  options?: FrequencyOption[];
  disabled?: boolean;
  allowCustom?: boolean;
  minDays?: number;
  maxDays?: number;
  focusRingColor?: string;
  backgroundColor?: string;
  width?: string;
  className?: string;
}

const DEFAULT_OPTIONS: FrequencyOption[] = [
  { value: 1, label: "Daily" },
  { value: 7, label: "1 Week" },
  { value: 14, label: "2 Weeks" },
  { value: 30, label: "Monthly" },
  { value: 90, label: "Quarterly" },
];

export default function FrequencySelector({
  label,
  value = 7,
  onChange,
  options = DEFAULT_OPTIONS,
  disabled = false,
  allowCustom = true,
  minDays = 1,
  maxDays = 90,
  focusRingColor = "#2563eb",
  width = "100%",
  className,
}: FrequencySelectorProps) {
  const generatedId = useId();
  const [customMode, setCustomMode] = useState(false);
  const isCustomValue = !options.some((opt) => opt.value === value);
  const showCustom = allowCustom && (customMode || isCustomValue);
  const selectedIndex = options.findIndex((opt) => opt.value === value);
  const currentIndex = selectedIndex >= 0 ? selectedIndex : 0;

  const handleChange = (optionValue: number) => {
    if (!disabled) {
      onChange?.(optionValue);
    }
  };

  const handleCustomChange = (n: number) => {
    if (disabled || Number.isNaN(n)) return;
    onChange?.(Math.min(maxDays, Math.max(minDays, Math.round(n))));
  };

  const toggleCustom = () => {
    if (disabled) return;
    if (showCustom) {
      setCustomMode(false);
      if (isCustomValue) {
        // Snap to the nearest preset so the segmented switch matches the value
        const nearest = options.reduce((a, b) =>
          Math.abs(b.value - value) < Math.abs(a.value - value) ? b : a
        );
        onChange?.(nearest.value);
      }
    } else {
      setCustomMode(true);
    }
  };

  const segmentWidth = 100 / options.length;
  const backgroundPosition = currentIndex * segmentWidth;

  return (
    <div className={clsx("flex flex-col gap-2", className)} style={{ width }}>
      {/* Label */}
      {label && (
        <label
          className={clsx(
            "text-sm font-medium text-white",
            disabled && "opacity-50"
          )}
        >
          {label}
        </label>
      )}

      {/* Switch Container */}
      {!showCustom ? (
      <div
        className={clsx(
          "relative flex items-center rounded-full border-2 h-12 overflow-hidden bg-white",
          disabled && "opacity-50 cursor-not-allowed"
        )}
        style={{
          borderColor: focusRingColor,
        }}
      >
        {/* Sliding Background */}
        <div
          className="absolute top-1 bottom-1 rounded-full transition-all duration-400 ease-[cubic-bezier(0.175,0.885,0.32,1.275)]"
          style={{
            backgroundColor: focusRingColor,
            width: `calc(${segmentWidth}% - 8px)`,
            left: `calc(${backgroundPosition}% + 4px)`,
          }}
        />

        {/* Options */}
        {options.map((option, index) => {
          const isSelected = option.value === value;
          const inputId = `${generatedId}-option-${index}`;

          return (
            <React.Fragment key={option.value}>
              <input
                type="radio"
                id={inputId}
                name={`frequency-${generatedId}`}
                value={option.value}
                checked={isSelected}
                onChange={() => handleChange(option.value)}
                disabled={disabled}
                className="hidden"
              />
              <label
                htmlFor={inputId}
                className={clsx(
                  "flex-1 text-center cursor-pointer relative z-10 transition-all duration-500 text-base font-medium",
                  isSelected ? "text-white font-bold" : "text-black",
                  disabled && "cursor-not-allowed"
                )}
              >
                <>
                  {/* Mobile: show number of days */}
                  <span className="inline sm:hidden">{option.value}</span>

                  {/* Desktop: show full label */}
                  <span className="hidden sm:inline">{option.label}</span>
                </>
              </label>
            </React.Fragment>
          );
        })}
      </div>
      ) : (
        /* Custom: number line (days) */
        <div
          className={clsx(
            "flex items-center gap-3 rounded-full border-2 h-12 px-2 bg-white",
            disabled && "opacity-50 cursor-not-allowed"
          )}
          style={{ borderColor: focusRingColor }}
        >
          <button
            type="button"
            aria-label="Decrease days"
            disabled={disabled || value <= minDays}
            onClick={() => handleCustomChange(value - 1)}
            className="w-8 h-8 rounded-full text-lg font-bold text-white disabled:opacity-40"
            style={{ backgroundColor: focusRingColor }}
          >
            -
          </button>
          <input
            type="range"
            aria-label="Frequency in days"
            min={minDays}
            max={maxDays}
            step={1}
            value={value}
            disabled={disabled}
            onChange={(e) => handleCustomChange(Number(e.target.value))}
            className="flex-1"
            style={{ accentColor: focusRingColor }}
          />
          <button
            type="button"
            aria-label="Increase days"
            disabled={disabled || value >= maxDays}
            onClick={() => handleCustomChange(value + 1)}
            className="w-8 h-8 rounded-full text-lg font-bold text-white disabled:opacity-40"
            style={{ backgroundColor: focusRingColor }}
          >
            +
          </button>
          <span className="min-w-[4.5rem] text-center text-sm font-bold text-black">
            {value} {value === 1 ? "day" : "days"}
          </span>
        </div>
      )}

      {allowCustom && (
        <button
          type="button"
          onClick={toggleCustom}
          disabled={disabled}
          className="self-start text-xs font-medium text-white underline disabled:opacity-50"
        >
          {showCustom ? "Use presets" : "Custom days"}
        </button>
      )}
    </div>
  );
}
