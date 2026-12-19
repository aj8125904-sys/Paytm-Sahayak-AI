import type { DetectedLang } from './security';

interface KnowledgeTopic {
  id: string;
  patterns: RegExp[];
  en: string;
  hinglish: string;
  hi: string;
}

/**
 * Comprehensive Indian banking, NPCI, RBI, UPI, Paytm ecosystem & scam-safety
 * knowledge engine supporting English, Hinglish, and Hindi.
 * Used as instant high-quality domain knowledge and reliable companion when LLM
 * rate-limits occur — never falls back to a generic 1-line greeting!
 */
const BANKING_TOPICS: KnowledgeTopic[] = [
  {
    id: 'upi_limits',
    patterns: [/\b(upi\s*limit|transaction\s*limit|daily\s*limit|max(imum)?\s*(amount|transfer)|per\s*day|kitna\s*bhej|ek\s*din)\b/i, /यूपीआई\s*लिमिट|सीमा|कितना\s*भेज/],
    en: 'Standard NPCI UPI daily limit is ₹1,00,000 per day (up to 20 bank transactions, depending on your bank). Higher limits apply to verified categories: ₹5,00,000/day for Hospitals, Educational Institutions, Tax payments & IPO/RBI Retail Direct. For newly activated UPI accounts, banks enforce a ₹5,000 cooling-off limit during the first 24 hours.',
    hinglish: 'Normal NPCI UPI limit ₹1,00,000 per day hoti hai (bank ke hisaab se up to 20 txns). Hospitals, Colleges/Fees, Tax aur IPO/RBI Retail Direct ke liye limit ₹5,00,000/day tak hai. Naya UPI account activate karne par pehle 24 ghante ₹5,000 ki cooling-off limit hoti hai.',
    hi: 'सामान्य NPCI UPI दैनिक सीमा ₹1,00,000 है (बैंक अनुसार अधिकतम 20 लेनदेन)। अस्पताल, शिक्षा शुल्क, टैक्स व IPO/RBI Retail Direct के लिए सीमा ₹5,00,000 तक होती है। नए UPI खाते पर पहले 24 घंटे ₹5,000 की सुरक्षा सीमा रहती है।',
  },
  {
    id: 'upi_lite',
    patterns: [/\b(upi\s*lite|lite\s*wallet|pin\s*less|without\s*pin|small\s*payment)\b/i, /यूपीआई\s*लाइट/],
    en: 'UPI Lite lets you make instant PIN-less payments for small everyday purchases. Current NPCI limits support up to ₹500–₹1,000 per transaction (check your bank app for latest enabled cap) with a wallet balance cap of up to ₹2,000–₹5,000. It keeps your bank passbook clean and works even during core-banking slowdowns.',
    hinglish: 'UPI Lite se chhote daily payments bina UPI PIN dale turant ho jaate hain (per txn ₹500–₹1,000 aur wallet balance ₹2,000–₹5,000 tak, bank app ke hisaab se). Bank server slow ho tab bhi Lite smoothly chalta hai aur bank passbook clutter nahi hoti.',
    hi: 'UPI Lite से छोटे दैनिक भुगतान बिना UPI PIN डाले तुरंत हो जाते हैं। यह बैंक सर्वर धीमा होने पर भी काम करता है और आपकी बैंक पासबुक को साफ रखता है।',
  },
  {
    id: 'upi_circle',
    patterns: [/\b(upi\s*circle|pocket\s*money|family\s*pay|delegate|secondary\s*user|parent)\b/i, /यूपीआई\s*सर्कल|पॉकेट\s*मनी/],
    en: 'UPI Circle (Pocket Money) lets a primary bank account holder securely authorize a family member (secondary user) to pay via UPI without needing their own bank account. In Full Delegation, the primary sets a monthly spend limit (up to ₹15,000/month); in Partial Delegation, the primary approves every transaction via their own UPI PIN.',
    hinglish: 'UPI Circle (Pocket Money) se primary account holder apne family member ko bina alag bank account ke safe UPI payments allow kar sakta hai. Full Delegation mein monthly limit (up to ₹15,000) set hoti hai, aur Partial Delegation mein har payment par primary user ko apna PIN approve karna padta hai.',
    hi: 'UPI Circle (पॉकेट मनी) से मुख्य खाताधारक परिवार के किसी सदस्य को बिना अलग बैंक खाते के सुरक्षित भुगतान की अनुमति दे सकता है। पूर्ण डेलिगेशन में मासिक सीमा (अधिकतम ₹15,000) तय की जाती है।',
  },
  {
    id: 'upi_autopay',
    patterns: [/\b(auto\s*pay|mandate|recurring|subscription|auto\s*debit|cancel\s*mandate)\b/i, /ऑटोपे|मैंडेट|सब्सक्रिप्शन/],
    en: 'UPI AutoPay manages recurring mandates (OTT, SIP, bills, EMIs). Payments up to ₹15,000 (and ₹1,00,000 for Mutual Funds, Insurance & Credit Card bills) execute automatically after one-time e-mandate PIN consent. You can pause or revoke any mandate anytime inside Profile → Automatic Payments — banks send a pre-debit alert 24 hours before charging.',
    hinglish: 'UPI AutoPay recurring payments (OTT, SIP, EMI, bills) ke liye hota hai. ₹15,000 tak (aur Mutual Fund/Insurance/Credit Card ke liye ₹1L tak) ek baar mandate approve karne ke baad auto-debit hota hai. Charge se 24 ghante pehle SMS alert aata hai, aur aap Profile → Automatic Payments se kabhi bhi pause ya cancel kar sakte ho.',
    hi: 'UPI AutoPay आवर्ती भुगतानों (OTT, SIP, EMI, बिल) के लिए है। डेबिट से 24 घंटे पहले अलर्ट मिलता है और आप प्रोफ़ाइल → ऑटोमैटिक पेमेंट्स से इसे कभी भी रोक या रद्द कर सकते हैं।',
  },
  {
    id: 'imps_neft_rtgs',
    patterns: [/\b(imps|neft|rtgs|bank\s*transfer|ifsc|settlement\s*time)\b/i, /आईएमपीएस|एनईएफटी|आरटीजीएस/],
    en: 'Quick comparison of Indian bank rails (all available 24×7×365):\n• **UPI:** Instant, up to ₹1L/day standard (₹5L for health/edu/tax/IPO).\n• **IMPS:** Instant bank-to-bank via account+IFSC or MMID, up to ₹5L/txn.\n• **NEFT:** Half-hourly batches, no minimum or maximum limit.\n• **RTGS:** Real-time gross settlement for high-value transfers, minimum ₹2,00,000, no upper cap.',
    hinglish: 'India ke 4 major bank transfer rails (sab 24×7 chalu hain):\n• **UPI:** Instant, ₹1L/day normal (₹5L hospital/edu/tax/IPO).\n• **IMPS:** Instant A/c + IFSC se, ₹5L/txn tak.\n• **NEFT:** Half-hour batch settlement, koi min/max limit nahi.\n• **RTGS:** Bade amount ke liye real-time, minimum ₹2,00,000.',
    hi: 'भारत के प्रमुख बैंक ट्रांसफ़र माध्यम (सभी 24×7 उपलब्ध):\n• **UPI:** तुरंत, सामान्य सीमा ₹1 लाख (अस्पताल/शिक्षा/टैक्स/IPO ₹5 लाख)।\n• **IMPS:** तुरंत, अधिकतम ₹5 लाख प्रति लेनदेन।\n• **NEFT:** आधे-घंटे के बैच में, कोई न्यूनतम/अधिकतम सीमा नहीं।\n• **RTGS:** न्यूनतम ₹2,00,000 से वास्तविक समय में निपटान।',
  },
  {
    id: 'refund_pin_rule',
    patterns: [/\b(refund|receive\s*money|collect\s*request|cashback.*pin|pin.*receive|pin.*refund)\b/i, /रिफंड|पैसे\s*लेने|पैसे\s*पाने/],
    en: 'Golden NPCI Rule: **Receiving money, cashback, or a refund NEVER requires scanning a QR code or entering your UPI PIN.** Entering your UPI PIN always DEBITS money from your bank account. If someone sends a "collect request" or QR claiming it credits a refund, decline immediately and block the sender.',
    hinglish: 'NPCI ka Golden Rule: **Paise receive karne, cashback ya refund lene ke liye KABHI bhi QR scan ya UPI PIN enter nahi karna padta.** UPI PIN daalne se hamesha aapke account se paisa KATTA hai. Agar koi refund ke naam par collect request ya QR bheje, turant Decline karo.',
    hi: 'NPCI का सुनहरा नियम: **पैसे प्राप्त करने, कैशबैक या रिफ़ंड के लिए कभी भी QR स्कैन करने या UPI PIN दर्ज करने की आवश्यकता नहीं होती।** UPI PIN डालने से हमेशा पैसा आपके खाते से कटता है।',
  },
  {
    id: 'otp_scam_1930',
    patterns: [/\b(otp|shared\s*otp|cyber\s*crime|1930|fraud|scam|stolen|hacked|kyc|anydesk|teamviewer|screen\s*shar|phish|sim\s*swap|zero\s*liability)\b/i, /ओटीपी|ठगी|धोखाधड़ी|फ्रॉड|केवाईसी|1930|शिकायत/],
    en: 'If you shared an OTP/PIN or suspect fraud, act within minutes:\n1. **Call 1930** (National Cyber Crime Helpline) or file immediately at **cybercrime.gov.in** to freeze stolen funds (golden hour).\n2. **Block UPI/Card & reset PIN** directly inside your bank app.\n3. **Uninstall remote-access apps** (AnyDesk, TeamViewer, RustDesk) if installed during a scam call.\n4. **RBI Zero-Liability Rule:** Reporting unauthorized electronic transactions within **3 working days** protects customer liability for third-party breaches.\nNote: Real banks and Paytm never ask for OTP, CVV, or UPI PIN over calls or SMS links.',
    hinglish: 'Agar galti se OTP/PIN share ho gaya ya fraud hua ho to turant ye 4 step lo:\n1. **Turant 1930 dial karo** (National Cyber Crime Helpline) ya **cybercrime.gov.in** par report karo — golden hour mein fund freeze ho sakta hai.\n2. Apne **bank app se card/UPI block karo** aur PIN change karo.\n3. Agar call par **AnyDesk / TeamViewer** install karwaya gaya ho to turant uninstall karo.\n4. **RBI 3-Day Rule:** 3 working days ke andar unauthorized transaction report karne par customer ko RBI zero/limited liability protection milta hai.',
    hi: 'यदि आपने गलती से OTP/PIN साझा किया है या धोखाधड़ी हुई है तो तुरंत कदम उठाएँ:\n1. **1930 पर कॉल करें** या **cybercrime.gov.in** पर शिकायत दर्ज करें।\n2. अपने बैंक ऐप से **UPI/कार्ड तुरंत ब्लॉक** करें और PIN बदलें।\n3. किसी अनजान व्यक्ति के कहने पर इंस्टॉल किया गया **AnyDesk / TeamViewer** तुरंत हटाएँ।\n4. **RBI नियम:** 3 कार्यदिवसों के भीतर अनधिकृत लेनदेन की सूचना देने पर ग्राहक को ज़ीरो/सीमित दायित्व सुरक्षा मिलती है।',
  },
  {
    id: 'qr_safety',
    patterns: [/\b(qr\s*code|scan\s*qr|fake\s*qr|tamper|sticker|soundbox)\b/i, /क्यूआर|स्कैन|साउंडबॉक्स/],
    en: 'Before paying any QR code:\n1. Check the **bank-verified legal name** on the confirmation screen (fraudsters paste fake stickers over shopkeeper QRs).\n2. Verify the handle suffix matches a trusted PSP (e.g., `@ptsbi`, `@pthdfc`, `@ptyes`, `@ptaxis`).\n3. Merchants should **confirm credit inside the bank/business settlement app** — Soundbox alerts or buyer payment screenshots can be spoofed.',
    hinglish: 'QR scan karke pay karne se pehle 3 checks zaroor karo:\n1. Screen par dikhne wala **bank-verified name** match karo (nakli sticker chipka ho sakta hai).\n2. UPI handle verified bank suffix check karo (`@ptsbi`, `@pthdfc`, `@ptyes`, `@ptaxis`).\n3. Merchants ko **sirf screenshot ya soundbox alert** par bharosa nahi karna chahiye — hamesha business app/bank credit verify karo.',
    hi: 'किसी भी QR कोड पर भुगतान से पहले हमेशा:\n1. स्क्रीन पर **बैंक-सत्यापित नाम** जाँचें।\n2. विश्वसनीय UPI हैंडल (`@ptsbi`, `@pthdfc`, `@ptyes`, `@ptaxis`) देखें।\n3. व्यापारी केवल स्क्रीनशॉट या साउंडबॉक्स पर निर्भर न रहें — बैंक ऐप में वास्तविक क्रेडिट अवश्य जाँचें।',
  },
  {
    id: 'dispute_chargeback',
    patterns: [/\b(dispute|chargeback|debited.*not\s*credited|money\s*stuck|failed\s*payment|pending|utr|rrn|ombudsman|udir)\b/i, /पैसा\s*कट|पेंडिंग|अटक|विवाद|चार्जबैक|लोकपाल/],
    en: 'If money was debited on a failed/pending UPI payment:\n• **Auto-reversal timeline (NPCI/RBI):** T+1 working day for failed P2P/P2M transactions. Banks must pay **₹100/day compensation** for delays beyond T+1.\n• **How to raise a dispute:** Save the 12-digit **UTR / RRN** from Passbook → raise inside the app/UDIR Disputes tab.\n• **Escalation:** If unresolved after **30 days**, escalate free of cost to the **RBI Integrated Ombudsman Scheme** (`cms.rbi.org.in`).',
    hinglish: 'Agar failed ya pending UPI transaction mein paisa kat gaya ho:\n• **NPCI Auto-Reversal:** T+1 working day mein automatically refund aata hai. Agar isse zyada delay ho to RBI rule ke hisaab se bank **₹100/day penalty** deta hai.\n• **Dispute kaise daalein:** Passbook se 12-digit **UTR/RRN** copy karke Dispute Pack banao aur bank app/NPCI UDIR mein raise karo.\n• **Escalation:** 30 din mein solve na ho to **cms.rbi.org.in** (RBI Integrated Ombudsman) par free complaint daal sakte ho.',
    hi: 'यदि विफल या लंबित UPI लेनदेन में पैसा कट गया है:\n• **ऑटो-रिवर्सल:** T+1 कार्यदिवस में राशि स्वतः वापस आ जाती है। देरी होने पर बैंक को **₹100 प्रतिदिन** का मुआवज़ा देना होता है।\n• 12 अंकों का **UTR/RRN** सहेजकर विवाद दर्ज करें।\n• 30 दिनों में समाधान न होने पर **cms.rbi.org.in** (RBI लोकपाल) में निःशुल्क शिकायत करें।',
  },
  {
    id: 'mdr_charges',
    patterns: [/\b(mdr|merchant\s*discount|upi\s*charge|upi\s*fee|convenience\s*fee|wallet\s*interchange|ppi)\b/i, /एमडीआर|शुल्क|चार्ज/],
    en: 'UPI Charges & MDR Overview:\n• **Normal bank-to-bank P2P & P2M UPI payments:** ₹0 (Zero MDR) under current Government/NPCI policy.\n• **PPI Wallet Interchange (Paytm/Wallet QR):** Only applicable to merchant transactions **above ₹2,000** paid via prepaid wallets (up to 1.1% — borne by the merchant/issuer, NOT the customer).\n• **Credit Card on RuPay UPI:** Standard merchant MDR applies on commercial/large P2M spends, with small-merchant exemptions.\nYou can inspect fee math transparently inside **Merchant Hub → MDR Engine**.',
    hinglish: 'UPI Fees & MDR samjho:\n• **Bank-to-Bank P2P & normal P2M UPI:** ₹0 charge (Zero MDR) customer ke liye.\n• **PPI Wallet (₹2,000+):** Sirf prepaid wallet se ₹2,000 ke upar P2M merchant pay par interchange lagta hai — customer ko extra charge nahi dena hota.\n• Exact calculations ke liye **Merchant Hub → MDR Engine** open karo.',
    hi: 'UPI शुल्क और MDR जानकारी:\n• **बैंक-से-बैंक P2P व सामान्य P2M UPI:** ग्राहक के लिए ₹0 (शून्य MDR)।\n• **प्रीपेड वॉलेट (PPI):** केवल ₹2,000 से अधिक के मर्चेंट लेनदेन पर लागू होता है।\n• सटीक गणना **मर्चेंट हब → MDR इंजन** में देखें।',
  },
  {
    id: 'kyc_rekyc',
    patterns: [/\b(kyc|vkyc|video\s*kyc|re-?kyc|ckyc|aadhaar|pan\s*link|account\s*freeze)\b/i, /केवाईसी|री-केवाईसी|पैन|आधार/],
    en: 'KYC & Re-KYC Safety Rules:\n• Banks **never** ask you to click SMS links, download APKs, or share OTPs to complete KYC.\n• Always complete Re-KYC or Video KYC (V-KYC) exclusively inside your **official bank app, official branch, or verified CKYC portal**.\n• Periodic Re-KYC frequency per RBI: every 2 years (high risk), 8 years (medium risk), and 10 years (low risk) — only self-declaration is needed if no details changed.',
    hinglish: 'KYC / Re-KYC ke safe rules:\n• Koi bhi bank **SMS link click karke ya APK download karke KYC** karne ko nahi kehta — ye 100% scam hota hai.\n• Hamesha sirf **official bank app, branch ya Video KYC** se hi Re-KYC karo.\n• RBI rule ke mutabik details unchanged hone par low-risk users ke liye sirf simple self-declaration (10 saal mein ek baar) kaafi hai.',
    hi: 'KYC / Re-KYC सुरक्षा नियम:\n• बैंक कभी भी SMS लिंक या APK के माध्यम से KYC नहीं करवाते।\n• हमेशा आधिकारिक बैंक ऐप, शाखा या वीडियो KYC का ही उपयोग करें।',
  },
  {
    id: 'cibil_credit_score',
    patterns: [/\b(cibil|credit\s*score|credit\s*report|loan\s*eligib|improve\s*score|experian)\b/i, /सिबिल|क्रेडिट\s*स्कोर|लोन/],
    en: 'Credit Score (300–900) key factors:\n1. **Payment History (35%):** Always pay EMIs & credit card bills before due date.\n2. **Credit Utilization (30%):** Keep card spend below **30%** of your total credit limit.\n3. **Credit Age & Mix (25%):** Long clean history across secured & unsecured lines helps.\n4. **Hard Inquiries (10%):** Avoid applying for many loans/cards within a short window.\nA score of **750+** unlocks the best interest rates. Check our **Check Your Credit Score** simulator under Free Tools on Home!',
    hinglish: 'Credit Score (300–900) kaise boost karein:\n1. **On-Time Payment (35%):** EMI aur credit card bill hamesha due date se pehle bharo.\n2. **Utilization (30%):** Card limit ka **30% se kam** use karo.\n3. **Old Accounts (25%):** Purane clean cards band mat karo.\n4. **Hard Inquiries (10%):** Baar-baar naye loan apply mat karo.\n**750+** score par best loan rate milta hai — Home par **Check Your Credit Score** free tool try karo!',
    hi: 'क्रेडिट स्कोर (300–900) बढ़ाने के प्रमुख नियम:\n1. **समय पर भुगतान (35%)**\n2. **क्रेडिट उपयोग 30% से कम रखें (30%)**\n3. **पुराने स्वस्थ खाते बनाए रखें**\n4. **कम समय में कई लोन आवेदन न करें।** 750+ स्कोर सर्वोत्तम माना जाता है।',
  },
  {
    id: 'fastag',
    patterns: [/\b(fastag|nhai|toll|black\s*list|one\s*vehicle|vehicle\s*kyc)\b/i, /फास्टैग|टोल/],
    en: 'FASTag Rules (NHAI / NPCI):\n• **One Vehicle, One FASTag:** Older duplicate tags must be deactivated.\n• **Mandatory KYC:** Incomplete KYC leads to blacklisting/deactivation; check status inside your bank/issuer portal.\n• **Low balance penalty:** Paying cash without a valid working FASTag at electronic lanes charges **2× toll fee**. You can practice safe FASTag recharge inside Home → Recharge & Bills.',
    hinglish: 'FASTag Rules (NHAI/NPCI):\n• **One Vehicle, One FASTag** policy mandatory hai.\n• KYC incomplete hone par FASTag blacklist ho jaata hai.\n• Invalid/zero-balance FASTag ke saath toll lane mein jaane par **double toll (2×)** lagta hai.',
    hi: 'FASTag नियम (NHAI/NPCI): एक वाहन-एक FASTag अनिवार्य है। KYC अधूरी होने पर टैग ब्लैकलिस्ट हो सकता है और टोल लेन में दोगुना शुल्क लग सकता है।',
  },
  {
    id: 'cbdc_rupee',
    patterns: [/\b(cbdc|e-?rupee|digital\s*rupee|e₹|rbi\s*digital)\b/i, /डिजिटल\s*रुपया|ई-रुपया/],
    en: 'India’s **Digital Rupee (e₹ / CBDC)** is legal tender issued directly by the **Reserve Bank of India (RBI)**. Unlike UPI (which settles between bank accounts), e₹ moves peer-to-peer between wallets like digital cash with instant finality and can now scan standard interoperable UPI QR codes across participating banks.',
    hinglish: 'India ka **Digital Rupee (e₹ / CBDC)** directly **RBI** dwara jaari digital legal tender hai. UPI bank-to-bank settle hota hai, jabki e₹ digital cash ki tarah wallet-to-wallet instant transfer hota hai aur interoperable UPI QR par bhi scan ho jaata hai.',
    hi: 'भारत का **डिजिटल रुपया (e₹ / CBDC)** सीधे **RBI** द्वारा जारी वैध डिजिटल मुद्रा है, जो डिजिटल नकदी की तरह त्वरित निपटान देती है और UPI QR कोड के साथ भी काम करती है।',
  },
  {
    id: 'gold_silver_sip',
    patterns: [/\b(gold|silver|24k|999|sip|mutual\s*fund|compounding|emi\s*formula|gst\s*on\s*gold)\b/i, /सोना|चांदी|गोल्ड|सिल्वर|एसआईपी/],
    en: 'Savings & Investments quick guide:\n• **Digital Gold (24K) & Silver (999):** Live international spot prices are synced in our Home → Gold & Silver section. Physical/digital gold purchases in India carry **3% GST** plus small buy-sell spread.\n• **₹21 Daily SIP:** Small disciplined daily contributions build long-term wealth via compounding — open **₹21 रोज़ SIP** on Home to test projections (note: mutual funds carry market risk).\n• **Loan EMI:** Calculated using the exact reducing-balance formula inside Financial Services → Loan.',
    hinglish: 'Savings & Gold quick guide:\n• **Gold (24K) & Silver (999):** Hamare Home → Gold & Silver section mein **REAL live international spot rate** INR/gram mein sync ho raha hai! India mein retail/digital gold par **3% GST** alag lagta hai.\n• **₹21 रोज़ SIP:** Chhote daily SIP se compounding power dekho Home → Financial Services mein.\n• **Loan EMI:** Exact reducing-balance calculator bhi built-in hai.',
    hi: 'बचत व निवेश गाइड:\n• **सोना (24K) व चांदी (999):** होम → गोल्ड & सिल्वर में लाइव अंतरराष्ट्रीय स्पॉट रेट INR/ग्राम में सिंक होता है। भारत में 3% GST अलग लगता है।\n• **₹21 रोज़ SIP** और **लोन EMI कैलकुलेटर** सीधे होम स्क्रीन पर उपलब्ध हैं।',
  },
  {
    id: 'paytm_handles_ecosystem',
    patterns: [/\b(paytm|ptsbi|pthdfc|ptyes|ptaxis|upi\s*handle|wallet|soundbox|postpaid)\b/i, /पेटीएम|हैंडल|पोस्टपेड/],
    en: 'Paytm operates as a TPAP (Third-Party Application Provider) under NPCI across partner bank handles: **`@ptsbi`** (State Bank of India), **`@pthdfc`** (HDFC Bank), **`@ptyes`** (YES Bank), and **`@ptaxis`** (Axis Bank). Always verify the bank-verified recipient name and PSP handle suffix before confirming any payment.',
    hinglish: 'Paytm NPCI ke under TPAP hai aur 4 partner bank handles par chalta hai: **`@ptsbi`** (SBI), **`@pthdfc`** (HDFC), **`@ptyes`** (YES Bank), aur **`@ptaxis`** (Axis Bank). Pay karne se pehle handle aur bank-verified naam zaroor check karein.',
    hi: 'Paytm NPCI के तहत 4 साझेदार बैंक हैंडल्स पर चलता है: **`@ptsbi`**, **`@pthdfc`**, **`@ptyes`**, और **`@ptaxis`**। भुगतान से पहले बैंक-सत्यापित नाम अवश्य जांचें।',
  },
];

