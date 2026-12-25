import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method !== 'POST') return res.status(204).end();
  if (!getApps().length) initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  try {
    const db = getFirestore();
    const { uid } = await getAuth().verifyIdToken((req.headers.authorization || '').slice(7));
    const order = (await db.doc('orders/' + req.body.orderId).get()).data();
    const caller = (await db.doc('users/' + uid).get()).data();
    if (!order || (order.uid !== uid && caller?.role !== 'admin')) return res.status(403).end();
    const user = (await db.doc('users/' + order.uid).get()).data();
    const text = `AquaStore order ${req.body.orderId}: ${order.status}`;
    const jobs = [];
    if (user?.fcmToken) jobs.push(getMessaging().send({ token: user.fcmToken, notification: { title: 'Order update', body: text } }));
    if (process.env.TEXTBEE_KEY) jobs.push(fetch(`https://api.textbee.dev/api/v1/gateway/devices/${process.env.TEXTBEE_DEVICE}/send-sms`, {
      method: 'POST', headers: { 'x-api-key': process.env.TEXTBEE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipients: [order.phone], message: text }) }));
    await Promise.allSettled(jobs);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
}
