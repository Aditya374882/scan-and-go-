// ============================================
// Database Seeder - Sample Products, Admin User, Coupons
// ============================================
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const User = require('../models/User');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');

const products = [
    // Groceries
    { name: 'Tata Salt (1kg)', barcode: '8901058847123', brand: 'Tata', category: 'Groceries', price: 28, mrp: 30, stock: 200, weight: '1kg', discount: 7, salesCount: 150, tags: ['salt', 'essential'], image: 'https://picsum.photos/seed/salt/400/400' },
    { name: 'Fortune Sunflower Oil (1L)', barcode: '8901058001234', brand: 'Fortune', category: 'Groceries', price: 145, mrp: 170, stock: 80, weight: '1L', discount: 15, salesCount: 120, tags: ['oil', 'cooking'], image: 'https://picsum.photos/seed/oil/400/400' },
    { name: 'Aashirvaad Atta (5kg)', barcode: '8901058002345', brand: 'Aashirvaad', category: 'Groceries', price: 270, mrp: 310, stock: 60, weight: '5kg', discount: 13, salesCount: 95, tags: ['flour', 'wheat'], image: 'https://picsum.photos/seed/flour/400/400' },
    { name: 'India Gate Basmati Rice (5kg)', barcode: '8901058003456', brand: 'India Gate', category: 'Groceries', price: 450, mrp: 520, stock: 45, weight: '5kg', discount: 13, salesCount: 80, tags: ['rice', 'basmati'], image: 'https://picsum.photos/seed/rice/400/400' },
    { name: 'Tata Sampann Chana Dal (1kg)', barcode: '8901058004567', brand: 'Tata Sampann', category: 'Groceries', price: 120, mrp: 140, stock: 70, weight: '1kg', discount: 14, salesCount: 65, tags: ['dal', 'pulses'], image: 'https://picsum.photos/seed/dal/400/400' },
    { name: 'MDH Garam Masala (100g)', barcode: '8901058005678', brand: 'MDH', category: 'Groceries', price: 75, mrp: 85, stock: 100, weight: '100g', discount: 12, salesCount: 110, tags: ['spices', 'masala'], image: 'https://picsum.photos/seed/masala/400/400' },

    // Beverages
    { name: 'Coca-Cola (750ml)', barcode: '5449000000996', brand: 'Coca-Cola', category: 'Beverages', price: 40, mrp: 40, stock: 150, weight: '750ml', discount: 0, salesCount: 200, tags: ['cola', 'cold drink'], image: 'https://picsum.photos/seed/cola/400/400' },
    { name: 'Tata Tea Gold (500g)', barcode: '8901058006789', brand: 'Tata', category: 'Beverages', price: 250, mrp: 280, stock: 90, weight: '500g', discount: 11, salesCount: 130, tags: ['tea', 'chai'], image: 'https://picsum.photos/seed/tea/400/400' },
    { name: 'Nescafe Classic (100g)', barcode: '8901058007890', brand: 'Nescafe', category: 'Beverages', price: 290, mrp: 330, stock: 55, weight: '100g', discount: 12, salesCount: 85, tags: ['coffee', 'instant'], image: 'https://picsum.photos/seed/coffee/400/400' },
    { name: 'Real Fruit Juice Mango (1L)', barcode: '8901058008901', brand: 'Real', category: 'Beverages', price: 105, mrp: 120, stock: 100, weight: '1L', discount: 12, salesCount: 95, tags: ['juice', 'mango'], image: 'https://picsum.photos/seed/mango/400/400' },

    // Dairy
    { name: 'Amul Butter (500g)', barcode: '8901058009012', brand: 'Amul', category: 'Dairy', price: 260, mrp: 280, stock: 40, weight: '500g', discount: 7, salesCount: 160, tags: ['butter', 'dairy'], image: 'https://picsum.photos/seed/butter/400/400' },
    { name: 'Mother Dairy Milk (1L)', barcode: '8901058010123', brand: 'Mother Dairy', category: 'Dairy', price: 60, mrp: 64, stock: 100, weight: '1L', discount: 6, salesCount: 250, tags: ['milk', 'toned'], image: 'https://picsum.photos/seed/milk/400/400' },
    { name: 'Amul Cheese Slices (200g)', barcode: '8901058011234', brand: 'Amul', category: 'Dairy', price: 120, mrp: 135, stock: 60, weight: '200g', discount: 11, salesCount: 75, tags: ['cheese', 'slices'], image: 'https://picsum.photos/seed/cheese/400/400' },
    { name: 'Nestle Dahi (400g)', barcode: '8901058012345', brand: 'Nestle', category: 'Dairy', price: 45, mrp: 50, stock: 80, weight: '400g', discount: 10, salesCount: 90, tags: ['curd', 'dahi'], image: 'https://picsum.photos/seed/curd/400/400' },

    // Snacks
    { name: 'Lay\'s Classic Salted (52g)', barcode: '8901058013456', brand: 'Lay\'s', category: 'Snacks', price: 20, mrp: 20, stock: 200, weight: '52g', discount: 0, salesCount: 300, tags: ['chips', 'potato'], image: 'https://picsum.photos/seed/chips/400/400' },
    { name: 'Haldiram\'s Aloo Bhujia (200g)', barcode: '8901058014567', brand: 'Haldiram\'s', category: 'Snacks', price: 80, mrp: 90, stock: 120, weight: '200g', discount: 11, salesCount: 140, tags: ['namkeen', 'bhujia'], image: 'https://picsum.photos/seed/bhujia/400/400' },
    { name: 'Parle-G Biscuits (800g)', barcode: '8901058015678', brand: 'Parle', category: 'Snacks', price: 65, mrp: 72, stock: 150, weight: '800g', discount: 10, salesCount: 280, tags: ['biscuit', 'glucose'], image: 'https://picsum.photos/seed/biscuit/400/400' },
    { name: 'Cadbury Dairy Milk (110g)', barcode: '8901058016789', brand: 'Cadbury', category: 'Snacks', price: 99, mrp: 110, stock: 100, weight: '110g', discount: 10, salesCount: 190, tags: ['chocolate', 'dairy milk'], image: 'https://picsum.photos/seed/chocolate/400/400' },
    { name: 'Kurkure Masala Munch (90g)', barcode: '8901058017890', brand: 'Kurkure', category: 'Snacks', price: 20, mrp: 20, stock: 180, weight: '90g', discount: 0, salesCount: 220, tags: ['snack', 'kurkure'], image: 'https://picsum.photos/seed/snack/400/400' },

    // Personal Care
    { name: 'Dove Soap (100g)', barcode: '8901058018901', brand: 'Dove', category: 'Personal Care', price: 58, mrp: 65, stock: 100, weight: '100g', discount: 11, salesCount: 120, tags: ['soap', 'bathing'], image: 'https://picsum.photos/seed/soap/400/400' },
    { name: 'Colgate MaxFresh (150g)', barcode: '8901058019012', brand: 'Colgate', category: 'Personal Care', price: 95, mrp: 108, stock: 80, weight: '150g', discount: 12, salesCount: 110, tags: ['toothpaste', 'oral care'], image: 'https://picsum.photos/seed/toothpaste/400/400' },
    { name: 'Head & Shoulders Shampoo (340ml)', barcode: '8901058020123', brand: 'Head & Shoulders', category: 'Personal Care', price: 320, mrp: 370, stock: 50, weight: '340ml', discount: 14, salesCount: 70, tags: ['shampoo', 'hair'], image: 'https://picsum.photos/seed/shampoo/400/400' },
    { name: 'Dettol Hand Wash (200ml)', barcode: '8901058021234', brand: 'Dettol', category: 'Personal Care', price: 85, mrp: 99, stock: 90, weight: '200ml', discount: 14, salesCount: 95, tags: ['handwash', 'hygiene'], image: 'https://picsum.photos/seed/handwash/400/400' },

    // Household
    { name: 'Vim Dishwash Gel (750ml)', barcode: '8901058022345', brand: 'Vim', category: 'Household', price: 130, mrp: 149, stock: 70, weight: '750ml', discount: 13, salesCount: 80, tags: ['dishwash', 'kitchen'], image: 'https://picsum.photos/seed/dishwash/400/400' },
    { name: 'Surf Excel Easy Wash (1.5kg)', barcode: '8901058023456', brand: 'Surf Excel', category: 'Household', price: 215, mrp: 245, stock: 60, weight: '1.5kg', discount: 12, salesCount: 70, tags: ['detergent', 'washing'], image: 'https://picsum.photos/seed/detergent/400/400' },
    { name: 'Harpic Power Plus (500ml)', barcode: '8901058024567', brand: 'Harpic', category: 'Household', price: 95, mrp: 110, stock: 75, weight: '500ml', discount: 14, salesCount: 60, tags: ['toilet', 'cleaner'], image: 'https://picsum.photos/seed/cleaner/400/400' },

    // Frozen
    { name: 'McCain French Fries (750g)', barcode: '8901058025678', brand: 'McCain', category: 'Frozen', price: 175, mrp: 199, stock: 40, weight: '750g', discount: 12, salesCount: 55, tags: ['fries', 'frozen'], image: 'https://picsum.photos/seed/fries/400/400' },
    { name: 'ITC Master Chef Chicken Nuggets (450g)', barcode: '8901058026789', brand: 'ITC', category: 'Frozen', price: 250, mrp: 290, stock: 35, weight: '450g', discount: 14, salesCount: 45, tags: ['chicken', 'nuggets'], image: 'https://picsum.photos/seed/nuggets/400/400' },

    // Bakery
    { name: 'Britannia Brown Bread (400g)', barcode: '8901058027890', brand: 'Britannia', category: 'Bakery', price: 40, mrp: 45, stock: 50, weight: '400g', discount: 11, salesCount: 120, tags: ['bread', 'brown'], image: 'https://picsum.photos/seed/brownbread/400/400' },
    { name: 'Harvest Gold White Bread (350g)', barcode: '8901058028901', brand: 'Harvest Gold', category: 'Bakery', price: 35, mrp: 38, stock: 55, weight: '350g', discount: 8, salesCount: 100, tags: ['bread', 'white'], image: 'https://picsum.photos/seed/whitebread/400/400' },

    // Fruits & Vegetables
    { name: 'Fresh Bananas (1 dozen)', barcode: '8901058029012', brand: 'Farm Fresh', category: 'Fruits & Vegetables', price: 50, mrp: 60, stock: 100, weight: '1 dozen', discount: 17, salesCount: 200, tags: ['banana', 'fruit'], image: 'https://picsum.photos/seed/banana/400/400' },
    { name: 'Fresh Tomatoes (1kg)', barcode: '8901058030123', brand: 'Farm Fresh', category: 'Fruits & Vegetables', price: 40, mrp: 50, stock: 80, weight: '1kg', discount: 20, salesCount: 180, tags: ['tomato', 'vegetable'], image: 'https://picsum.photos/seed/tomato/400/400' },
    { name: 'Fresh Onions (1kg)', barcode: '8901058031234', brand: 'Farm Fresh', category: 'Fruits & Vegetables', price: 35, mrp: 45, stock: 90, weight: '1kg', discount: 22, salesCount: 190, tags: ['onion', 'vegetable'], image: 'https://picsum.photos/seed/onion/400/400' },
    { name: 'Green Apple (4 pcs)', barcode: '8901058032345', brand: 'Imported', category: 'Fruits & Vegetables', price: 180, mrp: 220, stock: 40, weight: '4 pcs', discount: 18, salesCount: 50, tags: ['apple', 'fruit'], image: 'https://picsum.photos/seed/greenapple/400/400' },

    // Electronics
    { name: 'Duracell AA Batteries (4 pack)', barcode: '8901058033456', brand: 'Duracell', category: 'Electronics', price: 160, mrp: 190, stock: 60, weight: '4 pack', discount: 16, salesCount: 40, tags: ['battery', 'AA'], image: 'https://picsum.photos/seed/battery/400/400' },
    { name: 'Syska LED Bulb 9W', barcode: '8901058034567', brand: 'Syska', category: 'Electronics', price: 120, mrp: 150, stock: 50, weight: '1 pc', discount: 20, salesCount: 35, tags: ['bulb', 'LED'], image: 'https://picsum.photos/seed/bulb/400/400' },
];

