
export enum EmployeeStatus {
  OFF = 'OFF',
  WORKING = 'WORKING',
  COMPLETED = 'COMPLETED'
}

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  role: 'ADMIN' | 'MANAGER';
}

export interface AdvanceRecord {
  id: string;
  employeeId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  reason: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  dateKey: string; // YYYY-MM-DD
  entryTime: string; // HH:mm
  exitTime: string; // HH:mm
  duration: number; // calculated hours
  teaTakenCount: number; // 0, 1, or 2 based on OT tiers
  isOvertime: boolean;
  isAbsent?: boolean;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  baseSalary: number;
  hourlyRate: number;
  otRate: number;
  teaAllowance: number;
  pendingHours: number;
  status: EmployeeStatus;
  dailyTeaTaken: boolean;
}

export interface CashbookEntry {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: 'IN' | 'OUT';
  source?: 'CLIENT_PAYMENT' | 'GENERAL' | 'EXPENSE' | 'INK' | 'PAPER' | 'ELECTRICITY' | 'MAINTENANCE';
  clientOrderId?: string;
}

export interface ClientOrder {
  id: string;
  clientName: string;
  companyName: string;
  orderQuantity: number;
  orderValue: number;
  paidAmount: number;
  date: string;
  status: 'PENDING' | 'COMPLETED' | 'PAID';
}

export interface SystemConfig {
  shiftDuration: number;
  defaultTeaAllowance: number;
  defaultHourlyRate: number;
  defaultOTRate: number;
}
