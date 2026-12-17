import { useState, useRef, useEffect } from 'react';
import { Sliders, Volume2, Square, AlertCircle } from 'lucide-react';
import { VOICE_PRESETS, VoiceProcessor } from '../utils/audioProcessor.js';

export default function VoiceModifierPanel({
  enabled,
  preset,
  intensity,
  onChange,
  externalProcessor = null, // When inside a live call, pass active VoiceProcessor
  preferredMicId = '',
}) {
  const [previewing, setPreviewing] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const localProcessorRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (externalProcessor) {
      externalProcessor.applySettings({ enabled, preset, intensity });
    }
    if (localProcessorRef.current) {
      localProcessorRef.current.applySettings({ enabled, preset, intensity });
    }
  }, [enabled, preset, intensity, externalProcessor]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (localProcessorRef.current) {
        localProcessorRef.current.destroy();
        localProcessorRef.current = null;
      }
    };
  }, []);

  const stopPreview = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (externalProcessor) {
      externalProcessor.setPreview(false);
    }
    if (localProcessorRef.current) {
      localProcessorRef.current.destroy();
      localProcessorRef.current = null;
    }
    setPreviewing(false);
  };

  const togglePreview = async () => {
    setPreviewError('');
    if (previewing) {
      stopPreview();
      return;
    }

    try {
      if (externalProcessor) {
        externalProcessor.setPreview(true);
      } else {
        const proc = new VoiceProcessor();
        await proc.init(preferredMicId);
        proc.applySettings({ enabled, preset, intensity });
        proc.setPreview(true);
        localProcessorRef.current = proc;
      }
      setPreviewing(true);
      timerRef.current = setTimeout(() => {
        stopPreview();
      }, 4500);
    } catch {
      setPreviewError('Microphone access is needed to preview your voice.');
      setPreviewing(false);
    }
  };

  return (
    <div className="editorial-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Sliders className="h-4 w-4 text-[#C66A45]" />
          <div>
            <h3 className="font-sans text-sm font-semibold text-[#242424]">
              Subtle Voice Modification
            </h3>
            <p className="text-xs text-[#77736C]">
              Processed in real time before transmission.
            </p>
          </div>
        </div>

        <div className="flex rounded border editorial-border bg-[#F7F5F0] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => onChange({ enabled: false, preset, intensity })}
            className={`px-3 py-1 rounded transition-colors cursor-pointer ${
              !enabled ? 'bg-[#222321] text-white' : 'text-[#77736C] hover:text-[#242424]'
            }`}
          >
            Original
          </button>
          <button
            type="button"
            onClick={() => onChange({ enabled: true, preset, intensity })}
            className={`px-3 py-1 rounded transition-colors cursor-pointer ${
              enabled ? 'bg-[#C66A45] text-white' : 'text-[#77736C] hover:text-[#242424]'
            }`}
          >
            Modified
          </button>
        </div>
      </div>

      {enabled && (
        <div className="space-y-4 pt-2 border-t editorial-border">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {Object.entries(VOICE_PRESETS).map(([key, item]) => (
              <button
                key={key}
                type="button"
                onClick={() => onChange({ enabled, preset: key, intensity })}
                className={`text-left rounded border p-2.5 transition-colors cursor-pointer ${
                  preset === key
                    ? 'border-[#C66A45] bg-[#C66A45]/8'
                    : 'editorial-border hover:bg-[#F7F5F0]'
                }`}
              >
                <div className="text-xs font-medium text-[#242424]">{item.label}</div>
                <div className="mt-0.5 text-[11px] text-[#77736C] leading-snug">
                  {item.description}
                </div>
              </button>
            ))}
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#77736C]">Effect Intensity (subtle range)</span>
              <span className="font-medium text-[#242424]">{intensity}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              step="5"
              value={intensity}
              onChange={(e) =>
                onChange({ enabled, preset, intensity: Number(e.target.value) })
              }
              className="w-full accent-[#C66A45] cursor-pointer"
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t editorial-border">
        <button
          type="button"
          onClick={togglePreview}
          className="inline-flex items-center gap-2 rounded border editorial-border px-3 py-1.5 text-xs font-medium text-[#242424] hover:bg-[#ECE8DF] transition-colors cursor-pointer"
        >
          {previewing ? (
            <>
              <Square className="h-3.5 w-3.5 text-[#C66A45]" />
              Stop Preview
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5 text-[#77736C]" />
              4s Voice Preview
            </>
          )}
        </button>

        <p className="text-[11px] text-[#77736C] flex items-center gap-1.5">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#C66A45]" />
          Voice effects can make your voice sound different, but they cannot guarantee anonymity.
        </p>
      </div>

      {previewError && (
        <p className="text-xs text-[#C66A45]">{previewError}</p>
      )}
    </div>
  );
}
