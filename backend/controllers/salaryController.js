const Salary = require('../models/Salary');
const Attendance = require('../models/Attendance');
const Advance = require('../models/Advance');
const Employee = require('../models/Employee');

const TEA_RATE = 100;

const calculateAndSaveSalaries = async (req, res) => {
  const { month, year } = req.body;
  
  try {
    const employees = await Employee.find({});
    const salaries = [];

    for (const employee of employees) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);

      const attendances = await Attendance.find({
        employeeId: employee._id,
        date: { $gte: startDate, $lte: endDate },
      });

      let totalOvertime = 0;
      let teaCount = 0;

      attendances.forEach(att => {
        totalOvertime += att.overtime;
        if (!att.teaAllowanceTaken) {
          if (att.overtime >= 8) {
            teaCount += 2;
          } else if (att.overtime >= 4) {
            teaCount += 1;
          }
        }
      });

      const hourlyRate = employee.salary / 270;
      const overtimeRate = hourlyRate * 1.5;
      const overtimeAmount = totalOvertime * overtimeRate;
      const teaAllowance = teaCount * TEA_RATE;

      const advances = await Advance.find({
        employeeId: employee._id,
        date: { $gte: startDate, $lte: endDate },
      });
      const advanceDeduction = advances.reduce((sum, adv) => sum + adv.amount, 0);

      const finalSalary = employee.salary + overtimeAmount + teaAllowance - advanceDeduction;

      let salary = await Salary.findOne({ employeeId: employee._id, month, year });
      if (salary) {
        salary.basicSalary = employee.salary;
        salary.overtimeAmount = overtimeAmount;
        salary.teaAllowance = teaAllowance;
        salary.advanceDeduction = advanceDeduction;
        salary.finalSalary = finalSalary;
      } else {
        salary = new Salary({
          employeeId: employee._id,
          month,
          year,
          basicSalary: employee.salary,
          overtimeAmount,
          teaAllowance,
          advanceDeduction,
          finalSalary,
        });
      }
      
      await salary.save();
      const savedSalary = await Salary.findById(salary._id).populate('employeeId', 'name');
      salaries.push(savedSalary);
    }

    res.status(200).json(salaries);
  } catch (error) {
    console.error('Error calculating salaries:', error);
    res.status(500).json({ message: 'Failed to calculate salaries' });
  }
};

const calculateSalary = async (req, res) => {
  const { employeeId, month, year } = req.body;
  const employee = await Employee.findById(employeeId);
  if (!employee) {
    return res.status(404).json({ message: 'Employee not found' });
  }

  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0);
  const attendances = await Attendance.find({
    employeeId,
    date: { $gte: startDate, $lte: endDate },
  });

  let totalOvertime = 0;
  let teaCount = 0;

  attendances.forEach(att => {
    totalOvertime += att.overtime;
    if (!att.teaAllowanceTaken) {
      if (att.overtime >= 8) {
        teaCount += 2;
      } else if (att.overtime >= 4) {
        teaCount += 1;
      }
    }
  });

  const hourlyRate = employee.salary / 270;
  const overtimeRate = hourlyRate * 1.5;
  const overtimeAmount = totalOvertime * overtimeRate;
  const teaAllowance = teaCount * TEA_RATE;

  const advances = await Advance.find({
    employeeId,
    date: { $gte: startDate, $lte: endDate },
  });
  const advanceDeduction = advances.reduce((sum, adv) => sum + adv.amount, 0);

  const finalSalary = employee.salary + overtimeAmount + teaAllowance - advanceDeduction;

  let salary = await Salary.findOne({ employeeId, month, year });
  if (salary) {
    salary.basicSalary = employee.salary;
    salary.overtimeAmount = overtimeAmount;
    salary.teaAllowance = teaAllowance;
    salary.advanceDeduction = advanceDeduction;
    salary.finalSalary = finalSalary;
  } else {
    salary = new Salary({
      employeeId,
      month,
      year,
      basicSalary: employee.salary,
      overtimeAmount,
      teaAllowance,
      advanceDeduction,
      finalSalary,
    });
  }

  const savedSalary = await salary.save();
  const populatedSalary = await Salary.findById(savedSalary._id).populate('employeeId', 'name');
  res.status(200).json(populatedSalary);
};

const getSalaries = async (req, res) => {
  const { employeeId, month, year } = req.query;
  let query = {};
  if (employeeId) query.employeeId = employeeId;
  if (month) query.month = month;
  if (year) query.year = year;
  const salaries = await Salary.find(query).populate('employeeId', 'name');
  res.json(salaries);
};

const getSalaryById = async (req, res) => {
  const salary = await Salary.findById(req.params.id).populate('employeeId');
  if (salary) {
    res.json(salary);
  } else {
    res.status(404).json({ message: 'Salary not found' });
  }
};

module.exports = {
  calculateSalary,
  calculateAndSaveSalaries,
  getSalaries,
  getSalaryById,
};
