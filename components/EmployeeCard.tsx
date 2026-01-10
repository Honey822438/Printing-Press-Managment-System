
import React, { useState, useMemo, useEffect } from 'react';
import { Employee, AttendanceRecord } from '../types';
import { Clock, Save, Coffee, CheckCircle2, Banknote, Timer } from 'lucide-react';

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

  // CRITICAL: Sync state when existingRecord changes (due to date navigation)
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
    if (!entryTime || !exitTime) return { hours: 0, otHours: 0, pay: 0, otBonus: 0 };
    
    const [entryH, entryM] = entryTime.split(':').map(Number);
    const [exitH, exitM] = exitTime.split(':').map(Number);
    let hours = (exitH + exitM / 60) - (entryH + entryM / 60);
    if (hours < 0) hours += 24;
    
    const dailyWage = employee.baseSalary / 30;
    const otRate = dailyWage / 6;
    
    let pay = 0;
    let otHours = 0;
    let otBonus = 0;

    if (hours > 8) {
      otHours = hours - 8;
      otBonus = otHours * otRate;
      pay = dailyWage + otBonus;
      if (!teaTaken) pay += 300;
    } else {
      pay = (hours / 8) * dailyWage;
    }

    return { 
      hours: parseFloat(hours.toFixed(2)), 
      otHours: parseFloat(otHours.toFixed(2)),
      otBonus: parseFloat(otBonus.toFixed(2)),
      pay: Math.round(pay) 
    };
  }, [entryTime, exitTime, teaTaken, employee.baseSalary]);

  const isOvertime = calculated.hours > 8;

  return (
    <div className={`p-10 rounded-[56px] border-3 transition-all duration-700 relative overflow-hidden group ${
      existingRecord ? 'bg-[#f0f9ff] border-emerald-400/40 shadow-2xl shadow-emerald-500/10' : 'bg-white border-slate-100 shadow-xl shadow-slate-200/40 hover:-translate-y-3'
    }`}>
      {existingRecord && (
        <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500/5 rounded-full blur-[80px] -mr-20 -mt-20"></div>
      )}
      
      <div className="flex justify-between items-start mb-10 relative z-10">
        <div className="space-y-1.5">
          <h3 className="font-black text-2xl text-slate-900 tracking-tighter leading-none group-hover:text-indigo-600 transition-colors uppercase">{employee.name}</h3>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">{employee.role}</p>
        </div>
        <div className="flex gap-2.5">
          <button 
            onClick={() => onAddAdvance(employee.id)}
            className="p-3.5 text-rose-500 bg-rose-50 hover:bg-rose-100 rounded-2xl transition-all border border-rose-100 shadow-inner active:scale-90"
            title="Issue Advance"
          >
            <Banknote size={22} />
          </button>
          {existingRecord && (
            <div className="flex items-center gap-2 px-5 py-2.5 bg-emerald-500 text-white rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-emerald-500/30 animate-in zoom-in">
              <CheckCircle2 size={13} strokeWidth={4} /> Synced
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5 mb-10 relative z-10">
        <PremiumTimeInput label="Entry Time" value={entryTime} onChange={setEntryTime} />
        <PremiumTimeInput label="Exit Time" value={exitTime} onChange={setExitTime} />
      </div>

      <div className="mb-10 p-10 bg-[#020617] rounded-[42px] shadow-[0_40px_80px_-15px_rgba(0,0,0,0.3)] relative overflow-hidden group/metric ring-8 ring-slate-50 transition-all duration-500 hover:scale-[1.02]">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-indigo-500/20 to-transparent opacity-20 group-hover/metric:opacity-40 transition-opacity"></div>
        <div className="flex items-center justify-between mb-6 relative z-10">
          <span className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em] opacity-80">Shift Efficiency</span>
          {isOvertime && (
            <span className="text-[9px] font-black text-indigo-400 bg-indigo-500/20 px-3.5 py-1.5 rounded-xl border border-indigo-400/30 uppercase tracking-[0.2em] flex items-center gap-2">
              <Timer size={12}/> +{calculated.otHours}h OT
            </span>
          )}
        </div>
        <div className="flex items-baseline gap-3 mb-8 relative z-10">
          <span className="text-6xl font-black text-white tracking-tighter leading-none">{calculated.hours.toFixed(2)}</span>
          <span className="text-xs text-slate-500 font-black uppercase tracking-[0.3em]">Hours</span>
        </div>
        <div className="pt-8 border-t border-white/5 flex justify-between items-center relative z-10">
           <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Net Session Yield</span>
           <span className="text-3xl font-black text-emerald-400 tracking-tighter">Rs. {calculated.pay.toLocaleString()}</span>
        </div>
      </div>

      <div className="space-y-5 relative z-10">
        <div className={`p-6 rounded-[32px] border-2 transition-all duration-700 ${
          isOvertime ? 'bg-amber-50/50 border-amber-100 shadow-sm' : 'bg-slate-50 border-slate-50 opacity-40 grayscale pointer-events-none scale-95'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-5">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500 shadow-inner ${isOvertime ? 'bg-amber-100 text-amber-600' : 'bg-slate-200 text-slate-400'}`}><Coffee size={28} /></div>
              <div>
                <p className="text-[12px] font-black text-slate-900 uppercase tracking-tight leading-none">Tea Intake</p>
                <p className="text-[9px] font-bold text-slate-500 mt-1.5 uppercase tracking-widest opacity-70">Rs. 300 Bonus if Declined</p>
              </div>
            </div>
            <button 
              onClick={() => setTeaTaken(!teaTaken)}
              className={`px-7 py-3.5 rounded-[18px] font-black text-[11px] uppercase tracking-[0.2em] transition-all active:scale-95 shadow-lg border-2 ${
                teaTaken ? 'bg-amber-600 text-white shadow-amber-600/30 border-amber-500' : 'bg-white border-slate-100 text-slate-500 shadow-slate-200/50'
              }`}
            >
              {teaTaken ? 'Accepted' : 'Declined'}
            </button>
          </div>
        </div>

        <button 
          onClick={() => onSaveRecord(employee.id, entryTime, exitTime, teaTaken)}
          className={`w-full py-7 rounded-[32px] font-black text-[11px] uppercase tracking-[0.3em] transition-all shadow-2xl active:scale-95 flex items-center justify-center gap-3 relative overflow-hidden group/save ${
            existingRecord 
              ? 'bg-[#020617] text-white shadow-slate-900/40' 
              : 'bg-indigo-600 text-white shadow-indigo-600/40 hover:bg-indigo-500'
          }`}
        >
          <div className="absolute inset-0 bg-white/10 translate-y-full group-hover/save:translate-y-0 transition-transform duration-700"></div>
          <Save size={18} className="relative z-10 group-hover/save:scale-110 transition-transform" /> 
          <span className="relative z-10">{existingRecord ? 'Update Registry' : 'Commit Ledger Entry'}</span>
        </button>
      </div>
    </div>
  );
};

const PremiumTimeInput: React.FC<{ label: string, value: string, onChange: (v: string) => void }> = ({ label, value, onChange }) => (
  <div className="space-y-3 group">
    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 group-focus-within:text-indigo-600 transition-colors">{label}</label>
    <div className="relative">
       <input 
        type="time" 
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-slate-50 border-3 border-slate-100 rounded-[24px] px-8 py-5 outline-none focus:border-indigo-600 focus:bg-white font-black text-slate-900 transition-all text-sm shadow-inner"
      />
      <div className="absolute right-8 top-1/2 -translate-y-1/2 text-slate-200 pointer-events-none group-focus-within:text-indigo-400 transition-colors group-hover:scale-110 duration-500">
        <Clock size={18} />
      </div>
    </div>
  </div>
);

export default EmployeeCard;