export function answerBankingQuestion(question: string, lang: DetectedLang): string {
  const q = question.trim();

  // Check all matching banking / NPCI topics
  const matched = BANKING_TOPICS.filter((topic) => topic.patterns.some((re) => re.test(q)));

  if (matched.length > 0) {
    const primary = matched[0];
    const body = lang === 'hi' ? primary.hi : lang === 'hinglish' ? primary.hinglish : primary.en;
    if (matched.length > 1) {
      const secondary = matched[1];
      const extra = lang === 'hi' ? secondary.hi : lang === 'hinglish' ? secondary.hinglish : secondary.en;
      return `${body}\n\n${extra}`;
    }
    return body;
  }

  // Handle greetings cleanly
  if (/^(hi|hello|hey|namaste|hlo|hola|good\s*(morning|evening|afternoon))/i.test(q)) {
    return lang === 'hi'
      ? 'नमस्ते! मैं **रक्षक AI** हूँ — आप मुझसे UPI लिमिट, NPCI नियम, रिफ़ंड/विवाद, 1930 फ्रॉड हेल्पलाइन, KYC, क्रेडिट स्कोर, FASTag, IMPS/NEFT/RTGS, गोल्ड/सिल्वर लाइव रेट या किसी भी संदिग्ध SMS/QR के बारे में हिंदी, Hinglish या English में पूछ सकते हैं।'
      : lang === 'hinglish'
        ? 'Namaste! Main **Rakshak AI** hoon. Mujhse UPI limit, NPCI rules, UPI Lite/Circle, AutoPay, refund/chargeback, 1930 cybercrime steps, KYC, CIBIL score, FASTag, IMPS/NEFT/RTGS, Gold/Silver live rates ya kisi suspicious SMS/link ke baare mein kuch bhi pooch lo!'
        : 'Hello! I am **Rakshak AI**, your Indian banking & NPCI companion. Ask me about UPI limits, UPI Lite/Circle/AutoPay, IMPS/NEFT/RTGS, MDR fees, RBI 3-day fraud protection, 1930 reporting, KYC, CIBIL credit scores, FASTag, Digital Rupee (e₹), or suspicious SMS/QR checks.';
  }

  // Smart general fallback listing specific actionable domains (English / Hindi / Hinglish)
  return lang === 'hi'
    ? 'मैं **रक्षक AI** (बैंकिंग व NPCI सहायक) हूँ। अपने प्रश्न के लिए आप इन विषयों पर तुरंत सटीक जानकारी पूछ सकते हैं:\n• **UPI नियम:** दैनिक लिमिट, UPI Lite, UPI Circle, AutoPay\n• **बैंक ट्रांसफ़र:** IMPS, NEFT, RTGS समय व सीमाएँ\n• **सुरक्षा व शिकायत:** 1930 हेल्पलाइन, RBI 3-दिन सुरक्षा नियम, विवाद/UTR\n• **अन्य:** KYC/Re-KYC, CIBIL स्कोर, FASTag, डिजिटल रुपया (e₹), गोल्ड/सिल्वर लाइव रेट'
    : lang === 'hinglish'
      ? 'Is sawaal par main turant **verified banking & NPCI guide** se help kar sakta hoon — zara specific keyword add karke pooch lo, jaise:\n• **UPI:** limit, Lite, Circle, AutoPay, refund/PIN rule\n• **Banking:** IMPS vs NEFT vs RTGS, MDR fees, KYC/Re-KYC, CIBIL score\n• **Fraud & Disputes:** OTP scam, 1930 steps, failed payment T+1 refund, UTR\n• **Tools:** Live Gold/Silver rate, FASTag, Digital Rupee (e₹), Split Bills'
      : 'I can give you exact, verified guidance across Indian banking, NPCI, and payment safety. Try asking about:\n• **UPI:** daily limits, UPI Lite, UPI Circle, AutoPay, refund/PIN rules\n• **Bank Rails:** IMPS vs NEFT vs RTGS, MDR/PPI charges, KYC/Re-KYC, Digital Rupee (e₹)\n• **Safety & Disputes:** 1930 reporting, RBI 3-day zero-liability, T+1 auto-reversal, UTR escalation\n• **Personal Finance:** CIBIL credit score factors, FASTag rules, live Gold/Silver rates, SIP & Loan EMI';
}
