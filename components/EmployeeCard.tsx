
import React, { useState, useMemo, useEffect } from 'react';
import { Employee, AttendanceRecord } from '../types';
import { Clock, Save, Coffee, CheckCircle2, Banknote, Check, X } from 'lucide-react';

interface EmployeeCardProps {
  employee: Employee;
  existingRecord?: AttendanceRecord;
  onSaveRecord: (employeeId: string, entry: string, exit: string, teaTaken: boolean) => void;
  onAddAdvance: (employeeId: string) => void;
}

const EmployeeCard: React.FC<EmployeeCardProps> = ({ 
  employee, 
  existingRecord,
  onSaveRecord,
  onAddAdvance
}) => {
  const [entryTime, setEntryTime] = useState('09:00');
  const [exitTime, setExitTime] = useState('17:00');
  const [teaTaken, setTeaTaken] = useState(true);

  useEffect(() => {
    if (existingRecord) {
      setEntryTime(existingRecord.entryTime);
      setExitTime(existingRecord.exitTime);
      setTeaTaken(existingRecord.teaTaken);
    } else {
      setEntryTime('09:00');
      setExitTime('17:00');
      setTeaTaken(true);
    }
  }, [existingRecord]);

  const calculated = useMemo(() => {
    if (!entryTime || !exitTime) return { hours: 0, otHours: 0 };
    
    const [entryH, entryM] = entryTime.split(':').map(Number);
    const [exitH, exitM] = exitTime.split(':').map(Number);
    let hours = (exitH + exitM / 60) - (entryH + entryM / 60);
    if (hours < 0) hours += 24;
    
    let otHours = 0;
    if (hours > 8) {
      otHours = hours - 8;
    }

    return { 
      hours: parseFloat(hours.toFixed(2)), 
      otHours: parseFloat(otHours.toFixed(2)),
    };
  }, [entryTime, exitTime]);

  const isOvertime = calculated.hours > 8;

  return (
    <div className={`p-6 sm:p-10 rounded-[40px] sm:rounded-[56px] border-2 sm:border-3 transition-all duration-700 relative overflow-hidden group ${
      existingRecord ? 'bg-[#f0f9ff] border-emerald-400/40 shadow-2xl shadow-emerald-500/10' : 'bg-white border-slate-100 shadow-xl shadow-slate-200/40 hover:-translate-y-2'
    }`}>
      {existingRecord && (
        <div className="absolute top-0 right-0 w-32 h-32 sm:w-40 sm:h-40 bg-emerald-500/5 rounded-full blur-[60px] sm:blur-[80px] -mr-16 -mt-16 sm:-mr-20 sm:-mt-20"></div>
      )}
      
      <div className="flex justify-between items-start mb-8 sm:mb-10 relative z-10">
        <div className="space-y-1.5 overflow-hidden">
          <h3 className="font-black text-xl sm:text-2xl text-slate-900 tracking-tighter leading-none group-hover:text-indigo-600 transition-colors uppercase truncate max-w-[140px] sm:max-w-none">{employee.name}</h3>
          <p className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] sm:tracking-[0.3em] truncate">{employee.role}</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <button 
            onClick={() => onAddAdvance(employee.id)}
            className="p-3 text-rose-500 bg-rose-50 hover:bg-rose-100 rounded-xl sm:rounded-2xl transition-all border border-rose-100 active:scale-90"
            title="Advance"
          >
            <Banknote size={20} />
          </button>
          {existingRecord && (
            <div className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500 text-white rounded-full text-[8px] sm:text-[9px] font-black uppercase tracking-widest shadow-lg shadow-emerald-500/20">
              <CheckCircle2 size={12} strokeWidth={4} /> Synced
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:gap-5 mb-8 sm:mb-10 relative z-10">
        <PremiumTimeInput label="Entry Time" value={entryTime} onChange={setEntryTime} />
        <PremiumTimeInput label="Exit Time" value={exitTime} onChange={setExitTime} />
      </div>

      <div className="space-y-4 sm:space-y-5 relative z-10">
        <div className={`p-5 sm:p-6 rounded-[24px] sm:rounded-[32px] border-2 transition-all duration-700 ${
          isOvertime ? 'bg-amber-50/50 border-amber-100 shadow-sm' : 'bg-slate-50 border-slate-50 opacity-30 grayscale pointer-events-none'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 sm:gap-5">
              <div className={`w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all ${isOvertime ? 'bg-amber-100 text-amber-600' : 'bg-slate-200 text-slate-400'}`}>
                <Coffee size={24} />
              </div>
              <div>
                <p className="text-[11px] sm:text-[12px] font-black text-slate-900 uppercase leading-none">Tea Taken?</p>
                <p className="text-[8px] sm:text-[9px] font-bold text-slate-500 mt-1 uppercase tracking-widest">
                  {isOvertime ? `Overtime Session: ${calculated.otHours}h` : 'Standard Session'}
                </p>
              </div>
            </div>
            
            {/* New Tick/Cross Toggle UI */}
            <div className="flex bg-white/50 border border-slate-200 p-1.5 rounded-[20px] sm:rounded-[26px] gap-1.5">
               <button 
                  onClick={() => setTeaTaken(true)}
                  className={`p-2 sm:p-3 rounded-[14px] sm:rounded-[20px] transition-all active:scale-90 ${
                    teaTaken ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-300 hover:bg-slate-100'
                  }`}
               >
                  <Check size={18} strokeWidth={3} />
               </button>
               <button 
                  onClick={() => setTeaTaken(false)}
                  className={`p-2 sm:p-3 rounded-[14px] sm:rounded-[20px] transition-all active:scale-90 ${
                    !teaTaken ? 'bg-rose-500 text-white shadow-lg' : 'text-slate-300 hover:bg-slate-100'
                  }`}
               >
                  <X size={18} strokeWidth={3} />
               </button>
            </div>
          </div>
        </div>

        <button 
          onClick={() => onSaveRecord(employee.id, entryTime, exitTime, teaTaken)}
          className={`w-full py-5 sm:py-7 rounded-[24px] sm:rounded-[32px] font-black text-[10px] sm:text-[11px] uppercase tracking-[0.2em] sm:tracking-[0.3em] transition-all shadow-xl active:scale-95 flex items-center justify-center gap-2 sm:gap-3 relative overflow-hidden group/save ${
            existingRecord 
              ? 'bg-[#020617] text-white' 
              : 'bg-indigo-600 text-white shadow-indigo-600/30 hover:bg-indigo-500'
          }`}
        >
          <Clock size={18} className="relative z-10" /> 
          <span className="relative z-10">{existingRecord ? 'Update Attendance' : 'Commit Entry'}</span>
        </button>
      </div>
    </div>
  );
};

const PremiumTimeInput: React.FC<{ label: string, value: string, onChange: (v: string) => void }> = ({ label, value, onChange }) => (
  <div className="space-y-2 group">
    <label className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2 group-focus-within:text-indigo-600 transition-colors">{label}</label>
    <div className="relative">
       <input 
        type="time" 
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-slate-50 border-2 sm:border-3 border-slate-100 rounded-[18px] sm:rounded-[24px] px-4 sm:px-8 py-4 sm:py-5 outline-none focus:border-indigo-600 focus:bg-white font-black text-slate-900 transition-all text-[11px] sm:text-sm shadow-inner"
      />
    </div>
  </div>
);

export default EmployeeCard;
