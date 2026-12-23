const Joi = require('joi')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken');

const {createUser, findUserByEmail}  = require('../models/userModel');


const registerSchema = Joi.object({
    fullName: Joi.string().trim().min(2).max(100).required(),
    username: Joi.string().trim().lowercase().pattern(/^[a-z0-9_]{3,30}$/).required(),
    email: Joi.string().trim().lowercase().email().max(255).required(),
    password: Joi.string().min(8).max(72, 'utf8').required()
}).unknown(false).required();


const loginSchema = Joi.object({
    email: Joi.string().trim().lowercase().email().max(255).required(),
    password: Joi.string().min(1).max(72, 'utf8').required()
}).unknown(false).required();


async function register(req, res) {
    const {error, value} = registerSchema.validate(req.body);

    if (error) {
        return res.status(400).json({
            message: error.details[0].message
        });
    }
    try {
        const {fullName, username, email, password} = value;
        const passwordHash = await bcrypt.hash(password, 12);

        const userId = await createUser({fullName, username, email, passwordHash});
        return res.status(201).json({
            message: 'User registered successfully',userId
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'Username or email already exists.'
            });
        }
        return next(error)
    }
}


async function verifyCredentials(email, password) {

    const user = await findUserByEmail(email);

    if (!user) { return null;}
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {return null;}

    return {
        id: user.id,
        fullName: user.fullName,
        username: user.username,
        email: user.email
    }
}


async function login(req, res, next) {
    const { error, value } = loginSchema.validate(req.body);

    if (error) {
        return res.status(400).json({ message: error.details[0].message});
    }

    try {
        const user = await verifyCredentials(value.email,value.password);

        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password.'
            });
        }

        const token = jwt.sign(
            { sub: String(user.id) },
            process.env.JWT_SECRET,
            {
                algorithm: 'HS256',
                expiresIn: process.env.JWT_EXPIRES_IN || '2h'
            });
        return res.status(200).json({message: 'Login successful.',user,token});

    } catch (err) {
        return next(err);
    }
}

module.exports = {register, login}