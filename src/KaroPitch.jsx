import React, { useState, useEffect, useRef, useCallback } from "react";
import "./index.css";

/* ─── Intersection Observer reveal hook ─────────────────────────────────── */
const useReveal = (threshold = 0.15) => {
  const [vis, setVis] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVis(true); obs.disconnect(); } },
      { threshold }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, vis];
};

/* ─── Animated counter hook ─────────────────────────────────────────────── */
const useCounter = (target, active) => {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!active) return;
    let start = 0;
    const dur = 1800;
    const step = (ts) => {
      if (!start) start = ts;
      const pct = Math.min((ts - start) / dur, 1);
      const ease = 1 - Math.pow(1 - pct, 4);
      setVal(Math.round(ease * target));
      if (pct < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [active, target]);
  return val;
};

/* ─── Reusable reveal wrapper ────────────────────────────────────────────── */
const Reveal = ({ children, delay = 0, from = "bottom", className = "" }) => {
  const [ref, vis] = useReveal();
  const base = {
    bottom: "translateY(50px)",
    left: "translateX(-60px)",
    right: "translateX(60px)",
    scale: "scale(0.85)",
  }[from];
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: vis ? 1 : 0,
        transform: vis ? "none" : base,
        transition: `opacity 0.9s cubic-bezier(0.16,1,0.3,1) ${delay}ms, transform 0.9s cubic-bezier(0.16,1,0.3,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
};

/* ─── Particle Canvas ────────────────────────────────────────────────────── */
const ParticleCanvas = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let W = canvas.width = window.innerWidth;
    let H = canvas.height = window.innerHeight;
    const particles = Array.from({ length: 80 }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      r: Math.random() * 1.5 + 0.5,
      vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4,
      a: Math.random() * 0.5 + 0.1,
    }));
    const resize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", resize);
    let raf;
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      particles.forEach((p) => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245,81,57,${p.a})`;
        ctx.fill();
      });
      // Lines between nearby particles
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 120) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(245,81,57,${0.12 * (1 - d / 120)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, zIndex: 0, pointerEvents: "none" }} />;
};

