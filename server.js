const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware-ek
app.use(cors());
app.use(express.json());

// Route-ok
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/wallets', require('./routes/walletRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/transactions', require('./routes/transactionRoutes'));
app.use('/api/recurring', require('./routes/recurringRoutes'));
app.use('/api/transfers', require('./routes/transferRoutes'));
app.use('/api/statistics', require('./routes/statisticsRoutes'));
app.use('/api/calendar', require('./routes/calendarRoutes'));


app.listen(process.env.PORT, () => {
    console.log(`Server running on port ${process.env.PORT}`);
});
