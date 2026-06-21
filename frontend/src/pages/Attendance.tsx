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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Edit, Trash2 } from 'lucide-react';
import api from '@/lib/axios';

interface Employee {
  _id: string;
  name: string;
}

interface Attendance {
  _id: string;
  employeeId: Employee;
  date: string;
  entryTime: string;
  exitTime: string;
  workingHours: number;
  overtime: number;
  teaAllowanceTaken: boolean;
}

const calculateWorkingHours = (entryTime: string, exitTime: string): number => {
  const [entryHour, entryMin] = entryTime.split(':').map(Number);
  const [exitHour, exitMin] = exitTime.split(':').map(Number);
  const entryTotal = entryHour * 60 + entryMin;
  const exitTotal = exitHour * 60 + exitMin;
  const diff = exitTotal - entryTotal;
  return diff / 60;
};

const AttendancePage = () => {
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAttendance, setEditingAttendance] = useState<Attendance | null>(null);
  const [formData, setFormData] = useState({
    employeeId: '',
    date: new Date().toISOString().split('T')[0],
    entryTime: '09:00',
    exitTime: '18:00',
    teaAllowanceTaken: false,
  });

  const workingHours = calculateWorkingHours(formData.entryTime, formData.exitTime);
  const overtime = workingHours > 9 ? workingHours - 9 : 0;

  const fetchAttendance = async () => {
    const res = await api.get('/attendance');
    setAttendance(res.data);
  };

  const fetchEmployees = async () => {
    const res = await api.get('/employees');
    setEmployees(res.data);
  };

  useEffect(() => {
    fetchAttendance();
    fetchEmployees();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAttendance) {
        await api.put(`/attendance/${editingAttendance._id}`, formData);
      } else {
        await api.post('/attendance', formData);
      }
      fetchAttendance();
      setIsDialogOpen(false);
      setFormData({
        employeeId: '',
        date: new Date().toISOString().split('T')[0],
        entryTime: '09:00',
        exitTime: '18:00',
      });
      setEditingAttendance(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleEdit = (record: Attendance) => {
    setEditingAttendance(record);
    setFormData({
      employeeId: record.employeeId._id,
      date: new Date(record.date).toISOString().split('T')[0],
      entryTime: record.entryTime,
      exitTime: record.exitTime,
      teaAllowanceTaken: record.teaAllowanceTaken || false,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this attendance record?')) {
      await api.delete(`/attendance/${id}`);
      fetchAttendance();
    }
  };

  return (
    <div className="flex">
      <Sidebar />
      <div className="ml-64 flex-1 p-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Attendance</h1>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Add Attendance
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>{editingAttendance ? 'Edit Attendance' : 'Add Attendance'}</DialogTitle>
                <DialogDescription>Record employee attendance.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="employee">Employee</Label>
                  <Select
                    value={formData.employeeId}
                    onValueChange={(value) => setFormData({ ...formData, employeeId: value })}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select employee" />
                    </SelectTrigger>
                    <SelectContent>
                      {employees.map((emp) => (
                        <SelectItem key={emp._id} value={emp._id}>
                          {emp.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ 
                      ...formData, 
                      date: e.target.value, 
                      entryTime: '09:00', 
                      exitTime: '18:00' 
                    })}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="entryTime">Entry Time</Label>
                    <Input
                      id="entryTime"
                      type="time"
                      value={formData.entryTime}
                      onChange={(e) => setFormData({ ...formData, entryTime: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="exitTime">Exit Time</Label>
                    <Input
                      id="exitTime"
                      type="time"
                      value={formData.exitTime}
                      onChange={(e) => setFormData({ ...formData, exitTime: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Working Hours:</span>
                    <span className="font-semibold">{workingHours.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Overtime:</span>
                    <span className="font-semibold text-blue-600">{overtime.toFixed(2)} hours</span>
                  </div>
                </div>
                {overtime >= 4 && (
                  <div className="space-y-2">
                    <Label htmlFor="teaAllowance">Tea Allowance Taken?</Label>
                    <Select
                      value={formData.teaAllowanceTaken ? 'yes' : 'no'}
                      onValueChange={(value) => setFormData({ ...formData, teaAllowanceTaken: value === 'yes' })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="yes">Yes (No Tea Allowance)</SelectItem>
                        <SelectItem value="no">No (Tea Allowance Added)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <DialogFooter>
                  <Button type="submit">Save</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        <Card>
          <CardContent className="p-0">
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
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attendance.map((record) => (
                  <TableRow key={record._id}>
                    <TableCell className="font-medium">{record.employeeId.name}</TableCell>
                    <TableCell>{new Date(record.date).toLocaleDateString()}</TableCell>
                    <TableCell>{record.entryTime}</TableCell>
                    <TableCell>{record.exitTime}</TableCell>
                    <TableCell>{record.workingHours.toFixed(2)}</TableCell>
                    <TableCell>{record.overtime.toFixed(2)}</TableCell>
                    <TableCell>{record.teaAllowanceTaken ? 'Yes' : 'No'}</TableCell>
                    <TableCell className="flex gap-2">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(record)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(record._id)}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </TableCell>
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

export default AttendancePage;
