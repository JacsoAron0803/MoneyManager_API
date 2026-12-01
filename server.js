const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

const authRoutes = require('./routes/authRoutes');
const walletRoutes = require('./routes/walletRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const recurringRoutes = require('./routes/recurringRoutes');
const transferRoutes = require('./routes/transferRoutes');
const statisticsRoutes = require('./routes/statisticsRoutes');
const calendarRoutes = require('./routes/calendarRoutes');
// middlewareek
app.use(cors());
app.use(express.json());

// routeok
app.use('/api/auth', authRoutes);
app.use('/api/wallets', walletRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/recurring', recurringRoutes);
app.use('/api/transfers', transferRoutes);
app.use('/api/statistics', statisticsRoutes);
app.use('/api/calendar', calendarRoutes);


app.listen(process.env.PORT, () => {
    console.log(`Server running on port ${process.env.PORT}`);
});
