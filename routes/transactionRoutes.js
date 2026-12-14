const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { tokenCheck } = require('../config/jwt');

router.post('/', tokenCheck, (req, res) => {
    const { type, amount, transaction_date, note } = req.body

    if (!type || !amount || !transaction_date || !note) {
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

            db.query('INSERT INTO transactions(wallet_id, category_id, user_id, type, amount, transaction_date, note, created_at) VALUES (?, ?, ? , ?, ?, ?, ?, CURRENT_TIMESTAMP)', [req.body.wallet_id, req.body.category_id, req.user.ID, type, amount, transaction_date, note], (err, results) => {
                if (err) {
                    return res.status(500).json({error: "Database query error" + err.message})
                }

                return res.status(201).json({message: 'Transaction created successfully!'})
            })
        })
    })

})

router.get('/', tokenCheck, (req, res) => {
    const { search, type, wallet_id, category_id, start_date, end_date, sort, order } = req.query

    let sql = 'SELECT * FROM transactions WHERE user_id = ?'
    let params = [req.user.ID]

    if (search) {
        sql += ' AND note LIKE ?'
        params.push('%' + search + '%')
    }

    if (type) {
        sql += ' AND type = ?'
        params.push(type)
    }

    if (wallet_id) {
        sql += ' AND wallet_id = ?'
        params.push(wallet_id)
    }

    if (category_id) {
        sql += ' AND category_id = ?'
        params.push(category_id)
    }

    if (start_date) {
        sql += ' AND transaction_date >= ?'
        params.push(start_date)
    }
    if (end_date) {
        sql += ' AND transaction_date <= ?'
        params.push(end_date)
    }

    if (sort === 'amount') {
        sql += ' ORDER BY amount'
    } else {
        sql += ' ORDER BY transaction_date'
    }

    if (order === 'asc') {
        sql += ' ASC'
    } else {
        sql += ' DESC'
    }

    db.query(sql, params, (err, results) => {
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
    const {type, amount, transaction_date, note } = req.body

    if (!type || !amount || !transaction_date || !note) {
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

            db.query('UPDATE transactions SET wallet_id = ?, category_id = ?, type = ?, amount = ?, transaction_date = ?, note = ? WHERE id = ? AND user_id = ?', [req.body.wallet_id, req.body.category_id, type, amount, transaction_date, note, tID, req.user.ID], (err, results) => {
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