const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { generateToken } = require('../config/jwt');
const passwdRegExp = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{8,}$/; // 8hosszu 1 nagybetu 1 kicsi 1 szam
const emailRegExp = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/register', (req, res) => {
    const {username, email, password, confirm} = req.body;

    if (!username || !email || !password || !confirm) {
        return res.status(401).json({error: "Missing required fields!"});
    }
    if (!emailRegExp.test(email)) {
        return res.status(401).json({error: "Invalid email format!"});
    }
    if (!passwdRegExp.test(password)) {
        return res.status(401).json({error: "Invalid password! (8 char, 1 uppercase, 1 lowercase)"});
    }

    if (password != confirm) {
        return res.status(400).json({error: 'The passwords do not match!'});
    }

    db.query('SELECT * FROM users WHERE email = ?', [email], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error" + err.message});
        }

        if (results.length > 0) {
            return res.status(409).json({error: "This email is already registered!"});
        }

        db.query('INSERT INTO users(name, email, password, role, created_at) VALUES (?, ?, SHA1(?), ?, CURRENT_TIMESTAMP)', [username, email, password, 'user'], (err1, _results) => {
            if (err1) {
                return res.status(500).json({error: "Database query error" + err1.message});
            }

            return res.status(201).json({message: 'Registered successfully!'});
        });
    });
});

router.post('/login', (req, res) => {
    const {email, password} = req.body;

    if (!email || !password) {
        return res.status(401).json({error: "Missing required fields!"});
    }

    db.query('SELECT * FROM users WHERE email = ? AND password = SHA1(?)', [email, password], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error" + err.message});
        }
        if (results.length === 0) {
            return res.status(401).json({error: "Invalid email or password!"});
        }

        const token = generateToken({
            ID: results[0].id,
            name: results[0].name,
            email: results[0].email,
            role: results[0].role
        });

        return res.status(200).json({message: "Login successful!", token});
    });
});

router.patch('/password/:id', (req, res) => {
    const {id} = req.params;
    const {oldPass, newPass, confirm} = req.body;

    if (!oldPass || !newPass || !confirm) {
        return res.status(400).json({error: "Missing required fields!"});
    }

    if (newPass !== confirm) {
        return res.status(400).json({error: "The new passwords do not match!"});
    }

    if (!passwdRegExp.test(newPass)) {
        return res.status(400).json({error: "Invalid new password! (8 char, 1 uppercase, 1 lowercase)"});
    }

    db.query('SELECT * FROM users WHERE id = ? AND password = SHA1(?)', [id, oldPass], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error" + err.message});
        }
        if (results.length === 0) {
            return res.status(401).json({error: "Invalid old password!"});
        }

        db.query('UPDATE users SET password = SHA1(?) WHERE id = ?', [newPass, id], (err1, results) => {
            if (err1) {
                return res.status(500).json({error: "Database query error" + err1.message});
            }

            return res.status(200).json({message: "Password updated successfully!"});
        });
    });
});


router.patch('/email/:id', (req, res) => {
    const { id } = req.params;
    const { oldEmail, newEmail } = req.body;

    if (!oldEmail || !newEmail) {
        return res.status(400).json({error: "Missing required fields!"});
    }
    db.query('SELECT * FROM users WHERE id = ? AND email = ?', [id, oldEmail], (err, results) => {
        if (err) {
            return res.status(500).json({error: "Database query error " + err.message});
        }
        if (results.length === 0) {
            return res.status(404).json({error: "Wrong user ID or old email!"});
        }
        db.query('SELECT * FROM users WHERE email = ? AND id != ?', [newEmail, id], (err, results) => {
            if (err) {
                return res.status(500).json({error: "Database query error " + err.message});
            }
            if (results.length > 0) {
                return res.status(401).json({error: "This email is already registered!"});
            }
            db.query('UPDATE users SET email = ? WHERE id = ?', [newEmail, id], (err, results) => {
                if (err) {
                    return res.status(500).json({error: "Database query error " + err.message});
                }
                return res.status(200).json({message: "Email updated successfully!"});
            });
        });
    });
});



router.patch('/username/:id', (req, res) => {
    const { id } = req.params;
    const { oldUsername, newUsername } = req.body;

    if (!oldUsername || !newUsername) {
        return res.status(400).json({ error: "Missing required fields!" });
    }
    db.query('SELECT * FROM users WHERE id = ? AND name = ?', [id, oldUsername], (err, results) => {
        if (err) {
            return res.status(500).json({ error: "Database query error " + err.message });
        }
        if (results.length === 0) {
            return res.status(400).json({ error: "The old username does not match!" });
        }
        db.query('SELECT * FROM users WHERE name = ? AND id != ?', [newUsername, id], (err, results) => {
            if (err) {
                return res.status(500).json({ error: "Database query error " + err.message });
            }
            if (results.length > 0) {
                return res.status(401).json({ error: "This username is already registered!" });
            }
            db.query('UPDATE users SET name = ? WHERE id = ?', [newUsername, id], (err, results) => {
                if (err) {
                    return res.status(500).json({ error: "Database query error " + err.message });
                }
                return res.status(200).json({ message: "Username updated successfully!" });
            });
        });
    });
});

module.exports = router;