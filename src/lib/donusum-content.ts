// "Dijital Dönüşüm" çözüm sayfasının metinleri (TR + EN).
// Sayfa: /tr/dijital-donusum · /en/digital-transformation
// Metni düzenlemek için yalnızca bu dosyayı değiştirmek yeterli.

export type Outcome = {
  key: "cost" | "efficiency" | "revenue";
  title: string;
  tagline: string;
  items: { name: string; desc: string; result: string }[];
};

export type Sector = { name: string; items: string[] };
export type Model = { name: string; desc: string; tag?: string };
export type Faq = { question: string; answer: string };

export type DonusumContent = {
  meta: { title: string; description: string };
  breadcrumbHome: string;
  breadcrumbSelf: string;
  hero: {
    badge: string;
    title: string;
    highlight: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
  };
  gap: {
    title: string;
    stats: { value: string; label: string }[];
    source: string;
    answerTitle: string;
    answer: string;
  };
  outcomesTitle: string;
  outcomesSubtitle: string;
  resultLabel: string;
  outcomes: Outcome[];
  roi: {
    title: string;
    subtitle: string;
    people: string;
    hoursPerDay: string;
    hourlyCost: string;
    automation: string;
    budget: string;
    monthlyHours: string;
    monthlySaving: string;
    yearlySaving: string;
    payback: string;
    months: string;
    hoursUnit: string;
    note: string;
  };
  sectorsTitle: string;
  sectorsSubtitle: string;
  sectors: Sector[];
  processTitle: string;
  process: { step: string; name: string; desc: string }[];
  modelsTitle: string;
  models: Model[];
  faqTitle: string;
  faq: Faq[];
  cta: {
    title: string;
    subtitle: string;
    whatsapp: string;
    whatsappMessage: string;
    packages: string;
  };
};

