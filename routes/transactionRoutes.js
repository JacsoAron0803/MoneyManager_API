const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { tokenCheck } = require('../config/jwt');

router.post('/', tokenCheck, (req, res) => {
    const { type, amount, transaction_date, description } = req.body

    if (!type || !amount || !transaction_date || !description) {
        return res.status(400).json({error: "Missing required fields!"})
    }

    if (type !== 'income' && type !== 'expense') {
        return res.status(400).json({error: "Invalid transaction type!"})
    }

    if (amount < 0) {
        return res.status(400).json({error: "Amount cannot be negative!"})
    }

    db.query('SELECT * FROM wallets WHERE id =? AND user_id = ?', [req.body.wallet_id, req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error" + err.message})
        }
        if (results.length === 0) {
            return res.status(404).json({error: "Wallet not found!"})
        }

        db.query('SELECT * FROM categories WHERE id =? AND user_id = ?', [req.body.category_id, req.user.ID], (err, results) => {
            if (err) {
                return res.status(500).json({error: "Database query error" + err.message})
            }
            if (results.length === 0) {
                return res.status(404).json({error: "Category not found!"})
            }

            if (results[0].type !== type) {
                return res.status(400).json({error: "Category type does not match transaction type!"})
            }

            db.query('INSERT INTO transactions(wallet_id, category_id, user_id, type, amount, transaction_date, description, created_at) VALUES (?, ?, ? , ?, ?, ?, ?, CURRENT_TIMESTAMP)', [req.body.wallet_id, req.body.category_id, req.user.ID, type, amount, transaction_date, description], (err, results) => {
                if (err) {
                    return res.status(500).json({error: "Database query error" + err.message})
                }

                return res.status(201).json({message: 'Transaction created successfully!'})
            })
        })
    })

})

router.get('/', tokenCheck, (req, res) => {

    db.query('SELECT * FROM transactions WHERE user_id = ?', [req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error" + err.message})
        }
        if (results.length === 0) {
            return res.status(404).json({error: "No transactions found!"})
        }

        return res.status(200).json(results)
    })
})

router.get('/:id', tokenCheck, (req, res) => {
    const tID = req.params.id;

    db.query('SELECT * FROM transactions WHERE id = ? AND user_id = ?', [tID, req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error" + err.message})
        }
        if (results.length === 0) {
            return res.status(404).json({error: "Transaction not found!"})
        }

        return res.status(200).json(results[0])
    })

})

router.put('/:id', tokenCheck, (req, res) => {
    const tID = req.params.id;
    const {type, amount, transaction_date, description } = req.body

    if (!type || !amount || !transaction_date || !description) {
        return res.status(400).json({error: "Missing required fields!"})
    }

    if (type !== 'income' && type !== 'expense') {
        return res.status(400).json({error: "Invalid transaction type!"})
    }

    if (amount < 0) {
        return res.status(400).json({error: "Amount cannot be negative!"})
    }

    db.query('SELECT * from wallets where id = ? AND user_id = ?', [req.body.wallet_id, req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error" + err.message})
        }
        if (results.length === 0) {
            return res.status(404).json({error: "Wallet not found!"})
        }

        db.query('SELECT * FROM categories WHERE id = ? AND user_id = ?', [req.body.category_id, req.user.ID], (err, results) => {
            if (err) {
                return res.status(500).json({error: "Database query error" + err.message})
            }
            if (results.length === 0) {
                return res.status(404).json({error: "Category not found!"})
            }

            if (results[0].type !== type) {
                return res.status(400).json({error: "Category type does not match transaction type!"})
            }

            db.query('UPDATE transactions SET wallet_id = ?, category_id = ?, type = ?, amount = ?, transaction_date = ?, description = ? WHERE id = ? AND user_id = ?', [req.body.wallet_id, req.body.category_id, type, amount, transaction_date, description, tID, req.user.ID], (err, results) => {
                if (err) {
                    return res.status(500).json({error: "Database query error" + err.message})
                }
                if (results.affectedRows === 0) {
                    return res.status(404).json({error: "Transaction not found!"})
                }
                return res.status(200).json({message: "Transaction updated successfully!"})
            })

        })

    })

})

router.delete('/:id', tokenCheck, (req, res) => {
    const tID = req.params.id;

    db.query('DELETE FROM transactions WHERE id = ? AND user_id = ?', [tID, req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error" + err.message})
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({error: "Transaction not found!"})
        }
        return res.status(200).json({message: "Transaction deleted successfully!"})
    })
})

module.exports = router;