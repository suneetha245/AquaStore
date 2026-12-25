# AquaStore
One web codebase: Android app (Capacitor), admin panel (Vercel), daily Instagram post (GitHub Actions).

## Deploy, in this order
1. **Firebase**: create a project. Enable Authentication > Email/Password and Firestore. Dealer signup stores the selected business proof type, business address, shop location, and optional GSTIN in the protected user profile; it does not upload a document. Firebase Storage is only needed for older uploaded proofs, and requires the Blaze plan with a linked billing account. Publish `firestore.rules` in Firestore > Rules.
2. Add a **Web app** and copy its config into `www/config.js`. Add an **Android app** with package `com.califnco.aquastore`, download `google-services.json` into this folder.
3. Project settings > Service accounts > Generate new private key. **Never upload this file to GitHub**; paste its contents as a secret (steps 5 and 6).
4. **Keys**: Razorpay test key id, EmailJS (template variables `to_email`, `name`, `order_id`), Cloudinary (create an *unsigned* upload preset), Hugging Face token, Groq key, TextBee key and device id.
5. **GitHub**: new repo, upload everything here including the `.github` folder.
   Settings > Secrets and variables > Actions, add: FIREBASE_SERVICE_ACCOUNT, HF_TOKEN, CLOUDINARY_CLOUD, CLOUDINARY_PRESET, GROQ_API_KEY, IG_USER_ID, IG_TOKEN.
6. **Vercel**: import the repo. Add env vars FIREBASE_SERVICE_ACCOUNT, TEXTBEE_KEY, TEXTBEE_DEVICE. Deploy. Put the URL in `config.js` as `apiUrl` and commit. Admin panel: `<url>/admin.html`.
7. **Products**: Actions > Seed products > Run workflow. Check the images; delete a bad product document and run again. If free image credits run out, run again later or upload images to Cloudinary and edit the documents.
8. **APK**: Actions > Build APK > download `AquaStore-apk`, install on your phone.
9. **Admin**: create an account in the app, then in Firestore set that user's `role` to `admin`.
10. **Instagram**: needs a Business or Creator account. In developers.facebook.com create an app, add Instagram API with Instagram login, add your account, generate a token with content publishing permission. Save the token and user id as secrets. Run the workflow once by hand to test.

## Why GitHub Actions instead of n8n / Make
Free, runs on a schedule without my computer being on, and keeps a run history.

## Known limits
Prices and payment are trusted from the app (a production build would verify them on a server). WhatsApp Status and referral bonus are not included.

## Recording (max 3:00, do not cut the sync part)
Overview of phone, admin, Firestore > customer login, catalog, zoom, theme > cart and map > test payment > same order ID in admin and Firestore > email, SMS, push > dealer approval and bulk order > Actions schedule run and Instagram post.
