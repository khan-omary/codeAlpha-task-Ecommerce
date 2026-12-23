const Joi = require('joi');
const { resume } = require('../config/db');
const { getAllProducts, getProductById, createProduct, updateProduct, deleteProduct} = require('../models/productModel')


const createProductSchema = Joi.object({
    name: Joi.string().trim().min(1).max(150).required(),
    price: Joi.string().pattern(/^\d{1,8}(\.\d{1,2})?$/).required(),
    stock: Joi.number().integer().min(0).max(4294967295).strict().required(),
    description: Joi.string().trim().max(2000).allow('', null)
}).unknown(false).required();


const updateProductSchema = createProductSchema
    .fork(['name', 'price', 'stock'], field => field.optional())
    .min(1);



async function listProducts(req, res) {
    try {
        const products = await getAllProducts();
        return res.status(200).json(products);
    } catch (error) {
        console.error('Failed to load products: ', error.message);
        return res.status(500).json({
            message: 'Unable to load products.'
        });
    }
}

async function showProduct(req, res){
    const {id} = req.params;

    if (!/^[1-9]\d*$/.test(id) || Number(id) > 4294967295) {
        return res.status(400).json({
            message: 'Invalid product ID.'
        });
    }

    try {
        const product = await getProductById(Number(id));
        if (product === null) {
            return res.status(404).json({
                message: 'Product not found!'
            });
        }
        return res.status(200).json(product);
    } catch (error) {
        console.error('Failed to load product:', error.message);
        return res.status(500).json({ message: 'Unable to load product.' });
    }
}


async function addProduct(req, res){
    const { error, value } = createProductSchema.validate(req.body);

    if (error) {
        return res.status(400).json({
            message: error.details[0].message
        });
    }
    try {
        const id = await createProduct(value);
        return res.status(201).json({ id });
    } catch (error) {
        console.error('Failed to create product: ', error.message);
        return res.status(500).json({
            message: "Unable to create product."
        });
    }
}


async function editProduct(req, res) {
    const { id } = req.params;

    if (!/^[1-9]\d*$/.test(id) || Number(id) > 4294967295) {
        return res.status(400).json({ message: 'Invalid product ID.' });
    }

    const { error, value } = updateProductSchema.validate(req.body);

    if (error) {
        return res.status(400).json({
            message: error.details[0].message
        });
    }

    try {
        const affectedRows = await updateProduct(Number(id), value);
        if (affectedRows === 0) {
            return res.status(404).json({ message: 'Product not found.' });
        }

        return res.status(200).json({ message: 'Product updated.' });
    } catch (err) {
        console.error('Product update failed:', err.code || err.name);
        return res.status(500).json({ message: 'Unable to update product.' });
    }
}


async function removeProduct(req, res) {
    const {id} = req.params;

    if (!/^[1-9]\d*$/.test(id) || Number(id) > 4294967295) {
        return res.status(400).json({ message: 'Invalid product ID.' });
    }

    try {
        const affectedRows = await deleteProduct(id);
        if (affectedRows === 0) {
            res.status(404).json({message:'Product Not found!'});
        }
        return res.status(200).json({ message: 'Product deleted successfully.' });
    } catch (error) {
        if (error.code === 'ER_IS_REFERENCED_2') {
            return res.status(409).json({
                message: 'This product is used in an order and cannot be deleted!'
            });
        }
        console.error('Product deletion failed', error.code || error.name);
        return res.status(500).json({
            message: 'Unable to delete product!'});
    }
}


module.exports = { listProducts, showProduct, addProduct, editProduct, removeProduct};