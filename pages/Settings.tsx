import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { NeoButton } from '../components/ui/NeoButton';
import { Card } from '../components/ui/Card';
import { ArrowLeft, Trash2, Plus, Download, User, Database, Users, MapPin } from 'lucide-react';

export const Settings: React.FC = () => {
  const navigate = useNavigate();
  const { signOut, user } = useAuth();
  const {
    preachers,
    addPreacher,
    deletePreacher,
    volunteerAreas,
    addVolunteerArea,
    deleteVolunteerArea,
    reports,
    campuses
  } = useStore();

  const [newPreacher, setNewPreacher] = useState('');
  const [newArea, setNewArea] = useState('');

  const handleAddPreacher = () => {
    if (newPreacher.trim()) {
      addPreacher(newPreacher.trim());
      setNewPreacher('');
    }
  };

  const handleAddArea = () => {
    if (newArea.trim()) {
      addVolunteerArea(newArea.trim());
      setNewArea('');
    }
  };

  // --- Export Logic ---
  const handleExportCSV = () => {
    const header = ['Data', 'Horário', 'Campus', 'Preletor', 'Adultos', 'INA KIDS', 'Visitantes', 'Voluntários', 'Total', 'Observações'];
    const rows = reports.map(r => {
      const campusName = campuses.find(c => c.id === r.campusId)?.name || 'Desconhecido';
      const preacherName = preachers.find(p => p.id === r.preacherId)?.name || 'Desconhecido';
      const inaKidsTotal = (r.attendance.kids || 0) + (r.attendance.teens || 0);
      const total = r.attendance.adults + inaKidsTotal + r.attendance.visitors + r.attendance.volunteers;

      return [
        r.date,
        r.time,
        campusName,
        preacherName,
        r.attendance.adults,
        inaKidsTotal,
        r.attendance.visitors,
        r.attendance.volunteers,
        total,
        `"${r.notes.replace(/"/g, '""')}"`
      ];
    });

    const csvContent = [
      header.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `relatorio_cultos_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const inputClasses = "flex-1 p-2.5 rounded-l-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all text-sm font-medium";

  return (
    <div className="min-h-screen p-6 pb-24 space-y-8 bg-primary-bg dark:bg-slate-900 transition-colors duration-300">
      <header className="max-w-xl mx-auto">
        <NeoButton variant="ghost" size="sm" onClick={() => navigate('/')} className="mb-4 pl-0 hover:bg-transparent">
          <ArrowLeft size={16} /> VOLTAR
        </NeoButton>
        <h1 className="text-3xl font-black uppercase text-text-main dark:text-white tracking-tight">Configurações</h1>
      </header>

      {/* Account Section */}
      <section className="max-w-xl mx-auto">
        <Card accentColor="bg-primary">
          <h2 className="text-sm font-bold text-primary uppercase tracking-wider mb-4 flex items-center gap-2">
            <User size={16} /> Conta
          </h2>
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-gray-50 dark:bg-slate-900 rounded-xl p-4 transition-colors">
            <div className="text-center sm:text-left">
              <p className="font-bold text-text-main dark:text-white">Usuário Logado</p>
              <p className="text-sm text-text-muted dark:text-slate-400">{user?.email}</p>
            </div>
            <button
              onClick={async () => {
                try {
                  await signOut();
                  navigate('/login');
                } catch (e) {
                  localStorage.clear();
                  window.location.href = '/#/login';
                  window.location.reload();
                }
              }}
              className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 font-bold px-6 py-2 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors w-full sm:w-auto"
            >
              SAIR
            </button>
          </div>
        </Card>
      </section>

      {/* Data Management Section */}
      <section className="max-w-xl mx-auto">
        <Card accentColor="bg-pop-yellow">
          <h2 className="text-sm font-bold text-pop-yellow uppercase tracking-wider mb-4 flex items-center gap-2">
            <Database size={16} /> Dados
          </h2>
          <p className="text-sm text-text-muted dark:text-slate-400 mb-4">Exporte seus dados em CSV para backup ou análise externa.</p>

          <div className="grid grid-cols-1 gap-3">
            <NeoButton onClick={handleExportCSV} icon={<Download size={18} />} className="w-full justify-start pl-6" variant="secondary">
              EXPORTAR CSV
            </NeoButton>
          </div>
        </Card>
      </section>

      {/* Preachers Section */}
      <section className="max-w-xl mx-auto">
        <Card accentColor="bg-pop-purple">
          <h2 className="text-sm font-bold text-pop-purple uppercase tracking-wider mb-4 flex items-center gap-2">
            <Users size={16} /> Preletores
          </h2>

          <div className="flex mb-4">
            <input
              type="text"
              value={newPreacher}
              onChange={(e) => setNewPreacher(e.target.value)}
              placeholder="Novo Preletor"
              className={inputClasses}
            />
            <button onClick={handleAddPreacher} className="bg-pop-purple text-white px-4 rounded-r-xl font-bold hover:brightness-110 transition-colors flex items-center justify-center">
              <Plus />
            </button>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
            {preachers.map(p => (
              <div key={p.id} className="flex justify-between items-center bg-gray-50 dark:bg-slate-900 p-3 rounded-lg border border-gray-100 dark:border-slate-800 group hover:border-pop-purple/30 transition-all">
                <span className="font-medium text-text-main dark:text-gray-200">{p.name}</span>
                <button onClick={() => deletePreacher(p.id)} className="text-gray-400 hover:text-red-500 p-1 transition-colors">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* Areas Section */}
      <section className="max-w-xl mx-auto">
        <Card accentColor="bg-pop-pink">
          <h2 className="text-sm font-bold text-pop-pink uppercase tracking-wider mb-4 flex items-center gap-2">
            <MapPin size={16} /> Áreas de Voluntários
          </h2>
          <div className="flex mb-4">
            <input
              type="text"
              value={newArea}
              onChange={(e) => setNewArea(e.target.value)}
              placeholder="Nova Área"
              className={inputClasses}
            />
            <button onClick={handleAddArea} className="bg-pop-pink text-white px-4 rounded-r-xl font-bold hover:brightness-110 transition-colors flex items-center justify-center">
              <Plus />
            </button>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
            {volunteerAreas.map(a => (
              <div key={a.id} className="flex justify-between items-center bg-gray-50 dark:bg-slate-900 p-3 rounded-lg border border-gray-100 dark:border-slate-800 group hover:border-pop-pink/30 transition-all">
                <span className="font-medium text-text-main dark:text-gray-200">{a.name}</span>
                <button onClick={() => deleteVolunteerArea(a.id)} className="text-gray-400 hover:text-red-500 p-1 transition-colors">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <div className="text-center text-xs font-bold text-text-muted/50 dark:text-slate-700 mt-10">
        INA GESTÃO v2.0 Hybrid Dark
      </div>
    </div>
  );
};