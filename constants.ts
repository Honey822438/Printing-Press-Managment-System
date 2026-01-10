
import { SystemConfig } from './types';

export const DEFAULT_CONFIG: SystemConfig = {
  shiftDuration: 8,
  defaultTeaAllowance: 300,
  defaultHourlyRate: 125,   // 1000 / 8 (Standard)
  defaultOTRate: 166.67,    // 1000 / 6 (Overtime Rule)
};
