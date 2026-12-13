/* =========================================================
   VisualCS — language support
   English is the default. Sinhala (si) and Tamil (ta) translate
   the interface, section headings and core glossary terms.
   The English technical term is ALWAYS shown alongside, because
   exams and documentation use the English term.
   Contributors: add or correct entries below (see CONTRIBUTING.md).
   ========================================================= */
(function () {
  const VCS = (window.VCS = window.VCS || {});

  // [english, sinhala, tamil]
  const UI = [
    ['Library', 'පුස්තකාලය', 'நூலகம்'],
    ['Concept Map', 'සංකල්ප සිතියම', 'கருத்து வரைபடம்'],
    ['Subjects', 'විෂයයන්', 'பாடங்கள்'], ['Connections across subjects', 'විෂයයන් අතර සම්බන්ධතා', 'பாடங்களுக்கிடையிலான இணைப்புகள்'], ['Further reading', 'තවදුරටත් කියවීමට', 'மேலும் படிக்க'],
    ['Glossary', 'පාරිභාෂික ශබ්දකෝෂය', 'சொற்களஞ்சியம்'],
    ['Mock Exam', 'ආදර්ශ විභාගය', 'மாதிரித் தேர்வு'],
    ['Cheat Sheets', 'සාරාංශ පත්‍රිකා', 'சுருக்கக் குறிப்புகள்'],
    ['Dashboard', 'ප්‍රගති පුවරුව', 'முன்னேற்றப் பலகை'],
    ['Search topics…', 'මාතෘකා සොයන්න…', 'தலைப்புகளைத் தேடுக…'],
    ['topics completed', 'මාතෘකා සම්පූර්ණයි', 'தலைப்புகள் முடிந்தன'],
    ['Understand it in 30 seconds', 'තත්පර 30කින් තේරුම් ගන්න', '30 வினாடிகளில் புரிந்துகொள்ளுங்கள்'],
    ['Real-world analogy', 'එදිනෙදා ජීවිතයේ උපමාව', 'நடைமுறை உவமை'],
    ['Visual architecture / model', 'දෘශ්‍ය ව්‍යුහය / ආකෘතිය', 'காட்சிக் கட்டமைப்பு / மாதிரி'],
    ['Interactive simulation: how it actually works', 'අන්තර්ක්‍රියාකාරී අනුකරණය: එය ඇත්තටම ක්‍රියා කරන ආකාරය', 'ஊடாடும் உருவகப்படுத்தல்: இது உண்மையில் எப்படி இயங்குகிறது'],
    ['Step-by-step working mechanism', 'පියවරෙන් පියවර ක්‍රියාකාරී යාන්ත්‍රණය', 'படிப்படியான செயல்முறை'],
    ['Key components & terminology', 'ප්‍රධාන සංරචක සහ පාරිභාෂික වචන', 'முக்கிய கூறுகள் மற்றும் கலைச்சொற்கள்'],
    ['Complete worked example', 'සම්පූර්ණ විසඳූ උදාහරණය', 'முழுமையான தீர்க்கப்பட்ட உதாரணம்'],
    ['Comparison with similar concepts', 'සමාන සංකල්ප සමඟ සැසඳීම', 'ஒத்த கருத்துகளுடன் ஒப்பீடு'],
    ['Advantages, disadvantages, limitations & applications', 'වාසි, අවාසි, සීමා සහ යෙදීම්', 'நன்மைகள், தீமைகள், வரம்புகள் மற்றும் பயன்பாடுகள்'],
    ['Exam preparation', 'විභාග සූදානම', 'தேர்வுத் தயாரிப்பு'],
    ['Practice & self-assessment', 'පුහුණුව සහ ස්වයං ඇගයීම', 'பயிற்சி மற்றும் சுய மதிப்பீடு'],
    ['Explain it to someone else', 'වෙනත් අයෙකුට පැහැදිලි කරන්න', 'வேறொருவருக்கு விளக்குங்கள்'],
    ['Common mistakes & one-page summary', 'පොදු වැරදි සහ එක් පිටුවක සාරාංශය', 'பொதுவான தவறுகள் மற்றும் ஒரு பக்கச் சுருக்கம்'],
    ['What is it?', 'එය කුමක්ද?', 'இது என்ன?'],
    ['Why was it created?', 'එය නිර්මාණය කළේ ඇයි?', 'இது ஏன் உருவாக்கப்பட்டது?'],
    ['What problem does it solve?', 'එය විසඳන ගැටලුව කුමක්ද?', 'இது எந்தப் பிரச்சினையைத் தீர்க்கிறது?'],
    ['Where is it used?', 'එය භාවිතා වන්නේ කොහේද?', 'இது எங்கே பயன்படுத்தப்படுகிறது?'],
    ['What happens when it runs?', 'එය ක්‍රියාත්මක වන විට සිදුවන්නේ කුමක්ද?', 'இது இயங்கும்போது என்ன நடக்கிறது?'],
    ['Mental model', 'මානසික ආකෘතිය', 'மன மாதிரி'],
    ['Prerequisites', 'පූර්ව අවශ්‍යතා', 'முன்தேவைகள்'],
    ['Advantages', 'වාසි', 'நன்மைகள்'],
    ['Disadvantages', 'අවාසි', 'தீமைகள்'],
    ['Input', 'ආදානය', 'உள்ளீடு'],
    ['Output', 'ප්‍රතිදානය', 'வெளியீடு'],
    ['What happens', 'සිදුවන්නේ කුමක්ද', 'என்ன நடக்கிறது'],
    ['Why', 'ඇයි', 'ஏன்'],
    ['Purpose', 'අරමුණ', 'நோக்கம்'],
    ['How it works', 'ක්‍රියා කරන ආකාරය', 'இது எப்படி இயங்குகிறது'],
    ['Final result', 'අවසාන ප්‍රතිඵලය', 'இறுதி முடிவு'],
    ['High-yield definitions', 'වැදගත් අර්ථ දැක්වීම්', 'முக்கிய வரையறைகள்'],
    ['Scenario', 'අවස්ථාව', 'சூழ்நிலை'],
    ['Wrong belief', 'වැරදි විශ්වාසය', 'தவறான நம்பிக்கை'],
    ['Correct understanding', 'නිවැරදි අවබෝධය', 'சரியான புரிதல்'],
    ['Where next?', 'ඊළඟට කොහෙද?', 'அடுத்து எங்கே?'],
    ['Data Engineering & Big Data', 'දත්ත ඉංජිනේරු විද්‍යාව සහ මහා දත්ත', 'தரவுப் பொறியியல் மற்றும் பெருந்தரவு'],
    ['Data Mining', 'දත්ත කැණීම', 'தரவுச் சுரங்கம்'],
    ['Machine Learning', 'යන්ත්‍ර ඉගෙනීම', 'இயந்திரக் கற்றல்'],
    ['Deep Learning', 'ගැඹුරු ඉගෙනීම', 'ஆழ்ந்த கற்றல்'],
    ['AI Engineering', 'කෘත්‍රිම බුද්ධි ඉංජිනේරු විද්‍යාව', 'செயற்கை நுண்ணறிவுப் பொறியியல்'],
    ['SQL & Databases', 'SQL සහ දත්ත සමුදායන්', 'SQL மற்றும் தரவுத்தளங்கள்'],
    ['Software Engineering', 'මෘදුකාංග ඉංජිනේරු විද්‍යාව', 'மென்பொருள் பொறியியல்'],
    ['Web & Tech Stack', 'වෙබ් සහ තාක්ෂණ තොගය', 'வலை மற்றும் தொழில்நுட்ப அடுக்கு'],
    ['Beginner', 'ආරම්භක', 'தொடக்கநிலை'],
    ['Intermediate', 'මධ්‍යම', 'இடைநிலை'],
    ['Advanced', 'උසස්', 'மேம்பட்ட']
  ];

  // core glossary terms: [english, sinhala, tamil]
  const TERMS = [
    ['algorithm', 'ඇල්ගොරිතමය', 'வழிமுறை'], ['data', 'දත්ත', 'தரவு'], ['dataset', 'දත්ත කට්ටලය', 'தரவுத்தொகுப்பு'],
    ['database', 'දත්ත සමුදාය', 'தரவுத்தளம்'], ['data warehouse', 'දත්ත ගබඩාව', 'தரவுக் கிடங்கு'], ['data mining', 'දත්ත කැණීම', 'தரவுச் சுரங்கம்'],
    ['machine learning', 'යන්ත්‍ර ඉගෙනීම', 'இயந்திரக் கற்றல்'], ['deep learning', 'ගැඹුරු ඉගෙනීම', 'ஆழ்ந்த கற்றல்'],
    ['artificial intelligence', 'කෘත්‍රිම බුද්ධිය', 'செயற்கை நுண்ணறிவு'], ['supervised learning', 'අධීක්ෂණය කළ ඉගෙනීම', 'மேற்பார்வையிடப்பட்ட கற்றல்'],
    ['unsupervised learning', 'අධීක්ෂණය නොකළ ඉගෙනීම', 'மேற்பார்வையற்ற கற்றல்'], ['classification', 'වර්ගීකරණය', 'வகைப்படுத்தல்'],
    ['regression', 'ප්‍රතිපායනය', 'பின்னடைவு'], ['cluster', 'පොකුර', 'கொத்து'], ['clustering', 'පොකුරු කිරීම', 'கொத்தாக்கம்'],
    ['probability', 'සම්භාවිතාව', 'நிகழ்தகவு'], ['model', 'ආකෘතිය', 'மாதிரி'], ['feature', 'ලක්ෂණය', 'அம்சம்'],
    ['variable', 'විචල්‍යය', 'மாறி'], ['function', 'ශ්‍රිතය', 'சார்பு'], ['weight', 'බර', 'எடை'], ['error', 'දෝෂය', 'பிழை'],
    ['loss', 'හානිය', 'இழப்பு'], ['accuracy', 'නිරවද්‍යතාව', 'துல்லியம்'], ['prediction', 'පුරෝකථනය', 'கணிப்பு'],
    ['training', 'පුහුණු කිරීම', 'பயிற்சி'], ['threshold', 'එළිපත්ත අගය', 'வரம்பு மதிப்பு'], ['distance', 'දුර', 'தூரம்'],
    ['mean', 'මධ්‍යන්‍යය', 'சராசரி'], ['outlier', 'බාහිර අගය', 'புறநிலை மதிப்பு'], ['noise', 'ඝෝෂාව', 'இரைச்சல்'],
    ['decision tree', 'තීරණ ගස', 'முடிவு மரம்'], ['neural network', 'ස්නායු ජාලය', 'நரம்பியல் வலையமைப்பு'],
    ['neuron', 'ස්නායු සෛලය', 'நியூரான்'], ['network', 'ජාලය', 'வலையமைப்பு'], ['distributed system', 'ව්‍යාප්ත පද්ධතිය', 'பரவலாக்கப்பட்ட அமைப்பு'],
    ['storage', 'ගබඩාව', 'சேமிப்பகம்'], ['message', 'පණිවිඩය', 'செய்தி'], ['event', 'සිදුවීම', 'நிகழ்வு'],
    ['server', 'සේවාදායකය', 'சேவையகம்'], ['client', 'සේවාලාභියා', 'வாடிக்கையாளர்'], ['file', 'ගොනුව', 'கோப்பு'],
    ['partition', 'කොටස', 'பகிர்வு'], ['replication', 'අනුරූකරණය', 'நகலாக்கம்'], ['node', 'නෝඩය', 'கணு'],
    ['support', 'සහාය', 'ஆதரவு'], ['confidence', 'විශ්වාසය', 'நம்பகத்தன்மை'], ['time series', 'කාල ශ්‍රේණිය', 'நேரத் தொடர்'],
    ['trend', 'ප්‍රවණතාව', 'போக்கு'], ['seasonality', 'සෘතුමය බව', 'பருவகாலத்தன்மை'], ['table', 'වගුව', 'அட்டவணை'],
    ['query', 'විමසුම', 'வினவல்'], ['index', 'සුචිය', 'சுட்டு'], ['memory', 'මතකය', 'நினைவகம்'],
    ['container', 'බහාලුම', 'கொள்கலன்'], ['version control', 'අනුවාද පාලනය', 'பதிப்புக் கட்டுப்பாடு'], ['graph', 'ප්‍රස්තාරය', 'வரைபடம்']
  ];

  const LANGS = { en: 0, si: 1, ta: 2 };
  const lang = (VCS.store && VCS.store.get('lang', 'en')) || 'en';
  const col = LANGS[lang] || 0;
  const uiMap = {}; UI.forEach(r => { uiMap[r[0]] = r; });
  const termMap = {}; TERMS.forEach(r => { termMap[r[0]] = r; });

  VCS.i18n = {
    lang,
    terms: TERMS,
    /** Translate an interface string (returns English when no translation exists). */
    t(key) { const r = uiMap[key]; return col && r && r[col] ? r[col] : key; },
    /** Translation of a technical term in the current language, or null. */
    term(en) { const r = termMap[String(en).toLowerCase()]; return col && r ? r[col] : null; },
    /** Small badge with the translated term for Section F cards (empty in English). */
    termBadge(en) { const tr = this.term(en); return tr ? ` <span class="tr-badge" lang="${lang}">${tr}</span>` : ''; },
    /** Apply document-level language settings. */
    apply() { document.documentElement.lang = lang === 'en' ? 'en' : lang; }
  };
})();