/* ─── Typewriter ─────────────────────────────────────────────────────────── */
const Typewriter = ({ words }) => {
  const [wordIdx, setWordIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [text, setText] = useState("");
  useEffect(() => {
    const word = words[wordIdx];
    let timeout;
    if (!deleting && charIdx <= word.length) {
      setText(word.slice(0, charIdx));
      timeout = setTimeout(() => setCharIdx((c) => c + 1), 80);
    } else if (deleting && charIdx >= 0) {
      setText(word.slice(0, charIdx));
      timeout = setTimeout(() => setCharIdx((c) => c - 1), 45);
    } else if (!deleting && charIdx > word.length) {
      timeout = setTimeout(() => setDeleting(true), 2000);
    } else if (deleting && charIdx < 0) {
      setDeleting(false);
      setWordIdx((i) => (i + 1) % words.length);
      setCharIdx(0);
    }
    return () => clearTimeout(timeout);
  }, [charIdx, deleting, wordIdx, words]);
  return (
    <span className="typewriter">
      {text}
      <span className="cursor-blink">|</span>
    </span>
  );
};

/* ─── Stat card with counter ─────────────────────────────────────────────── */
const StatCard = ({ value, suffix, label, delay }) => {
  const [ref, vis] = useReveal(0.3);
  const count = useCounter(value, vis);
  return (
    <div ref={ref} className="stat-box" style={{ opacity: vis ? 1 : 0, transform: vis ? "none" : "translateY(30px)", transition: `all 0.8s ease ${delay}ms` }}>
      <div className="stat-number">{count}{suffix}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
};

/* ─── Main Component ─────────────────────────────────────────────────────── */
const KaroPitch = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    const onMouse = (e) => setMousePos({ x: e.clientX, y: e.clientY });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("mousemove", onMouse);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("mousemove", onMouse); };
  }, []);

  /* Parallax offset for blobs based on mouse */
  const px = (mousePos.x / window.innerWidth - 0.5) * 30;
  const py = (mousePos.y / window.innerHeight - 0.5) * 30;

  return (
    <div className="karo-pitch-container">

      {/* ── Navbar ──────────────────────────────────────────────────────── */}
      <nav className={`navbar ${scrolled ? "scrolled" : ""}`}>
        <div className="nav-content">
          <div className="logo">
            <span className="logo-karo">Karo</span>
            <span className="logo-pitch">Pitch</span>
          </div>
          <div className="nav-links">
            <a href="#about">About</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#startups">Startups</a>
            <a href="#investors">Investors</a>
            <a href="#apply" className="nav-btn">Apply Now</a>
          </div>
          <div className="hamburger" id="hamburger">☰</div>
        </div>
      </nav>

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <header className="hero-section">
        <ParticleCanvas />
        {/* Mouse-parallax blobs */}
        <div className="blob blob-1" style={{ transform: `translate(${px}px,${py}px)` }} />
        <div className="blob blob-2" style={{ transform: `translate(${-px}px,${-py}px)` }} />
        <div className="blob blob-3" style={{ transform: `translate(${px * 0.5}px,${py * 0.5}px)` }} />

        <div className="hero-content">
          <div className="badge hero-badge-anim">🚀 India's Next-Gen Pitch Platform</div>
          <h1 className="hero-title">
            <span className="title-line-1">Pitch Your Startup to</span><br />
            <span className="title-line-2 gradient-text">India's Top Investors</span>
          </h1>
          <p className="hero-subtitle-anim">
            The home of{" "}
            <Typewriter words={["D2C founders", "MSME builders", "SaaS startups", "Bharat entrepreneurs", "the next Unicorn"]} />
          </p>
          <p className="hero-sub2-anim">
            A curated platform where early-stage founders from Tier-2, Tier-3 cities pitch directly to top investors and raise real funding.
          </p>
          <div className="hero-buttons hero-btns-anim">
            <a href="#apply" className="btn btn-primary magnetic">Apply to Pitch</a>
            <a href="#startups" className="btn btn-secondary magnetic">Explore Startups</a>
          </div>
        </div>

        <div className="scroll-indicator">
          <div className="scroll-dot" />
        </div>
      </header>

      {/* ── Ticker ──────────────────────────────────────────────────────── */}
      <div className="ticker-wrap">
        <div className="ticker-track">
          {["D2C Brands", "SaaS Startups", "MSMEs", "HealthTech", "AgriTech", "FinTech", "EduTech", "Consumer Brands", "Manufacturing", "Bharat Founders"].map((t, i) => (
            <span key={i} className="ticker-item">✦ {t}</span>
          ))}
          {/* Duplicate for seamless loop */}
          {["D2C Brands", "SaaS Startups", "MSMEs", "HealthTech", "AgriTech", "FinTech", "EduTech", "Consumer Brands", "Manufacturing", "Bharat Founders"].map((t, i) => (
            <span key={`b${i}`} className="ticker-item">✦ {t}</span>
          ))}
        </div>
      </div>

      {/* ── About ───────────────────────────────────────────────────────── */}
      <section id="about" className="section about-section">
        <div className="container">
          <div className="about-grid">
            <Reveal from="left" className="about-text">
              <div className="section-tag">About Karo Pitch</div>
              <h2 className="section-title">Bridging Founders &amp; Investors Across <span className="gradient-text">Bharat</span></h2>
              <p className="section-desc">
                Thousands of founders are building amazing businesses—D2C brands, manufacturing units, and consumer startups—but lack access to investors due to geographical and network barriers.
              </p>
              <p className="section-desc" style={{ marginTop: "1rem" }}>
                <strong>Karo Pitch connects these founders with investors</strong> through curated pitch events and a continuous discovery platform. Our mission: build India's most accessible startup discovery platform.
              </p>
              <div className="stats-row">
                <StatCard value={5} suffix="+" label="Years Building Ecosystem" delay={0} />
                <StatCard value={2400} suffix="+" label="Founder Community" delay={150} />
                <StatCard value={100} suffix="+" label="Startups Funded" delay={300} />
              </div>
            </Reveal>
            <Reveal from="right" delay={200} className="about-visual">
              <div className="visual-card glass-card">
                <div className="visual-orbit">
                  <div className="orbit-ring ring-1" />
                  <div className="orbit-ring ring-2" />
                  <div className="orbit-center">🚀</div>
                  <div className="orbit-dot dot-1">💰</div>
                  <div className="orbit-dot dot-2">🤝</div>
                  <div className="orbit-dot dot-3">📈</div>
                </div>
                <h3 style={{ marginTop: "2rem", textAlign: "center" }}>Platform for Bharat</h3>
                <p style={{ color: "var(--text-muted)", textAlign: "center", marginTop: "0.5rem" }}>Bringing Tier-2 &amp; Tier-3 startup talent to the forefront of Indian investing.</p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── How It Works ───────────────────────────────────────────────── */}
      <section id="how-it-works" className="section how-it-works-section dark-bg">
        <div className="container">
          <Reveal className="section-header center">
            <div className="section-tag">Process</div>
            <h2 className="section-title">How It Works</h2>
            <p className="section-subtitle">From application to funding in 4 steps.</p>
          </Reveal>
          <div className="steps-container">
            {[
              { num: "01", title: "Apply with Pitch Deck", desc: "Submit startup details, traction, and deck through our secure portal.", icon: "📄" },
              { num: "02", title: "Get Shortlisted", desc: "Expert KaroStartup team reviews and curates the most promising startups.", icon: "🎯" },
              { num: "03", title: "Pitch Live to Investors", desc: "Present in a structured closed-room setting to a verified investor panel.", icon: "🎤" },
              { num: "04", title: "Raise Funding &amp; Scale", desc: "Close deals, receive mentorship, and accelerate your startup's growth.", icon: "📈" }
            ].map((step, idx) => (
              <Reveal key={idx} delay={idx * 150} className="step-card">
                <div className="step-num-badge">{step.num}</div>
                <div className="step-icon">{step.icon}</div>
                <h3 className="step-title" dangerouslySetInnerHTML={{ __html: step.title }} />
                <p className="step-desc">{step.desc}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Who Can Apply ──────────────────────────────────────────────── */}
      <section className="section categories-section">
        <div className="container">
          <Reveal className="section-header center">
            <div className="section-tag">Eligibility</div>
            <h2 className="section-title">Who Can Apply?</h2>
            <p className="section-subtitle">Real businesses solving real problems—we want you.</p>
          </Reveal>
          <div className="categories-grid">
            {[
              { name: "D2C Brands", icon: "🛍️", color: "#f55139" },
              { name: "Consumer Startups", icon: "📱", color: "#7b2cbf" },
              { name: "MSMEs", icon: "🏭", color: "#0a9396" },
              { name: "SaaS Startups", icon: "💻", color: "#ee9b00" },
              { name: "Manufacturing", icon: "⚙️", color: "#005f73" },
              { name: "Bharat-focused", icon: "🇮🇳", color: "#ae2012" }
            ].map((cat, idx) => (
              <Reveal key={idx} delay={idx * 80} from="scale" className="category-card" style={{ "--clr": cat.color }}>
                <div className="category-icon">{cat.icon}</div>
                <h4 className="category-name">{cat.name}</h4>
                <div className="cat-shine" />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Featured Startups ──────────────────────────────────────────── */}
      <section id="startups" className="section startups-section dark-bg">
        <div className="container">
          <Reveal className="section-header">
            <div className="section-tag">Showcase</div>
            <h2 className="section-title">Featured Startups</h2>
            <p className="section-subtitle">Innovative ventures you'll find at Karo Pitch.</p>
          </Reveal>
          <div className="startups-carousel">
            {[
              { name: "Aarogya Health", cat: "HealthTech", desc: "Accessible telemedicine for Tier-3 villages with local language support and AI diagnostics.", color: "#0a9396" },
              { name: "KraftBazar", cat: "D2C Brand", desc: "Connecting rural artisans directly to urban consumers for authentic handcrafted goods.", color: "#f55139" },
              { name: "AgriFlow", cat: "SaaS", desc: "Supply chain management software designed specifically for Indian farmers and MSMEs.", color: "#ee9b00" }
            ].map((startup, idx) => (
              <Reveal key={idx} delay={idx * 150} className="startup-card" style={{ "--clr": startup.color }}>
                <div className="startup-color-bar" />
                <div className="startup-header">
                  <h3 className="startup-name">{startup.name}</h3>
                  <span className="startup-badge">{startup.cat}</span>
                </div>
                <p className="startup-desc">{startup.desc}</p>
                <button className="btn-text">Learn More →</button>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Investors ──────────────────────────────────────────────────── */}
      <section id="investors" className="section investors-section">
        <div className="container">
          <Reveal className="investors-banner">
            <div className="investors-content">
              <div className="section-tag" style={{ justifyContent: "center" }}>Investors</div>
              <h2>Meet Investors Looking for<br /><span className="gradient-text">The Next Big Startup</span></h2>
              <p>Top VCs, Angel Networks, and Family Offices actively seeking high-potential founders from Bharat.</p>
              <div className="investor-logos-placeholder">
                {["VC Fund", "Angel Network", "Family Office", "Family Office", "+ Many More"].map((l, i) => (
                  <Reveal key={i} delay={i * 100} className="logo-placeholder">{l}</Reveal>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── About KaroStartup ──────────────────────────────────────────── */}
      <section className="section about-karo-section dark-bg">
        <div className="container">
          <Reveal className="section-header center">
            <div className="section-tag">Our Legacy</div>
            <h2 className="section-title">About KaroStartup</h2>
          </Reveal>
          <div className="karo-pills">
            {[
              { icon: "📰", text: "Thousands of startup stories published" },
              { icon: "🌐", text: "One of India's largest startup media platforms" },
              { icon: "🤝", text: "2,400+ founder community" },
              { icon: "⏳", text: "5+ years of ecosystem building" },
            ].map((p, i) => (
              <Reveal key={i} delay={i * 100} className="karo-pill">
                <span>{p.icon}</span> {p.text}
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ──────────────────────────────────────────────────── */}
      <footer id="apply" className="footer-section">
        <div className="container">
          <Reveal from="scale" className="cta-box">
            <div className="cta-glow" />
            <h2 className="cta-title">Ready to Pitch Your Startup?</h2>
            <p className="cta-desc">Join India's fastest growing platform connecting founders with capital.</p>
            <div className="cta-buttons">
              <button className="btn btn-primary large magnetic">Apply Now</button>
              <button className="btn btn-outline large magnetic">Partner With Us</button>
            </div>
          </Reveal>
          <div className="footer-bottom">
            <div className="footer-logo">
              <span className="logo-karo">Karo</span><span className="logo-pitch">Pitch</span>
            </div>
            <p>Powered by <strong>KaroStartup</strong> — India's leading startup media platform.</p>
            <p className="copyright">© 2026 KaroStartup. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default KaroPitch;
