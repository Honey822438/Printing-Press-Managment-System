
import React, { useState, useMemo, useEffect } from 'react';
import { Employee, AttendanceRecord } from '../types';
import { Save, Coffee, CheckCircle2, Banknote, Check, X, Timer, Zap } from 'lucide-react';

interface EmployeeCardProps {
  employee: Employee;
  existingRecord?: AttendanceRecord;
  onSaveRecord: (employeeId: string, entry: string, exit: string, teaTakenCount: number) => void;
  onAddAdvance: (employeeId: string) => void;
}

const EmployeeCard: React.FC<EmployeeCardProps> = ({ 
  employee, 
  existingRecord,
  onSaveRecord,
  onAddAdvance
}) => {
  const [entryTime, setEntryTime] = useState('09:00');
  const [exitTime, setExitTime] = useState('18:00'); // 9 Hour Shift Default
  const [tea1Taken, setTea1Taken] = useState(true); // Default Taken
  const [tea2Taken, setTea2Taken] = useState(true); // Default Taken

  useEffect(() => {
    if (existingRecord) {
      setEntryTime(existingRecord.entryTime);
      setExitTime(existingRecord.exitTime);
      setTea1Taken((existingRecord.teaTakenCount || 0) >= 1);
      setTea2Taken((existingRecord.teaTakenCount || 0) >= 2);
    } else {
      setEntryTime('09:00');
      setExitTime('18:00');
      setTea1Taken(true);
      setTea2Taken(true);
    }
  }, [existingRecord]);

  const calculated = useMemo(() => {
    if (!entryTime || !exitTime) return { hours: 0, otHours: 0 };
    
    const [entryH, entryM] = entryTime.split(':').map(Number);
    const [exitH, exitM] = exitTime.split(':').map(Number);
    let hours = (exitH + exitM / 60) - (entryH + entryM / 60);
    if (hours < 0) hours += 24;
    
    const otHours = Math.max(0, hours - 9); // 9h threshold

    return { 
      hours: parseFloat(hours.toFixed(2)), 
      otHours: parseFloat(otHours.toFixed(2))
    };
  }, [entryTime, exitTime]);

  // Tea Logic: 
  // 1 tea after 4 hours OT (13h total)
  // 2 teas after 8 hours OT (17h total)
  const teaTier = calculated.otHours >= 8 ? 2 : calculated.otHours >= 4 ? 1 : 0;

  const handleSave = () => {
    let takenCount = 0;
    if (teaTier >= 1 && tea1Taken) takenCount++;
    if (teaTier >= 2 && tea2Taken) takenCount++;
    onSaveRecord(employee.id, entryTime, exitTime, takenCount);
  };

  return (
    <div className={`p-8 sm:p-10 rounded-[48px] border-2 transition-all duration-700 relative overflow-hidden group hover:scale-[1.02] ${
      existingRecord 
        ? 'bg-[#f0f9ff] dark:bg-emerald-950/10 border-emerald-400/20' 
        : 'bg-white dark:bg-slate-900/40 backdrop-blur-xl border-slate-100 dark:border-white/5 shadow-2xl shadow-slate-200/40 dark:shadow-none'
    }`}>
      
      {/* Visual Design Shine */}
      <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent group-hover:via-indigo-500/60 transition-all duration-1000"></div>
      
      {calculated.otHours > 0 && (
        <div className="absolute -bottom-8 -right-8 w-24 h-24 bg-amber-500/5 blur-3xl rounded-full pointer-events-none group-hover:bg-amber-500/10 transition-all duration-700"></div>
      )}

      <div className="flex justify-between items-start mb-10">
        <div className="space-y-2 overflow-hidden">
          <div className="flex items-center gap-2">
            <h3 className="font-black text-2xl text-slate-900 dark:text-white uppercase truncate leading-none tracking-tight">{employee.name}</h3>
            {calculated.otHours > 0 && <Zap size={14} className="text-amber-500 fill-amber-500 animate-pulse" />}
          </div>
          <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.3em] truncate">{employee.role}</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => onAddAdvance(employee.id)}
            className="p-4 text-rose-500 bg-rose-50 dark:bg-rose-950/30 rounded-2xl hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-all border border-rose-100 dark:border-rose-900 shadow-sm"
            title="Issue Advance"
          >
            <Banknote size={20} />
          </button>
          {existingRecord && (
            <div className="p-4 bg-emerald-500 text-white rounded-2xl shadow-xl shadow-emerald-500/20 animate-in zoom-in-50 duration-500">
              <CheckCircle2 size={20} />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 mb-10">
        <div className="space-y-3">
           <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Check-In</label>
           <input type="time" value={entryTime} onChange={e => setEntryTime(e.target.value)} className="w-full bg-slate-50/50 dark:bg-slate-950 border border-slate-100 dark:border-white/5 rounded-[24px] px-6 py-5 font-black text-sm outline-none focus:border-indigo-600 dark:text-white transition-all shadow-inner" />
        </div>
        <div className="space-y-3">
           <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest ml-1">Check-Out</label>
           <input type="time" value={exitTime} onChange={e => setExitTime(e.target.value)} className="w-full bg-slate-50/50 dark:bg-slate-950 border border-slate-100 dark:border-white/5 rounded-[24px] px-6 py-5 font-black text-sm outline-none focus:border-indigo-600 dark:text-white transition-all shadow-inner" />
        </div>
      </div>

      <div className="space-y-6">
        <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-slate-100 dark:border-white/5 flex items-center justify-between group-hover:border-indigo-500/30 transition-all duration-700">
          <div className="flex items-center gap-4">
            <Timer size={18} className="text-indigo-500" />
            <p className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest">Logged Time</p>
          </div>
          <div className="text-right">
            <p className="text-xl font-black dark:text-white leading-none">{calculated.hours}h</p>
            <p className="text-[9px] font-black uppercase text-indigo-500 mt-1.5 flex items-center justify-end gap-1">
              {calculated.otHours > 0 ? `+${calculated.otHours}h OVERTIME` : 'Standard Shift'}
            </p>
          </div>
        </div>

        {teaTier > 0 ? (
          <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
             <div className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1 flex items-center justify-between">
               <div className="flex items-center gap-2">
                 <Coffee size={12} className="text-amber-500" /> Intake Slots ({teaTier})
               </div>
             </div>
             
             <div className="p-5 rounded-[32px] bg-gradient-to-r from-amber-50/50 to-amber-100/50 dark:from-amber-950/10 dark:to-amber-900/10 border border-amber-100 dark:border-amber-900/40 flex items-center justify-between shadow-sm">
                <p className="text-[10px] font-black uppercase text-slate-900 dark:text-slate-200">First Slot (4h OT)</p>
                <div className="flex bg-white dark:bg-slate-950 p-1.5 rounded-[20px] border border-slate-200 dark:border-white/5 gap-1.5 shadow-inner">
                  <button onClick={() => setTea1Taken(true)} className={`p-2.5 rounded-xl transition-all shadow-sm ${tea1Taken ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20' : 'text-slate-300 dark:text-slate-700 hover:text-emerald-500'}`}><Check size={16} strokeWidth={4} /></button>
                  <button onClick={() => setTea1Taken(false)} className={`p-2.5 rounded-xl transition-all shadow-sm ${!tea1Taken ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20' : 'text-slate-300 dark:text-slate-700 hover:text-rose-500'}`}><X size={16} strokeWidth={4} /></button>
                </div>
             </div>

             {teaTier >= 2 && (
               <div className="p-5 rounded-[32px] bg-gradient-to-r from-amber-50/50 to-amber-100/50 dark:from-amber-950/10 dark:to-amber-900/10 border border-amber-100 dark:border-amber-900/40 flex items-center justify-between animate-in slide-in-from-top-2 duration-700 shadow-sm">
                  <p className="text-[10px] font-black uppercase text-slate-900 dark:text-slate-200">Second Slot (8h OT)</p>
                  <div className="flex bg-white dark:bg-slate-950 p-1.5 rounded-[20px] border border-slate-200 dark:border-white/5 gap-1.5 shadow-inner">
                    <button onClick={() => setTea2Taken(true)} className={`p-2.5 rounded-xl transition-all shadow-sm ${tea2Taken ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20' : 'text-slate-300 dark:text-slate-700 hover:text-emerald-500'}`}><Check size={16} strokeWidth={4} /></button>
                    <button onClick={() => setTea2Taken(false)} className={`p-2.5 rounded-xl transition-all shadow-sm ${!tea2Taken ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20' : 'text-slate-300 dark:text-slate-700 hover:text-rose-500'}`}><X size={16} strokeWidth={4} /></button>
                  </div>
               </div>
             )}
          </div>
        ) : (
          <div className="p-6 rounded-[32px] border border-dashed border-slate-200 dark:border-white/10 flex items-center gap-4 opacity-40 grayscale group-hover:grayscale-0 transition-all duration-1000">
             <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl shadow-inner">
              <Coffee size={20} className="text-slate-400 dark:text-slate-600" />
             </div>
             <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 leading-relaxed">Tier 1 Allowance<br/><span className="text-indigo-400/60 lowercase italic">Requires 4h OT</span></p>
          </div>
        )}

        <button 
          onClick={handleSave}
          className={`w-full py-7 rounded-[36px] font-black text-[12px] uppercase tracking-[0.4em] transition-all flex items-center justify-center gap-4 active:scale-95 shadow-2xl ${
            existingRecord 
              ? 'bg-slate-900 text-white shadow-slate-900/30' 
              : 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-indigo-600/40 hover:from-indigo-500 hover:to-indigo-600'
          }`}
        >
          <Save size={18} /> {existingRecord ? 'Update Registry' : 'Commit Shift'}
        </button>
      </div>
    </div>
  );
};

export default EmployeeCard;
