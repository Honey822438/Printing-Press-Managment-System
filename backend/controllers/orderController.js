const Order = require('../models/Order');

const getOrders = async (req, res) => {
  const orders = await Order.find().populate('clientId', 'name');
  res.json(orders);
};

const createOrder = async (req, res) => {
  const order = new Order(req.body);
  const createdOrder = await order.save();
  res.status(201).json(createdOrder);
};

const updateOrder = async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (order) {
    Object.assign(order, req.body);
    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } else {
    res.status(404).json({ message: 'Order not found' });
  }
};

const deleteOrder = async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (order) {
    await Order.findByIdAndDelete(req.params.id);
    res.json({ message: 'Order removed' });
  } else {
    res.status(404).json({ message: 'Order not found' });
  }
};

module.exports = {
  getOrders,
  createOrder,
  updateOrder,
  deleteOrder,
};
