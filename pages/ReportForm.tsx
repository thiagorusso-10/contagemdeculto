import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Report, VolunteerBreakdown } from '../types';
import { NeoButton } from '../components/ui/NeoButton';
import { Card } from '../components/ui/Card';
import { CounterInput } from '../components/ui/CounterInput';
import { VolunteerModal } from '../components/VolunteerModal';
import { formatServiceTime } from '../lib/utils';
import { ArrowLeft, Save, Plus, Trash, AlertTriangle, ChevronDown } from 'lucide-react';

export const ReportForm: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { campuses, preachers, volunteerAreas, volunteerSubmissions, addReport, updateReport, deleteReport, reports, addPreacher, refreshData } = useStore();
    const { role, assignedCampusId } = useAuth();
    const { showToast } = useToast();

    const isEditing = !!id;
    const initialCampusId = searchParams.get('campusId') || campuses[0]?.id;
    const queryDate = searchParams.get('date');

    // State
    const [campusId, setCampusId] = useState(initialCampusId || '');
    const [date, setDate] = useState(() => {
        if (queryDate && /^\d{4}-\d{2}-\d{2}$/.test(queryDate)) {
            return queryDate;
        }
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    });
    const [time, setTime] = useState('18:30');
    const [preacherId, setPreacherId] = useState('');
    const [notes, setNotes] = useState('');

    // Attendance
    const [adults, setAdults] = useState(0);
    const [inaKids, setInaKids] = useState(0);
    const [visitors, setVisitors] = useState(0);
    const [legacySplit, setLegacySplit] = useState<{ kids: number; teens: number } | null>(null);

    // Volunteers
    const [volunteerBreakdown, setVolunteerBreakdown] = useState<VolunteerBreakdown>({});
    const [showVolunteerModal, setShowVolunteerModal] = useState(false);
    const manualVolunteersKeyRef = useRef<string | null>(null);

    // Dynamic Preacher Add
    const [showAddPreacher, setShowAddPreacher] = useState(false);
    const [newPreacherName, setNewPreacherName] = useState('');

    // Save & Delete state
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const isDeletingRef = useRef(false);

    useEffect(() => {
        if (isDeletingRef.current) return;

        if (role === 'global_viewer' || !role) {
            showToast('Você não tem permissão para criar ou editar relatórios.', 'error');
            navigate('/');
            return;
        }

        if (isEditing && id) {
            const report = reports.find(r => r.id === id);
            if (!report) {
                showToast('Relatório não encontrado ou sem permissão de acesso.', 'error');
                navigate('/');
                return;
            }
            if (report) {
                if (role === 'campus_leader' && report.campusId !== assignedCampusId) {
                    showToast('Você só pode editar relatórios do seu próprio campus.', 'error');
                    navigate('/');
                    return;
                }
                setCampusId(report.campusId);
                setDate(report.date);
                setTime(report.time);
                setPreacherId(report.preacherId);
                setNotes(report.notes);
                setAdults(report.attendance.adults);
                const legacyKids = report.attendance.kids || 0;
                const legacyTeens = report.attendance.teens || 0;
                setInaKids(legacyKids + legacyTeens);
                setLegacySplit(legacyTeens > 0 ? { kids: legacyKids, teens: legacyTeens } : null);
                setVisitors(report.attendance.visitors);
                setVolunteerBreakdown(report.volunteerBreakdown || {});
            }
        }
    }, [isEditing, id, reports, role, assignedCampusId, navigate]);

    useEffect(() => {
        if (!campusId && campuses.length > 0) {
            setCampusId(campuses[0].id);
        }
        if (role === 'campus_leader' && assignedCampusId) {
            setCampusId(assignedCampusId);
        }
    }, [campuses, campusId, role, assignedCampusId]);

    useEffect(() => {
        if (!isEditing && refreshData) {
            refreshData();
        }
    }, [isEditing]);

    const currentSlotKey = `${campusId}|${date}|${formatServiceTime(time)}`;

    const matchingTeamSubmissions = useMemo(() => {
        if (isEditing || !campusId || !date || !time) return [];
        const currentShift = formatServiceTime(time);
        return (volunteerSubmissions || []).filter(
            sub =>
                sub.campusId === campusId &&
                sub.date === date &&
                formatServiceTime(sub.serviceTime) === currentShift
        );
    }, [isEditing, campusId, date, time, volunteerSubmissions]);

    const prefillSignature = matchingTeamSubmissions
        .map(sub => `${sub.areaId}:${sub.count}`)
        .sort()
        .join(',');

    useEffect(() => {
        if (isEditing) return;
        if (manualVolunteersKeyRef.current === currentSlotKey) return;

        if (matchingTeamSubmissions.length > 0) {
            const prefilled: VolunteerBreakdown = {};
            matchingTeamSubmissions.forEach(sub => {
                prefilled[sub.areaId] = sub.count;
            });
            setVolunteerBreakdown(prefilled);
        } else {
            setVolunteerBreakdown(prev => (Object.keys(prev).length === 0 ? prev : {}));
        }
    }, [isEditing, currentSlotKey, prefillSignature]);

    const totalVolunteers = useMemo(() => {
        return Object.values(volunteerBreakdown).reduce((a: number, b: number) => a + b, 0);
    }, [volunteerBreakdown]);

    const grandTotal = useMemo(() => {
        return adults + inaKids + visitors + totalVolunteers;
    }, [adults, inaKids, visitors, totalVolunteers]);

    const duplicateReport = useMemo(() => {
        if (isEditing || !campusId || !date || !time) return null;
        const currentShift = formatServiceTime(time);
        return (
            reports.find(
                r =>
                    r.campusId === campusId &&
                    r.date === date &&
                    formatServiceTime(r.time) === currentShift
            ) || null
        );
    }, [isEditing, campusId, date, time, reports]);

    const handleSave = async () => {
        if (!campusId || !preacherId) {
            setSaveError('Por favor, selecione o campus e o preletor.');
            return;
        }

        setIsSaving(true);
        setSaveError(null);

        const keepLegacySplit =
            isEditing &&
            legacySplit !== null &&
            inaKids === legacySplit.kids + legacySplit.teens;

        const kidsToSave = keepLegacySplit ? legacySplit.kids : inaKids;
        const teensToSave = keepLegacySplit ? legacySplit.teens : 0;

        const reportData: Report = {
            id: id || Date.now().toString(),
            campusId,
            date,
            time,
            preacherId,
            attendance: { adults, kids: kidsToSave, visitors, teens: teensToSave, volunteers: totalVolunteers },
            volunteerBreakdown,
            notes,
            createdAt: isEditing ? 0 : Date.now()
        };

        try {
            if (isEditing) await updateReport(reportData);
            else await addReport(reportData);
            showToast(isEditing ? 'Relatório atualizado com sucesso!' : 'Relatório salvo com sucesso!', 'success');
            navigate(-1);
        } catch (error: any) {
            console.error("Error saving:", error);
            const message = error?.message || 'Erro desconhecido ao salvar relatório.';
            setSaveError(message);
        } finally {
            setIsSaving(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!id || isDeleting) return;
        isDeletingRef.current = true;
        setIsDeleting(true);
        try {
            await deleteReport(id);
            showToast('Relatório excluído.', 'info');
            navigate(-1);
        } catch {
            isDeletingRef.current = false;
            setIsDeleting(false);
            setConfirmingDelete(false);
        }
    };

    const handleQuickAddPreacher = async () => {
        if (newPreacherName.trim()) {
            await addPreacher(newPreacherName);
            setNewPreacherName('');
            setShowAddPreacher(false);
        }
    };

    const inputClasses = "w-full max-w-full h-12 px-3 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-text-main dark:text-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors box-border";
    const selectClasses = `${inputClasses} appearance-none pr-10 py-3 leading-5`;
    const textareaClasses = "w-full max-w-full px-3 py-3 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-text-main dark:text-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors box-border min-h-[100px] resize-none";
    const labelClasses = "block text-xs font-bold text-text-muted dark:text-slate-400 uppercase tracking-wider mb-1.5";

    return (
        <div className="min-h-screen p-6 pb-24">
            <div className="max-w-xl mx-auto space-y-6">

                {/* Header */}
                <div className="flex items-center justify-between">
                    <NeoButton variant="ghost" size="sm" onClick={() => navigate(-1)} className="px-0 hover:bg-transparent">
                        <ArrowLeft size={16} /> VOLTAR
                    </NeoButton>
                    {isEditing && role === 'admin' && !confirmingDelete && (
                        <button
                            type="button"
                            onClick={() => setConfirmingDelete(true)}
                            className="text-red-500 font-bold hover:text-red-600 transition-colors text-sm flex items-center gap-1"
                        >
                            <Trash size={14} /> EXCLUIR
                        </button>
                    )}
                </div>

                {isEditing && role === 'admin' && confirmingDelete && (
                    <div className="bg-red-50 dark:bg-red-900/25 border border-red-200 dark:border-red-800/60 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <span className="text-sm font-semibold text-red-700 dark:text-red-300">
                            Tem certeza que deseja excluir este relatório?
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setConfirmingDelete(false)}
                                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 text-text-muted dark:text-slate-300 border border-gray-200 dark:border-slate-700 disabled:opacity-50"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={handleConfirmDelete}
                                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-50"
                            >
                                {isDeleting ? 'Excluindo...' : 'Sim, excluir'}
                            </button>
                        </div>
                    </div>
                )}

                <h1 className="text-2xl font-bold text-text-main dark:text-white">
                    {isEditing ? 'Editar Relatório' : 'Novo Relatório'}
                </h1>

                {/* General Info Card */}
                <Card>
                    <h3 className="text-sm font-bold text-primary mb-4 pb-2 border-b border-gray-100 dark:border-slate-700">INFORMAÇÕES</h3>

                    <div className="space-y-4">
                        <div>
                            <label className={labelClasses}>Campus</label>
                            <div className="relative">
                                <select
                                    value={campusId}
                                    onChange={e => setCampusId(e.target.value)}
                                    disabled={isEditing || !!searchParams.get('campusId') || campuses.length === 0 || role === 'campus_leader'}
                                    className={`${selectClasses} ${(isEditing || !!searchParams.get('campusId') || campuses.length === 0 || role === 'campus_leader') ? 'bg-gray-50 dark:bg-slate-800 text-gray-500' : ''}`}
                                >
                                    <option value="" disabled>Selecione...</option>
                                    {campuses.length > 0 ? campuses.map(c => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                    )) : <option value="" disabled>Nenhum</option>}
                                </select>
                                <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            </div>
                        </div>

                        {/* Data */}
                        <div>
                            <label className={labelClasses}>Data</label>
                            <input
                                type="date"
                                value={date}
                                onChange={e => setDate(e.target.value)}
                                className={`${inputClasses} appearance-none`}
                            />
                        </div>

                        {/* Culto */}
                        <div>
                            <label className={labelClasses}>Culto</label>
                            <div className="relative">
                                <select
                                    value={time}
                                    onChange={e => setTime(e.target.value)}
                                    className={selectClasses}
                                >
                                    <option value="09:30">MANHÃ</option>
                                    <option value="18:30">NOITE</option>
                                </select>
                                <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            </div>
                        </div>

                        <div>
                            <label className={labelClasses}>Preletor</label>
                            <div className="flex gap-2">
                                <div className="relative flex-1">
                                    <select
                                        value={preacherId}
                                        onChange={e => setPreacherId(e.target.value)}
                                        className={selectClasses}
                                    >
                                        <option value="" disabled>Selecione...</option>
                                        {preachers.map(p => (
                                            <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                    </select>
                                    <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowAddPreacher(!showAddPreacher)}
                                    className="bg-primary/10 text-primary hover:bg-primary hover:text-white h-12 px-3 rounded-lg transition-colors flex items-center justify-center shrink-0"
                                >
                                    <Plus size={20} />
                                </button>
                            </div>
                            {showAddPreacher && (
                                <div className="mt-2 flex gap-2 animate-in fade-in slide-in-from-top-2">
                                    <input
                                        type="text"
                                        placeholder="Nome"
                                        value={newPreacherName}
                                        onChange={e => setNewPreacherName(e.target.value)}
                                        className={inputClasses}
                                    />
                                    <button onClick={handleQuickAddPreacher} className="bg-primary text-white px-4 rounded-lg font-bold text-sm">OK</button>
                                </div>
                            )}
                        </div>
                    </div>
                </Card>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 gap-3">
                    <CounterInput label="Adultos" value={adults} onChange={setAdults} />
                    <CounterInput label="Visitas" value={visitors} onChange={setVisitors} />
                    <div className="col-span-2">
                        <CounterInput label="INA KIDS" value={inaKids} onChange={setInaKids} />
                        {isEditing && legacySplit && legacySplit.teens > 0 && inaKids === legacySplit.kids + legacySplit.teens && (
                            <p className="mt-1.5 text-xs text-text-muted dark:text-slate-400 text-center">
                                Lançamento anterior ({legacySplit.kids} crianças + {legacySplit.teens} pré-adolesc.) preservado automaticamente se não alterado.
                            </p>
                        )}
                    </div>
                </div>

                {/* Volunteers */}
                <Card className="bg-green-50/50 dark:bg-green-900/10 border-green-100 dark:border-green-900/30">
                    <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-bold text-green-700 dark:text-green-400 uppercase tracking-widest">Voluntários</label>
                        <button type="button" onClick={() => setShowVolunteerModal(true)} className="text-xs font-bold text-primary underline">EDITAR ÁREAS</button>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-500 dark:text-gray-400">Total na equipe</span>
                        <span className="text-3xl font-bold tabular-nums text-green-700 dark:text-green-400">{totalVolunteers}</span>
                    </div>
                    {matchingTeamSubmissions.length > 0 && (
                        <p className="mt-2.5 pt-2.5 border-t border-green-200/60 dark:border-green-800/40 text-xs font-medium text-green-700 dark:text-green-300">
                            Recebido das equipes:{' '}
                            {matchingTeamSubmissions
                                .map(sub => {
                                    const areaName = volunteerAreas.find(a => a.id === sub.areaId)?.name || 'Área';
                                    return `${areaName} (${sub.count})`;
                                })
                                .join(', ')}
                        </p>
                    )}
                </Card>

                {/* Total Display */}
                <Card className="bg-gray-900 dark:bg-black text-white border-0 text-center py-8">
                    <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Público Total</h2>
                    <div className="text-5xl font-black tracking-tight">{grandTotal}</div>
                </Card>

                {/* Notes */}
                <div className="space-y-1.5">
                    <label className={labelClasses}>Observações</label>
                    <textarea
                        value={notes}
                        onChange={e => setNotes(e.target.value)}
                        className={textareaClasses}
                        placeholder="Algo especial aconteceu?"
                    />
                </div>

                {/* Duplicate Warning */}
                {duplicateReport && (
                    <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-start gap-2.5 text-amber-900 dark:text-amber-200 text-sm">
                            <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                            <span>
                                Já existe um lançamento para este campus em{' '}
                                <strong>{date.split('-').reverse().slice(0, 2).join('/')}</strong> ({formatServiceTime(time)}).
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => navigate(`/report/edit/${duplicateReport.id}`)}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors shrink-0"
                        >
                            Abrir lançamento existente
                        </button>
                    </div>
                )}

                {/* Error Message */}
                {saveError && (
                    <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-3 text-red-700 dark:text-red-300 text-sm font-medium">
                        ⚠️ {saveError}
                    </div>
                )}

                {/* Save Button */}
                <NeoButton
                    onClick={handleSave}
                    size="lg"
                    className={`w-full shadow-lg hover:shadow-xl ${isSaving ? 'opacity-70 cursor-not-allowed' : ''}`}
                    icon={<Save size={20} />}
                    disabled={isSaving}
                >
                    {isSaving ? 'SALVANDO...' : duplicateReport ? 'SALVAR MESMO ASSIM' : 'SALVAR RELATÓRIO'}
                </NeoButton>
            </div>

            <VolunteerModal
                isOpen={showVolunteerModal}
                onClose={() => setShowVolunteerModal(false)}
                breakdown={volunteerBreakdown}
                onChange={(nextBreakdown) => {
                    manualVolunteersKeyRef.current = currentSlotKey;
                    setVolunteerBreakdown(nextBreakdown);
                }}
            />
        </div>
    );
};