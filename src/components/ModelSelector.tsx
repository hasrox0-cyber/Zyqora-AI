import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Lock } from 'lucide-react';
import { SYSTEM_MODELS, type AIModelDefinition } from '../lib/zyqoraLogic';

interface ModelSelectorProps {
  value: string;
  onChange: (modelId: string) => void;
  includeUnavailableInfo?: boolean;
}

export function ModelSelector({
  value,
  onChange,
  includeUnavailableInfo = true,
}: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  const activeModel =
    SYSTEM_MODELS.find((m) => m.id === value && m.available) ||
    SYSTEM_MODELS.find((m) => m.available)!;

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const displayedModels: AIModelDefinition[] = includeUnavailableInfo
    ? SYSTEM_MODELS
    : SYSTEM_MODELS.filter((m) => m.available);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Select AI Model"
        className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg border border-white/15 bg-[#080817]/90 hover:border-[#A855F7]/60 text-sm text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <span className="font-medium">{activeModel.name}</span>
        <span className="text-xs text-[#A1A1AA]">· {activeModel.category}</span>
        <ChevronDown className={`w-4 h-4 text-[#A1A1AA] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 mt-2 w-80 sm:w-96 rounded-xl border border-white/15 bg-[#080817]/95 backdrop-blur-xl shadow-2xl p-2 z-50">
          <div className="px-3 py-1.5 text-xs font-medium text-[#A1A1AA]">
            Configured Intelligence Engines
          </div>
          <div className="space-y-1 max-h-80 overflow-y-auto">
            {displayedModels.map((model) => {
              const selected = model.id === activeModel.id;
              return (
                <button
                  key={model.id}
                  type="button"
                  disabled={!model.available}
                  onClick={() => {
                    if (model.available) {
                      onChange(model.id);
                      setOpen(false);
                    }
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-start justify-between gap-3 ${
                    model.available
                      ? selected
                        ? 'bg-[#4C1D95]/35 border border-[#A855F7]/50 cursor-pointer'
                        : 'hover:bg-white/5 border border-transparent cursor-pointer'
                      : 'opacity-50 cursor-not-allowed border border-transparent'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium text-white">
                      <span className="truncate">{model.name}</span>
                      <span className="text-[11px] text-[#00D9FF] font-normal shrink-0">
                        {model.category}
                      </span>
                    </div>
                    <p className="text-xs text-[#A1A1AA] leading-relaxed">
                      {model.available ? model.description : model.unavailableReason}
                    </p>
                    <p className="text-[11px] text-zinc-500 tabular-nums">
                      {model.available
                        ? `Free limit: ${model.dailyLimitFree}/day · Pro: ${model.dailyLimitPro}/day`
                        : 'Unavailable in current key tier'}
                    </p>
                  </div>
                  <div className="pt-0.5 shrink-0">
                    {selected ? (
                      <Check className="w-4 h-4 text-[#00D9FF]" />
                    ) : !model.available ? (
                      <Lock className="w-3.5 h-3.5 text-zinc-500" />
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
