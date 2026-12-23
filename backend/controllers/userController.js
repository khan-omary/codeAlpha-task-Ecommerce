const Joi = require('joi');
const bcrypt = require('bcrypt');
const { createCustomer, findUserByEmail } = require('../models/userModel');
const jwt = require('jsonwebtoken');


const registerSchema = Joi.object({
    name: Joi.string().trim().min(1).max(100).required(),
    email: Joi.string().trim().lowercase().email().max(255).required(),
    password: Joi.string().min(8).max(72, 'utf8').required(),
}).unknown(false).required();


const loginSchema = Joi.object({
    email: Joi.string().trim().lowercase().email().max(255).required(),
    password: Joi.string().min(1).max(72, 'utf8').required()
}).unknown(false).required();


async function registerCustomer(req, res) {
    const {error , value} = registerSchema.validate(req.body);

    if (error) {
        return res.status(400).json({
            message: error.details[0].message
        });
    }
    try {
        const {name, email, password} = value;
        const passwordHash = await bcrypt.hash(password,12);

        const id = await createCustomer({name, email, passwordHash});
        return res.status(201).json({id})

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'Unable to register with this email.'
            });
        }
        console.error('Customer registration failed:', error.stack);
        return res.status(500).json({
            message: 'Unable to register customer.'
        });
    }
}

async function verifyCredentials(email, password) {

    const user = await findUserByEmail(email);
    if (!user) {
        return null;
    }
    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
        return null;
    }
    return {id:user.id, email: user.email, role:user.role};

}


async function loginCustomer(req, res) {
    const { error, value } = loginSchema.validate(req.body);

    if (error) {
        return res.status(400).json({
            message: error.details[0].message
        });
    }

    try {
        const user = await verifyCredentials(value.email, value.password);

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const token = jwt.sign(
            {sub: String(user.id)},
            process.env.JWT_SECRET,
            {algorithm: 'HS256', expiresIn: '120m'}
        )

        return res.status(200).json({ user, token });

    } catch (err) {
        console.error('Login failed:', err.code || err.name);
        console.error('login : ', err.message)
        return res.status(500).json({
            message: 'Unable to log in.'
        });
    }
}


module.exports = {registerCustomer, loginCustomer};