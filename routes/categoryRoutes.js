const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { tokenCheck } = require('../config/jwt');

router.get('/', tokenCheck, (req, res) => {
    db.query('SELECT * FROM categories WHERE user_id = ?', [req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database query error' });
        }

        return res.status(200).json(results);
    });
});
    
router.get('/:id', tokenCheck, (req, res) => {
    const categoryID = req.params.id;
    db.query('SELECT * FROM categories WHERE id = ? AND user_id = ?', [categoryID, req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database query error' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'Category not found' });
        }
        return res.status(200).json(results[0]);
    });
});

router.post('/', tokenCheck, (req, res) => {
    const {name, type, color, icon} = req.body;
    if(!name || !type || !color || !icon){
        return res.status(400).json({error: 'Missing required fields'});
    }
    db.query('INSERT INTO categories (name, type, color, icon, user_id) VALUES (?, ?, ?, ?, ?)', [name, type, color, icon, req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database query error' });
        }
        return res.status(201).json({ message: 'Category created successfully' });
    });
});

router.patch('/:id', tokenCheck, (req, res) => {
    const categoryID = req.params.id;
    const {name, type, color, icon} = req.body;

    db.query('UPDATE categories SET name = ?, type = ?, color = ?, icon = ? WHERE id = ? AND user_id = ?', [name, type, color, icon, categoryID, req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database query error' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'Category not found' });
        }
        return res.status(200).json({ message: 'Category updated successfully' });
    });
});

router.delete('/:id', tokenCheck, (req, res) => {
    const categoryID = req.params.id;

    db.query('DELETE FROM categories WHERE id = ? AND user_id = ?', [categoryID, req.user.ID], (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Database query error' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'Category not found' });
        }
        return res.status(200).json({ message: 'Category deleted successfully' });
    });
});

module.exports = router;
