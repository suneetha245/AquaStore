// Saves products to Firestore without paid AI image generation.
import { createRequire } from 'module';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const PRODUCTS = createRequire(import.meta.url)('./products.cjs');

initializeApp({
  credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))
});

const db = getFirestore();

for (const { prompt, id, ...p } of PRODUCTS) {
  const ref = db.doc('products/' + id);

  if ((await ref.get()).exists) continue;

  try {
    await ref.set({ ...p, prompt });
    console.log('done', p.name);
  } catch (e) {
    console.log('failed', p.name, e.message);
    process.exitCode = 1;
  }
}
