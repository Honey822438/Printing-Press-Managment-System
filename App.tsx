
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Employee, 
  AttendanceRecord, 
  EmployeeStatus, 
  SystemConfig,
  User,
  AdvanceRecord,
  CashbookEntry,
  ClientOrder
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
  Download,
  X,
  Check,
  Zap,
  LayoutDashboard,
  Wallet,
  Menu,
  Sun,
  Moon,
  Sparkles,
  Printer,
  Layers,
  Briefcase,
  ArrowUpRight,
  ArrowDownLeft,
  CreditCard,
  Target,
  Search,
  IndianRupee,
  FileText,
  Edit2,
  UserX
} from 'lucide-react';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [advances, setAdvances] = useState<AdvanceRecord[]>([]);
  const [cashbook, setCashbook] = useState<CashbookEntry[]>([]);
  const [orders, setOrders] = useState<ClientOrder[]>([]);
  const [activeTab, setActiveTab] = useState<'home' | 'dashboard' | 'attendance' | 'employees' | 'salary' | 'cashbook' | 'clients'>('home');
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  const [selectedDate, setSelectedDate] = useState<string>(getDateKey());
  
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditSalaryModal, setShowEditSalaryModal] = useState<Employee | null>(null);
  const [showAdvanceModal, setShowAdvanceModal] = useState<{empId: string} | null>(null);
  const [showCashbookModal, setShowCashbookModal] = useState(false);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [showAttendanceReportModal, setShowAttendanceReportModal] = useState(false);
  const [reportMonth, setReportMonth] = useState<string>(getDateKey().substring(0, 7));
  const [selectedOrderForPayment, setSelectedOrderForPayment] = useState<ClientOrder | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  
  const [advanceAmount, setAdvanceAmount] = useState<number>(0);
  const [newEntry, setNewEntry] = useState<Partial<CashbookEntry>>({ description: '', amount: 0, type: 'IN', source: 'GENERAL' });
  const [cashSourceType, setCashSourceType] = useState<'CLIENT' | 'OTHER'>('OTHER');
  const [newOrder, setNewOrder] = useState({ clientName: '', companyName: '', orderQuantity: 0, orderValue: 0 });
  const [newEmp, setNewEmp] = useState<Partial<Employee>>({ name: '', role: '', baseSalary: 30000, teaAllowance: 300 });

  const [editSalaryVal, setEditSalaryVal] = useState<number>(0);
  const [editTeaVal, setEditTeaVal] = useState<number>(0);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  useEffect(() => {
    const initApp = async () => {
      try {
        await db.init();
        const [loadedEmployees, loadedRecords, loadedAdvances, loadedCash, loadedOrders] = await Promise.all([
          db.getEmployees(),
          db.getRecords(),
          db.getAdvances(),
          db.getCashbook(),
          db.getClientOrders()
        ]);
        setEmployees(loadedEmployees);
        setRecords(loadedRecords);
        setAdvances(loadedAdvances);
        setCashbook(loadedCash);
        setOrders(loadedOrders);
        const savedUser = sessionStorage.getItem('print_user');
        if (savedUser) setCurrentUser(JSON.parse(savedUser));
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };
    initApp();
  }, []);

  // Completion logic for Attendance auto-advance
  const attendanceProgress = useMemo(() => {
    const dayRecords = records.filter(r => r.dateKey === selectedDate);
    // Count unique employees who have any record (Present or Absent) for this date
    const markedEmpIds = new Set(dayRecords.map(r => r.employeeId));
    return {
      marked: markedEmpIds.size,
      total: employees.length,
      isComplete: employees.length > 0 && markedEmpIds.size === employees.length
    };
  }, [records, selectedDate, employees]);

  // Trigger auto-advance to next day when attendance is fully marked
  useEffect(() => {
    if (activeTab === 'attendance' && attendanceProgress.isComplete) {
       const timer = setTimeout(() => {
         // Re-check condition before advancing to prevent race conditions during state updates
         const dayRecords = records.filter(r => r.dateKey === selectedDate);
         const markedEmpIds = new Set(dayRecords.map(r => r.employeeId));
         
         if (markedEmpIds.size === employees.length && employees.length > 0) {
           const current = new Date(selectedDate);
           current.setDate(current.getDate() + 1);
           setSelectedDate(getDateKey(current.getTime()));
         }
       }, 800); // Small delay to allow Admin to see the final checkmark before jumping
       return () => clearTimeout(timer);
    }
  }, [attendanceProgress.isComplete, activeTab, selectedDate, records, employees.length]);

  const handleUpdateSalary = async () => {
    if (!showEditSalaryModal) return;
    const updatedEmp: Employee = {
      ...showEditSalaryModal,
      baseSalary: editSalaryVal,
      teaAllowance: editTeaVal,
      hourlyRate: editSalaryVal / 30 / 9,
      otRate: editSalaryVal / 30 / 6
    };
    await db.saveEmployee(updatedEmp);
    setEmployees(prev => prev.map(e => e.id === updatedEmp.id ? updatedEmp : e));
    setShowEditSalaryModal(null);
  };

  const handleAddCashbookEntry = async () => {
    if (!newEntry.description || (newEntry.amount || 0) <= 0) return;
    
    const entry: CashbookEntry = { 
      id: `cash_${Date.now()}`, 
      date: selectedDate,
      description: newEntry.description || '',
      amount: newEntry.amount || 0,
      type: newEntry.type || 'IN',
      source: newEntry.source || 'GENERAL',
      clientOrderId: newEntry.clientOrderId
    };

    if (entry.clientOrderId) {
      const order = orders.find(o => o.id === entry.clientOrderId);
      if (order) {
        let newPaid = order.paidAmount;
        if (entry.type === 'IN') {
          newPaid += entry.amount;
        } else {
          newPaid -= entry.amount; 
        }
        const updatedOrder: ClientOrder = {
          ...order,
          paidAmount: newPaid,
          status: newPaid >= order.orderValue ? 'PAID' : 'PENDING'
        };
        await db.saveClientOrder(updatedOrder);
        setOrders(prev => prev.map(o => o.id === updatedOrder.id ? updatedOrder : o));
      }
    }

    await db.addCashbookEntry(entry);
    setCashbook(prev => [...prev, entry]);
    setShowCashbookModal(false);
    setNewEntry({ description: '', amount: 0, type: 'IN', source: 'GENERAL' });
    setCashSourceType('OTHER');
  };

  const handleMarkAbsent = async (empId: string) => {
    const existing = records.find(r => r.employeeId === empId && r.dateKey === selectedDate);
    
    if (existing && existing.isAbsent) {
      const newRec = { ...existing, isAbsent: false, duration: 0 };
      await db.addRecord(newRec);
      setRecords(prev => prev.map(r => r.id === newRec.id ? newRec : r));
    } else {
      const newRecord: AttendanceRecord = { 
        id: `rec_${empId}_${selectedDate}`, 
        employeeId: empId, 
        dateKey: selectedDate, 
        entryTime: '00:00', 
        exitTime: '00:00', 
        duration: 0, 
        teaTakenCount: 0, 
        isOvertime: false,
        isAbsent: true
      };
      await db.addRecord(newRecord);
      setRecords(prev => [...prev.filter(r => r.id !== newRecord.id), newRecord]);
    }
  };

  const handleAddOrder = async () => {
    if (!newOrder.clientName || newOrder.orderValue <= 0) return;
    const order: ClientOrder = { 
      ...newOrder, 
      id: `order_${Date.now()}`, 
      date: selectedDate, 
      status: 'PENDING', 
      paidAmount: 0 
    };
    await db.saveClientOrder(order);
    setOrders(prev => [...prev, order]);
    setShowOrderModal(false);
    setNewOrder({ clientName: '', companyName: '', orderQuantity: 0, orderValue: 0 });
  };

  const handleClientPayment = async () => {
    if (!selectedOrderForPayment || paymentAmount <= 0) return;
    
    const updatedOrder: ClientOrder = { 
      ...selectedOrderForPayment, 
      paidAmount: selectedOrderForPayment.paidAmount + paymentAmount,
      status: (selectedOrderForPayment.paidAmount + paymentAmount) >= selectedOrderForPayment.orderValue ? 'PAID' : 'PENDING'
    };
    
    await db.saveClientOrder(updatedOrder);
    setOrders(prev => prev.map(o => o.id === updatedOrder.id ? updatedOrder : o));
    
    const cashEntry: CashbookEntry = {
      id: `cash_payment_${Date.now()}`,
      date: selectedDate,
      description: `Payment Recv: ${updatedOrder.companyName}`,
      amount: paymentAmount,
      type: 'IN',
      source: 'CLIENT_PAYMENT',
      clientOrderId: updatedOrder.id
    };
    
    await db.addCashbookEntry(cashEntry);
    setCashbook(prev => [...prev, cashEntry]);
    setSelectedOrderForPayment(null);
    setPaymentAmount(0);
  };

  const handleAddEmployee = async () => {
    if (!newEmp.name || !newEmp.role) return;
    const emp: Employee = {
      id: `emp_${Date.now()}`,
      name: newEmp.name!,
      role: newEmp.role!,
      baseSalary: newEmp.baseSalary || 30000,
      teaAllowance: newEmp.teaAllowance || 300,
      hourlyRate: (newEmp.baseSalary || 30000) / 30 / 9,
      otRate: (newEmp.baseSalary || 30000) / 30 / 6,
      pendingHours: 0,
      status: EmployeeStatus.OFF,
      dailyTeaTaken: false,
    };
    await db.saveEmployee(emp);
    setEmployees(prev => [...prev, emp]);
    setShowAddForm(false);
    setNewEmp({ name: '', role: '', baseSalary: 30000, teaAllowance: 300 });
  };

  const handleAddAdvance = async () => {
    if (!showAdvanceModal || advanceAmount <= 0) return;
    const emp = employees.find(e => e.id === showAdvanceModal.empId);
    if (!emp) return;

    const advance: AdvanceRecord = {
      id: `adv_${Date.now()}`,
      employeeId: showAdvanceModal.empId,
      amount: advanceAmount,
      date: selectedDate,
      reason: 'Salary Advance'
    };

    const cashEntry: CashbookEntry = {
      id: `cash_adv_${Date.now()}`,
      date: selectedDate,
      description: `Advance Paid: ${emp.name}`,
      amount: advanceAmount,
      type: 'OUT',
      source: 'EXPENSE'
    };

    await db.addAdvance(advance);
    await db.addCashbookEntry(cashEntry);
    
    setAdvances(prev => [...prev, advance]);
    setCashbook(prev => [...prev, cashEntry]);
    
    setShowAdvanceModal(null);
    setAdvanceAmount(0);
  };

  const payrollStats = useMemo(() => {
    const stats: Record<string, any> = {};
    const monthPrefix = selectedDate.substring(0, 7); // Extract YYYY-MM
    
    employees.forEach(emp => {
      const dailyWage = emp.baseSalary / 30; 
      const otRatePerHour = dailyWage / 6;   
      const stdRatePerHour = dailyWage / 9;   
      stats[emp.id] = { totalHours: 0, totalOT: 0, otBonus: 0, teaBenefits: 0, basicPay: 0, advancesTotal: 0 };
      
      // Filter records and advances for the current employee and current month prefix
      const empRecs = records.filter(r => r.employeeId === emp.id && r.dateKey.startsWith(monthPrefix));
      const empAdvs = advances.filter(a => a.employeeId === emp.id && a.date.startsWith(monthPrefix));
      
      empAdvs.forEach(a => stats[emp.id].advancesTotal += a.amount);
      empRecs.forEach(r => {
        if (r.isAbsent) return; 

        stats[emp.id].totalHours += r.duration;
        const ot = Math.max(0, r.duration - 9);
        if (ot > 0) {
          stats[emp.id].totalOT += ot;
          stats[emp.id].otBonus += ot * otRatePerHour;
          stats[emp.id].basicPay += dailyWage;
          const eligibleTeas = Math.floor(ot / 4);
          const unusedTeas = Math.max(0, eligibleTeas - (r.teaTakenCount || 0));
          stats[emp.id].teaBenefits += (unusedTeas * emp.teaAllowance);
        } else if (r.duration > 0) {
          stats[emp.id].basicPay += (r.duration * stdRatePerHour);
        }
      });
    });
    return stats;
  }, [employees, records, advances, selectedDate]);

  const handleExportPayrollPDF = () => {
    const doc = new jsPDF('l', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const monthYear = selectedDate.substring(0, 7);
    
    doc.setFillColor('#4f46e5');
    doc.rect(0, 0, pageWidth, 40, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setTextColor('#ffffff');
    doc.setFontSize(24);
    doc.text('BOSS PRINT ENTERPRISE', 20, 25);
    doc.setFontSize(10);
    doc.text(`PAYROLL SETTLEMENT LEDGER • PERIOD: ${monthYear}`, 20, 33);
    
    let y = 55;
    doc.setFillColor('#f8fafc');
    doc.rect(15, y - 7, pageWidth - 30, 10, 'F');
    doc.setTextColor('#64748b');
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('OPERATOR', 20, y);
    doc.text('EARNED BASE', 60, y);
    doc.text('OT HRS', 90, y);
    doc.text('OT BONUS', 115, y);
    doc.text('TEA ALW', 145, y);
    doc.text('ADVANCES (-)', 180, y);
    doc.text('NET PAYABLE', pageWidth - 50, y);
    
    y += 10;
    doc.setTextColor('#0f172a');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    
    employees.forEach((emp, index) => {
      const s = payrollStats[emp.id] || { basicPay: 0, totalOT: 0, otBonus: 0, teaBenefits: 0, advancesTotal: 0 };
      const earnedBase = s.basicPay;
      const net = earnedBase + s.otBonus + s.teaBenefits - s.advancesTotal;
      if (index % 2 === 0) {
        doc.setFillColor('#fafafa');
        doc.rect(15, y - 6, pageWidth - 30, 10, 'F');
      }
      doc.setFont('helvetica', 'bold');
      doc.text(emp.name.toUpperCase(), 20, y);
      doc.setFont('helvetica', 'normal');
      doc.text(`Rs. ${Math.round(earnedBase).toLocaleString()}`, 60, y);
      doc.text(`${s.totalOT.toFixed(1)}h`, 90, y);
      doc.text(`Rs. ${Math.round(s.otBonus).toLocaleString()}`, 115, y);
      doc.text(`Rs. ${Math.round(s.teaBenefits).toLocaleString()}`, 145, y);
      doc.setTextColor('#e11d48');
      doc.text(`-Rs. ${s.advancesTotal.toLocaleString()}`, 180, y);
      doc.setTextColor('#059669');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(`Rs. ${Math.round(net).toLocaleString()}`, pageWidth - 50, y);
      doc.setTextColor('#0f172a');
      doc.setFontSize(9);
      y += 10;
      if (y > 180) { doc.addPage('a4', 'l'); y = 30; }
    });
    doc.save(`Payroll_Master_${monthYear}.pdf`);
  };

  const handleExportAttendancePDF = (employeeId: string) => {
    const emp = employees.find(e => e.id === employeeId);
    if (!emp) return;
    
    // 1. Filter records by the selected report month
    const monthPrefix = reportMonth;
    const empRecords = records
      .filter(r => r.employeeId === employeeId && r.dateKey.startsWith(monthPrefix))
      .sort((a,b) => b.dateKey.localeCompare(a.dateKey));
      
    // 2. Calculate local month-specific stats for report accuracy
    const dailyWage = emp.baseSalary / 30; 
    const otRatePerHour = dailyWage / 6;   
    const stdRatePerHour = dailyWage / 9;   
    const s = { totalHours: 0, totalOT: 0, otBonus: 0, teaBenefits: 0, basicPay: 0, advancesTotal: 0 };
    
    const empAdvs = advances.filter(a => a.employeeId === emp.id && a.date.startsWith(monthPrefix));
    empAdvs.forEach(a => s.advancesTotal += a.amount);
    
    empRecords.forEach(r => {
      if (r.isAbsent) return; 
      s.totalHours += r.duration;
      const ot = Math.max(0, r.duration - 9);
      if (ot > 0) {
        s.totalOT += ot;
        s.otBonus += ot * otRatePerHour;
        s.basicPay += dailyWage;
        const eligibleTeas = Math.floor(ot / 4);
        const unusedTeas = Math.max(0, eligibleTeas - (r.teaTakenCount || 0));
        s.teaBenefits += (unusedTeas * emp.teaAllowance);
      } else if (r.duration > 0) {
        s.basicPay += (r.duration * stdRatePerHour);
      }
    });

    const earnedBase = s.basicPay;
    const net = earnedBase + s.otBonus + s.teaBenefits - s.advancesTotal;
    
    // 3. Generate PDF Document
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    
    doc.setFillColor('#4f46e5');
    doc.rect(0, 0, pageWidth, 50, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setTextColor('#ffffff');
    doc.setFontSize(22);
    doc.text('PERSONNEL PERFORMANCE LEDGER', 20, 22);
    doc.setFontSize(10);
    doc.text(`BOSS PRINT ENTERPRISE • LOG PERIOD: ${monthPrefix}`, 20, 30);
    
    doc.setFillColor('#4338ca');
    doc.rect(15, 38, pageWidth - 30, 25, 'F');
    doc.setTextColor('#ffffff');
    doc.setFontSize(8);
    doc.text('EMPLOYEE NAME', 22, 45);
    doc.text('DESIGNATION', 80, 45);
    doc.text('BASE RATE (FULL)', 140, 45);
    
    doc.setFontSize(12);
    doc.text(emp.name.toUpperCase(), 22, 53);
    doc.text(emp.role.toUpperCase(), 80, 53);
    doc.text(`Rs. ${emp.baseSalary.toLocaleString()}/m`, 140, 53);
    
    let y = 75;
    doc.setFillColor('#f8fafc');
    doc.roundedRect(15, y, pageWidth - 30, 35, 3, 3, 'F');
    doc.setDrawColor('#e2e8f0');
    doc.roundedRect(15, y, pageWidth - 30, 35, 3, 3, 'S');
    
    doc.setTextColor('#64748b');
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL LOGGED HRS', 22, y + 10);
    doc.text('EARNED BASIC', 55, y + 10);
    doc.text('OT EARNINGS', 90, y + 10);
    doc.text('ADVANCES PAID', 125, y + 10);
    doc.text('NET PAYABLE', 165, y + 10);

    doc.setTextColor('#0f172a');
    doc.setFontSize(11);
    doc.text(`${s.totalHours.toFixed(1)}h`, 22, y + 22);
    doc.text(`Rs. ${Math.round(earnedBase).toLocaleString()}`, 55, y + 22);
    doc.text(`Rs. ${Math.round(s.otBonus).toLocaleString()}`, 90, y + 22);
    doc.setTextColor('#e11d48');
    doc.text(`Rs. ${s.advancesTotal.toLocaleString()}`, 125, y + 22);
    doc.setTextColor('#059669');
    doc.text(`Rs. ${Math.round(net).toLocaleString()}`, 165, y + 22);
    
    y = 125;
    doc.setFillColor('#1e293b');
    doc.rect(15, y - 7, pageWidth - 30, 10, 'F');
    doc.setTextColor('#ffffff');
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('DATE', 20, y);
    doc.text('STATUS', 50, y);
    doc.text('DURATION', 90, y);
    doc.text('OT STATUS', 130, y);
    doc.text('ALLOWANCE', 170, y);
    
    y += 10;
    doc.setTextColor('#0f172a');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    
    empRecords.forEach((r, index) => {
      const otHours = Math.max(0, r.duration - 9);
      const eligibleTeas = Math.floor(otHours / 4);
      const takenCount = r.teaTakenCount || 0;
      const teaBenefit = Math.max(0, eligibleTeas - takenCount) * emp.teaAllowance;

      if (index % 2 === 0) {
        doc.setFillColor('#fafafa');
        doc.rect(15, y - 6, pageWidth - 30, 10, 'F');
      }
      doc.text(r.dateKey, 20, y);
      
      if (r.isAbsent) {
        doc.setTextColor('#e11d48');
        doc.setFont('helvetica', 'bold');
        doc.text('ABSENT', 50, y);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor('#0f172a');
        doc.text('0.0h', 90, y);
        doc.text('--', 130, y);
        doc.text('--', 170, y);
      } else {
        doc.text(`${r.entryTime} - ${r.exitTime}`, 50, y);
        doc.text(`${r.duration.toFixed(1)}h`, 90, y);
        doc.text(r.isOvertime ? `OT (${otHours.toFixed(1)}h)` : '--', 130, y);
        
        if (teaBenefit > 0) {
          doc.setTextColor('#d97706');
          doc.setFont('helvetica', 'bold');
          doc.text(`Rs. ${teaBenefit}`, 170, y);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor('#0f172a');
        } else if (eligibleTeas > 0) {
          doc.setTextColor('#94a3b8');
          doc.text('Redeemed', 170, y);
          doc.setTextColor('#0f172a');
        } else {
          doc.text('--', 170, y);
        }
      }
      
      y += 10;
      if (y > 270) { 
        doc.addPage('a4', 'p'); 
        y = 30; 
        doc.setFillColor('#1e293b');
        doc.rect(15, y - 7, pageWidth - 30, 10, 'F');
        doc.setTextColor('#ffffff');
        doc.setFontSize(8);
        doc.text('DATE', 20, y);
        doc.text('STATUS', 50, y);
        doc.text('DURATION', 90, y);
        doc.text('OT STATUS', 130, y);
        doc.text('ALLOWANCE', 170, y);
        y += 10;
        doc.setTextColor('#0f172a');
        doc.setFontSize(9);
      }
    });
    
    doc.save(`${emp.name}_Performance_Ledger_${monthPrefix}.pdf`);
    setShowAttendanceReportModal(false);
  };

  const handleExportCashbookPDF = () => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const dayEntries = cashbook.filter(e => e.date === selectedDate);
    
    doc.setFillColor('#4f46e5');
    doc.rect(0, 0, pageWidth, 50, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setTextColor('#ffffff');
    doc.setFontSize(22);
    doc.text('CASH FLOW LEDGER', 20, 22);
    doc.setFontSize(10);
    doc.text(`BOSS PRINT ENTERPRISE • PERIOD: ${selectedDate}`, 20, 30);
    
    let y = 65;
    doc.setFillColor('#f8fafc');
    doc.roundedRect(15, y, pageWidth - 30, 35, 3, 3, 'F');
    doc.setDrawColor('#e2e8f0');
    doc.roundedRect(15, y, pageWidth - 30, 35, 3, 3, 'S');
    
    doc.setTextColor('#64748b');
    doc.setFontSize(8);
    doc.text('TOTAL INCOME', 25, y + 10);
    doc.text('TOTAL EXPENSE', 85, y + 10);
    doc.text('NET BALANCE', 145, y + 10);

    doc.setTextColor('#0f172a');
    doc.setFontSize(14);
    doc.text(`Rs. ${dailyCashStats.income.toLocaleString()}`, 25, y + 24);
    doc.setTextColor('#e11d48');
    doc.text(`Rs. ${dailyCashStats.expense.toLocaleString()}`, 85, y + 24);
    doc.setTextColor('#059669');
    doc.text(`Rs. ${dailyCashStats.balance.toLocaleString()}`, 145, y + 24);
    
    y = 115;
    doc.setFillColor('#1e293b');
    doc.rect(15, y - 7, pageWidth - 30, 10, 'F');
    doc.setTextColor('#ffffff');
    doc.setFontSize(8);
    doc.text('TRANSACTION DESCRIPTION', 20, y);
    doc.text('CATEGORY', 80, y);
    doc.text('TYPE', 130, y);
    doc.text('AMOUNT', 170, y);
    
    y += 10;
    doc.setTextColor('#0f172a');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    
    dayEntries.forEach((entry, index) => {
      if (index % 2 === 0) {
        doc.setFillColor('#fafafa');
        doc.rect(15, y - 6, pageWidth - 30, 10, 'F');
      }
      doc.text(entry.description.toUpperCase(), 20, y);
      doc.text((entry.source || 'GENERAL').toUpperCase(), 80, y);
      doc.text(entry.type === 'IN' ? 'CREDIT' : 'DEBIT', 130, y);
      
      if (entry.type === 'IN') {
        doc.setTextColor('#059669');
        doc.text(`+ Rs. ${entry.amount.toLocaleString()}`, 170, y);
      } else {
        doc.setTextColor('#e11d48');
        doc.text(`- Rs. ${entry.amount.toLocaleString()}`, 170, y);
      }
      doc.setTextColor('#0f172a');
      y += 10;
      if (y > 270) { doc.addPage(); y = 30; }
    });
    
    doc.save(`Cash_Ledger_${selectedDate}.pdf`);
  };

  const handleExportClientsPDF = () => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    
    const totalVal = orders.reduce((a, b) => a + b.orderValue, 0);
    const totalPaid = orders.reduce((a, b) => a + b.paidAmount, 0);
    const totalDebt = totalVal - totalPaid;

    doc.setFillColor('#0891b2');
    doc.rect(0, 0, pageWidth, 50, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setTextColor('#ffffff');
    doc.setFontSize(22);
    doc.text('CLIENT PORTFOLIO & RECEIVABLES', 20, 22);
    doc.setFontSize(10);
    doc.text(`BOSS PRINT ENTERPRISE • AGGREGATED PORTFOLIO LOG`, 20, 30);
    
    let y = 65;
    doc.setFillColor('#f8fafc');
    doc.roundedRect(15, y, pageWidth - 30, 35, 3, 3, 'F');
    doc.setDrawColor('#e2e8f0');
    doc.roundedRect(15, y, pageWidth - 30, 35, 3, 3, 'S');
    
    doc.setTextColor('#64748b');
    doc.setFontSize(8);
    doc.text('TOTAL CONTRACT VALUE', 25, y + 10);
    doc.text('COLLECTIONS RECEIVED', 85, y + 10);
    doc.text('OUTSTANDING DEBT', 145, y + 10);

    doc.setTextColor('#0f172a');
    doc.setFontSize(14);
    doc.text(`Rs. ${totalVal.toLocaleString()}`, 25, y + 24);
    doc.setTextColor('#059669');
    doc.text(`Rs. ${totalPaid.toLocaleString()}`, 85, y + 24);
    doc.setTextColor('#e11d48');
    doc.text(`Rs. ${totalDebt.toLocaleString()}`, 145, y + 24);
    
    y = 115;
    doc.setFillColor('#1e293b');
    doc.rect(15, y - 7, pageWidth - 30, 10, 'F');
    doc.setTextColor('#ffffff');
    doc.setFontSize(8);
    doc.text('ENTITY / CLIENT', 20, y);
    doc.text('QUANTITY', 80, y);
    doc.text('WORTH', 110, y);
    doc.text('PAID', 140, y);
    doc.text('STATUS', 170, y);
    
    y += 10;
    doc.setTextColor('#0f172a');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    
    orders.forEach((order, index) => {
      if (index % 2 === 0) {
        doc.setFillColor('#fafafa');
        doc.rect(15, y - 6, pageWidth - 30, 10, 'F');
      }
      doc.text(order.companyName.toUpperCase(), 20, y);
      doc.text(order.orderQuantity.toLocaleString(), 80, y);
      doc.text(`Rs. ${order.orderValue.toLocaleString()}`, 110, y);
      doc.text(`Rs. ${order.paidAmount.toLocaleString()}`, 140, y);
      
      if (order.status === 'PAID') {
        doc.setTextColor('#059669');
        doc.text('SETTLED', 170, y);
      } else {
        doc.setTextColor('#d97706');
        doc.text('PENDING', 170, y);
      }
      doc.setTextColor('#0f172a');
      y += 10;
      if (y > 270) { doc.addPage(); y = 30; }
    });
    
    doc.save(`Client_Portfolio_Report.pdf`);
  };

  const dailyCashStats = useMemo(() => {
    const dayEntries = cashbook.filter(e => e.date === selectedDate);
    const income = dayEntries.filter(e => e.type === 'IN').reduce((a, b) => a + b.amount, 0);
    const expense = dayEntries.filter(e => e.type === 'OUT').reduce((a, b) => a + b.amount, 0);
    return { income, expense, balance: income - expense };
  }, [cashbook, selectedDate]);

  const handleTabChange = (tab: typeof activeTab) => { 
    setActiveTab(tab); 
    setIsSidebarOpen(false); 
  };

  if (isLoading) return <div className="min-h-screen bg-[#020617] flex items-center justify-center"><div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div></div>;
  if (!currentUser) return <AuthUI onLoginSuccess={user => setCurrentUser(user)} />;

  return (
    <div className="min-h-screen flex flex-col bg-[#fcfcfd] dark:bg-[#020617] text-slate-900 dark:text-slate-100 font-sans transition-colors duration-500 overflow-x-hidden">
      
      {/* HEADER */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-[#020617]/80 backdrop-blur-xl border-b border-slate-200/60 dark:border-white/5 px-4 sm:px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => handleTabChange('home')}>
          <div className="p-2 bg-indigo-600 rounded-lg shadow-lg shadow-indigo-600/20"><Printer size={18} className="text-white" /></div>
          <h1 className="font-black text-base sm:text-lg uppercase tracking-tight">BOSS<span className="text-indigo-600 dark:text-indigo-400">PRINT</span></h1>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 transition-all">
            {isDarkMode ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} className="text-indigo-600" />}
          </button>
          <button onClick={() => setIsSidebarOpen(true)} className="p-2.5 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white flex items-center gap-2 shadow-xl">
            <Menu size={18} /><span className="hidden sm:inline font-black text-[10px] uppercase tracking-widest">Menu</span>
          </button>
        </div>
      </header>

      {/* SIDEBAR */}
      <div className={`fixed inset-0 z-[100] transition-opacity duration-500 ${isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
        <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-md" onClick={() => setIsSidebarOpen(false)}></div>
        <aside className={`absolute top-0 right-0 bottom-0 w-72 sm:w-80 bg-white dark:bg-[#020617] shadow-2xl transition-transform duration-500 transform ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full'}`}>
          <div className="p-6 sm:p-8 h-full flex flex-col">
            <div className="flex justify-between items-center mb-8">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Navigate</p>
              <button onClick={() => setIsSidebarOpen(false)} className="p-2 hover:text-rose-500 transition-colors"><X size={24}/></button>
            </div>
            <nav className="space-y-2 flex-1 overflow-y-auto no-scrollbar">
              <NavItem active={activeTab === 'home'} icon={<Sparkles size={18}/>} label="Home" onClick={() => handleTabChange('home')} />
              <NavItem active={activeTab === 'dashboard'} icon={<LayoutDashboard size={18}/>} label="Dashboard" onClick={() => handleTabChange('dashboard')} />
              <NavItem active={activeTab === 'attendance'} icon={<Timer size={18}/>} label="Attendance" onClick={() => handleTabChange('attendance')} />
              <NavItem active={activeTab === 'employees'} icon={<Users size={18}/>} label="Staff Registry" onClick={() => handleTabChange('employees')} />
              <NavItem active={activeTab === 'salary'} icon={<CreditCard size={18}/>} label="Payroll" onClick={() => handleTabChange('salary')} />
              <NavItem active={activeTab === 'cashbook'} icon={<Wallet size={18}/>} label="Cashbook" onClick={() => handleTabChange('cashbook')} />
              <NavItem active={activeTab === 'clients'} icon={<Briefcase size={18}/>} label="Clients" onClick={() => handleTabChange('clients')} />
            </nav>
            <button onClick={() => { sessionStorage.removeItem('print_user'); setCurrentUser(null); }} className="w-full p-4 bg-rose-500/10 text-rose-500 font-black text-[10px] uppercase tracking-widest rounded-2xl mt-8 mb-4">Sign Out</button>
          </div>
        </aside>
      </div>

      {/* MAIN CONTENT */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden">
        {activeTab === 'home' ? (
          <div className="relative min-h-[calc(100vh-80px)] flex flex-col items-center justify-center py-6 sm:py-10 px-4 sm:px-6">
            <div className="absolute inset-0 z-0 overflow-hidden">
              <div className="absolute inset-0 bg-cover bg-center transition-transform duration-[60s] scale-110 animate-slow-zoom" style={{ backgroundImage: `url('https://images.unsplash.com/photo-1562654501-a0ccc0af3fb1?auto=format&fit=crop&q=80&w=2500')` }} />
              <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-slate-900/60 to-slate-900/40" />
            </div>

            <div className="relative z-10 text-center space-y-8 sm:space-y-12 max-w-7xl w-full">
              <div className="space-y-4 px-4">
                <div className="inline-flex items-center gap-2 px-6 py-2 bg-white/5 backdrop-blur-xl border border-white/20 rounded-full animate-in fade-in slide-in-from-top-4 duration-700">
                  <Layers size={16} className="text-cyan-400" />
                  <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white">Advanced Control</span>
                </div>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tightest leading-tight text-white uppercase drop-shadow-2xl">
                  Welcome to<br/>
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-magenta-400 to-yellow-400">Printing Press</span>
                </h2>
              </div>

              <div className="w-full overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory flex gap-4 sm:gap-6 px-4 py-8 items-center justify-start lg:justify-center">
                <HomeCard icon={<LayoutDashboard size={40}/>} label="DASHBOARD" onClick={() => handleTabChange('dashboard')} color="cyan" />
                <HomeCard icon={<Timer size={40}/>} label="LOG SHIFTS" onClick={() => handleTabChange('attendance')} color="magenta" />
                <HomeCard icon={<Users size={40}/>} label="STAFF" onClick={() => handleTabChange('employees')} color="yellow" />
                <HomeCard icon={<CreditCard size={40}/>} label="PAYROLL" onClick={() => handleTabChange('salary')} color="black" />
                <HomeCard icon={<Wallet size={40}/>} label="CASHBOOK" onClick={() => handleTabChange('cashbook')} color="red" />
                <HomeCard icon={<Briefcase size={40}/>} label="CLIENTS" onClick={() => handleTabChange('clients')} color="blue" />
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 sm:p-6 md:p-8 space-y-6 sm:space-y-8 max-w-screen-xl mx-auto">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
              <div className="space-y-2 text-left w-full md:w-auto">
                <p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400 flex items-center gap-2">
                  <Target size={14} className="text-indigo-600 animate-pulse" />
                  Terminal • {selectedDate}
                </p>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tighter text-slate-900 dark:text-white uppercase leading-none">{activeTab}</h2>
              </div>
              
              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                 {activeTab === 'cashbook' && (
                   <div className="flex gap-2 w-full md:w-auto">
                     <button onClick={() => setShowCashbookModal(true)} className="flex-1 md:flex-none justify-center bg-rose-600 text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg flex items-center gap-2 hover:scale-105 transition-all">
                       <Plus size={16} /> Add Entry
                     </button>
                     <button onClick={handleExportCashbookPDF} className="flex-1 md:flex-none justify-center bg-slate-800 text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg flex items-center gap-2 hover:scale-105 transition-all">
                       <Download size={16} /> Export
                     </button>
                   </div>
                 )}
                 {activeTab === 'attendance' && (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                       <div className="flex items-center gap-2 px-4 py-2 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 rounded-xl">
                          <div className={`w-2 h-2 rounded-full ${attendanceProgress.isComplete ? 'bg-emerald-500' : 'bg-indigo-500 animate-pulse'}`}></div>
                          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                             Log: {attendanceProgress.marked} / {attendanceProgress.total} Completed
                          </span>
                       </div>
                       <button onClick={() => setShowAttendanceReportModal(true)} className="flex-1 sm:flex-none justify-center bg-indigo-600 text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg flex items-center gap-2 hover:scale-105 transition-all">
                         <FileText size={16} /> Attendance Log
                       </button>
                    </div>
                 )}
                 {activeTab === 'clients' && (
                   <div className="flex gap-2 w-full md:w-auto">
                     <button onClick={() => setShowOrderModal(true)} className="flex-1 md:flex-none justify-center bg-cyan-600 text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg flex items-center gap-2 hover:scale-105 transition-all">
                       <Plus size={16} /> New Order
                     </button>
                     <button onClick={handleExportClientsPDF} className="flex-1 md:flex-none justify-center bg-slate-800 text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg flex items-center gap-2 hover:scale-105 transition-all">
                       <Download size={16} /> Portfolio PDF
                     </button>
                   </div>
                 )}
                 {activeTab === 'employees' && (
                   <button onClick={() => setShowAddForm(true)} className="flex-1 md:flex-none justify-center bg-indigo-600 text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg flex items-center gap-2 hover:scale-105 transition-all">
                     <Plus size={16} /> Register Staff
                   </button>
                 )}
                 {(['attendance', 'cashbook', 'clients'].includes(activeTab)) && (
                   <div className="flex items-center w-full md:w-auto bg-white dark:bg-slate-900/50 backdrop-blur-xl border border-slate-200/60 dark:border-white/5 rounded-xl p-1 shadow-xl">
                      <button onClick={() => { const c = new Date(selectedDate); c.setDate(c.getDate()-1); setSelectedDate(getDateKey(c.getTime())); }} className="flex-1 md:flex-none p-3 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors rounded-lg flex justify-center"><ChevronLeft size={18} /></button>
                      <div className="flex-grow md:flex-none px-4 border-x border-slate-100 dark:border-white/5 flex items-center justify-center gap-2 text-indigo-600">
                        <Calendar size={16} />
                        <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="font-black text-xs uppercase bg-transparent outline-none cursor-pointer dark:text-white" />
                      </div>
                      <button onClick={() => { const c = new Date(selectedDate); c.setDate(c.getDate()+1); setSelectedDate(getDateKey(c.getTime())); }} className="flex-1 md:flex-none p-3 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors rounded-lg flex justify-center"><ChevronRight size={18} /></button>
                   </div>
                 )}
              </div>
            </header>

            {/* DASHBOARD VIEW */}
            {activeTab === 'dashboard' && (
               <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                  <BentoStat label="Personnel" value={records.filter(r => r.dateKey === selectedDate).length} icon={<Users size={20}/>} />
                  <BentoStat label="Funds" value={`Rs. ${dailyCashStats.balance.toLocaleString()}`} icon={<Wallet size={20}/>} />
                  <BentoStat label="OT Logs" value={`${employees.reduce((a, e) => a + (payrollStats[e.id]?.totalOT || 0), 0).toFixed(1)}h`} icon={<Timer size={20}/>} />
                  <BentoStat 
                    label="Net Payroll" 
                    value={`Rs. ${Math.round(employees.reduce((a, e) => {
                      const s = payrollStats[e.id] || { basicPay: 0, otBonus: 0, teaBenefits: 0, advancesTotal: 0 };
                      return a + (s.basicPay + s.otBonus + s.teaBenefits - s.advancesTotal);
                    }, 0)).toLocaleString()}`} 
                    icon={<Calculator size={20}/>} 
                  />
               </div>
            )}

            {/* CASHBOOK VIEW */}
            {activeTab === 'cashbook' && (
              <div className="space-y-6 sm:space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                   <div className="p-4 sm:p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-1">
                     <p className="text-[8px] font-black uppercase text-emerald-600 tracking-widest">Inflow</p>
                     <p className="text-2xl sm:text-3xl font-black text-emerald-600 tracking-tightest">Rs. {dailyCashStats.income.toLocaleString()}</p>
                   </div>
                   <div className="p-4 sm:p-6 rounded-2xl bg-rose-500/10 border border-rose-500/20 space-y-1">
                     <p className="text-[8px] font-black uppercase text-rose-600 tracking-widest">Outflow</p>
                     <p className="text-2xl sm:text-3xl font-black text-rose-600 tracking-tightest">Rs. {dailyCashStats.expense.toLocaleString()}</p>
                   </div>
                   <div className="p-4 sm:p-6 rounded-2xl bg-indigo-600 text-white shadow-lg space-y-1">
                     <p className="text-[8px] font-black uppercase tracking-widest opacity-60">Balance</p>
                     <p className="text-2xl sm:text-3xl font-black tracking-tightest">Rs. {dailyCashStats.balance.toLocaleString()}</p>
                   </div>
                </div>
                <div className="bg-white dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl border border-slate-200/60 dark:border-white/5 shadow-xl overflow-hidden">
                   <div className="overflow-x-auto no-scrollbar">
                     <table className="w-full text-left min-w-[600px]">
                       <thead className="bg-slate-50 dark:bg-slate-800/50 text-[9px] font-black uppercase text-slate-400 border-b border-slate-100 dark:border-white/5">
                         <tr><th className="px-6 py-4">Transaction</th><th className="px-6 py-4 text-center">Amount</th><th className="px-6 py-4 text-center">Category</th><th className="px-6 py-4 text-right">Del</th></tr>
                       </thead>
                       <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                          {cashbook.filter(e => e.date === selectedDate).map(entry => (
                            <tr key={entry.id} className="group hover:bg-slate-50/40 transition-all">
                              <td className="px-6 py-4">
                                <p className="font-black text-sm uppercase tracking-tight">{entry.description}</p>
                                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mt-0.5">{entry.type === 'IN' ? 'CREDIT' : 'DEBIT'}</p>
                              </td>
                              <td className={`px-6 py-4 text-center font-black text-lg ${entry.type === 'IN' ? 'text-emerald-500' : 'text-rose-500'}`}>Rs. {entry.amount.toLocaleString()}</td>
                              <td className="px-6 py-4 text-center">
                                <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest inline-flex items-center gap-1.5 ${entry.type === 'IN' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'}`}>
                                  {entry.source || 'GENERAL'}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <button onClick={() => db.deleteCashbookEntry(entry.id).then(() => setCashbook(c => c.filter(x => x.id !== entry.id)))} className="p-2 text-slate-300 hover:text-rose-500 transition-all opacity-0 group-hover:opacity-100"><Trash2 size={16}/></button>
                              </td>
                            </tr>
                          ))}
                       </tbody>
                     </table>
                   </div>
                </div>
              </div>
            )}

            {/* STAFF REGISTRY VIEW */}
            {activeTab === 'employees' && (
              <div className="bg-white dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl border border-slate-200/60 dark:border-white/5 shadow-xl overflow-hidden">
                <div className="overflow-x-auto no-scrollbar">
                  <table className="w-full text-left min-w-[500px]">
                    <thead className="bg-slate-50 dark:bg-slate-800/50 text-[9px] font-black uppercase text-slate-400 border-b border-slate-100 dark:border-white/5">
                      <tr><th className="px-6 py-4">Operator Name</th><th className="px-6 py-4">Role</th><th className="px-6 py-4">Base Salary</th><th className="px-6 py-4 text-right">Manage</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                      {employees.map(emp => (
                        <tr key={emp.id} className="group hover:bg-slate-50/40 transition-all">
                          <td className="px-6 py-5 font-black text-base uppercase tracking-tight">{emp.name}</td>
                          <td className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">{emp.role}</td>
                          <td className="px-6 py-5 font-black text-lg text-indigo-600">Rs. {emp.baseSalary.toLocaleString()}</td>
                          <td className="px-6 py-5 text-right">
                            <div className="flex justify-end gap-2">
                              <button onClick={() => { setShowEditSalaryModal(emp); setEditSalaryVal(emp.baseSalary); setEditTeaVal(emp.teaAllowance); }} className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-300 hover:text-indigo-500 transition-all">
                                <Edit2 size={16}/>
                              </button>
                              <button onClick={() => db.deleteEmployee(emp.id).then(() => setEmployees(e => e.filter(x => x.id !== emp.id)))} className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-300 hover:text-rose-500 transition-all">
                                <Trash2 size={16}/>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* CLIENTS VIEW */}
            {activeTab === 'clients' && (
              <div className="bg-white dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl border border-slate-200/60 dark:border-white/5 shadow-xl overflow-hidden">
                <div className="overflow-x-auto no-scrollbar">
                  <table className="w-full text-left min-w-[700px]">
                    <thead className="bg-slate-50 dark:bg-slate-800/50 text-[9px] font-black uppercase text-slate-400 border-b border-slate-100 dark:border-white/5">
                      <tr><th className="px-6 py-4">Account Entity</th><th className="px-6 py-4">Qty</th><th className="px-6 py-4">Worth</th><th className="px-6 py-4 text-center">Status</th><th className="px-6 py-4 text-right">Action</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                      {orders.map(order => (
                        <tr key={order.id} className="group hover:bg-slate-50/40 transition-all">
                          <td className="px-6 py-5">
                            <p className="font-black text-base uppercase tracking-tight">{order.companyName}</p>
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mt-0.5">ATTN: {order.clientName}</p>
                          </td>
                          <td className="px-6 py-5 font-black text-sm">{order.orderQuantity.toLocaleString()}</td>
                          <td className="px-6 py-5">
                            <p className="font-black text-base text-indigo-600">Rs. {order.orderValue.toLocaleString()}</p>
                            <p className="text-[8px] font-black text-emerald-500 uppercase tracking-widest mt-0.5">Paid: {order.paidAmount.toLocaleString()}</p>
                          </td>
                          <td className="px-6 py-5 text-center">
                            <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest inline-flex items-center gap-1.5 ${order.status === 'PAID' ? 'bg-emerald-500 text-white' : 'bg-amber-500/10 text-amber-600'}`}>
                              {order.status === 'PAID' ? <Check size={12}/> : <Timer size={12}/>} {order.status}
                            </span>
                          </td>
                          <td className="px-6 py-5 text-right">
                            <div className="flex justify-end gap-2">
                                <button onClick={() => setSelectedOrderForPayment(order)} className="px-3 py-1.5 bg-emerald-500 text-white rounded-lg font-black text-[8px] uppercase tracking-widest">Add Payment</button>
                                <button onClick={() => db.deleteClientOrder(order.id).then(() => setOrders(o => o.filter(x => x.id !== order.id)))} className="p-2 text-slate-200 hover:text-rose-500"><Trash2 size={16}/></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PAYROLL VIEW */}
            {activeTab === 'salary' && (
              <div className="bg-white dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl border border-slate-200/60 dark:border-white/5 shadow-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 dark:border-white/5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/30">
                  <h3 className="text-sm font-black uppercase tracking-widest">Payroll Settlement</h3>
                  <button onClick={handleExportPayrollPDF} className="w-full sm:w-auto px-4 py-2 bg-indigo-600 text-white rounded-lg text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg hover:bg-indigo-500 transition-all"><Download size={14}/> Master PDF Report</button>
                </div>
                <div className="overflow-x-auto no-scrollbar">
                  <table className="w-full text-left min-w-[700px]">
                    <thead className="bg-slate-50 dark:bg-slate-800/50 text-[9px] font-black uppercase text-slate-400 border-b border-slate-100">
                      <tr><th className="px-6 py-4">Operator</th><th className="px-6 py-4">Earned Basic</th><th className="px-6 py-4">OT</th><th className="px-6 py-4">Advances</th><th className="px-6 py-4 text-right">Net Payable</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                      {employees.map(emp => {
                        const s = payrollStats[emp.id] || { basicPay: 0, otBonus: 0, teaBenefits: 0, advancesTotal: 0 };
                        const earnedBase = s.basicPay;
                        const net = earnedBase + s.otBonus + s.teaBenefits - s.advancesTotal;
                        return (
                          <tr key={emp.id} className="hover:bg-slate-50/30 transition-all">
                            <td className="px-6 py-5 font-black text-sm uppercase">{emp.name}</td>
                            <td className="px-6 py-5 text-xs text-slate-500">
                              <p>Rs. {Math.round(earnedBase).toLocaleString()}</p>
                              <p className="text-[7px] opacity-50 uppercase tracking-tighter">Full: {emp.baseSalary.toLocaleString()}</p>
                            </td>
                            <td className="px-6 py-5 font-bold text-indigo-500 text-xs">Rs. {Math.round(s.otBonus).toLocaleString()}</td>
                            <td className="px-6 py-5 text-rose-500 font-bold text-xs">Rs. {s.advancesTotal.toLocaleString()}</td>
                            <td className="px-6 py-5 text-right"><span className="px-4 py-2 bg-emerald-500 text-white rounded-lg font-black text-base shadow-md shadow-emerald-500/10 whitespace-nowrap">Rs. {Math.round(net).toLocaleString()}</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ATTENDANCE VIEW */}
            {activeTab === 'attendance' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {employees.map((emp) => (
                  <EmployeeCard 
                    key={emp.id}
                    employee={emp} 
                    existingRecord={records.find(r => r.employeeId === emp.id && r.dateKey === selectedDate)} 
                    onSaveRecord={async (id, en, ex, t) => {
                      const [entryH, entryM] = en.split(':').map(Number);
                      const [exitH, exitM] = ex.split(':').map(Number);
                      let duration = (exitH + exitM / 60) - (entryH + entryM / 60);
                      if (duration < 0) duration += 24;
                      const newRecord: AttendanceRecord = { id: `rec_${id}_${selectedDate}`, employeeId: id, dateKey: selectedDate, entryTime: en, exitTime: ex, duration, teaTakenCount: t, isOvertime: duration > 9, isAbsent: false };
                      await db.addRecord(newRecord);
                      setRecords(prev => [...prev.filter(r => r.id !== newRecord.id), newRecord]);
                    }}
                    onAddAdvance={(empId) => setShowAdvanceModal({empId})}
                    onMarkAbsent={(empId) => handleMarkAbsent(empId)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* MODALS */}
      {showAddForm && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-lg z-[200] flex items-center justify-center p-4">
           <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl w-full max-w-lg border border-white/10 shadow-2xl relative max-h-[90vh] overflow-y-auto no-scrollbar">
              <button onClick={() => setShowAddForm(false)} className="absolute top-4 right-4 p-2 text-slate-400 hover:text-rose-500"><X size={24}/></button>
              <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tightest mb-6 text-indigo-500">Register Staff</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <FormInput label="Full Name" value={newEmp.name} onChange={e => setNewEmp({...newEmp, name: e.target.value})} placeholder="Operator Name" />
                <FormInput label="Role" value={newEmp.role} onChange={e => setNewEmp({...newEmp, role: e.target.value})} placeholder="Designation" />
                <FormInput label="Salary" type="number" value={newEmp.baseSalary} onChange={e => setNewEmp({...newEmp, baseSalary: Number(e.target.value)})} />
                <FormInput label="Tea Alw" type="number" value={newEmp.teaAllowance} onChange={e => setNewEmp({...newEmp, teaAllowance: Number(e.target.value)})} />
              </div>
              <button onClick={handleAddEmployee} className="w-full py-4 bg-indigo-600 text-white rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg active:scale-95 transition-all">Confirm Enrollment</button>
           </div>
        </div>
      )}

      {showEditSalaryModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-lg z-[200] flex items-center justify-center p-4">
           <div className="bg-white dark:bg-slate-900 p-8 sm:p-10 rounded-3xl w-full max-w-sm border border-white/10 shadow-2xl relative">
              <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tightest mb-6 text-indigo-600 text-center">Update Salary</h3>
              <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest text-center mb-6">Modifying profile for: {showEditSalaryModal.name}</p>
              <div className="space-y-4">
                <FormInput label="New Base Salary (Rs.)" type="number" value={editSalaryVal} onChange={e => setEditSalaryVal(Number(e.target.value))} />
                <FormInput label="New Tea Allowance (Rs.)" type="number" value={editTeaVal} onChange={e => setEditTeaVal(Number(e.target.value))} />
                <div className="flex gap-3 mt-4">
                  <button onClick={() => setShowEditSalaryModal(null)} className="flex-1 py-3 bg-slate-50 dark:bg-slate-800 rounded-xl font-black uppercase text-[9px] tracking-widest text-slate-400">Abort</button>
                  <button onClick={handleUpdateSalary} className="flex-1 py-3 bg-indigo-600 text-white rounded-xl font-black uppercase text-[9px] tracking-widest shadow-lg active:scale-95 transition-all">Update</button>
                </div>
              </div>
           </div>
        </div>
      )}

      {showCashbookModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-lg z-[200] flex items-center justify-center p-4">
           <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl w-full max-w-md border border-white/10 shadow-2xl relative max-h-[95vh] overflow-y-auto no-scrollbar">
              <button onClick={() => setShowCashbookModal(false)} className="absolute top-4 right-4 p-2 text-slate-400 hover:text-rose-500 transition-colors"><X size={24}/></button>
              <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tightest mb-6 text-indigo-500">Cash Entry</h3>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-[9px] font-black uppercase text-slate-400 tracking-widest ml-3">Source Type</label>
                  <div className="flex gap-2">
                    <button onClick={() => setCashSourceType('CLIENT')} className={`flex-1 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest border-2 transition-all ${cashSourceType === 'CLIENT' ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-100 dark:border-white/5 text-slate-400'}`}>Client Payment</button>
                    <button onClick={() => setCashSourceType('OTHER')} className={`flex-1 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest border-2 transition-all ${cashSourceType === 'OTHER' ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-100 dark:border-white/5 text-slate-400'}`}>Other Category</button>
                  </div>
                </div>

                {cashSourceType === 'CLIENT' ? (
                  <div className="space-y-2">
                    <label className="block text-[9px] font-black uppercase text-slate-400 tracking-widest ml-3">Select Client Order</label>
                    <select 
                      value={newEntry.clientOrderId || ''} 
                      onChange={e => {
                        const order = orders.find(o => o.id === e.target.value);
                        setNewEntry({...newEntry, clientOrderId: e.target.value, description: order ? `Payment: ${order.companyName}` : '', source: 'CLIENT_PAYMENT'});
                      }}
                      className="w-full p-3 bg-slate-50 dark:bg-slate-950 border-2 border-slate-100 dark:border-white/5 rounded-xl outline-none dark:text-white font-black text-xs"
                    >
                      <option value="">Select Order...</option>
                      {orders.map(o => <option key={o.id} value={o.id}>{o.companyName} ({o.clientName})</option>)}
                    </select>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="block text-[9px] font-black uppercase text-slate-400 tracking-widest ml-3">Select Category</label>
                    <select 
                      value={newEntry.source || ''} 
                      onChange={e => setNewEntry({...newEntry, source: e.target.value as any})}
                      className="w-full p-3 bg-slate-50 dark:bg-slate-950 border-2 border-slate-100 dark:border-white/5 rounded-xl outline-none dark:text-white font-black text-xs"
                    >
                      <option value="GENERAL">General</option>
                      <option value="INK">Ink</option>
                      <option value="PAPER">Paper</option>
                      <option value="ELECTRICITY">Electricity</option>
                      <option value="MAINTENANCE">Maintenance</option>
                    </select>
                  </div>
                )}

                <FormInput label="Description" placeholder="Entry Details" value={newEntry.description} onChange={e => setNewEntry({...newEntry, description: e.target.value})} />
                <FormInput label="Amount (Rs.)" type="number" value={newEntry.amount} onChange={e => setNewEntry({...newEntry, amount: Number(e.target.value)})} />
                
                <div className="space-y-2">
                  <label className="block text-[9px] font-black uppercase text-slate-400 tracking-widest ml-3">Entry Type</label>
                  <div className="flex gap-2">
                    <button onClick={() => setNewEntry({...newEntry, type: 'IN'})} className={`flex-1 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest border-2 transition-all ${newEntry.type === 'IN' ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-100 dark:border-white/5 text-slate-400'}`}>Credit (+)</button>
                    <button onClick={() => setNewEntry({...newEntry, type: 'OUT'})} className={`flex-1 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest border-2 transition-all ${newEntry.type === 'OUT' ? 'bg-rose-500 border-rose-500 text-white' : 'border-slate-100 dark:border-white/5 text-slate-400'}`}>Debit (-)</button>
                  </div>
                </div>

                <button onClick={handleAddCashbookEntry} className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg mt-4">Record Transaction</button>
              </div>
           </div>
        </div>
      )}

      {showAttendanceReportModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-lg z-[200] flex items-center justify-center p-4">
           <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl w-full max-w-md border border-white/10 shadow-2xl relative text-center">
              <button onClick={() => setShowAttendanceReportModal(false)} className="absolute top-4 right-4 p-2 text-slate-400 hover:text-rose-500"><X size={24}/></button>
              <h3 className="text-2xl font-black uppercase tracking-tightest mb-4">Export Log</h3>
              <p className="text-slate-400 font-bold mb-8 uppercase tracking-widest text-[9px]">Generate Month-End Performance Record</p>
              
              <div className="space-y-6">
                <div className="space-y-2 text-left">
                  <label className="block text-[9px] font-black uppercase text-slate-400 tracking-widest ml-3">1. Select Target Month</label>
                  <input 
                    type="month" 
                    value={reportMonth} 
                    onChange={(e) => setReportMonth(e.target.value)}
                    className="w-full p-4 bg-slate-50 dark:bg-slate-950 border-2 border-slate-100 dark:border-white/5 rounded-xl outline-none dark:text-white font-black text-xs uppercase cursor-pointer focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div className="space-y-2 text-left">
                  <label className="block text-[9px] font-black uppercase text-slate-400 tracking-widest ml-3">2. Choose Personnel Profile</label>
                  <select 
                    className="w-full p-4 bg-slate-50 dark:bg-slate-950 border-2 border-slate-100 dark:border-white/5 rounded-xl outline-none dark:text-white font-black text-xs uppercase appearance-none cursor-pointer focus:border-indigo-500 transition-colors"
                    onChange={(e) => handleExportAttendancePDF(e.target.value)}
                    defaultValue=""
                  >
                    <option value="" disabled>Select Operator...</option>
                    {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </div>
                
                <div className="pt-4">
                   <button onClick={() => setShowAttendanceReportModal(false)} className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-indigo-500 transition-colors">Abort Process</button>
                </div>
              </div>
           </div>
        </div>
      )}

      {selectedOrderForPayment && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-lg z-[200] flex items-center justify-center p-4 text-center">
           <div className="bg-white dark:bg-slate-900 p-8 sm:p-10 rounded-3xl w-full max-w-sm border border-white/10 shadow-2xl relative">
              <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tightest mb-3 text-emerald-600">Sync Payment</h3>
              <p className="text-slate-400 font-bold mb-8 uppercase tracking-widest text-[9px] truncate">{selectedOrderForPayment.companyName}</p>
              <div className="space-y-6">
                <FormInput label="Sum (Rs.)" type="number" value={paymentAmount} onChange={e => setPaymentAmount(Number(e.target.value))} />
                <div className="flex gap-3">
                  <button onClick={() => setSelectedOrderForPayment(null)} className="flex-1 py-3 bg-slate-50 dark:bg-slate-800 rounded-xl font-black uppercase text-[9px] tracking-widest text-slate-400">Abort</button>
                  <button onClick={handleClientPayment} className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-black uppercase text-[9px] tracking-widest shadow-lg">Confirm</button>
                </div>
              </div>
           </div>
        </div>
      )}

      {showAdvanceModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-lg z-[200] flex items-center justify-center p-4">
           <div className="bg-white dark:bg-slate-900 p-8 sm:p-10 rounded-3xl w-full max-w-sm border border-white/10 shadow-2xl relative">
              <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tightest mb-6 text-rose-600">Disburse Funds</h3>
              <FormInput label="Amount (Rs.)" type="number" value={advanceAmount} onChange={e => setAdvanceAmount(Number(e.target.value))} />
              <div className="flex gap-3 mt-8">
                <button onClick={() => setShowAdvanceModal(null)} className="flex-1 py-3 bg-slate-50 dark:bg-slate-800 rounded-xl font-black uppercase text-[9px] tracking-widest text-slate-400">Abort</button>
                <button onClick={handleAddAdvance} className="flex-1 py-3 bg-rose-600 text-white rounded-xl font-black uppercase text-[9px] tracking-widest shadow-lg active:scale-95 transition-all">Issue Funds</button>
              </div>
           </div>
        </div>
      )}

      {showOrderModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-lg z-[200] flex items-center justify-center p-4">
           <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl w-full max-w-lg border border-white/10 shadow-2xl relative max-h-[90vh] overflow-y-auto no-scrollbar">
              <button onClick={() => setShowOrderModal(false)} className="absolute top-4 right-4 p-2 text-slate-400 hover:text-rose-500"><X size={24}/></button>
              <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tightest mb-6 text-cyan-500">New Work Order</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <FormInput label="Account Person" value={newOrder.clientName} onChange={e => setNewOrder({...newOrder, clientName: e.target.value})} placeholder="Owner Name" />
                <FormInput label="Company Name" value={newOrder.companyName} onChange={e => setNewOrder({...newOrder, companyName: e.target.value})} placeholder="Entity Name" />
                <FormInput label="Total Quantity" type="number" value={newOrder.orderQuantity} onChange={e => setNewOrder({...newOrder, orderQuantity: Number(e.target.value)})} />
                <FormInput label="Total Value (Rs.)" type="number" value={newOrder.orderValue} onChange={e => setNewOrder({...newOrder, orderValue: Number(e.target.value)})} />
              </div>
              <button onClick={handleAddOrder} className="w-full py-4 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg">Provision Order</button>
           </div>
        </div>
      )}

      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes slow-zoom { 0%, 100% { transform: scale(1.05); } 50% { transform: scale(1.15); } }
        .animate-slow-zoom { animation: slow-zoom 60s ease-in-out infinite; }
        .tracking-tightest { letter-spacing: -0.04em; }
        input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(0.5); cursor: pointer; }
        .dark input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(1); }
        .snap-x { scroll-snap-type: x mandatory; }
        .snap-center { scroll-snap-align: center; }
      `}</style>
    </div>
  );
};

const NavItem: React.FC<{ active: boolean; icon: React.ReactNode; label: string; onClick: () => void }> = ({ active, icon, label, onClick }) => (
  <button onClick={onClick} className={`w-full flex items-center gap-3 px-5 py-4 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 ${active ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-white/5'}`}>
    {icon} {label}
  </button>
);

const HomeCard: React.FC<{ icon: React.ReactNode; label: string; onClick: () => void; color: 'cyan' | 'magenta' | 'yellow' | 'black' | 'red' | 'blue' }> = ({ icon, label, onClick, color }) => {
  const colorMap: Record<string, string> = {
    cyan: 'border-cyan-400 text-cyan-400 hover:bg-cyan-500 shadow-cyan-400/20',
    magenta: 'border-magenta-400 text-magenta-400 hover:bg-magenta-500 shadow-magenta-400/20',
    yellow: 'border-yellow-400 text-yellow-400 hover:bg-yellow-500 shadow-yellow-400/20',
    black: 'border-slate-900 text-slate-900 dark:text-white dark:border-white/20 hover:bg-slate-950 shadow-slate-900/20',
    red: 'border-rose-600 text-rose-600 hover:bg-rose-600 shadow-rose-600/20',
    blue: 'border-blue-600 text-blue-600 hover:bg-blue-600 shadow-blue-600/20'
  };
  
  return (
    <button onClick={onClick} className={`group flex-shrink-0 snap-center relative w-36 h-36 sm:w-48 sm:h-48 bg-white dark:bg-slate-900/40 backdrop-blur-xl border-2 rounded-[2rem] flex flex-col items-center justify-center transition-all duration-500 ${colorMap[color]} hover:text-white hover:-translate-y-2 active:scale-95 shadow-xl`}>
      <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 rounded-[2rem] transition-opacity duration-500" />
      <div className="relative z-10 mb-3 transform group-hover:scale-110 transition-transform duration-500">{icon}</div>
      <p className="relative z-10 font-black text-sm sm:text-base uppercase tracking-[0.15em] leading-tight text-center px-4">{label}</p>
    </button>
  );
};

const BentoStat: React.FC<{ label: string; value: string | number; icon: React.ReactNode }> = ({ label, value, icon }) => (
  <div className="bg-white dark:bg-slate-900/40 backdrop-blur-xl p-5 sm:p-6 rounded-2xl border border-slate-200/60 dark:border-white/5 flex justify-between items-center shadow-md">
    <div className="space-y-1 text-left">
      <p className="text-[8px] font-black uppercase text-slate-400 tracking-[0.2em]">{label}</p>
      <h4 className="text-xl sm:text-2xl font-black dark:text-white tracking-tightest leading-none truncate max-w-[120px] sm:max-w-none">{value}</h4>
    </div>
    <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-400 shadow-inner shrink-0">{icon}</div>
  </div>
);

const FormInput: React.FC<{ label: string; placeholder?: string; type?: string; required?: boolean; value: any; onChange: (e: any) => void }> = ({ label, placeholder, type = 'text', required, value, onChange }) => (
  <div className="space-y-2 w-full group">
    <label className="block text-[9px] font-black uppercase text-slate-400 tracking-widest ml-3 group-focus-within:text-indigo-500 transition-colors">{label}</label>
    <input 
      required={required} 
      type={type} 
      placeholder={placeholder} 
      value={value} 
      onChange={onChange} 
      className="w-full p-3 bg-slate-50 dark:bg-slate-950 border-2 border-slate-100 dark:border-white/5 rounded-xl outline-none focus:border-indigo-600 focus:bg-white dark:focus:bg-slate-900 dark:text-white transition-all font-black text-sm shadow-inner placeholder:text-slate-200" 
    />
  </div>
);

export default App;
