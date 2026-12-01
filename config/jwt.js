var jwt = require('jsonwebtoken');
require('dotenv').config({path: __dirname + '/../.env'});
const db = require('./db');


function generateToken(payload){
    const signOption = {
        expiresIn: process.env.JWT_EXPIRES_IN
    }
    return jwt.sign(payload, process.env.JWT_SECRET, signOption);
}

function verifyToken(token){
    return jwt.verify(token, process.env.JWT_SECRET);
}

function tokenCheck(req, res, next){
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({error: 'Access denied. No token provided'});
    }

    try {
        const decoded = verifyToken(token);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(400).json({error: 'Invalid or expired token'});
    }
}
function userCheck(req, res, next){
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    const itemID = req.params.id;
    const table = req.table; 

    if (!token) {
        return res.status(401).json({error: 'Access denied. No token provided'});
    }

    try {
        const decoded = verifyToken(token);
        req.user = decoded;
        db.query(`SELECT * FROM ${table} WHERE id=?`, [itemID], (err, results) => {
            if (err) {
                return res.status(500).json({error: 'Database query error'  + err.message});
            }
            if (results.length < 1) {
                return res.status(404).json({error: 'No items found'});
            } 
            if (req.user.ID != results[0].user_id && req.user.role != "admin") {
                return res.status(403).json({error: 'Access denied. Specific user only'});
            }
            next();
        });
    } catch (error) {
        return res.status(400).json({error: 'Invalid or expired token'});
    }
}

function adminCheck(req, res, next){
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({error: 'Access denied. No token provided'});
    }

    try {
        const decoded = verifyToken(token);
        req.user = decoded;
        if (req.user.role !== 'admin') {
            return res.status(403).json({error: 'Access denied. Admins only'});
        }
        next();
    } catch (error) {
        return res.status(400).json({error: 'Invalid or expired token'});
    }
}

module.exports = {
    generateToken,
    verifyToken,
    tokenCheck,
    userCheck,
    adminCheck
};