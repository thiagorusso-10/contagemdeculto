import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppState, Campus, Preacher, Report, VolunteerArea, VolunteerAreaSubmission } from '../types';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface StoreContextType extends AppState {
  addReport: (report: Report) => Promise<void>;
  updateReport: (report: Report) => Promise<void>;
  deleteReport: (id: string) => Promise<void>;
  addPreacher: (name: string) => Promise<void>;
  deletePreacher: (id: string) => Promise<void>;
  addVolunteerArea: (name: string) => void;
  deleteVolunteerArea: (id: string) => void;
  refreshData: () => Promise<void>;
  loading: boolean;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const INITIAL_AREAS: VolunteerArea[] = [
  { id: '1', name: 'Recepção' },
  { id: '2', name: 'Kids' },
  { id: '3', name: 'Louvor' },
  { id: '4', name: 'Mídia' },
  { id: '5', name: 'Estacionamento' },
];

// Initial data for seeding if DB is empty
const SEED_CAMPUSES: Campus[] = [
  { id: '1', name: 'INA Centro', color: 'bg-neo-yellow' },
  { id: '2', name: 'INA Campus Zona Sul', color: 'bg-neo-purple' },
  { id: '3', name: 'INA Campus Cambé', color: 'bg-neo-cyan' },
  { id: '4', name: 'INA Campus Ibiporã', color: 'bg-neo-pink' },
];

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, role } = useAuth();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [state, setState] = useState<AppState>({
    campuses: [],
    preachers: [],
    volunteerAreas: INITIAL_AREAS,
    reports: [],
    volunteerSubmissions: [],
  });

  const fetchData = async () => {
    try {
      setLoading(true);

      // Buscar todas as tabelas principais em paralelo para reduzir latência
      const [
        { data: campusesData },
        { data: preachersData },
        { data: reportsData },
        { data: areasData },
        { data: submissionsData },
      ] = await Promise.all([
        supabase.from('campuses').select('*').order('name'),
        supabase.from('preachers').select('*').order('name'),
        supabase.from('reports').select('*').order('date', { ascending: false }),
        supabase.from('volunteer_areas').select('*').order('name'),
        supabase.from('volunteer_area_submissions').select('*').order('date', { ascending: false }),
      ]);

      let finalCampuses = campusesData || [];

      // Seed campuses if empty (automagically)
      if (finalCampuses.length === 0) {
        const seedData = SEED_CAMPUSES.map(({ name, color }) => ({ name, color }));
        const { data: newCampuses } = await supabase.from('campuses').insert(seedData).select();
        if (newCampuses) finalCampuses = newCampuses;
      }

      finalCampuses.sort((a, b) => {
        if (a.name === 'INA Centro') return -1;
        if (b.name === 'INA Centro') return 1;
        return a.name.localeCompare(b.name);
      });

      // Transform DB Reports to Frontend Reports
      const formattedReports: Report[] = (reportsData || []).map((r: any) => ({
        id: r.id,
        campusId: r.campus_id,
        date: r.date,
        time: r.time,
        preacherId: r.preacher_id,
        notes: r.notes || '',
        createdAt: new Date(r.created_at).getTime(),
        attendance: {
          adults: r.attendance_adults,
          kids: r.attendance_kids,
          visitors: r.attendance_visitors,
          teens: r.attendance_teens,
          volunteers: r.attendance_volunteers,
        },
        volunteerBreakdown: r.volunteer_data || {},
      }));

      const formattedSubmissions: VolunteerAreaSubmission[] = (submissionsData || []).map((s: any) => ({
        id: s.id,
        campusId: s.campus_id,
        date: s.date,
        serviceTime: String(s.service_time || '').slice(0, 5),
        areaId: s.area_id,
        count: s.count,
        updatedAt: s.updated_at,
      }));

      setState(prev => ({
        ...prev,
        campuses: finalCampuses as Campus[],
        preachers: (preachersData || []) as Preacher[],
        reports: formattedReports,
        volunteerAreas: (areasData || []) as VolunteerArea[],
        volunteerSubmissions: formattedSubmissions,
      }));

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && role && role !== 'volunteer_coordinator') {
      fetchData();
    } else {
      setState({
        campuses: [],
        preachers: [],
        volunteerAreas: INITIAL_AREAS,
        reports: [],
        volunteerSubmissions: [],
      });
      setLoading(false);
    }
  }, [user, role]);

  const addReport = async (report: Report) => {
    if (!user) throw new Error('Usuário não autenticado.');

    const dbPayload = {
      campus_id: report.campusId,
      date: report.date,
      time: report.time,
      preacher_id: report.preacherId,
      attendance_adults: report.attendance.adults,
      attendance_kids: report.attendance.kids,
      attendance_visitors: report.attendance.visitors,
      attendance_teens: report.attendance.teens,
      attendance_volunteers: report.attendance.volunteers,
      volunteer_data: report.volunteerBreakdown,
      notes: report.notes,
      user_id: user.id
    };

    const { data, error } = await supabase.from('reports').insert(dbPayload).select();

    if (error) {
      console.error("Error adding report:", error);
      throw new Error(
        error.code === '42501'
          ? 'Sem permissão para salvar. Verifique seu perfil de acesso com o administrador.'
          : `Erro ao salvar relatório: ${error.message}`
      );
    }

    if (data && data.length > 0) {
      const saved = data[0];
      const savedReport: Report = {
        ...report,
        id: saved.id,
        createdAt: new Date(saved.created_at).getTime(),
      };
      setState(prev => ({
        ...prev,
        reports: [savedReport, ...prev.reports]
      }));
    }
  };

  const updateReport = async (updatedReport: Report) => {
    const dbPayload = {
      campus_id: updatedReport.campusId,
      date: updatedReport.date,
      time: updatedReport.time,
      preacher_id: updatedReport.preacherId,
      attendance_adults: updatedReport.attendance.adults,
      attendance_kids: updatedReport.attendance.kids,
      attendance_visitors: updatedReport.attendance.visitors,
      attendance_teens: updatedReport.attendance.teens,
      attendance_volunteers: updatedReport.attendance.volunteers,
      volunteer_data: updatedReport.volunteerBreakdown,
      notes: updatedReport.notes,
    };

    const { error } = await supabase.from('reports').update(dbPayload).eq('id', updatedReport.id);
    if (error) {
      console.error("Error updating report:", error);
      throw new Error(
        error.code === '42501'
          ? 'Sem permissão para editar. Verifique seu perfil de acesso com o administrador.'
          : `Erro ao atualizar relatório: ${error.message}`
      );
    }

    // Atualiza estado local somente após sucesso no banco
    setState(prev => ({
      ...prev,
      reports: prev.reports.map(r => r.id === updatedReport.id ? updatedReport : r)
    }));
  };

  const deleteReport = async (id: string) => {
    const { error } = await supabase.from('reports').delete().eq('id', id);

    if (error) {
      console.error("Error deleting report:", error);
      const message =
        error.code === '42501'
          ? 'Sem permissão para excluir relatório. Apenas administradores podem excluir.'
          : 'Erro ao excluir relatório no banco de dados. Verifique suas permissões.';
      showToast(message, 'error');
      throw new Error(message);
    }

    setState(prev => ({
      ...prev,
      reports: prev.reports.filter(r => r.id !== id)
    }));
  };

  const addPreacher = async (name: string) => {
    // Optimistic
    const tempId = Date.now().toString();
    setState(prev => ({ ...prev, preachers: [...prev.preachers, { id: tempId, name }] }));

    const { data, error } = await supabase.from('preachers').insert({ name }).select();
    if (error) {
      console.error("Error adding preacher", error);
      fetchData();
    } else if (data) {
      // Update temp ID
      setState(prev => ({
        ...prev,
        preachers: prev.preachers.map(p => p.id === tempId ? { ...p, id: data[0].id } : p)
      }));
    }
  };

  const deletePreacher = async (id: string) => {
    // Optimistic
    setState(prev => ({ ...prev, preachers: prev.preachers.filter(p => p.id !== id) }));

    const { error } = await supabase.from('preachers').delete().eq('id', id);
    if (error) {
      console.error("Error deleting preacher", error);
      fetchData();
    }
  };

  const addVolunteerArea = async (name: string) => {
    // Optimistic
    const tempId = Date.now().toString();
    const newArea = { id: tempId, name };
    setState(prev => ({ ...prev, volunteerAreas: [...prev.volunteerAreas, newArea] }));

    const { data, error } = await supabase.from('volunteer_areas').insert({ name }).select();

    if (error) {
      console.error("Error adding area:", error);
      showToast("Erro ao adicionar área. Verifique permissões.", 'error');
      fetchData(); // Rollback
    } else if (data) {
      setState(prev => ({
        ...prev,
        volunteerAreas: prev.volunteerAreas.map(a => a.id === tempId ? { ...a, id: data[0].id } : a)
      }));
    }
  };

  const deleteVolunteerArea = async (id: string) => {
    // Optimistic
    const previousAreas = state.volunteerAreas;
    setState(prev => ({ ...prev, volunteerAreas: prev.volunteerAreas.filter(a => a.id !== id) }));

    const { error } = await supabase.from('volunteer_areas').delete().eq('id', id);
    if (error) {
      console.error("Error deleting area:", error);
      showToast("Erro ao excluir área. Verifique permissões.", 'error');
      setState(prev => ({ ...prev, volunteerAreas: previousAreas }));
    }
  };

  return (
    <StoreContext.Provider value={{
      ...state,
      addReport,
      updateReport,
      deleteReport,
      addPreacher,
      deletePreacher,
      addVolunteerArea,
      deleteVolunteerArea,
      refreshData: fetchData,
      loading
    }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used within StoreProvider');
  return context;
};