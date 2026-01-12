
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
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  baseSalary: number;
  hourlyRate: number;
  otRate: number;
  teaAllowance: number; // Custom per employee
  pendingHours: number;
  status: EmployeeStatus;
  dailyTeaTaken: boolean;
}

export interface SystemConfig {
  shiftDuration: number;
  defaultTeaAllowance: number;
  defaultHourlyRate: number;
  defaultOTRate: number;
}
