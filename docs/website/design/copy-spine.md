# Copy spine (D2): Hinglish lines for the owner to choose from

2026-12-05. Status: OPTIONS, nothing chosen. The owner picks one option per slot (12 slots, 30 options); then the storyboards (D3) are written around the chosen lines. Latin-script Hinglish only (D-03), no Devanagari/Gujarati yet. Facts come from `../research/v1-carryover.md` (product facts and banned claims). Lines tagged **[C]** need a claim check before they go live (see the end).

## Voice rules (the owner's own tone: simple, direct, a little dry)
- "Aap" with -iye forms (dekhiye, bhejiye, poochiye). Short sentences. Headline 3-8 words, body <= 24 words, headlines end without a full stop. No exclamation marks, no emoji.
- Spelling: the way people text it, with "mein", "hai", "nahi", "kya", "aur"; long vowels doubled only where it reads better (khaana, paani). One spelling per word across the whole site.
- English stays for product nouns people already say: QR, menu, order, kitchen, bill, table, WhatsApp, UPI, GST, Free, Pro.
- Humour comes from objects (parchi, menu card, bell), never from people. Urgency is structural (the rush hour), never "jaldi karo".
- **Banned:** next level, seamless, hassle-free, game-changer, supercharge, unlock, magic/jaadu, dhamaka, one-stop solution, "ab X hoga smart/digital", "AI-powered", "trusted by", "lakhon", "#1", any percentage, any rupee saving, any customer count.
- Not RasoiDesk's phrases: avoid "pakka hisaab", "ek jagah", "seedhe jawaab", "garam khana", "rasoi se counter tak".

## The 12 slots
| # | Slot | Option 1 | Option 2 | Option 3 |
|---|---|---|---|---|
| 1 | Hero line | Table par QR. Kitchen tak seedha order. | Scan kiya. Order pahunch gaya. | Menu se kitchen tak, ek scan mein. |
| 2 | What it is (one sentence) | Restonu dine-in restaurants ke liye QR menu aur order system hai: guest scan karta hai, order kitchen screen par aa jaata hai. | Aapka menu, table ke QR par. Guest order karta hai, kitchen ko screen par dikhta hai. | - |
| 3 | Old way: menu card | Pyaaz ka bhaav badha. Menu card ka kya? | Ek rate badla, poora menu dobara chhapna. | Menu card purana, rate naya. Guest ko kaun samjhaye? |
| 4 | Old way: the slip | Waiter ne likha, kitchen ne padha, beech mein kuch kho gaya. | Rush mein parchi dab gayi. Table 7 phir waiter ko bula raha hai. | Order ek jagah likha, kitchen mein kuch aur bana. |
| 5 | New rule | Menu ek baar badliye. Har table par naya dikhe. **[C]** | Ek QR. Ek menu. Hamesha aapka latest. **[C]** | Parchi ki jagah screen. Bhaag-daud ki jagah scan. |
| 6 | Step 1 Scan | Scan. Table ke QR par phone, bas. | Scan. Na app, na download. **[C]** | - |
| 7 | Step 2 Order | Order. Dish chuniye, bhej dijiye. | Order. Menu Hindi, Gujarati ya English mein. **[C]** | - |
| 8 | Step 3 Kitchen | Kitchen. Parchi nahi, screen par ticket. | Kitchen. Naya order screen par, bina bhaage. | - |
| 9 | Step 4 Serve | Serve. Guest apne phone par order ka status dekhta hai. | Serve. Plate nikli, status badla. | - |
| 10 | Step 5 Bill | Bill. Receipt phone par, payment counter par: Cash ya UPI. | Bill. Online kuch charge nahi hota. Aap counter par lete hain. | - |
| 11 | The honest line | Dine-in restaurants ke liye. Delivery app nahi hai. | Free plan: menu aur QR. Order lena ho to Pro. | Payment online nahi hota. Counter par hi. |
| 12 | Action | WhatsApp par poochiye. Hum aapko dikhayenge. | Call-back chahiye? Number chhodiye, hum phone karenge. | Ek message bhejiye. Baaki hum dekh lenge. |

Slots 6-10 are also the nav labels (Scan, Order, Kitchen, Serve, Bill) and the five chapters of the order-tracker nav. Slots 3-4 are the "old way" beat, 5 the "new rule", 11 the proof beat (only true facts), 12 the CTA.

## Microcopy kit (proposals, same voice)
- Skip link: "Story chhodo, seedha baat karo". Motion toggle: "Halka mode (animation kam)". Sound toggle: "Awaaz chalu".
- 404: "Yeh parchi kahin kho gayi. Wapas chaliye?" Loader: "Table sajaa rahe hain".
- Form: success "Mil gaya. Hum aapko phone karenge." (no time promise); error "Number sahi nahi laga. 10 digit ka mobile number daaliye."; consent "Mujhe phone ya WhatsApp par jawaab chahiye." (unticked).
- WhatsApp prefilled text: "Namaste, mujhe Restonu ke baare mein poochna hai. Mera restaurant: ___, shehar: ___."
- AI credit line: "Kuch visuals AI se bane hain aur sirf samjhane ke liye hain."

## Claims to confirm before any line goes live [C]
1. "Har table par naya / hamesha latest": how fast does a saved menu change reach a guest's phone (cache, revalidation)? State only what the code guarantees.
2. "Na app, na download": the guest page is a web page (`/r/<slug>`); confirm no install prompt appears.
3. "Hindi, Gujarati ya English": true for owner-entered translations; automatic translation for any other language is claimed only once the Vercel env keys are live.
4. "Hum QR bana dete hain / dikhayenge": confirm how onboarding really works (company portal creates the restaurant) before promising it on the page.
5. Never: a time promise for call-backs, savings, counts, "GST compliant" (only "GST breakup wala invoice" once the owner or a CA confirms).
