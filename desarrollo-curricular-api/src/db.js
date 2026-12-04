// db.js: conecta la API con MongoDB por medio de Mongoose.

const mongoose = require('mongoose');
const modelos = require('./models');

async function conectarDB({ uri = process.env.MONGODB_URI, base } = {}) {
  mongoose.set('sanitizeFilter', true);

  await mongoose.connect(uri, { dbName: base, serverSelectionTimeoutMS: 5000 });
  await Promise.all(Object.values(modelos).map(modelo => modelo.init()));
  console.log(`Conectado a MongoDB, base: ${mongoose.connection.name}`);
}

async function desconectarDB() {
  await mongoose.disconnect();
}

module.exports = { conectarDB, desconectarDB };
