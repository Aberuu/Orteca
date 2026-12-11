import { ORDER_STATUS_META, StoreOrder } from '../data/orders.js';
import { formatPriceIdr } from '../data/portfolio.js';

function getNotificationConfig() {
  return {
    resendApiKey: process.env.RESEND_API_KEY?.trim() || '',
    emailFrom:
      process.env.ORDER_EMAIL_FROM?.trim() ||
      'Orteca Company <onboarding@resend.dev>',
    telegramToken: process.env.TELEGRAM_BOT_TOKEN?.trim() || '',
    telegramChatId: process.env.TELEGRAM_CHAT_ID?.trim() || '',
    allowFormSubmitFallback:
      Boolean(process.env.VERCEL) ||
      process.env.ENABLE_FORMSUBMIT_NOTIFICATIONS === 'true',
  };
}

async function sendResendEmail(
  to: string,
  subject: string,
  text: string
): Promise<void> {
  const { resendApiKey, emailFrom } = getNotificationConfig();
  if (!resendApiKey || !to) return;

  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(4000),
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: emailFrom,
        to: [to],
        subject,
        text,
      }),
    });
  } catch (err) {
    console.error('[orteca-notify] Resend email error:', err);
  }
}

async function sendFormSubmitAdminEmail(
  adminEmail: string,
  subject: string,
  payload: Record<string, string>
): Promise<void> {
  const { allowFormSubmitFallback } = getNotificationConfig();
  if (!allowFormSubmitFallback || !adminEmail) return;

  try {
    await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(adminEmail)}`, {
      method: 'POST',
      signal: AbortSignal.timeout(4000),
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        _subject: subject,
        _template: 'table',
        _captcha: 'false',
        ...payload,
      }),
    });
  } catch (err) {
    console.error('[orteca-notify] FormSubmit alert error:', err);
  }
}

async function sendTelegramAlert(message: string): Promise<void> {
  const { telegramToken, telegramChatId } = getNotificationConfig();
  if (!telegramToken || !telegramChatId) return;

  try {
    await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(telegramToken)}/sendMessage`,
      {
        method: 'POST',
        signal: AbortSignal.timeout(4000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: telegramChatId,
          text: message,
        }),
      }
    );
  } catch (err) {
    console.error('[orteca-notify] Telegram alert error:', err);
  }
}

