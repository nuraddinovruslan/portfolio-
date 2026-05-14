"use client";
import {
  useState,
  useEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
  type MouseEvent as ReactMouseEvent,
  type Dispatch,
  type SetStateAction,
} from "react";

function useInView<T extends HTMLElement = HTMLDivElement>(threshold = 0.1) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setInView(true); }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, inView] as const;
}

function AnimCounter({ to, duration = 1400, suffix = "" }: { to: number; duration?: number; suffix?: string }) {
  const [val, setVal] = useState(0);
  const [ref, inView] = useInView<HTMLSpanElement>(0.4);
  useEffect(() => {
    if (!inView) return;
    const start = Date.now();
    const tick = () => {
      const p = Math.min((Date.now() - start) / duration, 1);
      setVal(Math.round(to * (p < 1 ? p * p * (3 - 2 * p) : 1)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [inView, to, duration]);
  return <span ref={ref}>{val}{suffix}</span>;
}

const REVEAL_FROM = {
  bottom: "translateY(52px)",
  left: "translateX(-52px)",
  right: "translateX(52px)",
  scale: "scale(0.85)",
} as const;
type RevealFrom = keyof typeof REVEAL_FROM;

function Reveal({ children, delay = 0, from = "bottom", style = {} }: {
  children: ReactNode;
  delay?: number;
  from?: RevealFrom;
  style?: CSSProperties;
}) {
  const [ref, inView] = useInView(0.07);
  return (
    <div ref={ref} style={{
      opacity: inView ? 1 : 0,
      transform: inView ? "none" : REVEAL_FROM[from],
      transition: `opacity 0.85s cubic-bezier(.22,1,.36,1) ${delay}s, transform 0.85s cubic-bezier(.22,1,.36,1) ${delay}s`,
      ...style
    }}>{children}</div>
  );
}

function TiltCard({ children, style = {}, glow = "#3b82f6" }: {
  children: ReactNode;
  style?: CSSProperties;
  glow?: string;
}) {
  const el = useRef<HTMLDivElement | null>(null);
  const onMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const node = el.current;
    if (!node) return;
    const r = node.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width - 0.5) * 18;
    const y = ((e.clientY - r.top) / r.height - 0.5) * -18;
    node.style.transform = `perspective(700px) rotateX(${y}deg) rotateY(${x}deg) scale(1.04)`;
    node.style.boxShadow = `0 24px 60px ${glow}28, 0 0 0 0.5px ${glow}33`;
  };
  const onLeave = () => {
    const node = el.current;
    if (!node) return;
    node.style.transform = "perspective(700px) rotateX(0) rotateY(0) scale(1)";
    node.style.boxShadow = "";
  };
  return <div ref={el} onMouseMove={onMove} onMouseLeave={onLeave} style={{ transition: "transform 0.4s cubic-bezier(.22,1,.36,1), box-shadow 0.4s ease", ...style }}>{children}</div>;
}

function Stars({ value, onChange, size = 28 }: { value: number; onChange?: (i: number) => void; size?: number }) {
  const [hover, setHover] = useState(0);
  return (
    <div style={{ display: "flex", gap: 5 }}>
      {[1, 2, 3, 4, 5].map(i => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24"
          style={{ cursor: onChange ? "pointer" : "default", transition: "transform 0.2s, filter 0.2s", transform: (hover || value) >= i ? "scale(1.25)" : "scale(1)", filter: (hover || value) >= i ? "drop-shadow(0 0 6px #f59e0b)" : "none" }}
          onMouseEnter={() => onChange && setHover(i)} onMouseLeave={() => onChange && setHover(0)} onClick={() => onChange && onChange(i)}>
          <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"
            fill={(hover || value) >= i ? "#f59e0b" : "transparent"} stroke={(hover || value) >= i ? "#f59e0b" : "rgba(148,163,184,0.3)"} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      ))}
    </div>
  );
}

function SkillBar({ name, pct, color, dark }: { name: string; pct: number; color: string; dark: boolean }) {
  const [ref, inView] = useInView(0.2);
  const textClr = dark ? "#f1f5f9" : "#1e293b";
  const mutedClr = dark ? "rgba(148,163,184,0.55)" : "rgba(71,85,105,0.7)";
  return (
    <div ref={ref} style={{ marginBottom: 22 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 13, fontWeight: 600 }}>
        <span style={{ color: textClr }}>{name}</span>
        <span style={{ color: mutedClr }}>{pct}%</span>
      </div>
      <div style={{ height: 7, borderRadius: 99, background: dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)", overflow: "hidden", position: "relative" }}>
        <div style={{ height: "100%", borderRadius: 99, background: color, width: inView ? `${pct}%` : "0%", transition: "width 1.5s cubic-bezier(.22,1,.36,1) 0.1s", boxShadow: inView ? `0 0 14px ${color.includes("#") ? color : "#3b82f6"}88` : "none" }} />
      </div>
    </div>
  );
}

function ParticleBG({ dark }: { dark: boolean }) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    let W = c.width = window.innerWidth, H = c.height = window.innerHeight;
    const pts = Array.from({ length: 90 }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      r: Math.random() * 2.5 + 0.4,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      hue: Math.random() > 0.5 ? 218 : 265,
      a: Math.random() * 0.7 + 0.2
    }));
    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      pts.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = dark ? `hsla(${p.hue},70%,60%,${p.a * 0.25})` : `hsla(${p.hue},80%,65%,${p.a * 0.7})`;
        ctx.fill();
      });
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y, d = Math.hypot(dx, dy);
        if (d < 130) {
          ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[j].x, pts[j].y);
          ctx.strokeStyle = dark ? `rgba(100,130,255,${0.07 * (1 - d / 130)})` : `rgba(80,100,220,${0.18 * (1 - d / 130)})`;
          ctx.lineWidth = 0.8; ctx.stroke();
        }
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    const resize = () => { W = c.width = window.innerWidth; H = c.height = window.innerHeight; };
    window.addEventListener("resize", resize);
    return () => { if (raf) cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [dark]);
  return <canvas ref={canvas} style={{ position: "fixed", top: 0, left: 0, pointerEvents: "none", zIndex: 0, opacity: 0.8 }} />;
}

