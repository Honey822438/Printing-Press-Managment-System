
import { SystemConfig } from './types';

export const DEFAULT_CONFIG: SystemConfig = {
  shiftDuration: 9,
  defaultTeaAllowance: 300,
  defaultHourlyRate: 111.11,   // 1000 / 9 (Standard)
  defaultOTRate: 166.67,       // 1000 / 6 (Overtime Rule)
};
