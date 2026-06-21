import React, { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import api from '@/lib/axios';

interface Employee {
  _id: string;
  name: string;
  phone: string;
  designation: string;
  salary: number;
  status: string;
}

interface Attendance {
  _id: string;
  employeeId: { name: string };
  date: string;
  entryTime: string;
  exitTime: string;
  workingHours: number;
  overtime: number;
  teaAllowanceTaken: boolean;
}

interface Salary {
  _id: string;
  employeeId: { name: string };
  month: number;
  year: number;
  basicSalary: number;
  overtimeAmount: number;
  teaAllowance: number;
  advanceDeduction: number;
  finalSalary: number;
}

interface CashbookEntry {
  _id: string;
  type: 'income' | 'expense';
  amount: number;
  date: string;
  description: string;
  isOrder: boolean;
  clientId?: { name: string };
  paymentType: 'current' | 'advance';
}

const Reports = () => {
  const [reportType, setReportType] = useState('employees');
  const [month, setMonth] = useState((new Date().getMonth() + 1).toString());
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [data, setData] = useState<any[]>([]);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const fetchData = async () => {
    try {
      switch (reportType) {
        case 'employees':
          const empRes = await api.get('/employees');
          setData(empRes.data);
          break;
        case 'attendance':
          const attRes = await api.get('/attendance', {
            params: { month: parseInt(month), year: parseInt(year) },
          });
          setData(attRes.data);
          break;
        case 'salaries':
          const salRes = await api.get('/salaries', {
            params: { month: parseInt(month), year: parseInt(year) },
          });
          setData(salRes.data);
          break;
        case 'cashbook':
          const cashRes = await api.get('/cashbook');
          setData(cashRes.data.entries);
          break;
        default:
          setData([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [reportType, month, year]);

  return (
    <div className="flex">
      <Sidebar />
      <div className="ml-64 flex-1 p-8">
        <h1 className="text-3xl font-bold mb-8">Reports</h1>
        
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Report Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Report Type</Label>
                <Select value={reportType} onValueChange={setReportType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select report type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="employees">Employee Report</SelectItem>
                    <SelectItem value="attendance">Attendance Report</SelectItem>
                    <SelectItem value="salaries">Salary Report</SelectItem>
                    <SelectItem value="cashbook">Cashbook Report</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {reportType !== 'employees' && (
                <>
                  <div className="space-y-2">
                    <Label>Month</Label>
                    <Select value={month} onValueChange={setMonth}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select month" />
                      </SelectTrigger>
                      <SelectContent>
                        {months.map((m, i) => (
                          <SelectItem key={i + 1} value={(i + 1).toString()}>
                            {m}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Year</Label>
                    <Input type="number" value={year} onChange={(e) => setYear(e.target.value)} />
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report
              {reportType !== 'employees' && ` - ${months[parseInt(month) - 1]} ${year}`}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {reportType === 'employees' && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Designation</TableHead>
                    <TableHead>Salary</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data as Employee[]).map((emp) => (
                    <TableRow key={emp?._id || Math.random()}>
                      <TableCell>{emp?.name || '-'}</TableCell>
                      <TableCell>{emp?.phone || '-'}</TableCell>
                      <TableCell>{emp?.designation || '-'}</TableCell>
                      <TableCell>{emp?.salary ? `PKR ${emp.salary.toLocaleString()}` : '-'}</TableCell>
                      <TableCell>{emp?.status || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {reportType === 'attendance' && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Entry</TableHead>
                    <TableHead>Exit</TableHead>
                    <TableHead>Working Hours</TableHead>
                    <TableHead>Overtime</TableHead>
                    <TableHead>Tea Taken</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data as Attendance[]).map((att) => (
                    <TableRow key={att?._id || Math.random()}>
                      <TableCell>{att?.employeeId?.name || '-'}</TableCell>
                      <TableCell>{att?.date ? new Date(att.date).toLocaleDateString() : '-'}</TableCell>
                      <TableCell>{att?.entryTime || '-'}</TableCell>
                      <TableCell>{att?.exitTime || '-'}</TableCell>
                      <TableCell>{att?.workingHours ? att.workingHours.toFixed(2) : '-'}</TableCell>
                      <TableCell>{att?.overtime ? att.overtime.toFixed(2) : '-'}</TableCell>
                      <TableCell>{att?.teaAllowanceTaken ? 'Yes' : 'No'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {reportType === 'salaries' && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Basic Salary</TableHead>
                    <TableHead>Overtime Amount</TableHead>
                    <TableHead>Tea Allowance</TableHead>
                    <TableHead>Advance Deduction</TableHead>
                    <TableHead>Final Salary</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data as Salary[]).map((sal) => (
                    <TableRow key={sal?._id || Math.random()}>
                      <TableCell>{sal?.employeeId?.name || '-'}</TableCell>
                      <TableCell>{sal?.basicSalary ? `PKR ${sal.basicSalary.toLocaleString()}` : '-'}</TableCell>
                      <TableCell>{sal?.overtimeAmount ? `PKR ${sal.overtimeAmount.toLocaleString()}` : '-'}</TableCell>
                      <TableCell>{sal?.teaAllowance ? `PKR ${sal.teaAllowance.toLocaleString()}` : '-'}</TableCell>
                      <TableCell>{sal?.advanceDeduction ? `PKR ${sal.advanceDeduction.toLocaleString()}` : '-'}</TableCell>
                      <TableCell className="font-bold">{sal?.finalSalary ? `PKR ${sal.finalSalary.toLocaleString()}` : '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {reportType === 'cashbook' && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Is Order</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Payment Type</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data as CashbookEntry[]).map((entry) => (
                    <TableRow key={entry?._id || Math.random()}>
                      <TableCell>{entry?.date ? new Date(entry.date).toLocaleDateString() : '-'}</TableCell>
                      <TableCell>
                        <span
                          className={`px-2 py-1 rounded-full text-xs ${
                            entry?.type === 'income'
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                          }`}
                        >
                          {entry?.type || '-'}
                        </span>
                      </TableCell>
                      <TableCell>{entry?.amount ? `PKR ${entry.amount.toLocaleString()}` : '-'}</TableCell>
                      <TableCell>{entry?.description || '-'}</TableCell>
                      <TableCell>{entry?.isOrder ? 'Yes' : 'No'}</TableCell>
                      <TableCell>{entry?.clientId?.name || '-'}</TableCell>
                      <TableCell>{entry?.paymentType || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Reports;