const tr: DonusumContent = {
  meta: {
    title: "Dijital Dönüşüm Çözümleri: Otomasyon, Ölçüm ve Veri Altyapısı | Şükrü Gençoğlu",
    description:
      "Maliyet düşüren, verimlilik artıran ve müşteri getiren yazılım altyapıları. Otomasyon, ölçüm ve veri sistemlerini sizin yerinize kuruyoruz; ekibiniz sadece kullanıyor.",
  },
  breadcrumbHome: "Ana Sayfa",
  breadcrumbSelf: "Dijital Dönüşüm",
  hero: {
    badge: "Dijital Dönüşüm",
    title: "Maliyet düşüren, verimlilik artıran,",
    highlight: "müşteri getiren yazılım altyapıları",
    subtitle:
      "Otomasyon, ölçüm ve veri sistemlerini sizin yerinize kuruyoruz. Ekibinize yeni bir beceri yükü bindirmeden, sonucu ölçülebilir ve kendini amorti eden projeler.",
    primaryCta: "Ücretsiz mini analiz isteyin",
    secondaryCta: "Kazancınızı hesaplayın",
  },
  gap: {
    title: "Dönüşüm neden takılıyor?",
    stats: [
      { value: "%63", label: "işveren, dönüşümün önündeki en büyük engelin beceri eksikliği olduğunu söylüyor" },
      { value: "%32", label: "işveren, yetersiz veri ve teknik altyapı nedeniyle zorlanıyor" },
    ],
    source: "Kaynak: Dünya Ekonomik Forumu, İşlerin Geleceği Raporu 2025",
    answerTitle: "Çözüm: hazır kurulan sistem",
    answer:
      "Ekibinizin yeni bir yazılım öğrenmesine ya da kadronuza yazılımcı eklemenize gerek yok. Sistemi biz kurar, entegre eder ve bakımını yaparız. Ekibiniz yalnızca sonucu kullanır: dolan raporlar, kendiliğinden giden e-postalar, kaçmayan müşteriler.",
  },
  outcomesTitle: "Her proje üç sonuçtan birine bağlanır",
  outcomesSubtitle:
    "Artan maliyetler ve dalgalı ekonomide doğru yatırım; ya maliyeti düşüren, ya verimliliği artıran ya da gelir getiren yatırımdır. Önerdiğimiz her işin karşılığını bu üç başlıktan birinde rakamla gösteriyoruz.",
  resultLabel: "Sonuç",
  outcomes: [
    {
      key: "cost",
      title: "Maliyeti düşür",
      tagline: "Elle yapılan, tekrar eden işleri sistemlere devredin.",
      items: [
        {
          name: "Teklif ve fatura otomasyonu",
          desc: "Formdan gelen talepten otomatik PDF teklif; onaylanınca muhasebe yazılımına (Paraşüt, Logo, Mikro) fatura taslağı.",
          result: "Teklif hazırlama süresi 1 günden dakikalara iner.",
        },
        {
          name: "Pazaryeri stok ve fiyat senkronu",
          desc: "Trendyol, Hepsiburada ve kendi siteniz arasında stok ile fiyatların otomatik eşitlenmesi.",
          result: "Elle güncelleme ve stok kaynaklı sipariş iptalleri ortadan kalkar.",
        },
        {
          name: "Belge okuma ve veri girişi",
          desc: "Fatura, irsaliye ve formların yapay zekâ ile okunup tabloya aktarılması. Son kontrol insanda kalır.",
          result: "Veri girişine giden personel saatleri belirgin şekilde azalır.",
        },
      ],
    },
    {
      key: "efficiency",
      title: "Verimliliği artır",
      tagline: "Dağınık veriyi tek yerde toplayın, kararları hızlandırın.",
      items: [
        {
          name: "Ölçüm altyapısı",
          desc: "GA4, Google Etiket Yöneticisi, Consent Mode v2, sunucu taraflı takip, Meta CAPI ve Google Ads gelişmiş dönüşümler.",
          result: "Reklam bütçesinin hangi kanaldan kaç müşteri getirdiğini görürsünüz.",
        },
        {
          name: "Yönetim paneli ve otomatik rapor",
          desc: "Excel, CRM, muhasebe ve reklam verilerinin tek veritabanında birleşip canlı panelde gösterilmesi.",
          result: "Haftalık rapor hazırlığı saatlerden sıfıra iner.",
        },
        {
          name: "Süreç ve iş akışı otomasyonu",
          desc: "Onay, bildirim, görev atama ve hatırlatmaların otomatik akışlarla yürütülmesi.",
          result: "Unutulan iş ve gecikmiş onay azalır, ekip asıl işine odaklanır.",
        },
      ],
    },
    {
      key: "revenue",
      title: "Gelir ve müşteri getir",
      tagline: "Aynı trafikten ve aynı bütçeden daha fazla müşteri çıkarın.",
      items: [
        {
          name: "Lead takip ve e-posta dizileri",
          desc: "Form doldurup dönüş yapmayan adaylara otomatik takip e-postaları ve satış ekibine anlık bildirim.",
          result: "Kaybolan potansiyel müşterilerin bir kısmı geri kazanılır.",
        },
        {
          name: "WhatsApp randevu ve sipariş akışı",
          desc: "WhatsApp Business API ile otomatik yanıt, randevu alma, hatırlatma ve sıcak talebin satışçıya iletilmesi.",
          result: "Kaçan mesaj ve gelmeyen randevu sayısı düşer.",
        },
        {
          name: "Dönüşüm odaklı web ve yerel SEO",
          desc: "Hızlı açılan, test edilen açılış sayfaları; Google Business, yapılandırılmış veri ve yapay zekâ aramalarında görünürlük.",
          result: "Aynı reklam bütçesiyle daha fazla form ve arama alırsınız.",
        },
      ],
    },
  ],
  roi: {
    title: "Otomasyon size ne kazandırır?",
    subtitle:
      "Ekibinizin elle yaptığı tekrar eden işleri düşünün: veri girişi, rapor hazırlama, teklif yazma, stok güncelleme. Rakamları kendi durumunuza göre değiştirin.",
    people: "Bu işi yapan kişi sayısı",
    hoursPerDay: "Kişi başı günlük elle iş (saat)",
    hourlyCost: "Saatlik personel maliyeti (₺)",
    automation: "Otomasyonla azalacak oran (%)",
    budget: "Tahmini proje bütçesi (₺)",
    monthlyHours: "Aylık kazanılan zaman",
    monthlySaving: "Aylık tasarruf",
    yearlySaving: "Yıllık tasarruf",
    payback: "Kendini amorti etme süresi",
    months: "ay",
    hoursUnit: "saat",
    note: "Ayda 22 iş günü varsayılmıştır. Sonuçlar tahminidir; ücretsiz mini analizde kendi verinizle netleştiriyoruz.",
  },
  sectorsTitle: "Sektöre göre örnek çözümler",
  sectorsSubtitle: "Her sektörde aynı modüller, o sektörün iş akışına göre uyarlanır.",
  sectors: [
    {
      name: "İnşaat ve emlak",
      items: [
        "Proje ve daire bazında talep takibi, satış ekibine otomatik dağıtım",
        "Reklamdan gelen aramaların ve formların kanal bazında ölçümü",
        "Müşteriye otomatik broşür, fiyat listesi ve takip e-postaları",
      ],
    },
    {
      name: "Klinik ve sağlık",
      items: [
        "WhatsApp üzerinden randevu alma ve otomatik hatırlatma",
        "Tedavi sonrası takip ve yorum isteme akışı",
        "KVKK uyumlu form ve çerez yönetimi",
      ],
    },
    {
      name: "Üretim ve sanayi",
      items: [
        "Excel tablolarından stok ve üretim takip paneline geçiş",
        "İhracat talepleri için hızlı, çok dilli teklif sistemi",
        "Sipariş, sevkiyat ve tahsilat durumunu tek ekranda izleme",
      ],
    },
    {
      name: "E-ticaret",
      items: [
        "Pazaryeri ile site arasında stok ve fiyat senkronu",
        "Sepeti terk eden ve tekrar alım yapabilecek müşteriye otomatik iletişim",
        "Sunucu taraflı takip ile doğru reklam optimizasyonu",
      ],
    },
  ],
  processTitle: "Küçük başla, sonucu gör, büyüt",
  process: [
    {
      step: "01",
      name: "Ücretsiz mini analiz",
      desc: "Mevcut sitenizi, ölçüm durumunuzu ve elle yürüyen süreçlerinizi 15–30 dakikada inceliyoruz.",
    },
    {
      step: "02",
      name: "2–4 haftalık pilot",
      desc: "En hızlı geri dönüşü verecek tek bir işe odaklanıyoruz. Sabit kapsam, sabit fiyat.",
    },
    {
      step: "03",
      name: "Ölçüm ve rapor",
      desc: "Kazanılan saati, tasarrufu ve gelen müşteriyi rakamla raporluyoruz.",
    },
    {
      step: "04",
      name: "Büyütme",
      desc: "Pilot kendini kanıtladıktan sonra sıradaki süreci aynı yaklaşımla ekliyoruz.",
    },
  ],
  modelsTitle: "Çalışma modelleri",
  models: [
    {
      name: "Kurulum ve eğitim",
      desc: "Sistemi kurar, ekibinize kısa bir eğitim verir ve kayıtlı kullanım videoları bırakırız. Sonrası sizde.",
    },
    {
      name: "Kurulum ve aylık yönetim",
      desc: "Kurulumun ardından bakım, raporlama ve sürekli iyileştirme bizde kalır. Ekibinizin teknik yük taşımasına gerek kalmaz.",
      tag: "En çok tercih edilen",
    },
    {
      name: "Sonuca bağlı model",
      desc: "Uygun projelerde ücretin bir kısmı sabit, bir kısmı ölçülen sonuca (ör. gelen müşteri) bağlı olarak belirlenir.",
    },
  ],
  faqTitle: "Sık sorulan sorular",
  faq: [
    {
      question: "Ekibimizde teknik bilgi yok, bu sistemleri kullanabilir miyiz?",
      answer:
        "Evet. Sistemler ekibinizin zaten kullandığı araçların (e-posta, WhatsApp, Excel, muhasebe yazılımı) üzerine kurulur. Kısa bir eğitim ve kayıtlı videolar veriyoruz; aylık yönetim modelinde teknik işlerin tamamı bizde kalır.",
    },
    {
      question: "Ne kadar sürede sonuç görürüz?",
      answer:
        "Pilot projeler 2–4 hafta içinde canlıya alınır. Ölçüm altyapısında veriler ilk günden akmaya başlar; otomasyonlarda kazanılan zaman ilk ayın sonunda raporlanabilir.",
    },
    {
      question: "Mevcut yazılımlarımızı değiştirmemiz gerekir mi?",
      answer:
        "Genellikle hayır. Muhasebe, CRM, pazaryeri ve reklam hesaplarınızı entegrasyonlarla birbirine bağlıyoruz. Sıfırdan yeni bir sisteme geçmeniz gerekmez.",
    },
    {
      question: "Fiyatlandırma nasıl belirleniyor?",
      answer:
        "Pilot projeler sabit kapsam ve sabit fiyatla yürür. Fiyatı harcanacak saate göre değil, projenin size sağlayacağı tasarruf ve gelire göre birlikte değerlendiriyoruz. Uzun süreli işlerde aylık yönetim modeli sunuyoruz.",
    },
    {
      question: "Verilerimiz ve KVKK uyumu ne olacak?",
      answer:
        "Kurulan sistemlerde çerez onayı (Consent Mode v2), aydınlatma metni akışı ve erişim yetkilendirmesi standart olarak yer alır. Verileriniz sizin hesaplarınızda kalır.",
    },
  ],
  cta: {
    title: "İlk adım: ücretsiz mini analiz",
    subtitle:
      "Sitenizin ölçüm durumunu ve en çok zaman kaybettiren süreçlerinizi inceleyelim; size en hızlı geri dönecek ilk projeyi birlikte belirleyelim.",
    whatsapp: "WhatsApp'tan yazın",
    whatsappMessage:
      "Merhaba, dijital dönüşüm sayfanızı inceledim. Ücretsiz mini analiz hakkında bilgi almak istiyorum.",
    packages: "Hazır paketleri inceleyin",
  },
};

