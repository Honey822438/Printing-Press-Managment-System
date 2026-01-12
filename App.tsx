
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
  Menu,
  Sun,
  Moon,
  Sparkles,
  Coffee,
  CheckCircle2
} from 'lucide-react';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [advances, setAdvances] = useState<AdvanceRecord[]>([]);
  const [config, setConfig] = useState<SystemConfig>(DEFAULT_CONFIG);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'attendance' | 'employees' | 'salary'>('dashboard');
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  
  const [selectedDate, setSelectedDate] = useState<string>(getDateKey());
  
  const [showAddForm, setShowAddForm] = useState(false);
  const [showAdvanceModal, setShowAdvanceModal] = useState<{empId: string} | null>(null);
  const [advanceAmount, setAdvanceAmount] = useState<number>(0);
  const [advanceReason, setAdvanceReason] = useState('');
  
  const [newEmp, setNewEmp] = useState<Partial<Employee>>({
    name: '',
    role: '',
    baseSalary: 30000,
    teaAllowance: 300
  });

  const [needsFinalization, setNeedsFinalization] = useState(false);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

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

  const handleSaveDailyRecord = async (employeeId: string, entryTime: string, exitTime: string, teaTakenCount: number) => {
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
      teaTakenCount,
      isOvertime: duration > 9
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
      reason: advanceReason || 'Advance Payment'
    };

    await db.addAdvance(newAdvance);
    setAdvances(prev => [...prev, newAdvance]);
    setShowAdvanceModal(null);
    setAdvanceAmount(0);
    setAdvanceReason('');
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmp.name || !newEmp.role) return;

    const employee: Employee = {
      id: `emp_${Date.now()}`,
      name: newEmp.name!,
      role: newEmp.role!,
      baseSalary: Number(newEmp.baseSalary) || 30000,
      hourlyRate: (Number(newEmp.baseSalary) || 30000) / 30 / 9, 
      otRate: (Number(newEmp.baseSalary) || 30000) / 30 / 6, 
      teaAllowance: Number(newEmp.teaAllowance) || 300,
      pendingHours: 0,
      status: EmployeeStatus.OFF,
      dailyTeaTaken: false
    };

    await db.saveEmployee(employee);
    setEmployees(prev => [...prev, employee]);
    setNewEmp({ name: '', role: '', baseSalary: 30000, teaAllowance: 300 });
    setShowAddForm(false);
  };

  const payrollStats = useMemo(() => {
    const stats: Record<string, any> = {};
    employees.forEach(emp => {
      const dailyWage = emp.baseSalary / 30; 
      const otRatePerHour = dailyWage / 6;   
      const stdRatePerHour = dailyWage / 9;   
      
      stats[emp.id] = { totalHours: 0, totalOT: 0, otBonus: 0, teaBenefits: 0, basicPay: 0, advancesTotal: 0, individualLogs: [], advanceLogs: [] };
      const empRecs = records.filter(r => r.employeeId === emp.id).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
      const empAdvs = advances.filter(a => a.employeeId === emp.id);
      
      empAdvs.forEach(a => { stats[emp.id].advancesTotal += a.amount; stats[emp.id].advanceLogs.push(a); });
      empRecs.forEach(r => {
        stats[emp.id].individualLogs.push(r);
        stats[emp.id].totalHours += r.duration;
        
        const ot = Math.max(0, r.duration - 9);
        if (ot > 0) {
          stats[emp.id].totalOT += ot;
          stats[emp.id].otBonus += ot * otRatePerHour;
          stats[emp.id].basicPay += dailyWage;
          
          const eligibleTeas = Math.floor(ot / 4);
          const takenTeas = r.teaTakenCount || 0;
          const unusedTeas = Math.max(0, eligibleTeas - takenTeas);
          stats[emp.id].teaBenefits += (unusedTeas * emp.teaAllowance);
        } else {
          stats[emp.id].basicPay += (r.duration * stdRatePerHour);
        }
      });
    });
    return stats;
  }, [employees, records, advances]);

  const dashboardMetrics = useMemo(() => {
    const loggedToday = records.filter(r => r.dateKey === selectedDate).length;
    let totalOT = 0, totalGross = 0, totalAdvances = 0;
    employees.forEach(emp => {
      const s = payrollStats[emp.id] || { totalOT: 0, basicPay: 0, otBonus: 0, teaBenefits: 0, advancesTotal: 0 };
      totalOT += s.totalOT;
      totalGross += s.basicPay + s.otBonus + s.teaBenefits;
      totalAdvances += s.advancesTotal;
    });
    return { loggedToday, totalOT, totalGross, totalAdvances };
  }, [employees, records, payrollStats, selectedDate]);

  const handleExportPDF = () => {
    const doc = new jsPDF();
    const now = new Date();
    const monthYear = now.toLocaleString('default', { month: 'long', year: 'numeric' });
    const dateStr = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    
    // Header Style
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, 210, 50, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(26);
    doc.text('BOSS PRINT', 20, 25);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('ENTERPRISE WORKFORCE SOLUTIONS', 20, 32);
    
    doc.setFontSize(14);
    doc.text('MONTHLY SETTLEMENT LEDGER', 120, 25);
    doc.setFontSize(10);
    doc.text(`PERIOD: ${monthYear.toUpperCase()}`, 120, 32);
    doc.text(`GENERATED: ${dateStr}`, 120, 38);

    // Table Header
    let y = 65;
    const columns = [
      { header: 'Employee', x: 20 },
      { header: 'Base Pay', x: 75 },
      { header: 'OT Hours', x: 100 },
      { header: 'OT Bonus', x: 125 },
      { header: 'Advances', x: 160 },
      { header: 'Net Total', x: 185 },
    ];

    doc.setFillColor(248, 250, 252); // slate-50
    doc.rect(15, y - 8, 180, 10, 'F');
    doc.setTextColor(100, 116, 139); // slate-500
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    
    columns.forEach(col => {
      doc.text(col.header, col.x, y - 1, { align: col.x > 150 ? 'right' : 'left' });
    });

    y += 10;
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);

    employees.forEach((emp, index) => {
      if (y > 270) { doc.addPage(); y = 20; }
      const s = payrollStats[emp.id];
      const gross = s.basicPay + s.otBonus + s.teaBenefits;
      const net = gross - s.advancesTotal;

      doc.setFont('helvetica', 'bold');
      doc.text(emp.name.toUpperCase(), 20, y);
      doc.setFont('helvetica', 'normal');
      doc.text(`Rs. ${Math.round(s.basicPay).toLocaleString()}`, 75, y);
      doc.text(`${s.totalOT.toFixed(1)}h`, 100, y);
      
      doc.setTextColor(79, 70, 229); // indigo-600
      doc.text(`Rs. ${Math.round(s.otBonus).toLocaleString()}`, 125, y);
      
      doc.setTextColor(225, 29, 72); // rose-600
      doc.text(`-Rs. ${s.advancesTotal.toLocaleString()}`, 160, y, { align: 'right' });
      
      doc.setTextColor(5, 150, 105); // emerald-600
      doc.setFont('helvetica', 'bold');
      doc.text(`Rs. ${Math.round(net).toLocaleString()}`, 185, y, { align: 'right' });
      
      doc.setTextColor(15, 23, 42);
      y += 12;
      
      // Divider line
      doc.setDrawColor(241, 245, 249);
      doc.line(15, y - 8, 195, y - 8);
    });

    // Summary Box
    y += 10;
    doc.setFillColor(15, 23, 42);
    doc.rect(120, y, 75, 30, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.text('GRAND DISBURSEMENT', 125, y + 10);
    doc.setFontSize(18);
    doc.text(`Rs. ${Math.round(dashboardMetrics.totalGross - dashboardMetrics.totalAdvances).toLocaleString()}`, 125, y + 22);

    doc.save(`BOSS_PRINT_REPORT_${monthYear.replace(' ', '_')}.pdf`);
  };

  if (isLoading) return (
    <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center gap-4">
      <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-indigo-400 font-black text-[10px] uppercase tracking-[0.4em] animate-pulse">Initializing System</p>
    </div>
  );

  if (!currentUser) return <AuthUI onLoginSuccess={user => setCurrentUser(user)} />;

  const handleTabChange = (tab: typeof activeTab) => { setActiveTab(tab); setIsSidebarOpen(false); };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f8fafc] dark:bg-[#020617] text-slate-900 dark:text-slate-100 transition-colors duration-500 font-sans selection:bg-indigo-500/30">
      
      {/* Dynamic Background Shine */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-500/10 dark:bg-indigo-500/5 blur-[120px] rounded-full animate-pulse-slow"></div>
        <div className="absolute top-1/2 -right-24 w-80 h-80 bg-emerald-500/10 dark:bg-emerald-500/5 blur-[120px] rounded-full animate-pulse-slow delay-700"></div>
      </div>

      {/* Sidebar Navigation */}
      <aside className={`fixed lg:sticky top-0 left-0 bottom-0 w-80 bg-[#020617] dark:bg-slate-950 text-white flex flex-col z-[55] transition-all duration-700 transform border-r border-white/5 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="p-10 flex-1">
          <div className="flex items-center gap-4 mb-20 group cursor-default">
            <div className="p-3 bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-2xl shadow-xl shadow-indigo-600/20 group-hover:rotate-12 transition-transform duration-500">
              <Zap size={24} className="fill-white" />
            </div>
            <div>
              <h1 className="font-black text-2xl tracking-tighter uppercase leading-none">BOSS<span className="text-indigo-400">PRINT</span></h1>
              <p className="text-[9px] text-slate-500 font-black uppercase tracking-[0.4em] mt-2">v5.4 PRO</p>
            </div>
          </div>
          <nav className="space-y-3">
            <NavItem active={activeTab === 'dashboard'} icon={<LayoutDashboard size={20} />} label="Summary" onClick={() => handleTabChange('dashboard')} />
            <NavItem active={activeTab === 'attendance'} icon={<Timer size={20} />} label="Attendance" onClick={() => handleTabChange('attendance')} />
            <NavItem active={activeTab === 'employees'} icon={<UserCheck size={20} />} label="Registry" onClick={() => handleTabChange('employees')} />
            <NavItem active={activeTab === 'salary'} icon={<Wallet size={20} />} label="Settlements" onClick={() => handleTabChange('salary')} />
          </nav>
        </div>

        <div className="p-10 space-y-6">
          <div className="p-6 bg-white/5 border border-white/10 rounded-3xl flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center font-black text-xs text-indigo-400 border border-white/5 shadow-inner">
              {currentUser.username.charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="text-[10px] font-black uppercase tracking-widest text-white truncate">{currentUser.username}</p>
              <p className="text-[8px] text-slate-500 font-bold uppercase tracking-[0.2em]">{currentUser.role}</p>
            </div>
          </div>
          
          <div className="flex gap-3">
            <button onClick={() => setIsDarkMode(!isDarkMode)} className="flex-1 flex items-center justify-center p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-slate-300">
              {isDarkMode ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} className="text-indigo-400" />}
            </button>
            <button onClick={() => { sessionStorage.removeItem('print_user'); setCurrentUser(null); }} className="flex-1 flex items-center justify-center p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 hover:bg-rose-500/20 transition-all">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Area */}
      <main className="flex-1 p-6 md:p-12 lg:p-16 relative z-10 overflow-y-auto">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8 mb-16">
          <div className="space-y-4 animate-in fade-in slide-in-from-left-8 duration-700">
            <div className="flex items-center gap-3">
              <Sparkles size={14} className="text-indigo-500 animate-pulse" />
              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-[0.4em]">{getDateKey()}</p>
            </div>
            <h2 className="text-5xl lg:text-6xl font-black tracking-tighter text-[#0f172a] dark:text-white uppercase leading-none">{activeTab}</h2>
          </div>
          
          <div className="flex gap-4 w-full md:w-auto animate-in fade-in slide-in-from-right-8 duration-700">
             {activeTab === 'attendance' && (
               <div className="flex items-center bg-white dark:bg-slate-900/50 backdrop-blur-xl border border-slate-200/60 dark:border-white/5 rounded-3xl p-1.5 shadow-xl shadow-slate-200/50 dark:shadow-none w-full">
                  <button onClick={() => { const c = new Date(selectedDate); c.setDate(c.getDate()-1); setSelectedDate(getDateKey(c.getTime())); }} className="p-4 text-slate-400 hover:text-indigo-500 transition-colors"><ChevronLeft size={20} /></button>
                  <div className="px-6 border-x border-slate-100 dark:border-white/5 flex items-center gap-3">
                    <Calendar size={16} className="text-indigo-500" />
                    <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="font-black text-[11px] uppercase text-center bg-transparent w-full outline-none dark:text-white cursor-pointer" />
                  </div>
                  <button onClick={() => { const c = new Date(selectedDate); c.setDate(c.getDate()+1); setSelectedDate(getDateKey(c.getTime())); }} className="p-4 text-slate-400 hover:text-indigo-500 transition-colors"><ChevronRight size={20} /></button>
               </div>
             )}
             {activeTab === 'employees' && (
               <button onClick={() => setShowAddForm(true)} className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white px-10 py-5 rounded-[24px] font-black text-[10px] uppercase tracking-[0.3em] shadow-2xl shadow-indigo-600/30 hover:scale-105 active:scale-95 transition-all flex items-center gap-4">
                 <Plus size={18} className="stroke-[3]" /> Add Staff
               </button>
             )}
          </div>
        </header>

        {activeTab === 'dashboard' && (
           <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              <BentoStat label="Staff Active" value={dashboardMetrics.loggedToday} icon={<Users />} color="indigo" />
              <BentoStat label="Monthly OT" value={`${dashboardMetrics.totalOT.toFixed(1)}h`} icon={<Timer />} color="emerald" />
              <BentoStat label="Advances" value={`Rs. ${dashboardMetrics.totalAdvances.toLocaleString()}`} icon={<Banknote />} color="rose" />
              <BentoStat label="Est. Liability" value={`Rs. ${Math.round(dashboardMetrics.totalGross - dashboardMetrics.totalAdvances).toLocaleString()}`} icon={<Calculator />} color="slate" />
           </div>
        )}

        <section className="mt-8">
          {activeTab === 'attendance' && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-10">
              {employees.map((emp, idx) => (
                <div key={emp.id} className="animate-in fade-in slide-in-from-bottom-8 duration-700" style={{ animationDelay: `${idx * 100}ms` }}>
                  <EmployeeCard 
                    employee={emp} 
                    existingRecord={records.find(r => r.employeeId === emp.id && r.dateKey === selectedDate)} 
                    onSaveRecord={handleSaveDailyRecord}
                    onAddAdvance={(empId) => setShowAdvanceModal({empId})}
                  />
                </div>
              ))}
              {employees.length === 0 && (
                <div className="col-span-full py-32 flex flex-col items-center justify-center gap-6 opacity-20">
                  <Users size={80} />
                  <p className="font-black uppercase tracking-[0.5em] text-sm text-center">No staff found in registry</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'employees' && (
            <div className="bg-white dark:bg-slate-900/40 backdrop-blur-2xl rounded-[48px] border border-slate-200/60 dark:border-white/5 shadow-2xl shadow-slate-200/50 dark:shadow-none overflow-hidden">
               <div className="overflow-x-auto">
                 <table className="w-full text-left min-w-[800px]">
                    <thead className="bg-slate-50/50 dark:bg-slate-800/50 text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-white/5">
                      <tr>
                        <th className="px-12 py-8">Staff Member</th>
                        <th className="px-12 py-8">Role</th>
                        <th className="px-12 py-8">Tea Allow.</th>
                        <th className="px-12 py-8">Monthly Base</th>
                        <th className="px-12 py-8 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                      {employees.map(emp => (
                        <tr key={emp.id} className="group hover:bg-slate-50/50 dark:hover:bg-white/5 transition-all">
                          <td className="px-12 py-10">
                            <div className="flex items-center gap-5">
                              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-black text-slate-400 group-hover:bg-indigo-500 group-hover:text-white transition-all duration-500">{emp.name.charAt(0)}</div>
                              <p className="font-black text-lg tracking-tight uppercase dark:text-slate-200">{emp.name}</p>
                            </div>
                          </td>
                          <td className="px-12 py-10 text-xs font-black uppercase tracking-widest text-slate-500">{emp.role}</td>
                          <td className="px-12 py-10">
                            <div className="flex items-center gap-2">
                              <Coffee size={14} className="text-amber-500" />
                              <p className="text-xs font-bold text-amber-600">Rs. {emp.teaAllowance}</p>
                            </div>
                          </td>
                          <td className="px-12 py-10">
                            <p className="font-black text-xl text-indigo-600 dark:text-indigo-400">Rs. {emp.baseSalary.toLocaleString()}</p>
                          </td>
                          <td className="px-12 py-10 text-right">
                            <button onClick={() => db.deleteEmployee(emp.id).then(() => setEmployees(e => e.filter(x => x.id !== emp.id)))} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl text-slate-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all"><Trash2 size={20}/></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                 </table>
               </div>
            </div>
          )}

          {activeTab === 'salary' && (
            <div className="bg-white dark:bg-slate-900/40 backdrop-blur-2xl rounded-[48px] border border-slate-200/60 dark:border-white/5 shadow-2xl shadow-slate-200/50 dark:shadow-none overflow-hidden">
               <div className="p-12 border-b border-slate-100 dark:border-white/5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
                  <div className="space-y-1">
                    <h3 className="text-2xl font-black uppercase tracking-tighter">Settlement Ledger</h3>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Monthly Detailed Breakdown</p>
                  </div>
                  <button onClick={handleExportPDF} className="w-full sm:w-auto px-8 py-5 bg-[#020617] dark:bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-4 shadow-xl active:scale-95 transition-all">
                    <Download size={18}/> Generate Detailed Report
                  </button>
               </div>
               <div className="overflow-x-auto">
                 <table className="w-full text-left min-w-[1000px]">
                    <thead className="bg-slate-50/50 dark:bg-slate-800/50 text-[9px] font-black uppercase text-slate-400 dark:text-slate-500">
                      <tr>
                        <th className="px-12 py-6">Staff Member</th>
                        <th className="px-8 py-6">Base Pay</th>
                        <th className="px-8 py-6">OT Hours</th>
                        <th className="px-8 py-6">OT Bonus</th>
                        <th className="px-8 py-6 text-rose-500">Advances (-)</th>
                        <th className="px-12 py-6">Net Payable</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                      {employees.map(emp => {
                        const s = payrollStats[emp.id] || { basicPay: 0, totalOT: 0, otBonus: 0, teaBenefits: 0, advancesTotal: 0 };
                        const gross = s.basicPay + s.otBonus + s.teaBenefits;
                        const net = gross - s.advancesTotal;
                        return (
                          <tr key={emp.id} className="hover:bg-slate-50/30 dark:hover:bg-white/5 transition-all group">
                            <td className="px-12 py-10">
                              <p className="font-black uppercase text-slate-900 dark:text-slate-200">{emp.name}</p>
                              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Personnel Record</p>
                            </td>
                            <td className="px-8 py-10 font-bold text-slate-600 dark:text-slate-400">Rs. {Math.round(s.basicPay).toLocaleString()}</td>
                            <td className="px-8 py-10">
                              <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-lg font-black text-xs">
                                {s.totalOT.toFixed(1)}h
                              </span>
                            </td>
                            <td className="px-8 py-10">
                              <p className="font-black text-indigo-600 dark:text-indigo-400">Rs. {Math.round(s.otBonus).toLocaleString()}</p>
                              {s.teaBenefits > 0 && <p className="text-[8px] font-black text-amber-600 uppercase mt-1">+{Math.round(s.teaBenefits)} Tea Benefit</p>}
                            </td>
                            <td className="px-8 py-10 text-rose-500 font-bold">
                              -Rs. {s.advancesTotal.toLocaleString()}
                            </td>
                            <td className="px-12 py-10">
                              <span className="inline-block px-6 py-4 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-3xl font-black text-xl shadow-inner group-hover:scale-105 transition-transform duration-300">
                                Rs. {Math.round(net).toLocaleString()}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                 </table>
               </div>
            </div>
          )}
        </section>

        {/* Modal: Add Employee */}
        {showAddForm && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
             <div className="bg-white dark:bg-slate-900 p-12 rounded-[56px] w-full max-w-2xl relative border border-slate-100 dark:border-white/5 shadow-2xl">
                <button onClick={() => setShowAddForm(false)} className="absolute top-10 right-10 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-rose-500 transition-colors"><X size={20}/></button>
                <div className="flex items-center gap-4 mb-10">
                  <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-600/30">
                    <UserCheck size={28} />
                  </div>
                  <div>
                    <h3 className="text-3xl font-black uppercase tracking-tighter dark:text-white">Staff Onboarding</h3>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Register New Fleet Member</p>
                  </div>
                </div>
                <form onSubmit={handleAddEmployee} className="space-y-8">
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <FormInput label="Full Name" required value={newEmp.name} onChange={e => setNewEmp({...newEmp, name: e.target.value})} placeholder="e.g. Michael Smith" />
                      <FormInput label="Designation" required value={newEmp.role} onChange={e => setNewEmp({...newEmp, role: e.target.value})} placeholder="e.g. Press Operator" />
                      <FormInput label="Tea Allowance (Rs.)" type="number" required value={newEmp.teaAllowance} onChange={e => setNewEmp({...newEmp, teaAllowance: Number(e.target.value)})} />
                      <FormInput label="Base Salary (Rs.)" type="number" required value={newEmp.baseSalary} onChange={e => setNewEmp({...newEmp, baseSalary: Number(e.target.value)})} />
                   </div>
                   <button type="submit" className="w-full p-8 bg-indigo-600 hover:bg-indigo-500 text-white rounded-[32px] font-black uppercase tracking-[0.4em] text-[11px] shadow-2xl shadow-indigo-600/30 transition-all hover:scale-[1.02] active:scale-[0.98]">Confirm Personnel Registry</button>
                </form>
             </div>
          </div>
        )}

        {/* Modal: Advance */}
        {showAdvanceModal && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
             <div className="bg-white dark:bg-slate-900 p-12 rounded-[56px] w-full max-w-lg border border-slate-100 dark:border-white/5 shadow-2xl">
                <div className="flex items-center gap-4 mb-10">
                  <div className="w-14 h-14 bg-rose-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-rose-600/30">
                    <Banknote size={28} />
                  </div>
                  <div>
                    <h3 className="text-3xl font-black uppercase tracking-tighter dark:text-white">Disbursement</h3>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Issue Advance Payment</p>
                  </div>
                </div>
                <div className="space-y-8">
                   <div className="space-y-4">
                     <label className="block text-[10px] font-black uppercase text-slate-400 tracking-widest ml-4">Disbursement Amount (Rs.)</label>
                     <input type="number" value={advanceAmount} onChange={e => setAdvanceAmount(Number(e.target.value))} className="w-full p-10 text-6xl font-black bg-slate-50 dark:bg-slate-950 border-2 border-slate-100 dark:border-white/5 rounded-[40px] text-rose-600 outline-none focus:border-rose-500 transition-all text-center" autoFocus />
                   </div>
                   <FormInput label="Memo" placeholder="Purpose of advance..." value={advanceReason} onChange={e => setAdvanceReason(e.target.value)} />
                   <div className="flex gap-4">
                      <button onClick={() => setShowAdvanceModal(null)} className="flex-1 p-6 bg-slate-100 dark:bg-slate-800 font-black uppercase text-[10px] tracking-widest text-slate-500 rounded-3xl hover:bg-slate-200 transition-all">Cancel</button>
                      <button onClick={handleAddAdvance} className="flex-1 p-6 bg-rose-600 text-white font-black uppercase text-[10px] tracking-widest rounded-3xl shadow-xl shadow-rose-600/20 hover:scale-[1.02] transition-all">Finalize Advance</button>
                   </div>
                </div>
             </div>
          </div>
        )}
      </main>
    </div>
  );
};

const NavItem: React.FC<{ active: boolean; icon: React.ReactNode; label: string; onClick: () => void }> = ({ active, icon, label, onClick }) => (
  <button onClick={onClick} className={`w-full flex items-center gap-5 px-8 py-5 rounded-[24px] text-[13px] font-black uppercase tracking-[0.2em] transition-all duration-500 relative group overflow-hidden ${active ? 'bg-white/5 text-white' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}>
    {active && <div className="absolute inset-y-0 left-0 w-1.5 bg-indigo-500 shadow-[0_0_20px_rgba(99,102,241,0.5)]"></div>}
    <span className={`${active ? 'text-indigo-400' : 'group-hover:text-indigo-300'} transition-colors duration-500`}>{icon}</span>
    {label}
  </button>
);

const BentoStat: React.FC<{ label: string; value: string | number; icon: React.ReactNode; color: string }> = ({ label, value, icon, color }) => (
  <div className="bg-white dark:bg-slate-900/40 backdrop-blur-2xl p-10 rounded-[48px] shadow-sm border border-slate-200/60 dark:border-white/5 flex justify-between items-center group hover:scale-[1.02] transition-all duration-500">
    <div className="space-y-1">
      <p className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-[0.3em]">{label}</p>
      <h4 className="text-4xl font-black dark:text-white tracking-tighter leading-none">{value}</h4>
    </div>
    <div className={`p-5 rounded-3xl bg-slate-50 dark:bg-slate-800 text-slate-400 group-hover:bg-indigo-500 group-hover:text-white transition-all duration-700 shadow-inner`}>{icon}</div>
  </div>
);

const FormInput: React.FC<{ label: string; placeholder?: string; type?: string; required?: boolean; value: any; onChange: (e: any) => void }> = ({ label, placeholder, type = 'text', required, value, onChange }) => (
  <div className="space-y-3">
    <label className="block text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest ml-4">{label}</label>
    <input required={required} type={type} placeholder={placeholder} value={value} onChange={onChange} className="w-full p-5 bg-slate-50 dark:bg-slate-950 border-2 border-slate-100 dark:border-white/5 rounded-3xl outline-none focus:border-indigo-600 dark:text-white transition-all font-bold placeholder:text-slate-300 dark:placeholder:text-slate-700" />
  </div>
);

export default App;
