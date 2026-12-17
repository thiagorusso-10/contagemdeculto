import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { NeoButton } from './ui/NeoButton';
import { Minus, Plus, X } from 'lucide-react';
import { VolunteerBreakdown } from '../types';

interface VolunteerModalProps {
  isOpen: boolean;
  onClose: () => void;
  breakdown: VolunteerBreakdown;
  onChange: (breakdown: VolunteerBreakdown) => void;
}

export const VolunteerModal: React.FC<VolunteerModalProps> = ({ isOpen, onClose, breakdown, onChange }) => {
  const { volunteerAreas, addVolunteerArea } = useStore();
  const [localBreakdown, setLocalBreakdown] = useState<VolunteerBreakdown>(breakdown);
  const [draftInputs, setDraftInputs] = useState<Record<string, string>>({});
  const [isClosing, setIsClosing] = useState(false);
  const [newAreaName, setNewAreaName] = useState('');
  const [showAddArea, setShowAddArea] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLocalBreakdown(breakdown);
      setDraftInputs({});
      setIsClosing(false);
    }
  }, [isOpen, breakdown]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const handleSave = () => {
    onChange(localBreakdown);
    handleClose();
  };

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(onClose, 200);
  };

  const updateValue = (areaId: string, delta: number) => {
    setDraftInputs(prev => {
      if (!(areaId in prev)) return prev;
      const next = { ...prev };
      delete next[areaId];
      return next;
    });
    setLocalBreakdown(prev => {
      const current = prev[areaId] || 0;
      const newVal = Math.max(0, current + delta);
      return { ...prev, [areaId]: newVal };
    });
  };

  const handleInputChange = (areaId: string, raw: string) => {
    const digits = raw.replace(/\D/g, '');
    setDraftInputs(prev => ({ ...prev, [areaId]: digits }));
    setLocalBreakdown(prev => ({
      ...prev,
      [areaId]: digits === '' ? 0 : parseInt(digits, 10),
    }));
  };

  const handleInputBlur = (areaId: string) => {
    setDraftInputs(prev => {
      if (!(areaId in prev)) return prev;
      const next = { ...prev };
      delete next[areaId];
      return next;
    });
  };

  const totalSelected = Object.values(localBreakdown).reduce((sum: number, val: number) => sum + (val || 0), 0);

  const handleQuickAddArea = () => {
    if (newAreaName.trim()) {
      addVolunteerArea(newAreaName.trim());
      setNewAreaName('');
      setShowAddArea(false);
    }
  };

  if (!isOpen && !isClosing) return null;

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-opacity duration-200 ${isClosing || !isOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={handleClose}></div>

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Voluntários"
        className={`bg-white dark:bg-slate-800 w-full max-w-sm rounded-[2rem] shadow-2xl overflow-hidden transform transition-all duration-300 ${isClosing ? 'scale-95 opacity-0 translate-y-4' : 'scale-100 opacity-100 translate-y-0'}`}
      >
        {/* Header */}
        <div className="bg-cta p-6 text-white flex justify-between items-center">
          <div>
            <h2 className="text-xl font-black uppercase tracking-tight">Voluntários</h2>
            <p className="text-cta-foreground/80 text-sm font-medium">Equipes servindo hoje</p>
          </div>
          <button
            type="button"
            aria-label="Fechar"
            onClick={handleClose}
            className="bg-white/20 p-2 rounded-full hover:bg-white/30 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[60vh] overflow-y-auto custom-scrollbar space-y-4">
          {/* Add Area Button */}
          <div className="flex justify-end mb-2">
            <button
              type="button"
              onClick={() => setShowAddArea(!showAddArea)}
              className="text-xs font-bold text-primary uppercase hover:underline"
            >
              + Nova Área
            </button>
          </div>

          {showAddArea && (
            <div className="flex gap-2 mb-4 animate-in fade-in slide-in-from-top-2">
              <input
                type="text"
                placeholder="Nome da área"
                value={newAreaName}
                onChange={e => setNewAreaName(e.target.value)}
                className="flex-1 text-sm border border-gray-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="button"
                onClick={handleQuickAddArea}
                className="bg-primary text-white px-3 rounded-lg font-bold text-sm"
              >
                OK
              </button>
            </div>
          )}

          {volunteerAreas.map(area => {
            const count = localBreakdown[area.id] || 0;
            return (
              <div key={area.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-900/50 rounded-xl border border-gray-100 dark:border-slate-700">
                <span className="font-bold text-gray-700 dark:text-gray-200 text-sm">{area.name}</span>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-label={`Diminuir ${area.name}`}
                    onClick={() => updateValue(area.id, -1)}
                    className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 shadow-sm border border-gray-200 dark:border-slate-600 flex items-center justify-center text-gray-400 hover:text-red-500 active:scale-90 transition-transform transition-colors"
                  >
                    <Minus size={16} />
                  </button>

                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={4}
                    aria-label={`Voluntários em ${area.name}`}
                    value={draftInputs[area.id] !== undefined ? draftInputs[area.id] : String(count)}
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) => handleInputChange(area.id, e.target.value)}
                    onBlur={() => handleInputBlur(area.id)}
                    className="w-14 py-1 text-center font-bold text-lg tabular-nums rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-text-main dark:text-white focus:outline-none focus:ring-2 focus:ring-cta focus:border-transparent transition-colors"
                  />

                  <button
                    type="button"
                    aria-label={`Aumentar ${area.name}`}
                    onClick={() => updateValue(area.id, 1)}
                    className="w-8 h-8 rounded-full bg-cta text-white shadow-lg shadow-cta/30 flex items-center justify-center hover:bg-cta-hover active:scale-90 transition-transform transition-colors"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/50 space-y-3">
          <div className="flex items-center justify-between px-1 text-sm">
            <span className="font-medium text-text-muted dark:text-slate-400">Total selecionado</span>
            <span className="font-black text-lg tabular-nums text-cta">{totalSelected}</span>
          </div>
          <NeoButton
            onClick={handleSave}
            className="w-full shadow-lg"
            size="md"
          >
            CONFIRMAR
          </NeoButton>
        </div>
      </div>
    </div>
  );
};