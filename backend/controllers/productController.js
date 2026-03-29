import { v2 as cloudinary } from "cloudinary"
import { getDB } from "../config/sqlite.js"

// function for add product
const addProduct = async (req, res) => {
    try {
        const db = getDB();
        const { name, description, price, category, subCategory, sizes, bestseller } = req.body

        const image1 = req.files.image1 && req.files.image1[0]
        const image2 = req.files.image2 && req.files.image2[0]
        const image3 = req.files.image3 && req.files.image3[0]
        const image4 = req.files.image4 && req.files.image4[0]

        const images = [image1, image2, image3, image4].filter((item) => item !== undefined)

        let imagesUrl = await Promise.all(
            images.map(async (item) => {
                let result = await cloudinary.uploader.upload(item.path, { resource_type: 'image' });
                return result.secure_url
            })
        )

        const bestsellerVal = bestseller === "true" ? 1 : 0;
        const date = Date.now();

        await db.run(
            'INSERT INTO products (name, description, price, image, category, subCategory, sizes, bestseller, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [name, description, Number(price), JSON.stringify(imagesUrl), category, subCategory, sizes, bestsellerVal, date]
        );

        res.json({ success: true, message: "Product Added" })

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// function for list product
const listProducts = async (req, res) => {
    try {
        const db = getDB();
        const products = await db.all('SELECT * FROM products');
        
        const formattedProducts = products.map(product => ({
            ...product,
            _id: product.id.toString(),
            image: JSON.parse(product.image),
            sizes: JSON.parse(product.sizes),
            bestseller: product.bestseller === 1
        }));

        res.json({success:true, products: formattedProducts})

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// function for removing product
const removeProduct = async (req, res) => {
    try {
        const db = getDB();
        const { id } = req.body;
        await db.run('DELETE FROM products WHERE id = ?', [id]);
        res.json({success:true,message:"Product Removed"})

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// function for single product info
const singleProduct = async (req, res) => {
    try {
        const db = getDB();
        const { productId } = req.body
        const product = await db.get('SELECT * FROM products WHERE id = ?', [productId]);
        
        if (product) {
            product._id = product.id.toString();
            product.image = JSON.parse(product.image);
            product.sizes = JSON.parse(product.sizes);
            product.bestseller = product.bestseller === 1;
        }

        res.json({success:true,product})

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

export { listProducts, addProduct, removeProduct, singleProduct }