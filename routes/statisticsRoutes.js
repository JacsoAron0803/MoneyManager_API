const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { tokenCheck } = require('../config/jwt');

//ossz bevetel, napi atlag kiadas, havi atlag kiadas

router.get('/summary', tokenCheck, (req, res) => {
    db.query('SELECT SUM(amount) AS total_income FROM transactions WHERE user_id = ? AND type = "income"', [req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error" + err.message})
        }

        if (results.length === 0) {
            return res.status(404).json({error: "No income transactions found!"})
        }

        const totalIncome = results[0].total_income;

        db.query('SELECT SUM(amount) AS total_expense FROM transactions WHERE user_id = ? AND type = "expense"', [req.user.ID], (err, results) => {
            if (err) {
                return res.status(500).json({error: "Database query error" + err.message})
            }

            if (results.length === 0) {
                return res.status(404).json({error: "No expense transactions found!"})
            }

            const totalExpense = results[0].total_expense
            const difference = totalIncome - totalExpense
            
            db.query('SELECT AVG(amount) AS daily_expense FROM transactions WHERE user_id = ? AND type = "expense"', [req.user.ID], (err, results) => {
                if (err) {
                    return res.status(500).json({error: "Database query error" + err.message})
                }

                if (results.length === 0) {
                    return res.status(404).json({error: "No expense transactions found!"})
                }

                const daily = results[0].daily_expense

                db.query('SELECT AVG(amount) AS monthly_expense FROM transactions WHERE user_id = ? AND type = "expense" AND MONTH(transaction_date) = MONTH(CURRENT_DATE()) AND YEAR(transaction_date) = YEAR(CURRENT_DATE())', [req.user.ID], (err, results) => {
                    if (err) {
                        return res.status(500).json({error: "Database query error" + err.message})
                    }

                    if (results.length === 0) {
                        return res.status(404).json({error: "No expense transactions found for this month!"})
                    }

                    const monthly = results[0].monthly_expense

                    return res.status(200).json({ totalIncome, totalExpense, difference, daily, monthly})
                })
            })
        })
    })
})

//havi bevetel, kiadas

router.get('/monthly', tokenCheck, (req, res) => {
    db.query('SELECT SUM(amount) AS total_income FROM transactions WHERE user_id = ? AND type = "income" AND MONTH(transaction_date) = MONTH(CURRENT_DATE()) AND YEAR(transaction_date) = YEAR(CURRENT_DATE())', [req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error" + err.message})
        }

        if (results.length === 0) {
            return res.status(404).json({error: "No income transactions found for this month!"})
        }

        const totalIncome = results[0].total_income;

        db.query('SELECT SUM(amount) AS total_expense FROM transactions WHERE user_id = ? AND type = "expense" AND MONTH(transaction_date) = MONTH(CURRENT_DATE()) AND YEAR(transaction_date) = YEAR(CURRENT_DATE())', [req.user.ID], (err, results) => {
            if (err) {
                return res.status(500).json({error: "Database query error" + err.message})
            }

            if (results.length === 0) {
                return res.status(404).json({error: "No expense transactions found for this month!"})
            }

            const totalExpense = results[0].total_expense
            return res.status(200).json({ totalIncome, totalExpense})
        })
    })
})

//kiadas,bevetel kategoria szerint
router.get('/categories', tokenCheck, (req, res) => {

    db.query('SELECT categories.name, SUM(transactions.amount) AS total_amount FROM transactions INNER JOIN categories ON transactions.category_id = categories.id WHERE transactions.user_id = ? AND transactions.type = "expense" GROUP BY categories.name', [req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error: " + err.message});
        }
        const expense = results;

        db.query('SELECT categories.name, SUM(transactions.amount) AS total_amount FROM transactions INNER JOIN categories ON transactions.category_id = categories.id WHERE transactions.user_id = ? AND transactions.type = "income" GROUP BY categories.name', [req.user.ID], (err, results) => {
            if (err) {
                return res.status(500).json({error: "Database query error: " + err.message});
            }

            const income = results;
            return res.status(200).json({expense, income});
        });
    });
});

//kiadas,bevetel penztarca szerint
router.get('/wallets', tokenCheck, (req, res) => {
    db.query('SELECT wallets.name, SUM(transactions.amount) AS total_amount FROM transactions INNER JOIN wallets ON transactions.wallet_id = wallets.id WHERE transactions.user_id = ? AND transactions.type = "expense" GROUP BY wallets.name', [req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error: " + err.message})
        }

        const expense = results

        db.query('SELECT wallets.name, SUM(transactions.amount) AS total_amount FROM transactions INNER JOIN wallets ON transactions.wallet_id = wallets.id WHERE transactions.user_id = ? AND transactions.type = "income" GROUP BY wallets.name', [req.user.ID], (err, results) => {
            if (err) {
                return res.status(500).json({error: "Database query error: " + err.message})
            }

            const income = results
            return res.status(200).json({expense, income})
        });
    });
})

//legnagyobb kiadasok
router.get('/top-expenses', tokenCheck, (req, res) => {
    db.query('SELECT * FROM transactions WHERE user_id = ? AND type = "expense" ORDER BY amount DESC LIMIT 5', [req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error: " + err.message})
        }

        if (results.length === 0) {
            return res.status(404).json({error: "No expense transactions found!"})
        }

        return res.status(200).json(results)
    })
})

//penztarcak egyenlegenek idobeli valtozasa

router.get('/balance-history', tokenCheck, (req, res) => {
    db.query('SELECT wallets.name, transactions.transaction_date, transactions.type, transactions.amount FROM transactions INNER JOIN wallets ON transactions.wallet_id = wallets.id WHERE transactions.user_id = ? ORDER BY transactions.transaction_date ASC', [req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error: " + err.message});
        }
        if (results.length === 0) {
            return res.status(404).json({error: "No transactions found!"});
        }

        return res.status(200).json({results});
    });
});

module.exports = router;