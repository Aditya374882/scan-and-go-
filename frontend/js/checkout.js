// ============================================
// Checkout & Orders Module
// ============================================

// ---- Select Payment Method ----
function selectPayment(radio) {
    document.querySelectorAll('.payment-option').forEach(opt => opt.classList.remove('selected'));
    radio.closest('.payment-option').classList.add('selected');

    const cardInputs = document.getElementById('cardInputs');
    cardInputs.style.display = radio.value === 'card' ? 'block' : 'none';
}

// ---- Process Payment ----
async function processPayment() {
    const btn = document.getElementById('payBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Processing payment...';

    try {
        // Step 1: Create order (checkout)
        const method = document.querySelector('input[name="paymentMethod"]:checked').value;
        const cardNumber = document.getElementById('cardNumber')?.value || '';

        const orderData = await api('/orders/checkout', {
            method: 'POST',
            body: JSON.stringify({ paymentMethod: method })
        });

        if (!orderData.success) {
            throw new Error(orderData.error || 'Checkout failed');
        }

        // Step 2: Process payment
        const paymentData = await api('/payments/process', {
            method: 'POST',
            body: JSON.stringify({
                orderId: orderData.order._id,
                method,
                cardNumber
            })
        });

        if (paymentData.payment.status === 'success') {
            // Show success page
            document.getElementById('successOrderNumber').textContent = `Order #${paymentData.order.orderNumber}`;
            document.getElementById('successTransactionId').textContent = `Transaction ID: ${paymentData.payment.transactionId}`;
            document.getElementById('successAmount').textContent = `₹${paymentData.payment.amount.toFixed(2)}`;
            document.getElementById('successMethod').textContent = paymentData.payment.method.toUpperCase();
            document.getElementById('successInvoice').textContent = paymentData.order.invoiceNumber || 'N/A';

            if (paymentData.order.invoicePath) {
                document.getElementById('downloadInvoice').href = paymentData.order.invoicePath;
                document.getElementById('downloadInvoice').style.display = 'inline-flex';
            }

            // Update cart badge
            document.getElementById('cartBadge').textContent = '0';

            showToast('Payment successful! 🎉', 'success');
            navigateTo('order-success');
        } else {
            // Payment failed
            showToast(`Payment failed: ${paymentData.payment.failureReason || 'Unknown error'}`, 'error');

            if (paymentData.payment.isFlagged) {
                showToast('⚠️ Transaction flagged for fraud review', 'error');
            }
        }
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<span class="material-symbols-outlined">lock</span> Pay Securely';
    }
}

// ---- Load Orders ----
async function loadOrders() {
    const container = document.getElementById('ordersList');

    try {
        const data = await api('/orders');

        if (!data.orders || data.orders.length === 0) {
            container.innerHTML = `
        <div class="empty-state">
          <span class="material-symbols-outlined" style="font-size:80px;color:var(--text-tertiary)">receipt_long</span>
          <h3>No orders yet</h3>
          <p>Start shopping to see your orders here</p>
          <button class="btn btn-primary" onclick="navigateTo('scan')">Start Shopping</button>
        </div>
      `;
            return;
        }

        container.innerHTML = data.orders.map(order => `
      <div class="order-card">
        <div class="order-header">
          <div>
            <span class="order-number">${order.orderNumber}</span>
            <span class="order-date">${new Date(order.createdAt).toLocaleDateString('en-IN', {
            day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        })}</span>
          </div>
          <div>
            <span class="order-status ${order.paymentStatus}">${order.paymentStatus}</span>
          </div>
        </div>
        <div class="order-items">
          ${order.items.map(item => `
            <div class="order-item">
              <span>${item.productName || 'Product'} × ${item.quantity}</span>
              <span>₹${item.total?.toFixed(2) || '0.00'}</span>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <span class="order-total">Total: ₹${order.total.toFixed(2)}</span>
          <div style="display:flex;gap:8px;">
            ${order.invoicePath ? `<a class="btn btn-outline btn-sm" href="${order.invoicePath}" target="_blank">
              <span class="material-symbols-outlined">download</span> Invoice
            </a>` : ''}
            ${order.transactionId ? `<span class="tag">TXN: ${order.transactionId}</span>` : ''}
          </div>
        </div>
      </div>
    `).join('');
    } catch (err) {
        container.innerHTML = `<div class="no-items"><p>Failed to load orders</p></div>`;
    }
}
