// app/api/webhooks/revolut/route.js
// Revolut Webhook Handler - Receives payment events

import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(request) {
  try {
    console.log('');
    console.log('🔔 ===== REVOLUT WEBHOOK RECEIVED =====');
    
    // Get the raw body for signature verification
    const body = await request.text();
    const timestamp = request.headers.get('revolut-request-timestamp');
    const signature = request.headers.get('revolut-signature');

    console.log('📥 Webhook Headers:');
    console.log('- Timestamp:', timestamp);
    console.log('- Signature:', signature?.substring(0, 20) + '...');
    console.log('');

    // Verify webhook signature
    if (!verifyWebhookSignature(body, timestamp, signature)) {
      console.error('❌ Invalid webhook signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    console.log('✅ Signature verified');

    const event = JSON.parse(body);
    console.log('📊 Event Type:', event.event);
    console.log('📊 Order ID:', event.order_id);
    console.log('📊 Merchant Ref:', event.merchant_order_ext_ref);
    console.log('');

    // Handle different event types
    switch (event.event) {
      case 'ORDER_COMPLETED':
        await handleOrderCompleted(event);
        break;
      case 'ORDER_AUTHORISED':
        await handleOrderAuthorised(event);
        break;
      case 'ORDER_CANCELLED':
        await handleOrderCancelled(event);
        break;
      case 'ORDER_FAILED':
        await handleOrderFailed(event);
        break;
      default:
        console.log('ℹ️  Unhandled event type:', event.event);
    }

    console.log('🔔 ===== WEBHOOK PROCESSING COMPLETE =====');
    console.log('');

    return NextResponse.json({ received: true }, { status: 204 });
  } catch (error) {
    console.error('');
    console.error('🔴 ===== WEBHOOK ERROR =====');
    console.error('Error:', error);
    console.error('Message:', error.message);
    console.error('Stack:', error.stack);
    console.error('🔴 ===== ERROR END =====');
    console.error('');
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
  }
}

function verifyWebhookSignature(body, timestamp, signature) {
  if (!signature || !timestamp || !process.env.REVOLUT_WEBHOOK_SECRET) {
    console.log('⚠️  Missing signature verification data');
    return false;
  }

  try {
    // Construct the signed payload
    const signedPayload = `${timestamp}.${body}`;
    
    // Compute HMAC SHA256 signature
    const hmac = crypto.createHmac('sha256', process.env.REVOLUT_WEBHOOK_SECRET);
    const computedSignature = hmac.update(signedPayload).digest('hex');
    
    // Compare signatures (constant-time comparison)
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(computedSignature)
    );
  } catch (error) {
    console.error('Error verifying signature:', error);
    return false;
  }
}

async function handleOrderCompleted(event) {
  const { order_id, merchant_order_ext_ref } = event;

  console.log('🎉 ORDER COMPLETED!');
  console.log('💰 Payment successful for order:', order_id);

  // Find quote by revolut_order_id (deposit / first month order)
  let paidVia = 'deposit';
  let { data: quotes, error: fetchError } = await supabase
    .from('quotes')
    .select('*')
    .eq('revolut_order_id', order_id);

  // Fallback: full-upfront payment order (quote_data.fullPayment.orderId)
  if (!fetchError && (!quotes || quotes.length === 0)) {
    const fullLookup = await supabase
      .from('quotes')
      .select('*')
      .eq('quote_data->fullPayment->>orderId', order_id);
    quotes = fullLookup.data;
    fetchError = fullLookup.error;
    paidVia = 'full';
  }

  if (fetchError || !quotes || quotes.length === 0) {
    console.error('❌ Quote not found for order:', order_id);
    console.log('ℹ️  This might be a manual payment or test order');
    return;
  }

  const quote = quotes[0];
  console.log(`✅ Found quote: ${quote.quote_number} (paid via ${paidVia})`);

  // Update quote status
  const { error: updateError } = await supabase
    .from('quotes')
    .update({
      status: 'accepted',
      payment_received: true,
      payment_received_at: new Date().toISOString(),
      revolut_payment_state: 'COMPLETED',
      quote_data: { ...(quote.quote_data || {}), paidVia },
    })
    .eq('id', quote.id);

  if (updateError) {
    console.error('❌ Error updating quote:', updateError);
    return;
  }

  console.log(`✅ Quote ${quote.quote_number} marked as ACCEPTED & PAID!`);
  console.log('');

  // Cancel the sibling order so the client can't accidentally pay twice
  if (paidVia === 'full' && quote.revolut_order_id) {
    await cancelRevolutOrder(quote.revolut_order_id, 'deposit');
  } else if (paidVia === 'deposit' && quote.quote_data?.fullPayment?.orderId) {
    await cancelRevolutOrder(quote.quote_data.fullPayment.orderId, 'full payment');
  }

  // Accrue salesperson commission for the deposit payment.
  // UNIQUE(quote_id, kind) + ignoreDuplicates keeps webhook retries idempotent.
  if (quote.sales_user_id) {
    const { data: salesUser, error: salesUserError } = await supabase
      .from('sales_users')
      .select('commission_rate')
      .eq('id', quote.sales_user_id)
      .single();

    if (salesUserError || !salesUser) {
      console.error('❌ Sales user not found for commission:', quote.sales_user_id);
    } else {
      const rate = Number(salesUser.commission_rate ?? 0.2);
      const depositRate = quote.pricing?.depositRate ?? 0.5;
      const baseAmount = paidVia === 'full'
        ? Math.round((quote.quote_data?.fullPayment?.amount || 0) * 100) / 100
        : Math.round((quote.pricing?.total || 0) * depositRate * 100) / 100;

      const { error: commissionError } = await supabase
        .from('sales_commissions')
        .upsert(
          {
            sales_user_id: quote.sales_user_id,
            quote_id: quote.id,
            kind: 'deposit',
            base_amount: baseAmount,
            rate,
            amount: Math.round(baseAmount * rate * 100) / 100,
          },
          { onConflict: 'quote_id,kind', ignoreDuplicates: true }
        );

      if (commissionError) {
        console.error('❌ Error recording commission:', commissionError);
      } else {
        console.log(`✅ Commission recorded for deposit of ${baseAmount} EUR`);
      }
    }
  }

  // TODO: Send payment confirmation email
  // await sendPaymentConfirmationEmail(quote);
}

// Cancel a Revolut order (used to void the unused payment option once the other one is paid)
async function cancelRevolutOrder(orderId, label) {
  try {
    const apiKey = process.env.REVOLUT_MERCHANT_SECRET_KEY;
    if (!apiKey || !orderId) return;

    const isSandbox = apiKey.startsWith('sk_sandbox');
    const apiEndpoint = isSandbox
      ? 'https://sandbox-merchant.revolut.com/api/1.0/orders'
      : 'https://merchant.revolut.com/api/1.0/orders';

    const res = await fetch(`${apiEndpoint}/${orderId}/cancel`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Revolut-API-Version': process.env.REVOLUT_API_VERSION || '2024-09-01',
      },
    });
    console.log(`🧹 Cancelled unused ${label} order ${orderId}: HTTP ${res.status}`);
  } catch (error) {
    console.error(`Could not cancel ${label} order ${orderId}:`, error.message);
  }
}

