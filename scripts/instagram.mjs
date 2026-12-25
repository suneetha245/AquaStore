import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { image, upload } from './lib.mjs';
const env = process.env;
initializeApp({ credential: cert(JSON.parse(env.FIREBASE_SERVICE_ACCOUNT)) });
const all = (await getFirestore().collection('products').get()).docs.map(d => d.data());
if (!all.length) throw new Error('Run the seed workflow first');
const p = all[Math.floor(Date.now() / 864e5) % all.length];   // a different product each day

async function post(url, body, key) {
  const j = await (await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();
  if (j.error) throw new Error(JSON.stringify(j.error));
  return j;
}
const chat = await post('https://api.groq.com/openai/v1/chat/completions', { model: env.GROQ_MODEL || 'llama-3.3-70b-versatile',
  messages: [{ role: 'user', content: `Write a short Instagram caption with 8 hashtags for "${p.name}" priced at Rs ${p.price}. Return only the caption. Do not invent features or offers.` }] }, env.GROQ_API_KEY);
const image_url = await upload(await image(p.prompt + ', in a bright modern kitchen'));
const ig = `https://graph.instagram.com/v23.0/${env.IG_USER_ID}`;
const { id } = await post(ig + '/media', { image_url, caption: chat.choices[0].message.content }, env.IG_TOKEN);
await new Promise(r => setTimeout(r, 30000));
console.log('Posted', p.name, await post(ig + '/media_publish', { creation_id: id }, env.IG_TOKEN));