const coupons = [
    { code: 'WELCOME10', discountType: 'percentage', discountValue: 10, minOrderAmount: 200, maxDiscount: 100, usageLimit: 1000, expiresAt: new Date('2027-12-31') },
    { code: 'FLAT50', discountType: 'flat', discountValue: 50, minOrderAmount: 500, maxDiscount: 50, usageLimit: 500, expiresAt: new Date('2027-12-31') },
    { code: 'SAVE20', discountType: 'percentage', discountValue: 20, minOrderAmount: 1000, maxDiscount: 300, usageLimit: 200, expiresAt: new Date('2027-06-30') },
    { code: 'MEGA100', discountType: 'flat', discountValue: 100, minOrderAmount: 1500, maxDiscount: 100, usageLimit: 100, expiresAt: new Date('2027-03-31') },
    { code: 'FIRST15', discountType: 'percentage', discountValue: 15, minOrderAmount: 300, maxDiscount: 200, usageLimit: 500, expiresAt: new Date('2027-12-31') },
];

async function seedDatabase() {
    try {
        console.log('🌱 Starting database seed...');

        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/scanandgo');
        console.log('✅ Connected to MongoDB');

        // Clear existing data
        await User.deleteMany({});
        await Product.deleteMany({});
        await Coupon.deleteMany({});
        console.log('🗑️  Cleared existing data');

        // Create admin user
        const adminUser = await User.create({
            name: 'Admin',
            email: process.env.ADMIN_EMAIL || 'admin@scanandgo.com',
            password: process.env.ADMIN_PASSWORD || 'Admin@123',
            role: 'admin',
            phone: '9999999999'
        });
        console.log(`👤 Admin created: ${adminUser.email}`);

        // Create sample customer
        const customer = await User.create({
            name: 'Aditya Kumar',
            email: 'aditya@example.com',
            password: 'password123',
            role: 'customer',
            phone: '9876543210'
        });
        console.log(`👤 Customer created: ${customer.email}`);

        // Seed products
        await Product.insertMany(products);
        console.log(`📦 ${products.length} products seeded`);

        // Seed coupons
        await Coupon.insertMany(coupons);
        console.log(`🎫 ${coupons.length} coupons seeded`);

        console.log('\n✅ Database seeding complete!');
        console.log('=====================================');
        console.log('Admin Login:');
        console.log(`  Email: ${process.env.ADMIN_EMAIL || 'admin@scanandgo.com'}`);
        console.log(`  Password: ${process.env.ADMIN_PASSWORD || 'Admin@123'}`);
        console.log('\nCustomer Login:');
        console.log('  Email: aditya@example.com');
        console.log('  Password: password123');
        console.log('=====================================');

        process.exit(0);
    } catch (err) {
        console.error('❌ Seeding error:', err.message);
        process.exit(1);
    }
}

seedDatabase();
