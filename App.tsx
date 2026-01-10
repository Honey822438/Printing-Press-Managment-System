
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Employee, 
  AttendanceRecord, 
  EmployeeStatus, 
  SystemConfig,
  User,
  AdvanceRecord
} from './types';
import { DEFAULT_CONFIG } from './constants';
import { db } from './db';
import { getDateKey } from './utils/timeUtils';
import EmployeeCard from './components/EmployeeCard';
import AuthUI from './components/AuthUI';
import { jsPDF } from 'jspdf';
import { 
  Users, 
  Timer, 
  Calculator, 
  Plus, 
  LogOut, 
  Trash2, 
  Calendar, 
  ChevronLeft, 
  ChevronRight,
  History,
  Banknote,
  ShieldAlert,
  Download,
  X,
  Zap,
  LayoutDashboard,
  Wallet,
  UserCheck,
  ChevronDown,
  ArrowRight
} from 'lucide-react';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [advances, setAdvances] = useState<AdvanceRecord[]>([]);
  const [config, setConfig] = useState<SystemConfig>(DEFAULT_CONFIG);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'attendance' | 'employees' | 'salary'>('dashboard');
  const [isLoading, setIsLoading] = useState(true);
  
  const [selectedDate, setSelectedDate] = useState<string>(getDateKey());
  const [selectedEmployeeHistory, setSelectedEmployeeHistory] = useState<string | null>(null);
  
  const [showAddForm, setShowAddForm] = useState(false);
  const [showAdvanceModal, setShowAdvanceModal] = useState<{empId: string} | null>(null);
  const [advanceAmount, setAdvanceAmount] = useState<number>(0);
  const [advanceReason, setAdvanceReason] = useState('');
  
  const [newEmp, setNewEmp] = useState<Partial<Employee>>({
    name: '',
    role: '',
    baseSalary: 30000,
  });

  const [needsFinalization, setNeedsFinalization] = useState(false);

  useEffect(() => {
    const initApp = async () => {
      try {
        await db.init();
        const [loadedEmployees, loadedRecords, loadedAdvances, loadedConfig] = await Promise.all([
          db.getEmployees(),
          db.getRecords(),
          db.getAdvances(),
          db.getConfig()
        ]);
        setEmployees(loadedEmployees);
        setRecords(loadedRecords);
        setAdvances(loadedAdvances);
        setConfig(loadedConfig);
        
        if (loadedRecords.length > 0) {
          const lastDateStr = loadedRecords[loadedRecords.length - 1].dateKey;
          const lastDate = new Date(lastDateStr);
          const now = new Date();
          if (lastDate.getMonth() !== now.getMonth() || lastDate.getFullYear() !== now.getFullYear()) {
            setNeedsFinalization(true);
          }
        }

        const savedUser = sessionStorage.getItem('print_user');
        if (savedUser) setCurrentUser(JSON.parse(savedUser));
      } catch (error) {
        console.error("Initialization Error:", error);
      } finally {
        setIsLoading(false);
      }
    };
    initApp();
  }, []);

  const handleSaveDailyRecord = async (employeeId: string, entryTime: string, exitTime: string, teaTaken: boolean) => {
    const [entryH, entryM] = entryTime.split(':').map(Number);
    const [exitH, exitM] = exitTime.split(':').map(Number);
    let duration = (exitH + exitM / 60) - (entryH + entryM / 60);
    if (duration < 0) duration += 24;

    const newRecord: AttendanceRecord = {
      id: `rec_${employeeId}_${selectedDate}`,
      employeeId,
      dateKey: selectedDate,
      entryTime,
      exitTime,
      duration: parseFloat(duration.toFixed(2)),
      teaTaken,
      isOvertime: duration > 8
    };

    await db.addRecord(newRecord);
    setRecords(prev => {
      const filtered = prev.filter(r => r.id !== newRecord.id);
      return [...filtered, newRecord];
    });
  };

  const handleAddAdvance = async () => {
    if (!showAdvanceModal || advanceAmount <= 0) return;
    
    const newAdvance: AdvanceRecord = {
      id: `adv_${Date.now()}`,
      employeeId: showAdvanceModal.empId,
      amount: advanceAmount,
      date: getDateKey(),
      reason: advanceReason || 'Emergency Advance'
    };

    await db.addAdvance(newAdvance);
    setAdvances(prev => [...prev, newAdvance]);
    setShowAdvanceModal(null);
    setAdvanceAmount(0);
    setAdvanceReason('');
  };

  const handleFinalizeMonth = async () => {
    if (!confirm('Finalize current month? This will archive data and start fresh.')) return;
    await db.clearMonthlyData();
    setRecords([]);
    setAdvances([]);
    setNeedsFinalization(false);
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmp.name || !newEmp.role) return;

    const employee: Employee = {
      id: `emp_${Date.now()}`,
      name: newEmp.name!,
      role: newEmp.role!,
      baseSalary: Number(newEmp.baseSalary) || 30000,
      hourlyRate: (Number(newEmp.baseSalary) || 30000) / 30 / 8, 
      otRate: (Number(newEmp.baseSalary) || 30000) / 30 / 6, 
      teaAllowance: 300,
      pendingHours: 0,
      status: EmployeeStatus.OFF,
      dailyTeaTaken: false,
    };

    await db.saveEmployee(employee);
    setEmployees(prev => [...prev, employee]);
    setNewEmp({ name: '', role: '', baseSalary: 30000 });
    setShowAddForm(false);
  };

  const payrollStats = useMemo(() => {
    const stats: Record<string, any> = {};
    employees.forEach(emp => {
      const dailyWage = emp.baseSalary / 30; 
      const otRatePerHour = dailyWage / 6;   
      const stdRatePerHour = dailyWage / 8;   
      
      stats[emp.id] = { totalHours: 0, totalOT: 0, otBonus: 0, teaBenefits: 0, basicPay: 0, count: 0, advancesTotal: 0, individualLogs: [], advanceLogs: [] };
      const empRecs = records.filter(r => r.employeeId === emp.id).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
      const empAdvs = advances.filter(a => a.employeeId === emp.id);
      
      empAdvs.forEach(a => { stats[emp.id].advancesTotal += a.amount; stats[emp.id].advanceLogs.push(a); });
      empRecs.forEach(r => {
        stats[emp.id].individualLogs.push(r);
        stats[emp.id].totalHours += r.duration;
        stats[emp.id].count += 1;
        if (r.duration > 8) {
          const ot = r.duration - 8;
          stats[emp.id].totalOT += ot;
          stats[emp.id].otBonus += ot * otRatePerHour;
          stats[emp.id].basicPay += dailyWage;
          if (!r.teaTaken) stats[emp.id].teaBenefits += 300;
        } else {
          stats[emp.id].basicPay += (r.duration * stdRatePerHour);
        }
      });
    });
    return stats;
  }, [employees, records, advances]);

  const dashboardMetrics = useMemo(() => {
    const loggedToday = records.filter(r => r.dateKey === selectedDate).length;
    let totalOT = 0, totalGross = 0, totalAdvances = 0, totalOTPay = 0, totalBasicPay = 0, totalTeaBenefits = 0;
    employees.forEach(emp => {
      const s = payrollStats[emp.id];
      totalOT += s.totalOT;
      totalOTPay += s.otBonus;
      totalBasicPay += s.basicPay;
      totalTeaBenefits += s.teaBenefits;
      totalGross += s.basicPay + s.otBonus + s.teaBenefits;
      totalAdvances += s.advancesTotal;
    });
    return { loggedToday, totalOT, totalGross, totalAdvances, totalOTPay, totalBasicPay, totalTeaBenefits };
  }, [employees, records, payrollStats, selectedDate]);

  const handleExportPDF = () => {
    const doc = new jsPDF();
    const dateStr = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    const fileName = `PrintBoss_MasterReport_${new Date().getMonth() + 1}_${new Date().getFullYear()}`;

    const primaryColor = [2, 6, 23];
    const margin = 15;
    let y = 30;

    // Header Background
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, 210, 50, 'F');
    
    // Title
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(26);
    doc.text('PRINTBOSS', margin, 25);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(165, 180, 252);
    doc.text('WORKFORCE MANAGEMENT SYSTEM • ENTERPRISE v5', margin, 32);

    // Meta Info
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.text(`DATE GENERATED: ${dateStr}`, 140, 25);
    doc.text(`ADMINISTRATOR: ${currentUser?.username || 'SYSTEM'}`, 140, 30);

    y = 65;
    
    // Detailed Financial Summary Box (As requested)
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('MONTHLY SETTLEMENT OVERVIEW', margin, y);
    y += 8;
    
    doc.setFillColor(248, 250, 252); 
    doc.roundedRect(margin, y, 180, 48, 3, 3, 'F');
    
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139); 
    doc.text('BASIC SALARY (SHIFT)', margin + 10, y + 10);
    doc.text('OVERTIME PAY', margin + 55, y + 10);
    doc.text('TOTAL OT HOURS', margin + 100, y + 10);
    doc.text('TEA BENEFITS', margin + 140, y + 10);

    doc.text('TOTAL GROSS', margin + 10, y + 30);
    doc.text('TOTAL ADVANCES', margin + 55, y + 30);
    doc.text('NET PAYROLL TOTAL', margin + 100, y + 30);
    
    doc.setFontSize(10);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(`Rs. ${Math.round(dashboardMetrics.totalBasicPay).toLocaleString()}`, margin + 10, y + 18);
    doc.text(`Rs. ${Math.round(dashboardMetrics.totalOTPay).toLocaleString()}`, margin + 55, y + 18);
    doc.text(`${dashboardMetrics.totalOT.toFixed(1)} h`, margin + 100, y + 18);
    doc.text(`Rs. ${Math.round(dashboardMetrics.totalTeaBenefits).toLocaleString()}`, margin + 140, y + 18);

    doc.setFont('helvetica', 'bold');
    doc.text(`Rs. ${Math.round(dashboardMetrics.totalGross).toLocaleString()}`, margin + 10, y + 38);
    doc.setTextColor(225, 29, 72); // Rose
    doc.text(`Rs. ${Math.round(dashboardMetrics.totalAdvances).toLocaleString()}`, margin + 55, y + 38);
    doc.setTextColor(16, 185, 129); // Emerald
    doc.text(`Rs. ${Math.round(dashboardMetrics.totalGross - dashboardMetrics.totalAdvances).toLocaleString()}`, margin + 100, y + 38);

    y += 65;

    // Table with individual OT Hours column
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFontSize(12);
    doc.text('INDIVIDUAL PERSONNEL LEDGER', margin, y);
    y += 6;

    const tableHeaderY = y;
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, tableHeaderY, 180, 10, 'F');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text('STAFF MEMBER', margin + 5, tableHeaderY + 7);
    doc.text('ROLE', margin + 45, tableHeaderY + 7);
    doc.text('OT HOURS', margin + 75, tableHeaderY + 7); // Added as requested
    doc.text('OT PAY', margin + 100, tableHeaderY + 7);
    doc.text('GROSS', margin + 125, tableHeaderY + 7);
    doc.text('ADVANCE', margin + 150, tableHeaderY + 7);
    doc.text('NET', margin + 170, tableHeaderY + 7);

    y += 18;

    employees.forEach((emp) => {
      const s = payrollStats[emp.id];
      const gross = Math.round(s.basicPay + s.otBonus + s.teaBenefits);
      const otPay = Math.round(s.otBonus);
      const adv = Math.round(s.advancesTotal);
      const net = gross - adv;

      if (y > 270) {
        doc.addPage();
        y = 30;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(emp.name.toUpperCase(), margin + 5, y);
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text(emp.role, margin + 45, y);
      
      doc.setFontSize(8);
      doc.setTextColor(51, 65, 85);
      doc.text(`${s.totalOT.toFixed(1)} h`, margin + 75, y); // Showing individual OT hours
      doc.text(otPay.toLocaleString(), margin + 100, y);
      doc.text(gross.toLocaleString(), margin + 125, y);
      doc.setTextColor(225, 29, 72);
      doc.text(`(${adv.toLocaleString()})`, margin + 150, y);
      
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setFont('helvetica', 'bold');
      doc.text(net.toLocaleString(), margin + 170, y);
      doc.setFont('helvetica', 'normal');

      doc.setDrawColor(241, 245, 249);
      doc.line(margin, y + 4, margin + 180, y + 4);

      y += 11;
    });

    y += 20;
    if (y > 250) {
      doc.addPage();
      y = 30;
    }
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, margin + 50, y);
    doc.line(130, y, 180, y);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('ADMINISTRATIVE SIGNATURE', margin, y + 5);
    doc.text('FINANCE DEPT. VERIFICATION', 130, y + 5);

    doc.save(`${fileName}.pdf`);
  };

  if (isLoading) return (
    <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center text-white">
      <div className="relative">
        <div className="w-16 h-16 border-4 border-indigo-600/20 border-t-indigo-500 rounded-full animate-spin"></div>
        <div className="absolute inset-0 bg-indigo-500/20 blur-xl animate-pulse-slow rounded-full"></div>
      </div>
      <p className="font-black tracking-[0.4em] uppercase text-[10px] mt-8 opacity-40">Core Protocol Booting</p>
    </div>
  );

  if (!currentUser) return <AuthUI onLoginSuccess={user => setCurrentUser(user)} />;

  return (
    <div className="min-h-screen flex bg-[#fafbfc] text-slate-900 selection:bg-indigo-600 selection:text-white">
      {/* Sidebar */}
      <aside className="w-80 bg-[#020617] text-white flex flex-col sticky top-0 h-screen shadow-[10px_0_40px_rgba(0,0,0,0.1)] z-50">
        <div className="p-10">
          <div className="flex items-center gap-4 mb-16 group cursor-pointer">
            <div className="relative">
              <div className="bg-indigo-600 p-3 rounded-[18px] shadow-2xl shadow-indigo-600/40 group-hover:scale-110 transition-all duration-500 relative z-10">
                <Zap size={24} className="fill-white" />
              </div>
              <div className="absolute inset-0 bg-indigo-500 blur-2xl opacity-0 group-hover:opacity-40 transition-opacity"></div>
            </div>
            <div>
              <h1 className="font-black text-2xl tracking-tighter leading-none text-white">BOSS<span className="text-indigo-400">PRINT</span></h1>
              <p className="text-[9px] font-black uppercase tracking-[0.4em] text-slate-500 mt-1.5">Workforce OS</p>
            </div>
          </div>
          
          <nav className="space-y-3">
            <NavItem active={activeTab === 'dashboard'} icon={<LayoutDashboard size={18} />} label="Summary" onClick={() => setActiveTab('dashboard')} />
            <NavItem active={activeTab === 'attendance'} icon={<Timer size={18} />} label="Daily Ledger" onClick={() => setActiveTab('attendance')} />
            <NavItem active={activeTab === 'employees'} icon={<UserCheck size={18} />} label="Workforce" onClick={() => setActiveTab('employees')} />
            <NavItem active={activeTab === 'salary'} icon={<Wallet size={18} />} label="Settlements" onClick={() => setActiveTab('salary')} />
          </nav>
        </div>

        <div className="mt-auto p-8 bg-slate-900/40 backdrop-blur-md border-t border-white/5">
          <div className="flex items-center gap-4 mb-6 p-4 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 transition-colors cursor-pointer group">
             <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center font-black text-xs shadow-lg group-hover:scale-105 transition-transform">{currentUser.username.charAt(0).toUpperCase()}</div>
             <div className="overflow-hidden">
               <p className="text-xs font-black uppercase tracking-tight truncate">{currentUser.username}</p>
               <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">{currentUser.role}</p>
             </div>
          </div>
          <button onClick={() => { sessionStorage.removeItem('print_user'); setCurrentUser(null); }} className="flex items-center gap-3 text-slate-500 hover:text-rose-400 transition-all text-[10px] font-black uppercase tracking-widest w-full px-2 py-2 rounded-xl hover:bg-rose-400/5"><LogOut size={16} /> Exit Securely</button>
        </div>
      </aside>

      <main className="flex-1 p-14 overflow-y-auto">
        {needsFinalization && (
          <div className="mb-12 p-8 bg-gradient-to-r from-rose-600 to-rose-700 text-white rounded-[40px] shadow-2xl shadow-rose-600/30 flex items-center justify-between animate-in slide-in-from-top-10 duration-700">
             <div className="flex items-center gap-6">
                <div className="p-4 bg-white/10 rounded-3xl backdrop-blur-md border border-white/20"><ShieldAlert size={32} /></div>
                <div>
                  <h4 className="font-black text-2xl uppercase tracking-tighter">Cycle Finalization</h4>
                  <p className="text-rose-100 text-[11px] font-bold uppercase tracking-[0.2em] opacity-80 mt-1">Previous period records detected. Archive to unlock current ledger.</p>
                </div>
             </div>
             <button onClick={handleFinalizeMonth} className="bg-white text-rose-600 px-10 py-4.5 rounded-[22px] font-black text-[11px] uppercase tracking-[0.2em] shadow-xl hover:scale-105 active:scale-95 transition-all">Archive & Clear</button>
          </div>
        )}

        <header className="flex justify-between items-end mb-14">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
               <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)] animate-pulse"></div>
               <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.4em]">Live Activity • {getDateKey()}</p>
            </div>
            <h2 className="text-5xl font-black tracking-tighter text-[#0f172a] capitalize leading-[0.9]">{activeTab}</h2>
          </div>
          
          <div className="flex items-center gap-4">
            {activeTab === 'attendance' && (
              <div className="flex items-center bg-white border border-slate-200/80 rounded-[28px] p-2 shadow-sm ring-4 ring-slate-100/50">
                <button onClick={() => {
                  const current = new Date(selectedDate);
                  current.setDate(current.getDate() - 1);
                  setSelectedDate(getDateKey(current.getTime()));
                }} className="p-3.5 hover:bg-slate-50 text-slate-400 rounded-2xl transition-all"><ChevronLeft size={20} /></button>
                <div className="px-6 flex items-center gap-3 border-x border-slate-100">
                   <Calendar size={18} className="text-indigo-600" />
                   <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="font-black text-[12px] uppercase tracking-[0.2em] text-slate-900 outline-none cursor-pointer bg-transparent" />
                </div>
                <button onClick={() => {
                   const current = new Date(selectedDate);
                   current.setDate(current.getDate() + 1);
                   setSelectedDate(getDateKey(current.getTime()));
                }} className="p-3.5 hover:bg-slate-50 text-slate-400 rounded-2xl transition-all"><ChevronRight size={20} /></button>
              </div>
            )}
            {activeTab === 'employees' && (
              <button onClick={() => setShowAddForm(true)} className="bg-[#020617] text-white px-10 py-5 rounded-[26px] font-black text-[11px] uppercase tracking-[0.2em] shadow-2xl shadow-indigo-900/20 flex items-center gap-3 transition-all hover:-translate-y-1 hover:bg-indigo-600 group">
                <Plus size={20} className="group-hover:rotate-90 transition-transform" /> Register Personnel
              </button>
            )}
          </div>
        </header>

        {activeTab === 'dashboard' && (
          <div className="space-y-14 animate-in fade-in slide-in-from-bottom-5 duration-1000">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              <BentoStat label="Headcount" value={dashboardMetrics.loggedToday} subText="Logged Today" icon={<Users />} color="indigo" />
              <BentoStat label="Total OT" value={`${dashboardMetrics.totalOT.toFixed(1)}h`} subText="Efficiency" icon={<Timer />} color="emerald" />
              <BentoStat label="Advances" value={`Rs. ${dashboardMetrics.totalAdvances.toLocaleString()}`} subText="Disbursed" icon={<Banknote />} color="rose" />
              <BentoStat label="Liability" value={`Rs. ${Math.round(dashboardMetrics.totalGross - dashboardMetrics.totalAdvances).toLocaleString()}`} subText="Net Payable" icon={<Calculator />} color="slate" />
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
               <div className="lg:col-span-2 bg-white p-12 rounded-[56px] border border-slate-200/60 shadow-xl shadow-slate-200/10 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-50 rounded-full blur-[120px] -mr-32 -mt-32 opacity-0 group-hover:opacity-60 transition-opacity duration-1000"></div>
                  <div className="flex justify-between items-center mb-12 relative z-10">
                    <h3 className="font-black text-2xl tracking-tighter text-slate-900 uppercase">Live Operations</h3>
                    <div className="flex items-center gap-2 text-[9px] font-black text-indigo-600 uppercase tracking-[0.3em] bg-indigo-50 px-5 py-2.5 rounded-full border border-indigo-100">
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-ping"></div> Activity Stream
                    </div>
                  </div>
                  <div className="space-y-4 relative z-10">
                    {records.slice(-5).reverse().map((r, i) => {
                      const emp = employees.find(e => e.id === r.employeeId);
                      return (
                        <div key={r.id} className="flex items-center justify-between p-6 bg-[#f8fafc] rounded-[36px] border border-transparent hover:border-indigo-100 hover:bg-white hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-500 group/item" style={{ animationDelay: `${i * 100}ms` }}>
                          <div className="flex items-center gap-6">
                            <div className="w-14 h-14 rounded-2xl bg-white border border-slate-100 shadow-sm flex items-center justify-center font-black text-xl text-indigo-600 group-hover/item:scale-110 group-hover/item:bg-indigo-600 group-hover/item:text-white transition-all duration-500">
                              {emp?.name.charAt(0) || '?'}
                            </div>
                            <div>
                              <p className="font-black text-slate-900 text-lg tracking-tight group-hover/item:text-indigo-600 transition-colors">{emp?.name || 'Worker'}</p>
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-1">{r.dateKey} • {r.entryTime} - {r.exitTime}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-6">
                            <span className={`px-5 py-2.5 rounded-2xl text-[10px] font-black border uppercase tracking-widest ${r.isOvertime ? 'bg-indigo-50 border-indigo-100 text-indigo-600 shadow-inner' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>
                                {r.duration.toFixed(2)}h {r.isOvertime ? 'OT' : 'STD'}
                            </span>
                            <ArrowRight size={20} className="text-slate-200 group-hover/item:text-indigo-400 group-hover/item:translate-x-2 transition-all" />
                          </div>
                        </div>
                      );
                    })}
                    {records.length === 0 && <div className="py-24 text-center opacity-30"><Users size={64} className="mx-auto mb-6 text-slate-300" /><p className="font-black uppercase tracking-[0.4em] text-xs">Awaiting Cycle Entries</p></div>}
                  </div>
               </div>

               <div className="bg-[#020617] p-12 rounded-[56px] text-white shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-br from-indigo-500/10 to-transparent opacity-40"></div>
                  <div className="relative z-10 flex flex-col h-full">
                    <h3 className="font-black text-4xl tracking-tighter mb-8 leading-[0.85] text-white uppercase">Financial<br/><span className="text-indigo-400">Governance</span></h3>
                    <p className="text-slate-400 text-xs font-bold leading-relaxed tracking-[0.1em] mb-12 uppercase opacity-60">Automated ledger processing with dynamic hourly tiers and advance deduction protocols.</p>
                    <div className="space-y-4">
                      <PolicyBadge label="Base Yield" value="Standard Rate" icon={<Zap size={14} />} />
                      <PolicyBadge label="OT Multiplier" value="1.5x Hourly" icon={<Timer size={14} />} />
                      <PolicyBadge label="Tea Benefit" icon={<Users size={14} />} value="Daily Credit" />
                    </div>
                    <div className="mt-auto pt-10">
                      <div className="p-8 bg-indigo-600 rounded-[36px] shadow-[0_20px_40px_rgba(79,70,229,0.3)] group-hover:scale-105 transition-all duration-500 border border-white/10">
                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-indigo-100 mb-2 opacity-80">Current Liability</p>
                        <p className="text-4xl font-black text-white tracking-tighter">Rs. {Math.round(dashboardMetrics.totalGross).toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
               </div>
            </div>
          </div>
        )}

        <section className="animate-in fade-in slide-in-from-bottom-5 duration-700">
          {activeTab === 'attendance' && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-10">
              {employees.map((emp, i) => (
                <div key={emp.id} className="animate-in fade-in slide-in-from-bottom-4" style={{ animationDelay: `${i * 100}ms` }}>
                  <EmployeeCard 
                    employee={emp} 
                    existingRecord={records.find(r => r.employeeId === emp.id && r.dateKey === selectedDate)} 
                    onSaveRecord={handleSaveDailyRecord}
                    onAddAdvance={(empId) => setShowAdvanceModal({empId})}
                  />
                </div>
              ))}
              {employees.length === 0 && <div className="col-span-full py-48 text-center"><Users size={80} className="mx-auto text-slate-200 mb-6" /><p className="font-black uppercase tracking-[0.5em] text-slate-300">Workforce Registry Empty</p></div>}
            </div>
          )}

          {activeTab === 'employees' && (
             <div className="bg-white rounded-[56px] shadow-2xl shadow-slate-200/20 border border-slate-200/60 overflow-hidden ring-1 ring-slate-100">
               <div className="p-12 border-b border-slate-100 bg-slate-50/30">
                 <h3 className="font-black text-2xl tracking-tighter text-slate-900 uppercase">Personnel Registry</h3>
               </div>
               <table className="w-full text-left">
                 <thead>
                   <tr className="bg-slate-50/50 text-slate-400 text-[10px] font-black uppercase tracking-[0.3em] border-b border-slate-100">
                     <th className="px-14 py-8">Full Identity</th>
                     <th className="px-14 py-8">Monthly Base</th>
                     <th className="px-14 py-8">Daily Yield</th>
                     <th className="px-14 py-8 text-right">Actions</th>
                   </tr>
                 </thead>
                 <tbody className="font-bold divide-y divide-slate-50">
                   {employees.map(emp => (
                     <tr key={emp.id} className="hover:bg-slate-50/80 transition-all group">
                       <td className="px-14 py-10">
                         <div className="flex items-center gap-6">
                            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500 font-black text-sm">{emp.name.charAt(0)}</div>
                            <div>
                               <p className="text-xl text-slate-900 tracking-tight font-black leading-none">{emp.name}</p>
                               <p className="text-[10px] text-slate-400 uppercase tracking-[0.2em] mt-2">{emp.role}</p>
                            </div>
                         </div>
                       </td>
                       <td className="px-14 py-10 text-lg font-black text-slate-600">Rs. {emp.baseSalary.toLocaleString()}</td>
                       <td className="px-14 py-10 text-indigo-600 text-lg font-black">Rs. {Math.round(emp.baseSalary/30).toLocaleString()}</td>
                       <td className="px-14 py-10 text-right">
                         <button onClick={async () => { if(confirm(`Remove worker?`)) { await db.deleteEmployee(emp.id); setEmployees(e => e.filter(x => x.id !== emp.id)); } }} className="text-slate-300 hover:text-rose-500 p-4 rounded-2xl hover:bg-rose-50 transition-all opacity-0 group-hover:opacity-100"><Trash2 size={22} /></button>
                       </td>
                     </tr>
                   ))}
                 </tbody>
               </table>
             </div>
          )}

          {activeTab === 'salary' && (
            <div className="bg-white rounded-[56px] shadow-2xl shadow-slate-200/20 border border-slate-200/60 overflow-hidden ring-1 ring-slate-100">
              <div className="p-14 border-b border-slate-100 bg-slate-50/30 flex justify-between items-center">
                <h3 className="font-black text-3xl tracking-tighter text-slate-900 uppercase">Settlement Master</h3>
                <button 
                  onClick={handleExportPDF}
                  className="flex items-center gap-3 px-10 py-5 bg-[#020617] text-white rounded-[24px] text-[11px] font-black uppercase tracking-[0.2em] hover:bg-indigo-600 shadow-xl transition-all"
                >
                  <Download size={18} /> Financial Export
                </button>
              </div>
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50 text-slate-400 text-[10px] font-black uppercase tracking-[0.3em] border-b border-slate-100">
                    <th className="px-14 py-8">Professional Profile</th>
                    <th className="px-14 py-8">Gross Accrued</th>
                    <th className="px-14 py-8 text-rose-500">Advances (-)</th>
                    <th className="px-14 py-8">Net Settlement</th>
                    <th className="px-14 py-8 text-right">Ledger</th>
                  </tr>
                </thead>
                <tbody className="font-black divide-y divide-slate-50">
                  {employees.map(emp => {
                    const s = payrollStats[emp.id];
                    const gross = s.basicPay + s.otBonus + s.teaBenefits;
                    const net = gross - s.advancesTotal;
                    const isSelected = selectedEmployeeHistory === emp.id;
                    return (
                      <React.Fragment key={emp.id}>
                        <tr className={`hover:bg-indigo-50/30 transition-all cursor-pointer ${isSelected ? 'bg-indigo-50/50' : ''}`} onClick={() => setSelectedEmployeeHistory(isSelected ? null : emp.id)}>
                          <td className="px-14 py-11">
                            <p className="text-xl tracking-tighter text-slate-900 leading-none">{emp.name}</p>
                            <p className="text-[10px] text-slate-400 uppercase tracking-[0.2em] mt-2">{emp.role}</p>
                          </td>
                          <td className="px-14 py-11 text-slate-500">Rs. {Math.round(gross).toLocaleString()}</td>
                          <td className="px-14 py-11 text-rose-500">- Rs. {s.advancesTotal.toLocaleString()}</td>
                          <td className="px-14 py-11">
                            <span className="bg-emerald-600 text-white px-10 py-4.5 rounded-[22px] text-lg font-black shadow-xl shadow-emerald-600/20 block w-fit">
                              Rs. {Math.round(net).toLocaleString()}
                            </span>
                          </td>
                          <td className="px-14 py-11 text-right">
                             <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ml-auto transition-all ${isSelected ? 'bg-indigo-600 text-white rotate-180' : 'bg-slate-100 text-slate-300 group-hover:bg-indigo-50'}`}><ChevronDown size={24} /></div>
                          </td>
                        </tr>
                        {isSelected && (
                          <tr className="bg-slate-50/50 animate-in slide-in-from-top-4 duration-500">
                             <td colSpan={5} className="p-0">
                                <div className="p-14 space-y-12">
                                   <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                                      <div className="space-y-6">
                                         <h5 className="text-[12px] font-black uppercase tracking-[0.3em] text-rose-600 flex items-center gap-3"><Banknote size={16}/> Disbursement Log</h5>
                                         <div className="space-y-3">
                                            {s.advanceLogs.map((a: any) => (
                                              <div key={a.id} className="bg-white p-7 rounded-[36px] border border-rose-100 flex justify-between items-center shadow-sm">
                                                 <div>
                                                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-300 mb-1">{a.date}</p>
                                                    <p className="text-lg font-black text-slate-800 tracking-tight">{a.reason}</p>
                                                 </div>
                                                 <p className="text-2xl font-black text-rose-600">Rs. {a.amount.toLocaleString()}</p>
                                              </div>
                                            ))}
                                            {s.advanceLogs.length === 0 && <p className="text-[11px] text-slate-400 font-bold p-8 border-2 border-dashed border-slate-200 rounded-[36px] text-center uppercase tracking-widest">No advances detected in current cycle.</p>}
                                         </div>
                                      </div>
                                      <div className="space-y-6">
                                         <h5 className="text-[12px] font-black uppercase tracking-[0.3em] text-indigo-600 flex items-center gap-3"><History size={16}/> Performance Ledger (Overtime Tracking)</h5>
                                         <div className="grid grid-cols-2 gap-4">
                                            {s.individualLogs.map((l: any) => (
                                              <div key={l.id} className="bg-white p-6 rounded-[28px] border border-slate-100 shadow-sm flex justify-between items-center hover:scale-[1.02] transition-transform">
                                                 <div>
                                                    <p className="text-[9px] font-black uppercase text-slate-300 mb-1">{l.dateKey}</p>
                                                    <span className="text-xl font-black tracking-tighter text-slate-900">{l.isOvertime ? (l.duration - 8).toFixed(1) : '0'}h OT</span>
                                                 </div>
                                                 {l.isOvertime && <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(79,70,229,0.5)] animate-pulse"></div>}
                                              </div>
                                            ))}
                                         </div>
                                      </div>
                                   </div>
                                </div>
                             </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {showAddForm && (
            <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-2xl z-[100] flex items-center justify-center p-8 animate-in fade-in duration-500">
                <div className="bg-white rounded-[56px] shadow-[0_60px_120px_-20px_rgba(0,0,0,0.5)] w-full max-w-xl p-16 animate-in zoom-in duration-500 relative overflow-hidden ring-1 ring-white/10">
                    <div className="absolute top-0 left-0 w-full h-2.5 bg-gradient-to-r from-indigo-500 to-indigo-700"></div>
                    <button onClick={() => setShowAddForm(false)} className="absolute top-12 right-12 text-slate-300 hover:text-slate-900 transition-colors bg-slate-100 p-2.5 rounded-2xl"><X size={24} /></button>
                    <h3 className="text-4xl font-black mb-12 tracking-tighter uppercase text-slate-900 leading-none">Register New<br/><span className="text-indigo-600">Personnel</span></h3>
                    <form onSubmit={handleAddEmployee} className="space-y-10">
                        <ModernInput label="Professional Full Name" required value={newEmp.name} onChange={v => setNewEmp({...newEmp, name: v})} placeholder="Staff Member Name" />
                        <ModernInput label="Workforce Role" required value={newEmp.role} onChange={v => setNewEmp({...newEmp, role: v})} placeholder="e.g. Lead Machinist" />
                        <ModernInput label="Monthly Salary Target (Rs.)" type="number" value={newEmp.baseSalary} onChange={v => setNewEmp({...newEmp, baseSalary: Number(v)})} />
                        <button type="submit" className="w-full bg-[#020617] text-white font-black py-7 rounded-[32px] uppercase tracking-[0.3em] text-xs shadow-[0_30px_60px_-10px_rgba(0,0,0,0.4)] hover:bg-indigo-600 hover:-translate-y-1.5 transition-all active:scale-95">Establish Registry Record</button>
                    </form>
                </div>
            </div>
        )}

        {showAdvanceModal && (
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-2xl z-[100] flex items-center justify-center p-8 animate-in fade-in duration-500">
              <div className="bg-white rounded-[56px] shadow-[0_60px_120px_-20px_rgba(0,0,0,0.5)] w-full max-w-lg p-16 animate-in zoom-in duration-500 relative overflow-hidden ring-1 ring-white/10">
                  <div className="absolute top-0 left-0 w-full h-2.5 bg-rose-600"></div>
                  <button onClick={() => setShowAdvanceModal(null)} className="absolute top-12 right-12 text-slate-300 hover:text-slate-900 bg-slate-100 p-2.5 rounded-2xl"><X size={24} /></button>
                  <div className="bg-rose-50 w-24 h-24 rounded-[36px] flex items-center justify-center text-rose-600 mb-10 border border-rose-100 shadow-inner"><Banknote size={44} /></div>
                  <h3 className="text-4xl font-black mb-4 tracking-tighter uppercase text-slate-900 leading-none">Issue Cash<br/><span className="text-rose-600">Advance</span></h3>
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-[0.2em] mb-12 leading-relaxed opacity-60">System will automatically deduct this amount from the next monthly settlement ledger.</p>
                  <div className="space-y-10">
                      <div>
                          <label className="block text-[11px] font-black text-slate-400 uppercase mb-4 tracking-[0.3em] ml-2">Disbursement Amount</label>
                          <div className="relative group">
                             <span className="absolute left-8 top-1/2 -translate-y-1/2 font-black text-3xl text-rose-200 group-focus-within:text-rose-600 transition-colors">Rs.</span>
                             <input type="number" value={advanceAmount} onChange={e => setAdvanceAmount(Number(e.target.value))} className="w-full bg-slate-50 border-3 border-slate-100 rounded-[36px] pl-20 pr-10 py-8 outline-none focus:border-rose-600 focus:bg-white text-5xl font-black text-rose-600 transition-all placeholder:text-rose-100 shadow-inner" autoFocus placeholder="0" />
                          </div>
                      </div>
                      <ModernInput label="Justification for Payout" value={advanceReason} onChange={v => setAdvanceReason(v)} placeholder="e.g. Medical, Emergency" />
                      <button onClick={handleAddAdvance} className="w-full bg-rose-600 text-white font-black py-7 rounded-[32px] uppercase tracking-[0.3em] text-xs shadow-[0_30px_60px_-10px_rgba(225,29,72,0.4)] hover:bg-rose-500 hover:-translate-y-1.5 transition-all active:scale-95">Commit Immediate Payout</button>
                  </div>
              </div>
          </div>
        )}
      </main>
    </div>
  );
};

const NavItem: React.FC<{ active: boolean; icon: React.ReactNode; label: string; onClick: () => void }> = ({ active, icon, label, onClick }) => (
  <button onClick={onClick} className={`w-full flex items-center gap-6 px-9 py-6 rounded-[28px] text-[13px] font-black uppercase tracking-[0.2em] transition-all duration-500 relative group ${active ? 'bg-indigo-600 text-white shadow-[0_20px_40px_rgba(79,70,229,0.3)] translate-x-4' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}>
    <div className={`transition-transform duration-500 ${active ? 'scale-125' : 'group-hover:scale-125'}`}>{icon}</div>
    {label}
    {active && <div className="absolute right-8 w-2 h-2 rounded-full bg-white animate-pulse shadow-[0_0_10px_white]"></div>}
  </button>
);

const BentoStat: React.FC<{ label: string; value: string | number; subText: string; icon: React.ReactNode; color: string }> = ({ label, value, subText, icon, color }) => (
  <div className="bg-white p-10 rounded-[56px] shadow-2xl shadow-slate-200/10 border border-slate-200/60 flex items-center justify-between group hover:border-indigo-400 hover:-translate-y-3 transition-all duration-700 relative overflow-hidden">
    <div className={`absolute -top-12 -right-12 w-48 h-48 bg-${color}-100 rounded-full blur-[80px] opacity-0 group-hover:opacity-100 transition-opacity duration-1000`}></div>
    <div className="relative z-10">
      <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.4em] mb-3 leading-none">{label}</p>
      <h4 className="text-4xl font-black text-slate-900 tracking-tighter mb-2 leading-none">{value}</h4>
      <p className="text-slate-300 text-[9px] font-bold uppercase tracking-[0.3em] leading-none">{subText}</p>
    </div>
    <div className={`w-16 h-16 rounded-[26px] bg-slate-50 text-slate-400 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white group-hover:rotate-12 group-hover:shadow-2xl group-hover:shadow-indigo-600/30 transition-all duration-500 relative z-10 border border-slate-100 group-hover:border-transparent`}>
      {React.isValidElement(icon) ? React.cloneElement(icon as React.ReactElement<any>, { size: 32 }) : icon}
    </div>
  </div>
);

const PolicyBadge: React.FC<{ label: string, value: string, icon: React.ReactNode }> = ({ label, value, icon }) => (
  <div className="flex justify-between items-center py-5 border-b border-white/5 group/policy cursor-default">
    <div className="flex items-center gap-3">
      <div className="text-indigo-400 group-hover/policy:scale-110 transition-transform">{icon}</div>
      <span className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-500 group-hover/policy:text-indigo-400 transition-colors">{label}</span>
    </div>
    <span className="text-xs font-black uppercase tracking-tighter text-slate-300">{value}</span>
  </div>
);

const ModernInput: React.FC<{ label: string, type?: string, value: any, onChange: (v: string) => void, required?: boolean, placeholder?: string }> = ({ label, type = 'text', value, onChange, required, placeholder }) => (
  <div className="space-y-4 group">
    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] ml-2 group-focus-within:text-indigo-600 transition-colors">{label}</label>
    <input required={required} type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full bg-slate-50 border-3 border-slate-100 rounded-[28px] px-10 py-6 outline-none focus:border-indigo-600 focus:bg-white font-black text-slate-900 transition-all placeholder:opacity-20 shadow-inner text-base" />
  </div>
);

export default App;
