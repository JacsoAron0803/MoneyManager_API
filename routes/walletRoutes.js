const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { tokenCheck, userCheck } = require('../config/jwt');

//uj wallet
router.post('/', tokenCheck, (req, res) => {
    req.table = 'wallets'
    const { name, description, currency, opening_balance} = req.body;

    if (!name || !description || !currency || !opening_balance) {
        return res.status(400).json({error: "Missing required fields!"})
    }
    if (opening_balance < 0) {
        return res.status(400).json({error: "Balance cannot be negative!"})
    }
    if (isNaN(opening_balance)){
        return res.status(400).json({error: "Balance must be a number!"})
    }

    db.query('INSERT INTO wallets(user_id, name, description, currency, opening_balance, created_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)', [req.user.ID, name, description, currency, opening_balance], (err, results) => {
        if (err){
            return res.status(500).json({error: "Database query error" + err.message})
        }
        return res.status(201).json({message: 'Wallet created successfully!'})
    })

})

//sajat penztarca lekerdezese
router.get('/', tokenCheck, (req, res) => {
    db.query('SELECT * FROM wallets WHERE user_id = ?', [req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error" + err.message})
        }
        if (results.length === 0) {
            return res.status(404).json({error: "No wallets found!"})
        }

        return res.status(200).json(results)
    })
})

//egy penztarca lekerdezese ID alapjan
router.get('/:id', tokenCheck, (req, res) => {
    const walletID = req.params.id;

    db.query('SELECT * FROM wallets WHERE id = ? AND user_id = ?', [walletID, req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error" + err.message})
        }
        if (results.length === 0) {
            return res.status(404).json({error: "Wallet not found!"})
        }

        return res.status(200).json(results[0])
    })
})

//penztarca modositas ID alapjan
router.put('/:id', tokenCheck, (req, res) => {
    const walletID = req.params.id;
    const {name, description, currency, opening_balance} = req.body;

    if (!name || !description || !currency || !opening_balance) {
        return res.status(400).json({error: "Missing required fields!"})
    }
    if (opening_balance < 0) {
        return res.status(400).json({error: "Balance cannot be negative!"})
    }
    if (isNaN(opening_balance)){
        return res.status(400).json({error: "Balance must be a number!"})
    }

    db.query('UPDATE wallets SET name = ?, description = ?, currency = ?, opening_balance = ? WHERE id = ? AND user_id = ?', [name, description, currency, opening_balance, walletID, req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error" + err.message})
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({error: "Wallet not found!"})
        }

        return res.status(200).json({message: "Wallet updated successfully!"})
    })
})

//penztarca torlese ID alapjan
router.delete('/:id', tokenCheck, (req, res) => {
    const walletID = req.params.id;

    db.query('DELETE FROM wallets WHERE id = ? AND user_id = ?', [walletID, req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error" + err.message})
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({error: "Wallet not found!"})
        }

        return res.status(200).json({message: "Wallet deleted successfully!"})
    })
})
//egyenleg lekerdezes

router.get('/:id/balance', tokenCheck, (req, res) => {
    const walletID = req.params.id;

    db.query('SELECT * from wallets WHERE id = ? AND user_id = ?', [walletID, req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error" + err.message})
        }
        if (results.length === 0) {
            return res.status(404).json({error: "Wallet not found!"})
        }

        const openingBalance = Number(results[0].opening_balance)


        db.query('SELECT SUM(amount) AS total_expense FROM transactions WHERE wallet_id = ? AND user_id = ? AND type = "expense"', [walletID, req.user.ID], (err, results) => {
            if (err) {
                return res.status(500).json({error: "Database query error" + err.message})
            }

            const totalExpense = results[0].total_expense

            db.query('SELECT SUM(amount) AS total_income FROM transactions WHERE wallet_id = ? AND user_id = ? AND type = "income"', [walletID, req.user.ID], (err, results) => {
                if (err) {
                    return res.status(500).json({error: "Database query error" + err.message})
                }

                const totalIncome = results[0].total_income
                
                db.query('SELECT SUM(received_amount) AS total_received FROM transfers WHERE destination_wallet_id = ?', [walletID], (err, results) => {
                    if (err) {
                        return res.status(500).json({error: "Database query error" + err.message})
                    }

                    const totalReceived = results[0].total_received

                    db.query('SELECT SUM(sent_amount) AS total_sent FROM transfers WHERE source_wallet_id = ?', [walletID], (err, results) => {
                        if (err) {
                            return res.status(500).json({error: "Database query error" + err.message})
                        }

                        const totalSent = results[0].total_sent
                        const balance = openingBalance + totalIncome - totalExpense + totalReceived - totalSent

                        return res.status(200).json({balance: balance})
                    })
                })
                
            })
        })
    })
})


module.exports = router;