function CursorGlow() {
  const dot = useRef<HTMLDivElement | null>(null);
  const pos = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const move = (e: globalThis.MouseEvent) => { pos.current = { x: e.clientX, y: e.clientY }; };
    window.addEventListener("mousemove", move);
    let raf = 0;
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    let cx = 0, cy = 0;
    const animate = () => {
      cx = lerp(cx, pos.current.x, 0.08);
      cy = lerp(cy, pos.current.y, 0.08);
      if (dot.current) { dot.current.style.left = cx + "px"; dot.current.style.top = cy + "px"; }
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    return () => { window.removeEventListener("mousemove", move); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return <div ref={dot} style={{ position: "fixed", pointerEvents: "none", zIndex: 9998, width: 480, height: 480, borderRadius: "50%", background: "radial-gradient(circle, rgba(59,130,246,0.07) 0%, transparent 70%)", transform: "translate(-50%,-50%)", willChange: "left, top" }} />;
}

function Loader({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0);
  const [fade, setFade] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setProgress(p => {
      if (p >= 100) { clearInterval(t); setTimeout(() => { setFade(true); setTimeout(onDone, 700); }, 400); return 100; }
      return Math.min(p + Math.random() * 3.5 + 0.5, 100);
    }), 28);
    return () => clearInterval(t);
  }, [onDone]);
  const p = Math.min(Math.round(progress), 100);
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "#030508", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: fade ? 0 : 1, transition: "opacity 0.7s ease" }}>
      <div style={{ position: "absolute", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 65%)", animation: "orbFloat 4s ease-in-out infinite" }} />
      <div style={{ position: "absolute", width: 300, height: 300, borderRadius: "50%", background: "radial-gradient(circle, rgba(139,92,246,0.1) 0%, transparent 65%)", right: "25%", bottom: "25%", animation: "orbFloat 3s ease-in-out infinite reverse" }} />
      <div style={{ position: "relative", zIndex: 1, textAlign: "center" }}>
        <div style={{ fontFamily: "'Playfair Display',serif", fontSize: 64, fontWeight: 900, color: "#f8fafc", letterSpacing: "-3px", lineHeight: 1, marginBottom: 6, animation: "textShimmer 2s ease-in-out infinite" }}>
          RN<span style={{ background: "linear-gradient(135deg,#3b82f6,#8b5cf6,#ec4899)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>.</span>
        </div>
        <div style={{ fontSize: 11, letterSpacing: "0.3em", color: "rgba(148,163,184,0.35)", marginBottom: 56, textTransform: "uppercase" }}>Portfolio</div>
        <div style={{ width: 260, height: 2, background: "rgba(255,255,255,0.04)", borderRadius: 99, overflow: "hidden", margin: "0 auto 14px" }}>
          <div style={{ height: "100%", width: `${p}%`, background: "linear-gradient(90deg,#3b82f6,#8b5cf6,#ec4899)", transition: "width 0.15s linear", borderRadius: 99, boxShadow: "0 0 16px rgba(59,130,246,0.9), 0 0 32px rgba(139,92,246,0.5)" }} />
        </div>
        <div style={{ fontSize: 11, color: "rgba(148,163,184,0.3)", letterSpacing: "0.1em" }}>{p}%</div>
      </div>
    </div>
  );
}

const T = {
  uz: {
    available: "Ish uchun ochiq", role: "Backend Dasturchi",
    desc: "NestJS, PostgreSQL va Docker yordamida kengaytiriladigan API'lar, mustahkam mikroservislar va ishlab chiqarishga tayyor backend yarataman.",
    downloadCV: "CV Yuklab olish", contactMe: "Bog'lanish", scroll: "Pastga",
    about: "Men haqimda", aboutTitle: "Kengaytiriladigan tizimlar haqida ishtiyoqli",
    p1: "Men O'zbekistondan backend dasturchiman. NestJS, TypeScript va PostgreSQL'ga ixtisoslashganman. Toza arxitektura va mustahkam muhandislik tamoyillari mening asosiy yo'nalishim.",
    p2: "Najot Ta'lim Backend Development dasturidan bitirganman. Elektron tijorat platformalari va mikroservis arxitekturalarida real tajribam bor.",
    projects2: "Loyihalar", technologies: "Texnologiyalar", commits: "Commitlar", coffee: "Qahva",
    exp: "Tajriba", expTitle: "Karyera Chizig'i", edu: "Ta'lim",
    skills: "Ko'nikmalar", skillsTitle: "Texnik Arsenal",
    proj: "Loyihalar", projTitle: "Tanlangan Ishlar",
    github: "Ochiq Manba", reviews: "Sharhlar", reviewsTitle: "Odamlar Nima Deydi",
    leaveReview: "Sharh Qoldiring", yourRating: "Bahoyingiz",
    yourName: "Ismingiz (ixtiyoriy)", yourThoughts: "Fikringizni baham ko'ring...",
    submit: "Sharh Yuborish", thankYou: "✓ Fikringiz uchun rahmat!",
    contact: "Aloqa", contactTitle: "Muloqot Qiling",
    contactDesc: "Yangi backend imkoniyatlariga ochiqman. Loyiha g'oyasi, ish taklifi yoki shunchaki gaplashish — murojaat qiling!",
    nameF: "Ismingiz", emailF: "Emailingiz", subject: "Mavzu", message: "Xabaringiz...",
    send: "Xabar Yuborish", sending: "Yuborilmoqda...",
    sent: "✓ Xabar yuborildi! Tez orada javob beraman.",
    location: "Joylashuv", phone: "Telefon",
    reviewCount: "sharh", viaMsg: "Xabar Telegram va Email orqali yuboriladi",
    light: "Yorug' rejim", dark: "Qorong'u rejim",
    nav: ["Haqimda", "Tajriba", "Ko'nikmalar", "Loyihalar", "GitHub", "Sharhlar", "Aloqa"],
  },
  ru: {
    available: "Открыт к работе", role: "Backend разработчик",
    desc: "Создаю масштабируемые API, надёжные микросервисы и production-ready бэкенды на NestJS, PostgreSQL и Docker.",
    downloadCV: "Скачать CV", contactMe: "Связаться", scroll: "Вниз",
    about: "Обо мне", aboutTitle: "Увлечён масштабируемыми системами",
    p1: "Я backend разработчик из Узбекистана, специализирующийся на NestJS, TypeScript и PostgreSQL. Чистая архитектура и надёжная инженерия — мои главные принципы.",
    p2: "Окончил программу Backend Development в Najot Ta'lim. Имею реальный опыт в e-commerce платформах и микросервисных архитектурах.",
    projects2: "Проекты", technologies: "Технологии", commits: "Коммиты", coffee: "Кофе",
    exp: "Опыт", expTitle: "Карьерная хронология", edu: "Образование",
    skills: "Навыки", skillsTitle: "Технический арсенал",
    proj: "Проекты", projTitle: "Избранные работы",
    github: "Открытый код", reviews: "Отзывы", reviewsTitle: "Что говорят люди",
    leaveReview: "Оставить отзыв", yourRating: "Ваша оценка",
    yourName: "Ваше имя (необязательно)", yourThoughts: "Поделитесь мнением...",
    submit: "Отправить отзыв", thankYou: "✓ Спасибо за отзыв!",
    contact: "Контакт", contactTitle: "Свяжитесь со мной",
    contactDesc: "Открыт к новым backend возможностям. Есть идея, предложение о работе или хотите пообщаться — пишите!",
    nameF: "Ваше имя", emailF: "Ваш email", subject: "Тема", message: "Ваше сообщение...",
    send: "Отправить", sending: "Отправка...",
    sent: "✓ Сообщение отправлено! Скоро отвечу.",
    location: "Местоположение", phone: "Телефон",
    reviewCount: "отзывов", viaMsg: "Сообщение отправляется через Telegram и Email",
    light: "Светлый режим", dark: "Тёмный режим",
    nav: ["Обо мне", "Опыт", "Навыки", "Проекты", "GitHub", "Отзывы", "Контакт"],
  },
  en: {
    available: "Available for work", role: "Backend Developer",
    desc: "Building scalable APIs, robust microservices, and production-ready backends with NestJS, PostgreSQL, and Docker.",
    downloadCV: "Download CV", contactMe: "Contact Me", scroll: "Scroll",
    about: "About", aboutTitle: "Passionate about scalable systems",
    p1: "I'm a backend developer from Uzbekistan specializing in NestJS, TypeScript, and PostgreSQL. Clean architecture and solid engineering principles are my core focus.",
    p2: "Graduated from Najot Ta'lim's Backend Development program. I have real-world experience in e-commerce platforms and microservice architectures.",
    projects2: "Projects", technologies: "Technologies", commits: "Commits", coffee: "Coffee",
    exp: "Experience", expTitle: "Career Timeline", edu: "Education",
    skills: "Skills", skillsTitle: "Technical Arsenal",
    proj: "Projects", projTitle: "Featured Work",
    github: "Open Source", reviews: "Reviews", reviewsTitle: "What People Say",
    leaveReview: "Leave a Review", yourRating: "Your rating",
    yourName: "Your name (optional)", yourThoughts: "Share your thoughts...",
    submit: "Submit Review", thankYou: "✓ Thank you for your feedback!",
    contact: "Contact", contactTitle: "Get In Touch",
    contactDesc: "Open to new backend opportunities. Have a project idea, job offer, or just want to connect — feel free to reach out!",
    nameF: "Your name", emailF: "Your email", subject: "Subject", message: "Your message...",
    send: "Send Message", sending: "Sending...",
    sent: "✓ Message sent! I'll reply soon.",
    location: "Location", phone: "Phone",
    reviewCount: "reviews", viaMsg: "Message sent via Telegram & Email",
    light: "Light mode", dark: "Dark mode",
    nav: ["About", "Experience", "Skills", "Projects", "GitHub", "Reviews", "Contact"],
  }
};

type Lang = keyof typeof T;
type Translations = (typeof T)[Lang];

const NAV_IDS = ["about", "experience", "skills", "projects", "github", "reviews", "contact"];

export default function Portfolio() {
  const [loaded, setLoaded] = useState(false);
  const [dark, setDark] = useState(true);
  const [lang, setLang] = useState<Lang>("uz");
  const t: Translations = T[lang];

  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const [reviews, setReviews] = useState([
    { name: "Jasur Toshmatov", stars: 5, text: "Ruslanbekning NestJS ishlari juda toza va professional darajada. Backend arxitekturasi a'lo!", time: "2 kun oldin" },
    { name: "Dilnoza Yusupova", stars: 5, text: "Juda kuchli portfolio! Docker sozlamalari va API dizaynlari ishlab chiqarishga to'liq tayyor.", time: "1 hafta oldin" },
    { name: "Bobur Xasanov", stars: 5, text: "TypeScript patternslar butun loyihada zo'r. PostgreSQL optimizatsiyalari ham juda yaxshi!", time: "2 hafta oldin" },
    { name: "Sarvinoz Mirzayeva", stars: 4, text: "JWT implementatsiyasi va Swagger hujjatlari juda aniq yozilgan. Davom eting!", time: "3 hafta oldin" },
    { name: "Otabek Normatov", stars: 5, text: "Backend dasturchi sifatida Ruslanbekning ishlari boshqa darajada. Haqiqiy professional!", time: "1 oy oldin" },
    { name: "Malika Abdullayeva", stars: 5, text: "Mikroservislar va Docker Compose konfiguratsiyalari production-ready. Tavsiya qilaman!", time: "1 oy oldin" },
  ]);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const avg = (reviews.reduce((s, r) => s + r.stars, 0) / reviews.length).toFixed(1);

  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  const sendMsg = () => {
    if (!form.name || !form.message) return;
    setSending(true);
    const body = `Ism: ${form.name}\nEmail: ${form.email}\nMavzu: ${form.subject}\n\n${form.message}`;
    const mailto = `mailto:nuraddinovruslan76@gmail.com?subject=${encodeURIComponent(form.subject || "Portfolio xabari")}&body=${encodeURIComponent(body)}`;
    window.open(mailto);
    setTimeout(() => { setSending(false); setSent(true); setForm({ name: "", email: "", subject: "", message: "" }); }, 900);
  };

  const submitReview = () => {
    if (!rating || !comment.trim()) return;
    setReviews(r => [{ name: reviewerName || "Mehmon", stars: rating, text: comment, time: "Hozir" }, ...r]);
    setSubmitted(true); setRating(0); setComment(""); setReviewerName("");
  };

  // Theme
  const bg = dark ? "#030508" : "#f1f5f9";
  const bg2 = dark ? "rgba(255,255,255,0.035)" : "rgba(255,255,255,0.75)";
  const border = dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.1)";
  const textC = dark ? "#f1f5f9" : "#0f172a";
  const muted = dark ? "rgba(148,163,184,0.7)" : "rgba(51,65,85,0.75)";
  const subtle = dark ? "rgba(148,163,184,0.38)" : "rgba(100,116,139,0.55)";

  const card = { background: bg2, border: `0.5px solid ${border}`, borderRadius: 20, padding: "30px 34px", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)" };
  const tag = { display: "inline-block", padding: "4px 12px", borderRadius: 99, fontSize: 11, fontWeight: 700, background: dark ? "rgba(59,130,246,0.13)" : "rgba(59,130,246,0.09)", color: "#3b82f6", border: "0.5px solid rgba(59,130,246,0.28)", marginRight: 6, marginBottom: 6, letterSpacing: "0.04em" };
  const btn = { padding: "12px 28px", borderRadius: 99, fontSize: 13, fontWeight: 600, cursor: "pointer", border: `0.5px solid ${border}`, background: bg2, color: textC, transition: "all 0.25s", letterSpacing: "0.02em", backdropFilter: "blur(8px)", fontFamily: "inherit" };
  const btnP = { padding: "13px 32px", borderRadius: 99, fontSize: 13, fontWeight: 700, cursor: "pointer", border: "none", background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", color: "#fff", transition: "all 0.25s", letterSpacing: "0.03em", fontFamily: "inherit" };
  const input: CSSProperties = { width: "100%", background: dark ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.8)", border: `0.5px solid ${border}`, borderRadius: 13, padding: "13px 17px", color: textC, fontSize: 14, outline: "none", boxSizing: "border-box", fontFamily: "inherit", transition: "border-color 0.2s, box-shadow 0.2s" };
  const secS: CSSProperties = { padding: "112px 2rem", maxWidth: 1100, margin: "0 auto", position: "relative", zIndex: 1 };
  const secSub = { fontSize: 11, color: "#3b82f6", marginBottom: 12, letterSpacing: "0.18em", textTransform: "uppercase", fontWeight: 800 };
  const secTitle = { fontSize: "clamp(32px,4vw,50px)", fontWeight: 900, fontFamily: "'Playfair Display',Georgia,serif", marginBottom: 16, color: textC, lineHeight: 1.1, letterSpacing: "-0.5px" };

  const SKILLS = [
    { name: "NestJS", pct: 90, color: "#e0234e" },
    { name: "Node.js", pct: 88, color: "#68a063" },
    { name: "TypeScript", pct: 85, color: "#3178c6" },
    { name: "PostgreSQL", pct: 82, color: "#336791" },
    { name: "MongoDB", pct: 75, color: "#47a248" },
    { name: "Docker", pct: 78, color: "#0db7ed" },
    { name: "REST API", pct: 92, color: "#f59e0b" },
    { name: "Git", pct: 88, color: "#f34f29" },
  ];

  const EXPERIENCE = [
    { year: "2024", title: "Backend Developer", company: "Safia Market", tags: ["NestJS", "PostgreSQL", "Docker"],
      desc: lang === "uz" ? "E-tijorat platformasi uchun to'liq backend yaratdim. REST API'lar, JWT autentifikatsiya, TypeORM bilan PostgreSQL, Docker konteynerizatsiya." : lang === "ru" ? "Создал полный backend для e-commerce платформы. REST API, JWT аутентификация, PostgreSQL с TypeORM, Docker." : "Built the complete backend for an e-commerce platform. REST APIs, JWT auth, PostgreSQL with TypeORM, Docker." },
    { year: "2023", title: "NestJS Developer", company: "Freelance", tags: ["NestJS", "TypeScript", "REST API"],
      desc: lang === "uz" ? "Mijoz loyihalari uchun kengaytiriladigan REST API'lar. JWT, ma'lumot tekshiruvi, Swagger hujjatlari va logging middleware." : lang === "ru" ? "Масштабируемые REST API для клиентских проектов. JWT, валидация данных, Swagger документация." : "Scalable REST APIs for client projects. JWT, data validation, Swagger docs, and logging middleware." },
    { year: "2022", title: "Node.js Developer", company: "Junior Projects", tags: ["Node.js", "MongoDB", "Express"],
      desc: lang === "uz" ? "Node.js va Express bilan backend sayohatim boshlandi. MongoDB'ni o'rgandim, CRUD API'lar yaratdim, Docker asoslarini o'zlashtirdim." : lang === "ru" ? "Начал backend путь с Node.js и Express. Освоил MongoDB, создал CRUD API, изучил Docker." : "Started with Node.js and Express. Learned MongoDB, built CRUD APIs, explored Docker basics." },
  ];

  const PROJECTS = [
    { title: "Safia Market", emoji: "🛒", color: "#3b82f6",
      desc: lang === "uz" ? "NestJS backend, JWT auth, savat, buyurtmalar va PostgreSQL bilan elektron tijorat platformasi." : lang === "ru" ? "E-commerce платформа с NestJS, JWT, корзиной и PostgreSQL." : "E-commerce platform with NestJS backend, JWT auth, cart, orders, and PostgreSQL.",
      tags: ["NestJS", "PostgreSQL", "Docker", "TypeScript"] },
    { title: "Auth Microservice", emoji: "🔐", color: "#8b5cf6",
      desc: lang === "uz" ? "Refresh token rotatsiyasi, rol asosidagi himoya va Swagger hujjatlari bilan mustaqil autentifikatsiya servisi." : lang === "ru" ? "Микросервис аутентификации с ротацией refresh токенов и Swagger." : "Auth microservice with refresh token rotation, role-based guards, and Swagger docs.",
      tags: ["NestJS", "JWT", "TypeORM", "PostgreSQL"] },
    { title: "Dockerized API Suite", emoji: "🐳", color: "#06b6d4",
      desc: lang === "uz" ? "Docker Compose, Nginx teskari proksi va PM2 bilan konteynerlashtirigan NestJS API'lari." : lang === "ru" ? "NestJS API, контейнеризированные с Docker Compose, Nginx и PM2." : "Production NestJS APIs containerized with Docker Compose, Nginx, and PM2.",
      tags: ["Docker", "Nginx", "PM2", "NestJS"] },
  ];

  const REPOS = [
    { name: "safia-market-backend", desc: "E-commerce REST API with NestJS, PostgreSQL, JWT auth", stars: 12, forks: 4, lang: "TypeScript" },
    { name: "nest-auth-service", desc: "Modular authentication microservice with refresh tokens", stars: 8, forks: 2, lang: "TypeScript" },
    { name: "docker-postgres-setup", desc: "Production Docker Compose for PostgreSQL with migrations", stars: 6, forks: 3, lang: "Dockerfile" },
    { name: "rest-api-boilerplate", desc: "NestJS boilerplate with TypeORM, Swagger, validation", stars: 19, forks: 7, lang: "TypeScript" },
    { name: "mongodb-aggregation", desc: "Advanced MongoDB aggregation pipelines for analytics", stars: 5, forks: 1, lang: "JavaScript" },
    { name: "nginx-config-templates", desc: "Production Nginx configs for Node.js applications", stars: 9, forks: 5, lang: "Nginx" },
  ];
  const LC: Record<string, string> = { TypeScript: "#3178c6", JavaScript: "#f59e0b", Dockerfile: "#06b6d4", Nginx: "#4caf50" };

  if (!loaded) return (
    <div style={{ background: "#030508", minHeight: "100vh" }}>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800;900&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&display=swap" rel="stylesheet" />
      <Loader onDone={() => setLoaded(true)} />
    </div>
  );

  return (
    <div style={{ background: bg, color: textC, fontFamily: "'DM Sans',system-ui,sans-serif", overflowX: "hidden", transition: "background 0.45s ease, color 0.45s ease", minHeight: "100vh" }}>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800;900&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&display=swap" rel="stylesheet" />
      <ParticleBG dark={dark} />
      <CursorGlow />

      {/* ── NAV ─────────────────────────────────────────────────────────── */}
      <NavBar dark={dark} setDark={setDark} lang={lang} setLang={setLang} t={t} go={go} bg={bg} border={border} textC={textC} muted={muted} subtle={subtle} />

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "140px 2rem 100px", position: "relative", zIndex: 1 }}>
        <div style={{ position: "absolute", width: 700, height: 700, borderRadius: "50%", background: "radial-gradient(circle, rgba(59,130,246,0.09) 0%, transparent 70%)", top: "15%", left: "-5%", pointerEvents: "none", animation: "orbFloat 9s ease-in-out infinite" }} />
        <div style={{ position: "absolute", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, rgba(236,72,153,0.07) 0%, transparent 70%)", bottom: "10%", right: "0%", pointerEvents: "none", animation: "orbFloat 7s ease-in-out infinite reverse" }} />

        <div style={{ textAlign: "center", maxWidth: 860, position: "relative" }}>
          <Reveal from="scale">
            <div style={{ position: "relative", width: 130, height: 130, margin: "0 auto 40px" }}>
              <div style={{ width: "100%", height: "100%", borderRadius: "50%", background: "linear-gradient(135deg,#3b82f6,#8b5cf6,#ec4899)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 44, fontWeight: 900, fontFamily: "'Playfair Display',serif", color: "#fff", animation: "avatarGlow 3s ease-in-out infinite" }}>RN</div>
              <div style={{ position: "absolute", inset: -5, borderRadius: "50%", border: "1.5px solid rgba(59,130,246,0.4)", animation: "ring1 2.2s ease-in-out infinite" }} />
              <div style={{ position: "absolute", inset: -14, borderRadius: "50%", border: "0.5px solid rgba(139,92,246,0.2)", animation: "ring1 3s ease-in-out infinite 0.6s" }} />
              <div style={{ position: "absolute", inset: -26, borderRadius: "50%", border: "0.5px solid rgba(236,72,153,0.1)", animation: "ring1 3.8s ease-in-out infinite 1.2s" }} />
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "7px 18px", borderRadius: 99, background: "rgba(34,197,94,0.1)", border: "0.5px solid rgba(34,197,94,0.3)", marginBottom: 28 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e", animation: "blink 1.5s ease-in-out infinite", boxShadow: "0 0 8px #22c55e" }} />
              <span style={{ fontSize: 12, color: "#22c55e", fontWeight: 700, letterSpacing: "0.08em" }}>{t.available}</span>
            </div>
          </Reveal>

          <Reveal delay={0.17}>
            <h1 style={{ fontFamily: "'Playfair Display',Georgia,serif", fontSize: "clamp(50px,7.5vw,88px)", fontWeight: 900, lineHeight: 1.0, marginBottom: 22, color: textC, letterSpacing: "-2.5px" }}>
              Ruslanbek<br />
              <span style={{ background: "linear-gradient(135deg,#3b82f6 0%,#8b5cf6 45%,#ec4899 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>Nuraddinov</span>
            </h1>
          </Reveal>

          <Reveal delay={0.25}>
            <p style={{ fontSize: 20, color: muted, marginBottom: 14, fontWeight: 300 }}>{t.role}</p>
          </Reveal>

          <Reveal delay={0.3}>
            <p style={{ fontSize: 15, color: subtle, marginBottom: 56, lineHeight: 1.85, maxWidth: 560, margin: "0 auto 56px" }}>{t.desc}</p>
          </Reveal>

          <Reveal delay={0.37}>
            <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap", marginBottom: 64 }}>
              <button style={{ ...btnP, animation: "btnPulse 3s ease-in-out infinite", boxShadow: "0 4px 30px rgba(59,130,246,0.4), 0 0 60px rgba(139,92,246,0.15)" }}>{t.downloadCV}</button>
              <button style={btn} onClick={() => go("contact")}>{t.contactMe}</button>
            </div>
          </Reveal>

          <Reveal delay={0.44}>
            <div style={{ display: "flex", gap: 16, justifyContent: "center" }}>
              {[
                { l: "GH", url: "https://github.com/nuraddinovruslan", title: "GitHub" },
                { l: "TG", url: "https://t.me/nuraddinovruslan", title: "Telegram" },
                { l: "✉", url: "mailto:nuraddinovruslan76@gmail.com", title: "Email" },
              ].map(s => (
                <a key={s.l} href={s.url} target="_blank" rel="noreferrer" title={s.title}
                  style={{ width: 50, height: 50, borderRadius: "50%", background: bg2, border: `0.5px solid ${border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 700, color: muted, textDecoration: "none", transition: "all 0.3s", backdropFilter: "blur(8px)" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(59,130,246,0.6)"; e.currentTarget.style.background = "rgba(59,130,246,0.14)"; e.currentTarget.style.color = "#60a5fa"; e.currentTarget.style.transform = "translateY(-4px) scale(1.12)"; e.currentTarget.style.boxShadow = "0 8px 24px rgba(59,130,246,0.25)"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = border; e.currentTarget.style.background = bg2; e.currentTarget.style.color = muted; e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "none"; }}>
                  {s.l}
                </a>
              ))}
            </div>
          </Reveal>
        </div>

        <div style={{ position: "absolute", bottom: 38, left: "50%", transform: "translateX(-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, cursor: "pointer" }} onClick={() => go("about")}>
          <span style={{ fontSize: 10, letterSpacing: "0.22em", color: subtle, textTransform: "uppercase" }}>{t.scroll}</span>
          <div style={{ width: 26, height: 42, borderRadius: 13, border: `1px solid ${border}`, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "7px 0" }}>
            <div style={{ width: 3, height: 9, borderRadius: 99, background: "#3b82f6", animation: "scrollBall 2s ease-in-out infinite", boxShadow: "0 0 8px #3b82f6" }} />
          </div>
        </div>
      </section>

      {/* ── ABOUT ──────────────────────────────────────────────────────────── */}
      <section id="about" style={secS}>
        <Reveal><div style={secSub}>01 — {t.about}</div></Reveal>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 64, alignItems: "center" }}>
          <div>
            <Reveal delay={0.1}><h2 style={secTitle}>{t.aboutTitle}</h2></Reveal>
            <Reveal delay={0.18}><p style={{ color: muted, lineHeight: 1.88, fontSize: 15, marginBottom: 22 }}>{t.p1}</p></Reveal>
            <Reveal delay={0.24}><p style={{ color: muted, lineHeight: 1.88, fontSize: 15 }}>{t.p2}</p></Reveal>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
            {[
              { label: t.projects2, val: 8, icon: "📦", s: "" },
              { label: t.technologies, val: 12, icon: "⚙️", s: "+" },
              { label: t.commits, val: 340, icon: "💻", s: "+" },
              { label: t.coffee, val: 99, icon: "☕", s: "+" },
            ].map((s, i) => (
              <Reveal key={s.label} delay={0.1 * i}>
                <TiltCard style={{ ...card, textAlign: "center", padding: "30px 16px" }} glow="#3b82f6">
                  <div style={{ fontSize: 34, marginBottom: 14 }}>{s.icon}</div>
                  <div style={{ fontSize: 38, fontWeight: 900, fontFamily: "'Playfair Display',serif", color: textC, lineHeight: 1 }}>
                    <AnimCounter to={s.val} suffix={s.s} />
                  </div>
                  <div style={{ fontSize: 11, color: subtle, marginTop: 10, letterSpacing: "0.1em", textTransform: "uppercase" }}>{s.label}</div>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── EXPERIENCE ─────────────────────────────────────────────────────── */}
      <section id="experience" style={secS}>
        <Reveal><div style={secSub}>02 — {t.exp}</div></Reveal>
        <Reveal delay={0.1}><h2 style={secTitle}>{t.expTitle}</h2></Reveal>
        <div style={{ marginTop: 60, position: "relative" }}>
          <div style={{ position: "absolute", left: 7, top: 8, bottom: 8, width: 1.5, background: "linear-gradient(to bottom, #3b82f6, #8b5cf6, #ec4899, transparent)" }} />
          {EXPERIENCE.map((e, i) => (
            <Reveal key={i} delay={i * 0.14} from="left">
              <div style={{ display: "flex", gap: 40, marginBottom: 52, paddingLeft: 46, position: "relative" }}>
                <div style={{ position: "absolute", left: 0, top: 5, width: 17, height: 17, borderRadius: "50%", background: i === 0 ? "linear-gradient(135deg,#3b82f6,#8b5cf6)" : i === 1 ? "linear-gradient(135deg,#8b5cf6,#ec4899)" : "linear-gradient(135deg,#ec4899,#f59e0b)", boxShadow: i === 0 ? "0 0 22px rgba(59,130,246,0.8), 0 0 44px rgba(59,130,246,0.3)" : "0 0 16px rgba(139,92,246,0.6)" }} />
                <TiltCard style={{ ...card, flex: 1 }} glow={i === 0 ? "#3b82f6" : "#8b5cf6"}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
                    <span style={{ fontSize: 13, color: "#3b82f6", fontWeight: 800, letterSpacing: "0.04em" }}>{e.year}</span>
                    <span style={{ color: subtle }}>—</span>
                    <span style={{ fontSize: 13, color: "#8b5cf6", fontWeight: 700 }}>{e.company}</span>
                  </div>
                  <h3 style={{ fontSize: 21, fontWeight: 800, color: textC, marginBottom: 13 }}>{e.title}</h3>
                  <p style={{ fontSize: 14, color: muted, lineHeight: 1.78, marginBottom: 18 }}>{e.desc}</p>
                  <div>{e.tags.map(tg => <span key={tg} style={tag}>{tg}</span>)}</div>
                </TiltCard>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── EDUCATION ──────────────────────────────────────────────────────── */}
      <section id="education" style={{ ...secS, paddingTop: 0 }}>
        <Reveal><div style={secSub}>03 — {t.edu}</div></Reveal>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
          {[
            { school: "Najot Ta'lim", degree: "Backend Development", year: "2022 – 2024", icon: "🎓", color: "#3b82f6",
              desc: lang === "uz" ? "NestJS, ma'lumotlar bazalari, API va joylashtirishni qamrab olgan intensiv dastur." : lang === "ru" ? "Интенсивная программа по NestJS, базам данных, API и развертыванию." : "Intensive program covering NestJS, databases, APIs, and deployment." },
            { school: lang === "uz" ? "O'rta Maktab" : lang === "ru" ? "Средняя школа" : "Secondary School", degree: lang === "uz" ? "Umumiy ta'lim" : lang === "ru" ? "Общее образование" : "General Education", year: "2010 – 2022", icon: "🏫", color: "#8b5cf6",
              desc: lang === "uz" ? "Matematika, fanlar va kompyuter asoslarida mustahkam poydevor." : lang === "ru" ? "Прочный фундамент в математике, науках и компьютерных основах." : "Foundation in mathematics, sciences, and computer fundamentals." },
          ].map((e, i) => (
            <Reveal key={i} delay={i * 0.14}>
              <TiltCard style={card} glow={e.color}>
                <div style={{ fontSize: 44, marginBottom: 22 }}>{e.icon}</div>
                <div style={{ fontSize: 11, color: e.color, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 10 }}>{e.year}</div>
                <h3 style={{ fontSize: 21, fontWeight: 800, color: textC, marginBottom: 7 }}>{e.school}</h3>
                <p style={{ fontSize: 14, color: e.color, marginBottom: 16, fontWeight: 600 }}>{e.degree}</p>
                <p style={{ fontSize: 14, color: muted, lineHeight: 1.7 }}>{e.desc}</p>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── SKILLS ─────────────────────────────────────────────────────────── */}
      <section id="skills" style={secS}>
        <Reveal><div style={secSub}>04 — {t.skills}</div></Reveal>
        <Reveal delay={0.1}><h2 style={secTitle}>{t.skillsTitle}</h2></Reveal>
        <div style={{ marginTop: 60, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 60px" }}>
          {SKILLS.map((s, i) => (
            <Reveal key={s.name} delay={i * 0.06}>
              <SkillBar name={s.name} pct={s.pct} color={s.color} dark={dark} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── PROJECTS ───────────────────────────────────────────────────────── */}
      <section id="projects" style={secS}>
        <Reveal><div style={secSub}>05 — {t.proj}</div></Reveal>
        <Reveal delay={0.1}><h2 style={secTitle}>{t.projTitle}</h2></Reveal>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 26, marginTop: 60 }}>
          {PROJECTS.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.12}>
              <TiltCard style={{ ...card, height: "100%", boxSizing: "border-box" }} glow={p.color}>
                <div style={{ height: 160, borderRadius: 14, marginBottom: 26, background: `linear-gradient(135deg, ${p.color}1a, ${p.color}08)`, border: `0.5px solid ${p.color}28`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 64, transition: "transform 0.3s" }}
                  onMouseEnter={e => e.currentTarget.style.transform = "scale(1.08) rotate(-3deg)"}
                  onMouseLeave={e => e.currentTarget.style.transform = "none"}>
                  {p.emoji}
                </div>
                <h3 style={{ fontSize: 21, fontWeight: 800, color: textC, marginBottom: 13 }}>{p.title}</h3>
                <p style={{ fontSize: 14, color: muted, lineHeight: 1.72, marginBottom: 22 }}>{p.desc}</p>
                <div style={{ marginBottom: 24 }}>{p.tags.map(tg => <span key={tg} style={tag}>{tg}</span>)}</div>
                <div style={{ display: "flex", gap: 10 }}>
                  <a href="https://github.com/nuraddinovruslan" target="_blank" rel="noreferrer" style={{ ...btn, fontSize: 12, textDecoration: "none", padding: "9px 20px" }}>GitHub</a>
                  <button style={{ ...btn, fontSize: 12, padding: "9px 20px", color: p.color, borderColor: `${p.color}45` }}>Live Demo</button>
                </div>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── GITHUB ─────────────────────────────────────────────────────────── */}
      <section id="github" style={secS}>
        <Reveal><div style={secSub}>06 — {t.github}</div></Reveal>
        <Reveal delay={0.1}>
          <div style={{ display: "flex", alignItems: "center", gap: 22, marginBottom: 60, flexWrap: "wrap" }}>
            <h2 style={{ ...secTitle, margin: 0 }}>{t.github}</h2>
            <a href="https://github.com/nuraddinovruslan" target="_blank" rel="noreferrer"
              style={{ padding: "8px 20px", borderRadius: 99, fontSize: 12, fontWeight: 700, background: "rgba(59,130,246,0.1)", border: "0.5px solid rgba(59,130,246,0.35)", color: "#60a5fa", textDecoration: "none", letterSpacing: "0.04em", transition: "all 0.25s" }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(59,130,246,0.2)"; e.currentTarget.style.boxShadow = "0 4px 20px rgba(59,130,246,0.25)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(59,130,246,0.1)"; e.currentTarget.style.boxShadow = "none"; }}>
              @nuraddinovruslan ↗
            </a>
          </div>
        </Reveal>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 18 }}>
          {REPOS.map((r, i) => (
            <Reveal key={r.name} delay={i * 0.07}>
              <a href={`https://github.com/nuraddinovruslan/${r.name}`} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
                <div style={{ ...card, cursor: "pointer", transition: "all 0.3s" }}
                  onMouseEnter={e => { const el = e.currentTarget; el.style.borderColor = "rgba(59,130,246,0.45)"; el.style.boxShadow = "0 10px 50px rgba(59,130,246,0.14)"; el.style.transform = "translateY(-5px)"; }}
                  onMouseLeave={e => { const el = e.currentTarget; el.style.borderColor = border; el.style.boxShadow = "none"; el.style.transform = "none"; }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                    <span style={{ fontSize: 20 }}>📁</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: "#60a5fa" }}>{r.name}</span>
                  </div>
                  <p style={{ fontSize: 13, color: muted, lineHeight: 1.65, marginBottom: 18 }}>{r.desc}</p>
                  <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 12 }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                      <span style={{ width: 10, height: 10, borderRadius: "50%", background: LC[r.lang] || "#888", boxShadow: `0 0 6px ${LC[r.lang] || "#888"}88` }} />
                      <span style={{ color: subtle }}>{r.lang}</span>
                    </span>
                    <span style={{ color: subtle }}>★ {r.stars}</span>
                    <span style={{ color: subtle }}>⑂ {r.forks}</span>
                  </div>
                </div>
              </a>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── REVIEWS ────────────────────────────────────────────────────────── */}
      <section id="reviews" style={secS}>
        <Reveal><div style={secSub}>07 — {t.reviews}</div></Reveal>
        <Reveal delay={0.1}><h2 style={secTitle}>{t.reviewsTitle}</h2></Reveal>

        <Reveal delay={0.15}>
          <div style={{ ...card, display: "flex", alignItems: "center", gap: 40, marginBottom: 50, maxWidth: 520 }}>
            <div style={{ textAlign: "center", flexShrink: 0 }}>
              <div style={{ fontSize: 64, fontWeight: 900, fontFamily: "'Playfair Display',serif", background: "linear-gradient(135deg,#f59e0b,#ef4444)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", lineHeight: 1 }}>{avg}</div>
              <div style={{ margin: "10px 0 7px" }}><Stars value={Math.round(parseFloat(avg))} size={22} /></div>
              <div style={{ fontSize: 11, color: subtle }}>{reviews.length} {t.reviewCount}</div>
            </div>
            <div style={{ flex: 1 }}>
              {[5, 4, 3, 2, 1].map(s => {
                const cnt = reviews.filter(r => r.stars === s).length;
                return (
                  <div key={s} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
                    <span style={{ fontSize: 11, color: subtle, minWidth: 8 }}>{s}</span>
                    <div style={{ flex: 1, height: 6, borderRadius: 99, background: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)", overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${(cnt / reviews.length) * 100}%`, background: "linear-gradient(90deg,#f59e0b,#ef4444)", borderRadius: 99, transition: "width 1.2s ease 0.3s", boxShadow: "0 0 8px rgba(245,158,11,0.4)" }} />
                    </div>
                    <span style={{ fontSize: 11, color: subtle, minWidth: 14 }}>{cnt}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Reveal>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 18, marginBottom: 52 }}>
          {reviews.slice(0, 6).map((r, i) => (
            <Reveal key={i} delay={i * 0.07}>
              <TiltCard style={card} glow="#f59e0b">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                    <div style={{ width: 40, height: 40, borderRadius: "50%", background: `linear-gradient(135deg, hsl(${(i * 51 + 10) % 360},75%,55%), hsl(${(i * 51 + 80) % 360},70%,42%))`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 900, color: "#fff", flexShrink: 0, boxShadow: `0 0 18px hsla(${(i * 51) % 360},70%,55%,0.35)` }}>{r.name[0]}</div>
                    <span style={{ fontSize: 14, fontWeight: 700, color: textC }}>{r.name}</span>
                  </div>
                  <span style={{ fontSize: 11, color: subtle, flexShrink: 0, marginLeft: 8 }}>{r.time}</span>
                </div>
                <Stars value={r.stars} size={18} />
                <p style={{ fontSize: 13, color: muted, lineHeight: 1.72, marginTop: 13 }}>{r.text}</p>
              </TiltCard>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.2}>
          <div style={{ ...card, maxWidth: 600 }}>
            <h3 style={{ fontSize: 19, fontWeight: 800, color: textC, marginBottom: 26 }}>{t.leaveReview}</h3>
            {submitted && (
              <div style={{ padding: "15px 19px", borderRadius: 12, background: "rgba(34,197,94,0.1)", border: "0.5px solid rgba(34,197,94,0.28)", color: "#4ade80", fontSize: 14, marginBottom: 22, animation: "fadeSlide 0.4s ease" }}>
                {t.thankYou}
              </div>
            )}
            <div style={{ marginBottom: 22 }}>
              <div style={{ fontSize: 13, color: subtle, marginBottom: 12 }}>{t.yourRating}</div>
              <Stars value={rating} onChange={setRating} size={38} />
            </div>
            <input style={{ ...input, marginBottom: 13 }} placeholder={t.yourName} value={reviewerName} onChange={e => setReviewerName(e.target.value)} />
            <textarea style={{ ...input, resize: "vertical", minHeight: 95 }} placeholder={t.yourThoughts} value={comment} onChange={e => setComment(e.target.value)} />
            <button style={{ ...btnP, marginTop: 18, opacity: (!rating || !comment.trim()) ? 0.45 : 1, boxShadow: "0 4px 28px rgba(59,130,246,0.35)" }} onClick={submitReview}>{t.submit}</button>
          </div>
        </Reveal>
      </section>

      {/* ── CONTACT ────────────────────────────────────────────────────────── */}
      <section id="contact" style={secS}>
        <Reveal><div style={secSub}>08 — {t.contact}</div></Reveal>
        <Reveal delay={0.1}><h2 style={secTitle}>{t.contactTitle}</h2></Reveal>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 60, marginTop: 60 }}>
          <Reveal delay={0.1} from="left">
            <div>
              <p style={{ fontSize: 15, color: muted, lineHeight: 1.88, marginBottom: 44 }}>{t.contactDesc}</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                {[
                  { icon: "✉", label: "Email", value: "nuraddinovruslan76@gmail.com", url: "mailto:nuraddinovruslan76@gmail.com", color: "#3b82f6" },
                  { icon: "✈", label: "Telegram", value: "@nuraddinovruslan", url: "https://t.me/nuraddinovruslan", color: "#8b5cf6" },
                  { icon: "📞", label: t.phone, value: "+998 93 176 02 65", url: "tel:+998931760265", color: "#06b6d4" },
                  { icon: "🐙", label: "GitHub", value: "nuraddinovruslan", url: "https://github.com/nuraddinovruslan", color: "#ec4899" },
                  { icon: "📍", label: t.location, value: "O'zbekiston 🇺🇿", url: null, color: "#f59e0b" },
                ].map(c => (
                  <div key={c.label} style={{ display: "flex", alignItems: "center", gap: 18 }}>
                    <div style={{ width: 50, height: 50, borderRadius: 14, background: `${c.color}14`, border: `0.5px solid ${c.color}30`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0, transition: "all 0.3s" }}
                      onMouseEnter={e => { e.currentTarget.style.background = `${c.color}25`; e.currentTarget.style.boxShadow = `0 4px 20px ${c.color}30`; }}
                      onMouseLeave={e => { e.currentTarget.style.background = `${c.color}14`; e.currentTarget.style.boxShadow = "none"; }}>
                      {c.icon}
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: subtle, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 3, fontWeight: 700 }}>{c.label}</div>
                      {c.url ? (
                        <a href={c.url} target="_blank" rel="noreferrer" style={{ fontSize: 14, color: c.color, textDecoration: "none", fontWeight: 600, transition: "opacity 0.2s" }}>{c.value}</a>
                      ) : <span style={{ fontSize: 14, color: muted, fontWeight: 500 }}>{c.value}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.2} from="right">
            <div style={card}>
              {sent ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 320, textAlign: "center", gap: 22 }}>
                  <div style={{ fontSize: 72, animation: "bounceIn 0.6s cubic-bezier(.22,1,.36,1)" }}>🎉</div>
                  <div style={{ fontSize: 17, fontWeight: 700, color: "#4ade80", lineHeight: 1.5 }}>{t.sent}</div>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <input style={input} placeholder={t.nameF} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                  <input style={input} placeholder={t.emailF} type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                  <input style={input} placeholder={t.subject} value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} />
                  <textarea style={{ ...input, resize: "vertical", minHeight: 115 }} placeholder={t.message} value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} />
                  <button style={{ ...btnP, marginTop: 6, opacity: (!form.name || !form.message) ? 0.5 : 1, boxShadow: "0 6px 32px rgba(59,130,246,0.35)" }} onClick={sendMsg} disabled={sending}>
                    {sending ? t.sending : t.send}
                  </button>
                  <p style={{ fontSize: 11, color: subtle, textAlign: "center", lineHeight: 1.7 }}>📨 {t.viaMsg}</p>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── FOOTER ─────────────────────────────────────────────────────────── */}
      <footer style={{ borderTop: `0.5px solid ${border}`, padding: "52px 2rem", textAlign: "center", position: "relative", zIndex: 1 }}>
        <div style={{ fontFamily: "'Playfair Display',Georgia,serif", fontSize: 30, fontWeight: 900, color: textC, marginBottom: 10 }}>
          RN<span style={{ background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>.</span>
        </div>
        <p style={{ fontSize: 13, color: subtle, marginBottom: 28 }}>Ruslanbek Nuraddinov — Backend Developer</p>
        <div style={{ display: "flex", gap: 28, justifyContent: "center", flexWrap: "wrap", marginBottom: 30 }}>
          {t.nav.map((n: string, i: number) => (
            <button key={n} onClick={() => go(NAV_IDS[i])}
              style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12, color: subtle, padding: 0, transition: "color 0.2s", fontFamily: "inherit", letterSpacing: "0.02em" }}
              onMouseEnter={e => e.currentTarget.style.color = "#3b82f6"}
              onMouseLeave={e => e.currentTarget.style.color = subtle}>{n}</button>
          ))}
        </div>
        <p style={{ fontSize: 11, color: subtle, opacity: 0.5 }}>© 2024 Ruslanbek Nuraddinov · NestJS + Next.js</p>
      </footer>

      <style>{`
        *,*::before,*::after{margin:0;padding:0;box-sizing:border-box;}
        html{scroll-behavior:smooth;}
        ::-webkit-scrollbar{width:4px;}
        ::-webkit-scrollbar-track{background:transparent;}
        ::-webkit-scrollbar-thumb{background:linear-gradient(to bottom,#3b82f6,#8b5cf6,#ec4899);border-radius:99px;}
        input:focus,textarea:focus{border-color:rgba(59,130,246,0.55)!important;box-shadow:0 0 0 4px rgba(59,130,246,0.1)!important;}
        @keyframes orbFloat{0%,100%{transform:translate(0,0) scale(1);}50%{transform:translate(24px,-28px) scale(1.07);}}
        @keyframes avatarGlow{0%,100%{box-shadow:0 0 60px rgba(59,130,246,0.45),0 0 120px rgba(139,92,246,0.25),0 0 200px rgba(236,72,153,0.1);}50%{box-shadow:0 0 90px rgba(59,130,246,0.65),0 0 180px rgba(139,92,246,0.4),0 0 260px rgba(236,72,153,0.2);}}
        @keyframes ring1{0%,100%{opacity:0.7;transform:scale(1);}50%{opacity:0.15;transform:scale(1.06);}}
        @keyframes blink{0%,100%{opacity:1;box-shadow:0 0 8px #22c55e;}50%{opacity:0.3;box-shadow:none;}}
        @keyframes btnPulse{0%,100%{box-shadow:0 4px 30px rgba(59,130,246,0.4),0 0 60px rgba(139,92,246,0.15);}50%{box-shadow:0 8px 50px rgba(59,130,246,0.65),0 0 100px rgba(139,92,246,0.35);}}
        @keyframes scrollBall{0%{transform:translateY(0);opacity:1;}80%{transform:translateY(18px);opacity:0;}100%{transform:translateY(0);opacity:0;}}
        @keyframes textShimmer{0%,100%{opacity:1;}50%{opacity:0.65;}}
        @keyframes orbFloat{0%,100%{transform:translate(0,0);}50%{transform:translate(18px,-22px);}}
        @keyframes fadeSlide{from{opacity:0;transform:translateY(-10px);}to{opacity:1;transform:none;}}
        @keyframes bounceIn{0%{transform:scale(0.3);opacity:0;}60%{transform:scale(1.18);}100%{transform:scale(1);opacity:1;}}
        a:hover{opacity:0.82;}
        button{font-family:inherit;}
        ::placeholder{opacity:0.55;}
      `}</style>
    </div>
  );
}

type NavBarProps = {
  dark: boolean;
  setDark: Dispatch<SetStateAction<boolean>>;
  lang: Lang;
  setLang: Dispatch<SetStateAction<Lang>>;
  t: Translations;
  go: (id: string) => void;
  bg: string;
  border: string;
  textC: string;
  muted: string;
  subtle: string;
};

function NavBar({ dark, setDark, lang, setLang, t, go, bg, border, textC, muted, subtle }: NavBarProps) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 55);
    window.addEventListener("scroll", h);
    return () => window.removeEventListener("scroll", h);
  }, []);
  const navBg = scrolled ? (dark ? "rgba(3,5,8,0.92)" : "rgba(241,245,249,0.92)") : "transparent";
  return (
    <nav style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 100, padding: "0 2rem", background: navBg, backdropFilter: scrolled ? "blur(28px)" : "none", WebkitBackdropFilter: scrolled ? "blur(28px)" : "none", borderBottom: scrolled ? `0.5px solid ${border}` : "none", transition: "all 0.35s ease", display: "flex", alignItems: "center", justifyContent: "space-between", height: 70, flexWrap: "wrap" }}>
      <span onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} style={{ fontFamily: "'Playfair Display',Georgia,serif", fontSize: 24, fontWeight: 900, color: textC, letterSpacing: "-0.5px", cursor: "pointer" }}>
        RN<span style={{ background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>.</span>
      </span>

      <div style={{ display: "flex", alignItems: "center", gap: "1.1rem", flexWrap: "wrap" }}>
        {t.nav.map((n: string, i: number) => (
          <button key={n} onClick={() => go(["about","experience","skills","projects","github","reviews","contact"][i])}
            style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 500, color: dark ? "rgba(226,232,240,0.5)" : "rgba(30,41,59,0.55)", padding: "4px 0", transition: "color 0.2s", letterSpacing: "0.02em", fontFamily: "inherit" }}
            onMouseEnter={e => e.currentTarget.style.color = "#3b82f6"}
            onMouseLeave={e => e.currentTarget.style.color = dark ? "rgba(226,232,240,0.5)" : "rgba(30,41,59,0.55)"}>
            {n}
          </button>
        ))}

        <div style={{ display: "flex", borderRadius: 99, border: `0.5px solid ${border}`, overflow: "hidden" }}>
          {(["uz", "ru", "en"] as const).map(l => (
            <button key={l} onClick={() => setLang(l)}
              style={{ padding: "5px 11px", border: "none", cursor: "pointer", fontSize: 11, fontWeight: 800, background: lang === l ? "linear-gradient(135deg,#3b82f6,#8b5cf6)" : "transparent", color: lang === l ? "#fff" : subtle, transition: "all 0.22s", letterSpacing: "0.08em", fontFamily: "inherit" }}>
              {l.toUpperCase()}
            </button>
          ))}
        </div>

        <button onClick={() => setDark((d: boolean) => !d)}
          style={{ width: 42, height: 42, borderRadius: "50%", border: `0.5px solid ${border}`, background: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)", cursor: "pointer", fontSize: 19, transition: "all 0.3s", display: "flex", alignItems: "center", justifyContent: "center" }}
          title={dark ? t.light : t.dark}>
          {dark ? "☀️" : "🌙"}
        </button>
      </div>
    </nav>
  );
}
