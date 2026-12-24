/* ধারাভাষ্য: বলের ঘটনা থেকে এক লাইনের কথা বানায়; চাইলে গলায়ও শোনায় */
class Talk {
  constructor() { this.voice = false; this.last = {}; this.api = null; this.asked = false; }
  static get L() {
    return {
      six: ['উড়িয়ে দিলেন! বল সোজা গ্যালারিতে!', 'বিশাল ছক্কা! পুরো গ্যালারি উঠে দাঁড়িয়েছে!', '{bowler} শুধু তাকিয়ে দেখলেন, বল মাঠের বাইরে!', '{dist} মিটার! বলটা এখন খুঁজে আনতে হবে।', 'কী দারুণ {shot}! ছক্কা!'],
      four: ['চার! {zby} গেল, ফিল্ডারের কিছুই করার ছিল না।', 'দারুণ টাইমিং! বল ছুটে গেল বাউন্ডারিতে।', 'ফাঁকটা ঠিক খুঁজে নিলেন, চার রান!', '{shot}, আর চার! {bowler} মাথায় হাত দিয়েছেন।'],
      one: ['{zto} ঠেলে এক রান।', 'এক রান নিয়ে স্ট্রাইক বদল।'], two: ['দৌড়ে দুই রান, দারুণ বোঝাপড়া!', 'জায়গা পেয়ে দুই রান নিলেন।'], three: ['তিন রান! ফিল্ডাররা হাঁপিয়ে গেছে।'],
      dot: ['ভালো বল, কোনো রান নেই।', 'সোজা ফিল্ডারের হাতে।', '{bowler} চাপ বাড়াচ্ছেন।'], block: ['সোজা ব্যাটে সামলে নিলেন।', 'নিরেট ডিফেন্স।'], leave: ['বিচার করে ছেড়ে দিলেন।', 'কিপারের হাতে গেল বল।'],
      miss: ['ঘোরালেন, কিন্তু ব্যাটে-বলে হলো না!', 'একটুর জন্য ব্যাটে লাগল না!', '{bowler} এবার ঠকিয়ে দিলেন।'], edge: ['কানায় লেগেছে, একটুর জন্য বেঁচে গেলেন!'],
      bowled: ['স্টাম্প উড়ে গেল! কী দারুণ বল!', 'বোল্ড! {bowler} উড়ছেন আনন্দে।', 'রক্ষণ ভেঙে গেল, বোল্ড!'], caught: ['হাওয়ায় তুললেন, আর ধরা পড়লেন {at}!', 'ক্যাচ! বল জমা পড়ল {at}।'], runout: ['রান আউট! ঝুঁকিটা একটু বেশি হয়ে গেল।', 'সরাসরি থ্রো, রান আউট!'],
      drop: ['ক্যাচ ফসকে গেল! ভাগ্য আপনার সাথে।', 'জীবন পেলেন! এমন সুযোগ বারবার আসে না।'], stolen: ['দুঃসাহসী দৌড়! বাড়তি রান চুরি করে নিলেন!', 'ঝুঁকি নিলেন, আর জিতলেন!'],
      wide: ['লাইন হারালেন {bowler}, ওয়াইড।'], nb: ['পা দাগের বাইরে! পরের বল ফ্রি হিট।'], fire: ['ব্যাটে আগুন লেগেছে! পরের ছয় বল সামলাও, বোলার!'],
      fifty: ['পঞ্চাশ! {bat} ব্যাট তুলে অভিবাদন নিচ্ছেন।'], ton: ['সেঞ্চুরি! {bat} আজ অপ্রতিরোধ্য!'], hat: ['দুই বলে দুই উইকেট! হ্যাটট্রিকের সামনে {bowler}।'], hat3: ['হ্যাটট্রিক! মাঠ স্তব্ধ!'], streak: ['টানা {n} বাউন্ডারি! থামানোই যাচ্ছে না!'],
      plan: ['{bowler} লেংথ বদলাচ্ছেন, সাবধান।'], last: ['শেষ ওভার! মাঠে পিনপতন নীরবতা।'], lastball: ['শেষ বল! সব নির্ভর করছে এটার ওপর।'], won: ['জিতে গেলেন! কী অসাধারণ সমাপ্তি!'], lost: ['লড়াই হলো, তবে এবার হলো না।'], tie: ['টাই! এবার সুপার ওভার!'],
    };
  }
  line(k, v) { const a = Talk.L[k]; if (!a) return ''; let i = Math.floor(Math.random() * a.length); if (a.length > 1 && i === this.last[k]) i = (i + 1) % a.length; this.last[k] = i; const s = a[i].replace(/\{(\w+)\}/g, (_, q) => (v && v[q] != null ? v[q] : '')); return s.trim(); }
  async prime() { // ভোক্তা চালু করলে তবেই
    if (this.asked) return; this.asked = true; try { if (window.claude && window.claude.use) { const t = await window.claude.use('tts'); if (t) this.api = t; } } catch (e) { }
  }
  bnVoice() { try { const v = speechSynthesis.getVoices(); return v.find(x => /^bn/i.test(x.lang)) || null; } catch (e) { return null; } }
  say(text, hot) {
    if (!this.voice || !text) return; const now = Date.now(); if (now < (this.until || 0)) return;
    const local = () => { const v = this.bnVoice(); if (!v) { this.none = !this.api; return; } try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = hot ? 1.18 : 1.05; u.pitch = hot ? 1.15 : 1; speechSynthesis.speak(u); } catch (e) { } };
    if (this.bnVoice() || !this.api) return local();
    try { this.api.speak(text, { language: 'bn', rate: hot ? 1.2 : 1.08 }).catch(e => { const c = e && e.code; if (c === 'rate_limited') this.until = Date.now() + 30000; else if (c === 'not_granted') this.api = null; }); } catch (e) { local(); }
  }
  stop() { try { if (this.api) this.api.stop(); } catch (e) { } try { speechSynthesis.cancel(); } catch (e) { } }
}
