import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { filterRegionOptions } from '../data/indonesiaRegions';

interface SearchableRegionSelectProps {
  id?: string;
  ariaLabel: string;
  placeholder: string;
  value: string;
  options: readonly string[];
  disabled?: boolean;
  required?: boolean;
  emptyMessage?: string;
  onChange: (nextValue: string) => void;
}

export function SearchableRegionSelect({
  id,
  ariaLabel,
  placeholder,
  value,
  options,
  disabled = false,
  required = false,
  emptyMessage = 'Wilayah tidak ditemukan di daftar.',
  onChange,
}: SearchableRegionSelectProps) {
  const generatedId = useId();
  const inputId = id ?? `${generatedId}-input`;
  const listboxId = `${generatedId}-listbox`;
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightIndex, setHighlightIndex] = useState(0);

  const filteredOptions = useMemo(
    () => filterRegionOptions(options, query),
    [options, query]
  );

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen]);

  useEffect(() => {
    if (disabled) {
      setIsOpen(false);
      setQuery('');
    }
  }, [disabled]);

  const safeHighlightIndex =
    filteredOptions.length > 0
      ? Math.min(highlightIndex, filteredOptions.length - 1)
      : -1;

  const selectOption = (option: string) => {
    onChange(option);
    setQuery('');
    setIsOpen(false);
    setHighlightIndex(0);
  };

  const openDropdown = () => {
    if (disabled) return;
    setIsOpen(true);
    setQuery('');
    const currentIdx = value ? options.indexOf(value) : 0;
    setHighlightIndex(currentIdx >= 0 ? currentIdx : 0);
    containerRef.current?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <div ref={containerRef} className="relative flex flex-col gap-1">
      <div
        className={`flex items-stretch border transition-colors duration-150 ${
          disabled
            ? 'border-[#242424] bg-[#0B0B0B] opacity-60'
            : isOpen
              ? 'border-[#F5F5F5] bg-[#090909]'
              : 'border-[#3A3A3A] bg-[#090909] focus-within:border-[#F5F5F5]'
        }`}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          autoComplete="off"
          required={required}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-expanded={isOpen}
          aria-controls={isOpen ? listboxId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={
            isOpen && safeHighlightIndex >= 0
              ? `${listboxId}-opt-${safeHighlightIndex}`
              : undefined
          }
          value={isOpen ? query : value}
          placeholder={isOpen && value ? value : placeholder}
          onFocus={openDropdown}
          onClick={() => {
            if (!isOpen) openDropdown();
          }}
          onChange={(e) => {
            if (disabled) return;
            setIsOpen(true);
            setQuery(e.target.value);
            setHighlightIndex(0);
          }}
          onKeyDown={(e) => {
            if (disabled) return;
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              if (!isOpen) {
                openDropdown();
                return;
              }
              if (filteredOptions.length > 0) {
                setHighlightIndex((prev) => (prev + 1) % filteredOptions.length);
              }
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              if (!isOpen) {
                openDropdown();
                return;
              }
              if (filteredOptions.length > 0) {
                setHighlightIndex(
                  (prev) =>
                    (prev - 1 + filteredOptions.length) % filteredOptions.length
                );
              }
            } else if (e.key === 'Enter' && isOpen) {
              if (
                safeHighlightIndex >= 0 &&
                filteredOptions[safeHighlightIndex]
              ) {
                e.preventDefault();
                selectOption(filteredOptions[safeHighlightIndex]);
              }
            } else if (e.key === 'Escape' && isOpen) {
              e.preventDefault();
              e.stopPropagation();
              setIsOpen(false);
              setQuery('');
            } else if (e.key === 'Tab' && isOpen) {
              setIsOpen(false);
              setQuery('');
            }
          }}
          className="flex-1 min-w-0 min-h-[44px] bg-transparent px-3 py-2 text-[16px] sm:text-[13px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:outline-none disabled:cursor-not-allowed"
        />

        {value && !disabled && (
          <button
            type="button"
            tabIndex={-1}
            aria-label={`Bersihkan isian ${id || ariaLabel.split(' ')[0].toLowerCase()}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onChange('');
              setQuery('');
              setIsOpen(true);
              setHighlightIndex(0);
              inputRef.current?.focus();
            }}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#A3A3A3] hover:text-[#F5F5F5] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label={`Buka daftar ${ariaLabel.split(' ')[0].toLowerCase()}`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (isOpen) {
              setIsOpen(false);
              setQuery('');
            } else {
              openDropdown();
              inputRef.current?.focus();
            }
          }}
          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border-l border-[#242424] text-[#A3A3A3] hover:text-[#F5F5F5] transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-150 ${
              isOpen ? 'rotate-180 text-[#F5F5F5]' : ''
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      {isOpen && !disabled && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={`Opsi pilihan ${ariaLabel.split(' ')[0].toLowerCase()}`}
          className="max-h-[196px] overflow-y-auto border border-[#3A3A3A] bg-[#090909] divide-y divide-[#1A1A1A]"
        >
          {filteredOptions.length === 0 ? (
            <p className="px-3 py-3 font-mono text-[11px] text-[#A3A3A3]">
              {emptyMessage}
            </p>
          ) : (
            filteredOptions.map((option, idx) => {
              const isSelected = option === value;
              const isHighlighted = idx === safeHighlightIndex;
              return (
                <button
                  key={option}
                  id={`${listboxId}-opt-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setHighlightIndex(idx)}
                  onClick={() => selectOption(option)}
                  className={`w-full min-h-[44px] px-3 py-2 text-left text-[14px] sm:text-[13px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#101826] text-[#F5F5F5]'
                      : isHighlighted
                        ? 'bg-[#171717] text-[#F5F5F5]'
                        : 'text-[#D4D4D4] hover:bg-[#171717] hover:text-[#F5F5F5]'
                  }`}
                >
                  <span className="truncate">{option}</span>
                  {isSelected && (
                    <span className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#5C85C7] shrink-0">
                      TERPILIH
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
