const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');

const calculateWorkingHours = (entryTime, exitTime) => {
  const [entryHour, entryMin] = entryTime.split(':').map(Number);
  const [exitHour, exitMin] = exitTime.split(':').map(Number);
  const entryTotal = entryHour * 60 + entryMin;
  const exitTotal = exitHour * 60 + exitMin;
  const diff = exitTotal - entryTotal;
  return diff / 60;
};

const getAttendance = async (req, res) => {
  const { employeeId, month, year } = req.query;
  let query = {};
  if (employeeId) query.employeeId = employeeId;
  if (month && year) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    query.date = { $gte: startDate, $lte: endDate };
  }
  const attendances = await Attendance.find(query).populate('employeeId', 'name');
  res.json(attendances);
};

const createAttendance = async (req, res) => {
  const { employeeId, date, entryTime, exitTime, teaAllowanceTaken } = req.body;
  const workingHours = calculateWorkingHours(entryTime, exitTime);
  const overtime = workingHours > 9 ? workingHours - 9 : 0;
  const attendance = new Attendance({
    employeeId,
    date,
    entryTime,
    exitTime,
    workingHours,
    overtime,
    teaAllowanceTaken: teaAllowanceTaken || false,
  });
  const createdAttendance = await attendance.save();
  res.status(201).json(createdAttendance);
};

const updateAttendance = async (req, res) => {
  const attendance = await Attendance.findById(req.params.id);
  if (attendance) {
    const { entryTime, exitTime, teaAllowanceTaken } = req.body;
    const workingHours = calculateWorkingHours(entryTime || attendance.entryTime, exitTime || attendance.exitTime);
    const overtime = workingHours > 9 ? workingHours - 9 : 0;
    Object.assign(attendance, req.body, { workingHours, overtime, teaAllowanceTaken: teaAllowanceTaken !== undefined ? teaAllowanceTaken : attendance.teaAllowanceTaken });
    const updatedAttendance = await attendance.save();
    res.json(updatedAttendance);
  } else {
    res.status(404).json({ message: 'Attendance not found' });
  }
};

const deleteAttendance = async (req, res) => {
  const attendance = await Attendance.findById(req.params.id);
  if (attendance) {
    await Attendance.findByIdAndDelete(req.params.id);
    res.json({ message: 'Attendance removed' });
  } else {
    res.status(404).json({ message: 'Attendance not found' });
  }
};

module.exports = {
  getAttendance,
  createAttendance,
  updateAttendance,
  deleteAttendance,
};