async function handleOrderAuthorised(event) {
  const { order_id } = event;
  
  console.log('ℹ️  ORDER AUTHORISED (payment authorized but not yet captured)');
  
  // Update payment state
  await supabase
    .from('quotes')
    .update({
      revolut_payment_state: 'AUTHORISED',
    })
    .eq('revolut_order_id', order_id);

  console.log('✅ Quote payment state updated to AUTHORISED');
}

async function handleOrderCancelled(event) {
  const { order_id } = event;
  
  console.log('⚠️  ORDER CANCELLED');

  // Update payment state (never downgrade a COMPLETED quote, e.g. when the
  // unused deposit order is auto-cancelled after a full upfront payment)
  await supabase
    .from('quotes')
    .update({
      revolut_payment_state: 'CANCELLED',
    })
    .eq('revolut_order_id', order_id)
    .neq('revolut_payment_state', 'COMPLETED');

  console.log('✅ Quote payment state updated to CANCELLED');
}

async function handleOrderFailed(event) {
  const { order_id } = event;
  
  console.log('❌ ORDER FAILED (payment failed)');

  // Update payment state (never downgrade a COMPLETED quote)
  await supabase
    .from('quotes')
    .update({
      revolut_payment_state: 'FAILED',
    })
    .eq('revolut_order_id', order_id)
    .neq('revolut_payment_state', 'COMPLETED');

  console.log('✅ Quote payment state updated to FAILED');
}