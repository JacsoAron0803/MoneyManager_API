const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { tokenCheck } = require('../config/jwt');

// atvezetes listazas
router.get('/', tokenCheck, (req, res) => {
    db.query('SELECT * FROM transfers WHERE source_wallet_id IN (SELECT id FROM wallets WHERE user_id = ?) AND destination_wallet_id IN (SELECT id FROM wallets WHERE user_id = ?)', [req.user.ID, req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error: " + err.message});
        }

        return res.status(200).json(results);
    });
});

// atvezetes letrehozasa
router.post('/', tokenCheck, (req, res) => {

    const { sourceWalletId, destinationWalletId, sentAmount, receivedAmount, transferDate, note } = req.body;

    if (!sourceWalletId || !destinationWalletId || !sentAmount || !receivedAmount || !transferDate) {
        return res.status(400).json({error: "Missing required fields!"});
    }

    if (sourceWalletId == destinationWalletId || Number(sentAmount) <= 0 || Number(receivedAmount) <= 0) {
        return res.status(400).json({error: "Invalid transfer data!"});
    }

    db.getConnection((err, connection) => {
        if (err) {
            return res.status(500).json({error: err.message});
        }

        connection.beginTransaction((err) => {
            if (err) {
                connection.release();
                return res.status(500).json({error: err.message});
            }

            connection.query('SELECT * FROM wallets WHERE id IN (?, ?) AND user_id = ?', [sourceWalletId, destinationWalletId, req.user.ID], (err, wallets) => {

                if (err || wallets.length !== 2) {
                    return connection.rollback(() => {
                        connection.release();
                        res.status(400).json({error: "Wallet not found!"});
                    });
                }

                connection.query('SELECT w.opening_balance + COALESCE(SUM(CASE WHEN t.type = "income" THEN t.amount ELSE 0 END), 0) - COALESCE(SUM(CASE WHEN t.type = "expense" THEN t.amount ELSE 0 END), 0) + (SELECT COALESCE(SUM(received_amount), 0) FROM transfers WHERE destination_wallet_id = w.id) - (SELECT COALESCE(SUM(sent_amount), 0) FROM transfers WHERE source_wallet_id = w.id) AS balance FROM wallets w LEFT JOIN transactions t ON t.wallet_id = w.id AND t.user_id = ? WHERE w.id = ? GROUP BY w.id', [req.user.ID, sourceWalletId], (err, result) => {

                    if (err || result.length === 0) {
                        return connection.rollback(() => {
                            connection.release();
                            res.status(500).json({error: "Balance query error!"});
                        });
                    }

                    if (Number(result[0].balance) < Number(sentAmount)) {
                        return connection.rollback(() => {
                            connection.release();
                            res.status(400).json({error: "Not enough money in source wallet!"});
                        });
                    }

                    connection.query('INSERT INTO transfers (source_wallet_id, destination_wallet_id, sent_amount, received_amount, transfer_date, note) VALUES (?, ?, ?, ?, ?, ?)', [sourceWalletId, destinationWalletId, sentAmount, receivedAmount, transferDate, note || null], (err) => {

                        if (err) {
                            return connection.rollback(() => {
                                connection.release();
                                res.status(500).json({error: err.message});
                            });
                        }

                        connection.commit((err) => {
                            if (err) {
                                return connection.rollback(() => {
                                    connection.release();
                                    res.status(500).json({error: err.message});
                                });
                            }

                            connection.release();
                            res.status(201).json({message: "Transfer created successfully!"});
                        });
                    });
                });
            });
        });
    });
});

// atvezetes torlese
router.delete('/:id', tokenCheck, (req, res) => {

    const transferID = req.params.id;

    db.query('DELETE transfers FROM transfers INNER JOIN wallets ON transfers.source_wallet_id = wallets.id WHERE transfers.id = ? AND wallets.user_id = ?', [transferID, req.user.ID], (err, results) => {

        if (err) {
            return res.status(500).json({error: "Database query error: " + err.message});
        }

        if (results.affectedRows === 0) {
            return res.status(404).json({error: "Transfer not found!"});
        }

        return res.status(200).json({message: "Transfer deleted successfully!"});
    });
});


module.exports = router;