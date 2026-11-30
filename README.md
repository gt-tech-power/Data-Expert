# Data Expert — External Website Admin Panel (`admin-web`)

এই ফোল্ডারে আপনার **Data Expert** Android অ্যাপের সম্পূর্ণ আলাদা ওয়েবসাইট অ্যাডমিন প্যানেল রয়েছে। এটি অ্যাপের ভেতরে নয়, বরং আলাদা ওয়েবসাইট হিসেবে Firebase Hosting (অথবা যেকোনো static ওয়েব হোস্টিং যেমন Vercel/Netlify/Cloudflare Pages) এ চালানো যাবে।

## এটি কী কী দেখায়?
- শুধুমাত্র সেই ব্যবহারকারীদের **নাম, Gmail, ফোনের মডেল, Android ভার্সন ও সর্বশেষ সিঙ্ক সময়** যারা প্রাইভেসি চেকবক্সে টিক দিয়ে *"ডেভেলপার দেখতে পারবে না"* লক চালু করেননি (`allowDeveloperView == true`)।
- নির্বাচিত ব্যবহারকারীর তারিখ অনুযায়ী **প্রতিটি অ্যাপ কতক্ষণ চলেছে**, **ডাউনলোড (↓)**, **আপলোড (↑)**, **মোট ডেটা**, ও **আনুমানিক ব্যাটারি চার্জ (%)**।
- এক ক্লিকে **CSV রিপোর্ট ডাউনলোড**।

## অ্যাডমিন নিরাপত্তা
- `firestore.rules` অনুযায়ী শুধুমাত্র **`asraful2853949101@gmail.com`** (verified Google Sign-In) দিয়ে লগইন করলেই ডেটা দেখা যাবে। অন্য কোনো ইমেইল বা সরাসরি API কল করলে Firestore সার্ভার থেকে Permission Denied হবে।

## লাইভ ওয়েবসাইটে পাবলিশ করার নিয়ম (Firebase Hosting)
1. প্রজেক্টের রুট ফোল্ডারে টার্মিনাল খুলে লগইন করুন:
   ```bash
   firebase login
   ```
2. Hosting ডিপ্লয় করুন (`firebase.json` এ `"public": "admin-web"` আগে থেকেই সেট করা আছে):
   ```bash
   firebase deploy --only hosting --project gen-lang-client-0299978172
   ```
3. Firebase Console -> **Authentication -> Settings -> Authorized domains** এ আপনার ডিপ্লয় করা ডোমেইন (`gen-lang-client-0299978172.web.app` বা কাস্টম ডোমেইন) যুক্ত আছে কিনা দেখে নিন।
4. যদি লোকাল পিসিতে টেস্ট করতে চান:
   ```bash
   npx serve admin-web
   ```
   (লোকালহোস্টে চালালে `localhost` Firebase Auth-এ স্বয়ংক্রিয়ভাবে অনুমোদিত থাকে।)