function formatItemsSummary(order: StoreOrder): string {
  return order.items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.printTitle} (${item.teeType ? `${item.teeType}, ` : ''}Size ${item.sizeLabel}) x${item.quantity} = ${formatPriceIdr(item.lineTotalIdr)}`
    )
    .join('\n');
}

export async function notifyOrderCreated(
  order: StoreOrder,
  adminEmail: string
): Promise<void> {
  const totalFormatted = formatPriceIdr(order.totalIdr);
  const buyerText = [
    `Halo ${order.customerName},`,
    '',
    `Pesanan Pre-Order Anda di Orteca Company telah dibuat dengan kode ${order.orderCode}.`,
    `Status saat ini: ${ORDER_STATUS_META[order.status].label}`,
    '',
    'Ringkasan Item:',
    formatItemsSummary(order),
    '',
    `Subtotal: ${formatPriceIdr(order.subtotalIdr)}`,
    `Ongkir (${order.shippingZoneLabel}): ${formatPriceIdr(order.shippingCostIdr, 'IDR 0')}`,
    ...(order.uniqueCode > 0 ? [`Kode Unik: IDR ${order.uniqueCode}`] : []),
    `Total Tagihan QRIS: ${totalFormatted}`,
    '',
    'Silakan scan QRIS lalu unggah bukti transfer pada halaman modal pembayaran atau menu Cek Pesanan menggunakan kode order serta email/WhatsApp Anda.',
  ].join('\n');

  const adminSubject = `[Orteca Order ${order.orderCode}] ${order.customerName} (${totalFormatted})`;
  const adminText = [
    `Order baru masuk: ${order.orderCode}`,
    `Nama: ${order.customerName}`,
    `WA: ${order.customerWhatsapp} | Email: ${order.customerEmail}`,
    `Alamat: ${order.shippingAddress}, ${order.shippingCity} (${order.shippingZoneLabel})`,
    '',
    formatItemsSummary(order),
    '',
    `Total: ${totalFormatted}`,
  ].join('\n');

  const { resendApiKey } = getNotificationConfig();
  await Promise.all([
    sendResendEmail(
      order.customerEmail,
      `[Orteca Company] Invoice Pesanan ${order.orderCode}`,
      buyerText
    ),
    resendApiKey
      ? sendResendEmail(adminEmail, adminSubject, adminText)
      : sendFormSubmitAdminEmail(adminEmail, adminSubject, {
          Order_Code: order.orderCode,
          Customer: order.customerName,
          WhatsApp: order.customerWhatsapp,
          City: `${order.shippingCity} (${order.shippingZoneLabel})`,
          Items: formatItemsSummary(order),
          Total: totalFormatted,
        }),
    sendTelegramAlert(
      `[ORDER BARU] ${order.orderCode}\n${order.customerName} (${order.shippingCity})\nTotal: ${totalFormatted}`
    ),
  ]);
}

export async function notifyProofUploaded(
  order: StoreOrder,
  adminEmail: string
): Promise<void> {
  const totalFormatted = formatPriceIdr(order.totalIdr);
  const subject = `[Validasi QRIS] Bukti bayar masuk untuk ${order.orderCode}`;
  const body = [
    `Pembeli ${order.customerName} telah mengunggah bukti transfer QRIS untuk pesanan ${order.orderCode}.`,
    `Total Tagihan: ${totalFormatted}`,
    'Silakan buka Panel Admin -> Tab 04 Pesanan & Validasi untuk memeriksa bukti pembayaran.',
  ].join('\n');

  const { resendApiKey } = getNotificationConfig();
  await Promise.all([
    resendApiKey
      ? sendResendEmail(adminEmail, subject, body)
      : sendFormSubmitAdminEmail(adminEmail, subject, {
          Order_Code: order.orderCode,
          Status: 'WAITING_VERIFICATION',
          Customer: order.customerName,
          Total: totalFormatted,
        }),
    sendTelegramAlert(
      `[BUKTI QRIS MASUK] ${order.orderCode}\nAtas nama: ${order.customerName}\nTotal: ${totalFormatted}\nSegera validasi di /#admin.`
    ),
  ]);
}

export async function notifyOrderStatusChanged(order: StoreOrder): Promise<void> {
  const meta = ORDER_STATUS_META[order.status];
  const extraLines: string[] = [];
  if (order.status === 'PAID') {
    extraLines.push(
      'Pembayaran Anda telah terverifikasi lunas dan masuk ke antrean proses produksi Pre-Order Orteca Company.'
    );
  } else if (order.status === 'IN_PRODUCTION') {
    extraLines.push(
      'Pesanan Pre-Order Anda saat ini sedang dalam proses pengerjaan dan cetak oleh tim produksi.'
    );
  } else if (order.status === 'SHIPPED') {
    extraLines.push(
      `Pesanan Anda telah dikirim menggunakan kurir ${order.trackingCourier || '-'} dengan nomor resi: ${order.trackingNumber || '-'}.`
    );
  } else if (order.status === 'REJECTED') {
    extraLines.push(
      `Bukti pembayaran belum dapat disetujui (${order.rejectionReason || 'Nominal/foto tidak terbaca'}). Silakan unggah ulang bukti valid melalui menu Cek Pesanan.`
    );
  }

  const text = [
    `Halo ${order.customerName},`,
    '',
    `Pembaruan status pesanan ${order.orderCode}:`,
    `Status: ${meta.label}`,
    ...extraLines,
    '',
    `Total Pesanan: ${formatPriceIdr(order.totalIdr)}`,
  ].join('\n');

  await sendResendEmail(
    order.customerEmail,
    `[Orteca Company] Status Order ${order.orderCode}: ${meta.shortLabel}`,
    text
  );
}
