const express = require('express');
const { registerCustomer, loginCustomer } = require('../controllers/userController');


const router = express.Router();

router.post('/register', express.json(), registerCustomer);
router.post('/login', express.json(), loginCustomer);

module.exports = router;
