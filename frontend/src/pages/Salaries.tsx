import React, { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import api from '@/lib/axios';

interface Employee {
  _id: string;
  name: string;
  salary: number;
}

interface Salary {
  _id: string;
  employeeId: Employee;
  month: number;
  year: number;
  basicSalary: number;
  overtimeAmount: number;
  teaAllowance: number;
  advanceDeduction: number;
  finalSalary: number;
}

const Salaries = () => {
  const [salaries, setSalaries] = useState<Salary[]>([]);
  const [selectedMonth, setSelectedMonth] = useState((new Date().getMonth() + 1).toString());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());

  const fetchSalaries = async (month: number, year: number) => {
    try {
      await api.post('/salaries/calculate-all', { month, year });
      const res = await api.get('/salaries', { params: { month, year } });
      setSalaries(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchSalaries(parseInt(selectedMonth), parseInt(selectedYear));
  }, [selectedMonth, selectedYear]);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="flex">
      <Sidebar />
      <div className="ml-64 flex-1 p-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Salaries</h1>
          <div className="flex gap-4 items-center">
            <div className="space-y-1">
              <Label>Month</Label>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {months.map((month, index) => (
                    <SelectItem key={index + 1} value={(index + 1).toString()}>
                      {month}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Year</Label>
              <Input
                type="number"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-32"
              />
            </div>
            <Button onClick={() => fetchSalaries(parseInt(selectedMonth), parseInt(selectedYear))}>
              Recalculate
            </Button>
          </div>
        </div>
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Month</TableHead>
                  <TableHead>Basic Salary</TableHead>
                  <TableHead>Overtime</TableHead>
                  <TableHead>Tea Allowance</TableHead>
                  <TableHead>Advance Deduction</TableHead>
                  <TableHead>Final Salary</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {salaries.map((salary) => (
                  <TableRow key={salary._id}>
                    <TableCell className="font-medium">{salary.employeeId?.name}</TableCell>
                    <TableCell>{months[salary.month - 1]} {salary.year}</TableCell>
                    <TableCell>PKR {salary.basicSalary.toLocaleString()}</TableCell>
                    <TableCell>PKR {salary.overtimeAmount.toLocaleString()}</TableCell>
                    <TableCell>PKR {salary.teaAllowance.toLocaleString()}</TableCell>
                    <TableCell>PKR {salary.advanceDeduction.toLocaleString()}</TableCell>
                    <TableCell className="font-bold">PKR {salary.finalSalary.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Salaries;