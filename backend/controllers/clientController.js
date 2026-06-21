const Client = require('../models/Client');

const getClients = async (req, res) => {
  const clients = await Client.find();
  res.json(clients);
};

const createClient = async (req, res) => {
  const client = new Client(req.body);
  const createdClient = await client.save();
  res.status(201).json(createdClient);
};

const updateClient = async (req, res) => {
  const client = await Client.findById(req.params.id);
  if (client) {
    Object.assign(client, req.body);
    const updatedClient = await client.save();
    res.json(updatedClient);
  } else {
    res.status(404).json({ message: 'Client not found' });
  }
};

const deleteClient = async (req, res) => {
  const client = await Client.findById(req.params.id);
  if (client) {
    await Client.findByIdAndDelete(req.params.id);
    res.json({ message: 'Client removed' });
  } else {
    res.status(404).json({ message: 'Client not found' });
  }
};

module.exports = {
  getClients,
  createClient,
  updateClient,
  deleteClient,
};
