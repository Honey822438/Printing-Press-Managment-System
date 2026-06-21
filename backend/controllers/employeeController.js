const Employee = require('../models/Employee');

const getEmployees = async (req, res) => {
  const employees = await Employee.find();
  res.json(employees);
};

const getEmployeeById = async (req, res) => {
  const employee = await Employee.findById(req.params.id);
  if (employee) {
    res.json(employee);
  } else {
    res.status(404).json({ message: 'Employee not found' });
  }
};

const createEmployee = async (req, res) => {
  const employee = new Employee(req.body);
  const createdEmployee = await employee.save();
  res.status(201).json(createdEmployee);
};

const updateEmployee = async (req, res) => {
  const employee = await Employee.findById(req.params.id);
  if (employee) {
    Object.assign(employee, req.body);
    const updatedEmployee = await employee.save();
    res.json(updatedEmployee);
  } else {
    res.status(404).json({ message: 'Employee not found' });
  }
};

const deleteEmployee = async (req, res) => {
  const employee = await Employee.findById(req.params.id);
  if (employee) {
    await Employee.findByIdAndDelete(req.params.id);
    res.json({ message: 'Employee removed' });
  } else {
    res.status(404).json({ message: 'Employee not found' });
  }
};

module.exports = {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
};