const en: DonusumContent = {
  meta: {
    title: "Digital Transformation: Automation, Tracking and Data Infrastructure | Şükrü Gençoğlu",
    description:
      "Software infrastructure that cuts costs, boosts efficiency and brings in customers. We build automation, tracking and data systems for you; your team just uses them.",
  },
  breadcrumbHome: "Home",
  breadcrumbSelf: "Digital Transformation",
  hero: {
    badge: "Digital Transformation",
    title: "Software infrastructure that cuts costs, boosts efficiency",
    highlight: "and brings in customers",
    subtitle:
      "We build your automation, tracking and data systems for you. No new skills for your team to learn: measurable projects that pay for themselves.",
    primaryCta: "Request a free mini audit",
    secondaryCta: "Calculate your savings",
  },
  gap: {
    title: "Why does transformation stall?",
    stats: [
      { value: "63%", label: "of employers name skills gaps as the biggest barrier to transformation" },
      { value: "32%", label: "of employers struggle with insufficient data and technical infrastructure" },
    ],
    source: "Source: World Economic Forum, Future of Jobs Report 2025",
    answerTitle: "The fix: systems built for you",
    answer:
      "Your team doesn't need to learn new software, and you don't need to hire developers. We build, integrate and maintain the system. Your team just uses the result: reports that fill themselves, emails that go out on time, leads that don't slip away.",
  },
  outcomesTitle: "Every project ties to one of three outcomes",
  outcomesSubtitle:
    "With rising costs and an uncertain economy, the right investment either lowers costs, raises efficiency or brings in revenue. For every piece of work we propose, we show the return in one of these three, in numbers.",
  resultLabel: "Result",
  outcomes: [
    {
      key: "cost",
      title: "Cut costs",
      tagline: "Hand repetitive manual work over to systems.",
      items: [
        {
          name: "Quote and invoice automation",
          desc: "Automatic PDF quotes from incoming requests; once approved, a draft invoice in your accounting software.",
          result: "Quote preparation drops from a day to minutes.",
        },
        {
          name: "Marketplace stock and price sync",
          desc: "Stock and prices kept in sync automatically between marketplaces and your own store.",
          result: "No more manual updates or out-of-stock cancellations.",
        },
        {
          name: "Document reading and data entry",
          desc: "Invoices, delivery notes and forms read by AI and moved into your tables, with a human doing the final check.",
          result: "Staff hours spent on data entry drop sharply.",
        },
      ],
    },
    {
      key: "efficiency",
      title: "Boost efficiency",
      tagline: "Bring scattered data into one place and decide faster.",
      items: [
        {
          name: "Tracking infrastructure",
          desc: "GA4, Google Tag Manager, Consent Mode v2, server-side tracking, Meta CAPI and Google Ads enhanced conversions.",
          result: "See exactly how many customers each channel brings for your ad spend.",
        },
        {
          name: "Dashboards and automatic reports",
          desc: "Spreadsheet, CRM, accounting and ad data merged into one database and shown on a live dashboard.",
          result: "Weekly reporting goes from hours to zero.",
        },
        {
          name: "Workflow automation",
          desc: "Approvals, notifications, task assignment and reminders run by automated flows.",
          result: "Fewer forgotten tasks and delayed approvals; your team focuses on real work.",
        },
      ],
    },
    {
      key: "revenue",
      title: "Win revenue and customers",
      tagline: "Get more customers from the same traffic and budget.",
      items: [
        {
          name: "Lead follow-up and email sequences",
          desc: "Automatic follow-up emails for leads who didn't respond, plus instant alerts for your sales team.",
          result: "Recover part of the leads that would otherwise be lost.",
        },
        {
          name: "WhatsApp booking and order flow",
          desc: "Automatic replies, bookings, reminders and hot-lead handoff via the WhatsApp Business API.",
          result: "Fewer missed messages and no-show appointments.",
        },
        {
          name: "Conversion-focused web and local SEO",
          desc: "Fast, tested landing pages; visibility on Google Business, structured data and AI search.",
          result: "More forms and calls from the same ad budget.",
        },
      ],
    },
  ],
  roi: {
    title: "What would automation save you?",
    subtitle:
      "Think of the repetitive manual work your team does: data entry, reporting, writing quotes, updating stock. Adjust the numbers to your situation.",
    people: "People doing this work",
    hoursPerDay: "Manual hours per person per day",
    hourlyCost: "Hourly staff cost (₺)",
    automation: "Share removed by automation (%)",
    budget: "Estimated project budget (₺)",
    monthlyHours: "Time saved per month",
    monthlySaving: "Monthly saving",
    yearlySaving: "Yearly saving",
    payback: "Payback period",
    months: "months",
    hoursUnit: "hours",
    note: "Assumes 22 working days a month. Results are estimates; we refine them with your own data in the free mini audit.",
  },
  sectorsTitle: "Example solutions by sector",
  sectorsSubtitle: "The same modules in every sector, adapted to how that sector works.",
  sectors: [
    {
      name: "Construction and real estate",
      items: [
        "Lead tracking per project and unit, auto-assigned to sales",
        "Calls and forms from ads measured by channel",
        "Automatic brochures, price lists and follow-up emails",
      ],
    },
    {
      name: "Clinics and healthcare",
      items: [
        "Booking and automatic reminders over WhatsApp",
        "Post-treatment follow-up and review requests",
        "Privacy-compliant forms and cookie consent",
      ],
    },
    {
      name: "Manufacturing",
      items: [
        "From spreadsheets to a stock and production dashboard",
        "Fast, multilingual quoting for export requests",
        "Orders, shipments and collections on one screen",
      ],
    },
    {
      name: "E-commerce",
      items: [
        "Stock and price sync between marketplaces and your store",
        "Automatic outreach to cart abandoners and repeat buyers",
        "Accurate ad optimisation with server-side tracking",
      ],
    },
  ],
  processTitle: "Start small, see results, scale",
  process: [
    {
      step: "01",
      name: "Free mini audit",
      desc: "We review your site, tracking setup and manual processes in 15–30 minutes.",
    },
    {
      step: "02",
      name: "2–4 week pilot",
      desc: "We focus on the one job with the fastest return. Fixed scope, fixed price.",
    },
    {
      step: "03",
      name: "Measure and report",
      desc: "We report hours saved, money saved and customers won, in numbers.",
    },
    {
      step: "04",
      name: "Scale",
      desc: "Once the pilot proves itself, we add the next process the same way.",
    },
  ],
  modelsTitle: "Ways to work together",
  models: [
    {
      name: "Setup and training",
      desc: "We build the system, train your team and leave recorded how-to videos. You run it from there.",
    },
    {
      name: "Setup and monthly management",
      desc: "After setup we keep maintenance, reporting and ongoing improvements. Your team carries no technical load.",
      tag: "Most popular",
    },
    {
      name: "Outcome-based",
      desc: "On suitable projects, part of the fee is fixed and part is tied to a measured result, such as leads won.",
    },
  ],
  faqTitle: "Frequently asked questions",
  faq: [
    {
      question: "Our team isn't technical. Can we use these systems?",
      answer:
        "Yes. The systems are built on top of tools your team already uses (email, WhatsApp, spreadsheets, accounting software). We provide short training and recorded videos; with monthly management, all technical work stays with us.",
    },
    {
      question: "How soon will we see results?",
      answer:
        "Pilots go live within 2–4 weeks. Tracking data starts flowing on day one; time saved by automation can be reported at the end of the first month.",
    },
    {
      question: "Do we have to replace our current software?",
      answer:
        "Usually not. We connect your accounting, CRM, marketplace and ad accounts through integrations, so there's no need to migrate to a new system.",
    },
    {
      question: "How is pricing set?",
      answer:
        "Pilots run at a fixed scope and fixed price. We price by the savings and revenue a project brings you, not by hours spent. For long-term work we offer monthly management.",
    },
    {
      question: "What about our data and privacy compliance?",
      answer:
        "Cookie consent (Consent Mode v2), privacy notices and access controls are standard in every system we build. Your data stays in your own accounts.",
    },
  ],
  cta: {
    title: "First step: a free mini audit",
    subtitle:
      "Let's review your tracking and the processes that cost you the most time, then pick the first project with the fastest return.",
    whatsapp: "Message on WhatsApp",
    whatsappMessage:
      "Hi, I saw your digital transformation page. I'd like to learn more about the free mini audit.",
    packages: "Browse packages",
  },
};

export const donusumContent: Record<"tr" | "en", DonusumContent> = { tr, en };

export const DONUSUM_PATHS = {
  tr: "/tr/dijital-donusum",
  en: "/en/digital-transformation",
} as const;
