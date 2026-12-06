const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { tokenCheck } = require('../config/jwt');

router.get('/', tokenCheck, (req, res) => {
    const userID = req.user.ID;
    db.query(`SELECT recurring_transactions. * FROM recurring_transactions INNER JOIN wallets ON recurring_transactions.wallet_id = wallets.id WHERE wallets.user_id = ?`, [userID], (err, results) => {
        if (err) {
            console.error('Recurring query error:', err);
            return res.status(500).json({ error: 'Database query error' });
        }

        return res.status(200).json(results);
    });
});

router.post('/', tokenCheck, (req, res) => {
    const { wallet_id, category_id, type, amount, note, frequency, start_date, end_date, next_due_date, is_active = 1 } = req.body;
    if (!wallet_id || !category_id || !type || !amount || !frequency || !start_date || !next_due_date) {
        return res.status(400).json({ error: 'Missing required fields' });
    }
    db.query('INSERT INTO recurring_transactions (wallet_id, category_id, type, amount, note, frequency, start_date, end_date, next_due_date, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',[wallet_id, category_id, type, amount, note || null, frequency, start_date, end_date || null, next_due_date, is_active],(err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database query error', details: err.message });
        }

        return res.status(200).json({ message: 'Recurring transaction created' });
    });
});


router.patch('/:id', tokenCheck, (req, res) => {
    const recurringID = req.params.id;
    const { wallet_id, category_id, type, amount, note, frequency, start_date, end_date, next_due_date, is_active } = req.body;
    db.query('UPDATE recurring_transactions SET wallet_id = ?, category_id = ?, type = ?, amount = ?, note = ?, frequency = ?, start_date = ?, end_date = ?, next_due_date = ?, is_active = ? WHERE id = ?', [wallet_id, category_id, type, amount, note || null, frequency, start_date, end_date || null, next_due_date, is_active, recurringID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database query error' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'Recurring transaction not found' });
        }
        return res.status(200).json({ message: 'Recurring transaction updated' });
    });
});


router.delete('/:id', tokenCheck, (req, res) => {
    const recurringID = req.params.id;
    db.query('DELETE FROM recurring_transactions WHERE id = ?', [recurringID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database query error' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'Recurring transaction not found' });
        }
        return res.status(200).json({ message: 'Recurring transaction deleted' });
    });
});

router.patch('/:id/status', tokenCheck, (req, res) => {
    const recurringID = req.params.id;
    const { is_active } = req.body;

    db.query('UPDATE recurring_transactions SET is_active = ? WHERE id = ?', [is_active, recurringID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database query error' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'Recurring transaction not found' });
        }
        return res.status(200).json({ message: 'Recurring transaction status updated' });
    });
});

module.exports = router;