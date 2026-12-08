const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { tokenCheck } = require('../config/jwt');

// atvezetes listazas
router.get('/', tokenCheck, (req, res) => {
    db.query('SELECT * FROM transfers INNER JOIN wallets ON transfers.source_wallet_id = wallets.id WHERE wallets.user_id = ?', [req.user.ID], (err, results) => {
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

        if (sourceWalletId == destinationWalletId || Number(sentAmount) <= 0) {
            return res.status(400).json({error: "Invalid transfer data!"});
        }

        db.query('SELECT * FROM wallets WHERE id = ? AND user_id = ?', [sourceWalletId, req.user.ID], (err, results) => {
            if (err) {
                return res.status(500).json({error: "Database query error: " + err.message});
            }
            if (results.length === 0) {
                return res.status(404).json({error: "Source wallet not found!"});
            }

            db.query('SELECT * FROM wallets WHERE id = ? AND user_id = ?', [destinationWalletId, req.user.ID], (err, results) => {
                if (err) {
                    return res.status(500).json({error: "Database query error: " + err.message});
                }
                if (results.length === 0) {
                    return res.status(404).json({error: "Destination wallet not found!"});
                }

                db.query('INSERT INTO transfers (source_wallet_id, destination_wallet_id, sent_amount, received_amount, transfer_date, note) VALUES (?, ?, ?, ?, ?, ?)', [sourceWalletId, destinationWalletId, sentAmount, receivedAmount, transferDate, note || null], (err, results) => {
                    if (err) {
                        return res.status(500).json({error: "Database query error: " + err.message});
                    }
                    return res.status(201).json({message: "Transfer created successfully!"});
                })
            })
    })
    
})  

// atvezetes torlese
router.delete('/:id', tokenCheck, (req, res) => {
    const transferID = req.params.id;

    db.query('DELETE FROM transfers WHERE id = ?', [transferID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error: " + err.message});
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({error: "Transfer not found!"});
        }

        return res.status(200).json({message: "Transfer deleted successfully!"});
    })
})


module.exports = router;