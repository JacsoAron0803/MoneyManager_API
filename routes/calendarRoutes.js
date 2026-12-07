const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { tokenCheck } = require('../config/jwt');

router.get('/', tokenCheck, (req, res) => {
    const userID = req.user.ID;
    const { start, end } = req.query;

    if (!start || !end) {
        return res.status(400).json({ error: 'Missing dates' });
    }
    db.query(`SELECT * FROM transactions INNER JOIN wallets ON transactions.wallet_id = wallets.id WHERE wallets.user_id = ? AND transactions.transaction_date BETWEEN ? AND ?`,[userID, start, end],(err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database query error' });
        }

        return res.status(200).json(results);
    });
});

module.exports = router;