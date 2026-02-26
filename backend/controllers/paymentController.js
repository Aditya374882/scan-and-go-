// ============================================
// Payment Controller - Simulated Payment Gateway
// ============================================
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const { v4: uuidv4 } = require('uuid');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

// @desc    Process payment (simulated)
// @route   POST /api/payments/process
exports.processPayment = async (req, res) => {
    try {
        const { orderId, method = 'card', cardNumber } = req.body;

        const order = await Order.findOne({ _id: orderId, user: req.user.id });
        if (!order) {
            return res.status(404).json({ success: false, error: 'Order not found' });
        }

        if (order.paymentStatus === 'completed') {
            return res.status(400).json({ success: false, error: 'Payment already completed' });
        }

        // Generate transaction ID
        const transactionId = 'TXN-' + uuidv4().split('-')[0].toUpperCase() + '-' + Date.now().toString(36).toUpperCase();

        // Fraud detection simulation
        let fraudScore = Math.floor(Math.random() * 30); // Base score 0-30
        if (order.total > 10000) fraudScore += 20;
        if (method === 'wallet') fraudScore += 10;
        const isFlagged = fraudScore > 50;

        // Simulate payment success/failure (90% success rate)
        const isSuccess = Math.random() < 0.9 && !isFlagged;

        const cardLast4 = cardNumber ? cardNumber.slice(-4) : null;

        // Create payment record
        const payment = await Payment.create({
            user: req.user.id,
            order: orderId,
            transactionId,
            amount: order.total,
            method,
            cardLast4,
            status: isSuccess ? 'success' : 'failed',
            fraudScore,
            isFlagged,
            failureReason: isSuccess ? null : (isFlagged ? 'Flagged for fraud review' : 'Payment declined by bank')
        });

        // Update order status
        order.paymentStatus = isSuccess ? 'completed' : 'failed';
        order.transactionId = transactionId;
        order.status = isSuccess ? 'completed' : 'processing';

        // Generate invoice if payment succeeded
        if (isSuccess) {
            const invoiceNumber = 'INV-' + Date.now().toString(36).toUpperCase();
            order.invoiceNumber = invoiceNumber;

            // Generate PDF invoice
            const invoicePath = await generateInvoice(order, req.user, invoiceNumber, transactionId);
            order.invoicePath = invoicePath;
        }

        await order.save();

        res.status(200).json({
            success: true,
            payment: {
                transactionId: payment.transactionId,
                amount: payment.amount,
                status: payment.status,
                method: payment.method,
                fraudScore: payment.fraudScore,
                isFlagged: payment.isFlagged,
                failureReason: payment.failureReason
            },
            order: {
                orderNumber: order.orderNumber,
                paymentStatus: order.paymentStatus,
                invoiceNumber: order.invoiceNumber,
                invoicePath: order.invoicePath
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Get payment history
// @route   GET /api/payments/history
exports.getPaymentHistory = async (req, res) => {
    try {
        const payments = await Payment.find({ user: req.user.id })
            .sort({ createdAt: -1 })
            .populate('order');

        res.status(200).json({ success: true, payments });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// Helper: Generate PDF Invoice
async function generateInvoice(order, user, invoiceNumber, transactionId) {
    return new Promise(async (resolve, reject) => {
        try {
            // Ensure invoices directory exists
            const invoiceDir = path.join(__dirname, '../../invoices');
            if (!fs.existsSync(invoiceDir)) {
                fs.mkdirSync(invoiceDir, { recursive: true });
            }

            const fileName = `${invoiceNumber}.pdf`;
            const filePath = path.join(invoiceDir, fileName);

            const doc = new PDFDocument({ margin: 50 });
            const stream = fs.createWriteStream(filePath);
            doc.pipe(stream);

            // Header
            doc.fontSize(24).font('Helvetica-Bold').text('SCAN & GO', { align: 'center' });
            doc.fontSize(10).font('Helvetica').text('Smart Self-Checkout System', { align: 'center' });
            doc.moveDown();

            // Line separator
            doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
            doc.moveDown();

            // Invoice Details
            doc.fontSize(12).font('Helvetica-Bold').text('INVOICE', { align: 'center' });
            doc.moveDown(0.5);
            doc.fontSize(10).font('Helvetica');
            doc.text(`Invoice Number: ${invoiceNumber}`);
            doc.text(`Order Number: ${order.orderNumber}`);
            doc.text(`Transaction ID: ${transactionId}`);
            doc.text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`);
            doc.text(`Customer: ${user.name}`);
            doc.text(`Email: ${user.email}`);
            doc.moveDown();

            // Table Header
            doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
            doc.moveDown(0.5);
            const tableTop = doc.y;
            doc.font('Helvetica-Bold');
            doc.text('Item', 50, tableTop, { width: 200 });
            doc.text('Qty', 260, tableTop, { width: 50, align: 'center' });
            doc.text('Price', 320, tableTop, { width: 80, align: 'right' });
            doc.text('Total', 420, tableTop, { width: 80, align: 'right' });
            doc.moveDown(0.5);
            doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
            doc.moveDown(0.5);

            // Items
            doc.font('Helvetica');
            for (const item of order.items) {
                const y = doc.y;
                doc.text(item.productName || 'Product', 50, y, { width: 200 });
                doc.text(item.quantity.toString(), 260, y, { width: 50, align: 'center' });
                doc.text(`₹${item.price.toFixed(2)}`, 320, y, { width: 80, align: 'right' });
                doc.text(`₹${item.total.toFixed(2)}`, 420, y, { width: 80, align: 'right' });
                doc.moveDown(0.5);
            }

            // Totals
            doc.moveDown();
            doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
            doc.moveDown(0.5);
            doc.text(`Subtotal: ₹${order.subtotal.toFixed(2)}`, { align: 'right' });
            doc.text(`GST (18%): ₹${order.tax.toFixed(2)}`, { align: 'right' });
            if (order.discount > 0) {
                doc.text(`Discount: -₹${order.discount.toFixed(2)}`, { align: 'right' });
            }
            doc.font('Helvetica-Bold').text(`Total: ₹${order.total.toFixed(2)}`, { align: 'right' });
            doc.moveDown();
            doc.font('Helvetica').fontSize(9).text('Payment Status: PAID ✓', { align: 'right' });
            doc.text(`Payment Method: ${order.paymentMethod.toUpperCase()}`, { align: 'right' });

            // Generate QR Code
            const qrData = JSON.stringify({
                invoice: invoiceNumber,
                order: order.orderNumber,
                total: order.total,
                date: order.createdAt
            });
            const qrImage = await QRCode.toDataURL(qrData);
            const qrBuffer = Buffer.from(qrImage.split(',')[1], 'base64');

            doc.moveDown(2);
            doc.image(qrBuffer, (doc.page.width - 100) / 2, doc.y, { width: 100, height: 100 });
            doc.moveDown(7);
            doc.fontSize(8).text('Scan QR code to verify this invoice', { align: 'center' });

            // Footer
            doc.moveDown();
            doc.fontSize(8).text('Thank you for shopping with Scan & Go!', { align: 'center' });
            doc.text('This is a computer-generated invoice and does not require a signature.', { align: 'center' });

            doc.end();

            stream.on('finish', () => {
                resolve(`/invoices/${fileName}`);
            });

            stream.on('error', reject);
        } catch (err) {
            reject(err);
        }
    });
}
