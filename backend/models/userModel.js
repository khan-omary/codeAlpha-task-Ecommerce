const pool = require('../config/db')

async function createCustomer({name, email, passwordHash}) {
    const [result] =await pool.execute(`
        insert into users (name, email, password)
        values (?,?,?)`,[name, email, passwordHash]);

        return result.insertId;
}

async function findUserByEmail(email) {
    const [rows] = await pool.execute(`
        select id, email, role, password as passwordHash 
        from users where email = ? `, [email]);

        return rows[0] ?? null;
}

async function findUserById(id) {
    const [rows] = await pool.execute(
        'SELECT id, role FROM users WHERE id = ?',
        [id]
    );
    return rows[0] ?? null;
}

module.exports = {createCustomer, findUserByEmail, findUserById};