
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

  const teaTier = calculated.otHours >= 8 ? 2 : calculated.otHours >= 4 ? 1 : 0;

  const handleSave = () => {
    let takenCount = 0;
    if (teaTier >= 1 && tea1Taken) takenCount++;
    if (teaTier >= 2 && tea2Taken) takenCount++;
    onSaveRecord(employee.id, entryTime, exitTime, takenCount);
  };

  return (
    <div className={`p-5 sm:p-6 rounded-3xl border-2 transition-all duration-700 relative overflow-hidden group hover:scale-[1.01] ${
      existingRecord 
        ? 'bg-[#f0f9ff] dark:bg-emerald-950/10 border-emerald-400/20' 
        : 'bg-white dark:bg-slate-900/40 backdrop-blur-xl border-slate-100 dark:border-white/5 shadow-lg'
    }`}>
      
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent"></div>

      <div className="flex justify-between items-start mb-4">
        <div className="space-y-0.5 truncate flex-1 mr-2">
          <div className="flex items-center gap-2 truncate">
            <h3 className="font-black text-lg text-slate-900 dark:text-white uppercase truncate tracking-tight">{employee.name}</h3>
            {calculated.otHours > 0 && <Zap size={14} className="text-amber-500 fill-amber-500 shrink-0" />}
          </div>
          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{employee.role}</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <button onClick={() => onAddAdvance(employee.id)} className="p-2 text-rose-500 bg-rose-50 dark:bg-rose-950/30 rounded-xl hover:bg-rose-100 transition-all border border-rose-100 dark:border-rose-900 shadow-sm"><Banknote size={16} /></button>
          {existingRecord && <div className="p-2 bg-emerald-500 text-white rounded-xl shadow-lg"><Check size={16} /></div>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="space-y-1">
           <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">Arrival</label>
           <input type="time" value={entryTime} onChange={e => setEntryTime(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-white/5 rounded-xl px-3 py-2 font-black text-xs outline-none dark:text-white" />
        </div>
        <div className="space-y-1">
           <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">Departure</label>
           <input type="time" value={exitTime} onChange={e => setExitTime(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-white/5 rounded-xl px-3 py-2 font-black text-xs outline-none dark:text-white" />
        </div>
      </div>

      {teaTier > 0 && (
        <div className="mb-4 space-y-2">
           <div className="flex bg-slate-50 dark:bg-slate-950/50 p-2.5 rounded-xl border border-slate-100 dark:border-white/5 items-center justify-between">
              <p className="text-[8px] font-black uppercase text-slate-500">Tier {teaTier} Tea</p>
              <div className="flex gap-2">
                {teaTier >= 1 && (
                  <button onClick={() => setTea1Taken(!tea1Taken)} className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${tea1Taken ? 'bg-amber-500 text-white shadow-md' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'}`}><Coffee size={12}/></button>
                )}
                {teaTier >= 2 && (
                  <button onClick={() => setTea2Taken(!tea2Taken)} className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${tea2Taken ? 'bg-amber-500 text-white shadow-md' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'}`}><Coffee size={12}/></button>
                )}
              </div>
           </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-4 px-1">
        <div className="flex items-center gap-2">
          <Timer size={12} className="text-slate-400" />
          <p className="text-xs font-black dark:text-white">{calculated.hours}h Logged</p>
        </div>
        {calculated.otHours > 0 && <p className="text-[8px] font-black text-indigo-500 uppercase tracking-widest">+{calculated.otHours}h OT</p>}
      </div>

      <button 
        onClick={handleSave}
        className={`w-full py-3.5 rounded-xl font-black text-[9px] uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95 ${
          existingRecord ? 'bg-slate-900 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-500'
        }`}
      >
        <Save size={14} /> {existingRecord ? 'Update' : 'Commit Shift'}
      </button>
    </div>
  );
};

export default EmployeeCard;
