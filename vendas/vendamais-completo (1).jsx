import { useState, useEffect, useRef } from "react";

// ─── STORAGE HELPERS ─────────────────────────────────────────────────────────
const STORAGE_KEY_USERS = "vendamais_users";
const STORAGE_KEY_SESSION = "vendamais_session";
const STORAGE_KEY_HISTORY = "vendamais_history";

function getUsers() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY_USERS) || "{}"); } catch { return {}; }
}
function saveUsers(u) { localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(u)); }
function getSession() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY_SESSION) || "null"); } catch { return null; } }
function saveSession(s) { localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(s)); }
function clearSession() { localStorage.removeItem(STORAGE_KEY_SESSION); }
function getHistory(email) {
  try { const h = JSON.parse(localStorage.getItem(STORAGE_KEY_HISTORY) || "{}"); return h[email] || []; } catch { return []; }
}
function saveHistory(email, items) {
  try { const h = JSON.parse(localStorage.getItem(STORAGE_KEY_HISTORY) || "{}"); h[email] = items; localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(h)); } catch {}
}
function addToHistory(email, item) {
  const h = getHistory(email);
  h.unshift({ ...item, id: Date.now(), date: new Date().toLocaleString("pt-BR") });
  if (h.length > 50) h.pop();
  saveHistory(email, h);
  return h;
}

// ─── CLAUDE API ───────────────────────────────────────────────────────────────
async function callClaude(prompt) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      messages: [{ role: "user", content: prompt }]
    })
  });
  const data = await res.json();
  return data.content?.map(b => b.text || "").join("\n") || "Erro ao gerar.";
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const C = {
  bg: "#060a14",
  surface: "#0d1526",
  surface2: "#111827",
  border: "#1a2540",
  orange: "#f97316",
  orangeD: "#ea580c",
  orangeGlow: "#f9731620",
  text: "#f1f5f9",
  muted: "#64748b",
  dim: "#94a3b8",
};

const s = {
  input: {
    width: "100%", background: "#060f1e", border: `1px solid ${C.border}`,
    borderRadius: 10, color: C.text, padding: "11px 14px",
    fontFamily: "'DM Sans', sans-serif", fontSize: 14, marginBottom: 14,
    outline: "none", boxSizing: "border-box",
  },
  label: {
    display: "block", color: C.muted, fontSize: 11,
    fontFamily: "'DM Mono', monospace", marginBottom: 6, letterSpacing: "0.07em", textTransform: "uppercase"
  },
  btn: (disabled) => ({
    background: disabled ? C.surface : `linear-gradient(135deg, ${C.orange}, ${C.orangeD})`,
    color: disabled ? C.muted : "#fff",
    border: "none", borderRadius: 10, padding: "12px 24px",
    fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: 15,
    cursor: disabled ? "not-allowed" : "pointer", marginBottom: 16,
    boxShadow: disabled ? "none" : `0 4px 24px ${C.orangeGlow}`,
    transition: "all 0.2s", width: "100%"
  }),
  card: {
    background: C.surface, border: `1px solid ${C.border}`,
    borderRadius: 16, padding: "24px 22px"
  }
};

// ─── COMPONENTS ───────────────────────────────────────────────────────────────
function Spinner() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, color: C.orange, fontFamily: "'DM Mono', monospace", fontSize: 13, marginBottom: 8 }}>
      <div style={{ width: 16, height: 16, border: `2px solid ${C.orangeGlow}`, borderTop: `2px solid ${C.orange}`, borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
      Gerando com IA...
    </div>
  );
}

function ResultBox({ text, onCopy, copied }) {
  return (
    <div style={{ background: "#060a14", border: `1px solid ${C.border}`, borderRadius: 12, padding: "18px 20px", marginTop: 12, position: "relative" }}>
      <pre style={{ margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-word", fontFamily: "'DM Mono', monospace", fontSize: 12.5, color: C.dim, lineHeight: 1.75 }}>{text}</pre>
      <button onClick={onCopy} style={{ position: "absolute", top: 10, right: 10, background: copied ? "#22c55e18" : C.surface, border: `1px solid ${copied ? "#22c55e" : C.border}`, borderRadius: 7, color: copied ? "#22c55e" : C.muted, padding: "3px 11px", fontSize: 11, cursor: "pointer", fontFamily: "'DM Mono', monospace" }}>
        {copied ? "✓ Copiado!" : "Copiar"}
      </button>
    </div>
  );
}

// ─── LANDING PAGE ─────────────────────────────────────────────────────────────
function LandingPage({ onLogin, onRegister }) {
  const features = [
    { icon: "📦", title: "Descrições que Vendem", desc: "Gere títulos e descrições otimizadas para Mercado Livre, Shopee e Amazon em segundos." },
    { icon: "💬", title: "Atendimento Automático", desc: "Responda clientes com profissionalismo. Nunca mais perca uma venda por demora." },
    { icon: "📣", title: "Campanhas Prontas", desc: "Copies para Instagram, WhatsApp e TikTok criados por IA para o seu produto." },
    { icon: "📋", title: "Histórico Completo", desc: "Tudo que você gerou salvo e organizado. Acesse quando quiser." },
  ];

  const depos = [
    { name: "Renata S.", role: "Loja de Moda — Shopee", text: "Economizo 3 horas por dia. Minhas descrições ficaram muito mais profissionais e as vendas subiram 40%." },
    { name: "Carlos M.", role: "Eletrônicos — ML", text: "Respondia clientes manualmente e demorava. Agora é só copiar e colar. Incrível!" },
    { name: "Fernanda L.", role: "Cosméticos — Instagram", text: "As campanhas que a IA cria parecem feitas por agência. Por uma fração do preço." },
  ];

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "'DM Sans', sans-serif", overflowX: "hidden" }}>

      {/* NAV */}
      <nav style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 32px", borderBottom: `1px solid ${C.border}`, position: "sticky", top: 0, background: C.bg + "ee", backdropFilter: "blur(10px)", zIndex: 100 }}>
        <div style={{ fontWeight: 900, fontSize: 22, color: C.text, letterSpacing: "-0.03em" }}>
          Venda<span style={{ color: C.orange }}>Mais</span> <span style={{ color: C.muted, fontSize: 13, fontWeight: 400, fontFamily: "'DM Mono', monospace" }}>IA</span>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onLogin} style={{ background: "transparent", border: `1px solid ${C.border}`, borderRadius: 9, color: C.dim, padding: "8px 20px", fontSize: 14, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>Entrar</button>
          <button onClick={onRegister} style={{ background: `linear-gradient(135deg, ${C.orange}, ${C.orangeD})`, border: "none", borderRadius: 9, color: "#fff", padding: "8px 20px", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>Começar Grátis</button>
        </div>
      </nav>

      {/* HERO */}
      <div style={{ textAlign: "center", padding: "80px 24px 60px", position: "relative" }}>
        {/* glow */}
        <div style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", width: 600, height: 300, background: `radial-gradient(ellipse, ${C.orange}18 0%, transparent 70%)`, pointerEvents: "none" }} />

        <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: `${C.orange}15`, border: `1px solid ${C.orange}35`, borderRadius: 100, padding: "5px 16px", marginBottom: 24 }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: C.orange, display: "inline-block" }} />
          <span style={{ color: C.orange, fontSize: 12, fontFamily: "'DM Mono', monospace", letterSpacing: "0.08em" }}>POWERED BY CLAUDE AI · PARA LOJISTAS BRASILEIROS</span>
        </div>

        <h1 style={{ margin: "0 0 20px", fontSize: "clamp(32px, 6vw, 64px)", fontWeight: 900, color: C.text, lineHeight: 1.05, letterSpacing: "-0.03em" }}>
          Venda mais.<br />
          <span style={{ color: C.orange }}>Trabalhe menos.</span>
        </h1>
        <p style={{ color: C.muted, fontSize: 18, maxWidth: 520, margin: "0 auto 36px", lineHeight: 1.6 }}>
          Descrições de produtos, respostas a clientes e campanhas de marketing geradas por IA em segundos. Para lojistas do Mercado Livre, Shopee e muito mais.
        </p>

        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <button onClick={onRegister} style={{ background: `linear-gradient(135deg, ${C.orange}, ${C.orangeD})`, border: "none", borderRadius: 12, color: "#fff", padding: "15px 36px", fontSize: 16, fontWeight: 700, cursor: "pointer", fontFamily: "'DM Sans', sans-serif", boxShadow: `0 8px 32px ${C.orange}40` }}>
            Começar Grátis Agora →
          </button>
          <button onClick={onLogin} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, color: C.dim, padding: "15px 28px", fontSize: 16, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>
            Já tenho conta
          </button>
        </div>

        <p style={{ color: C.muted, fontSize: 12, marginTop: 16, fontFamily: "'DM Mono', monospace" }}>✓ Grátis para começar &nbsp;·&nbsp; ✓ Sem cartão de crédito &nbsp;·&nbsp; ✓ Funciona agora</p>
      </div>

      {/* APP PREVIEW / VISUAL */}
      <div style={{ maxWidth: 800, margin: "0 auto 80px", padding: "0 24px" }}>
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 20, padding: 3, boxShadow: `0 32px 80px #000a` }}>
          {/* fake browser bar */}
          <div style={{ background: "#0d1526", borderRadius: "17px 17px 0 0", padding: "12px 18px", display: "flex", alignItems: "center", gap: 8, borderBottom: `1px solid ${C.border}` }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#ff5f57" }} />
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#febc2e" }} />
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#28c840" }} />
            <div style={{ flex: 1, background: C.bg, borderRadius: 6, padding: "4px 12px", marginLeft: 10, fontSize: 11, color: C.muted, fontFamily: "'DM Mono', monospace" }}>vendamais.app</div>
          </div>
          {/* mock UI */}
          <div style={{ padding: "24px", borderRadius: "0 0 17px 17px" }}>
            <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
              {["📦 Descrição", "💬 Resposta", "📣 Campanha"].map((t, i) => (
                <div key={t} style={{ flex: 1, textAlign: "center", padding: "9px 4px", borderRadius: 9, background: i === 0 ? `${C.orange}18` : C.bg, border: `1px solid ${i === 0 ? C.orange + "50" : C.border}`, color: i === 0 ? C.orange : C.muted, fontSize: 12, fontWeight: 600 }}>{t}</div>
              ))}
            </div>
            <div style={{ background: C.bg, borderRadius: 10, padding: 14, marginBottom: 12 }}>
              <div style={{ fontSize: 10, color: C.muted, fontFamily: "'DM Mono', monospace", marginBottom: 6 }}>NOME DO PRODUTO</div>
              <div style={{ color: C.dim, fontSize: 13 }}>Tênis Nike Air Max 270 Masculino</div>
            </div>
            <div style={{ background: `${C.orange}15`, border: `1px solid ${C.orange}30`, borderRadius: 10, padding: "12px 14px", marginBottom: 12 }}>
              <div style={{ fontSize: 11, color: C.orange, fontFamily: "'DM Mono', monospace", marginBottom: 8 }}>✨ RESULTADO GERADO PELA IA</div>
              <div style={{ color: C.dim, fontSize: 12, lineHeight: 1.6, fontFamily: "'DM Mono', monospace" }}>
                🏆 Tênis Nike Air Max 270 - Conforto e Estilo Únicos<br />
                • Amortecimento Air Max de 270° para máximo conforto<br />
                • Cabedal em mesh respirável e leve<br />
                • Disponível em várias cores e tamanhos<br />
                • Entrega rápida e garantia de qualidade ✓
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <span style={{ background: "#22c55e18", border: "1px solid #22c55e40", color: "#22c55e", fontSize: 11, padding: "4px 12px", borderRadius: 6, fontFamily: "'DM Mono', monospace" }}>✓ Copiado!</span>
            </div>
          </div>
        </div>
      </div>

      {/* FEATURES */}
      <div style={{ maxWidth: 900, margin: "0 auto 80px", padding: "0 24px" }}>
        <h2 style={{ textAlign: "center", color: C.text, fontSize: 32, fontWeight: 900, letterSpacing: "-0.02em", marginBottom: 12 }}>Tudo que você precisa para vender mais</h2>
        <p style={{ textAlign: "center", color: C.muted, marginBottom: 48 }}>Uma ferramenta, três superpoderes para o seu e-commerce</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
          {features.map(f => (
            <div key={f.title} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: "24px 20px", transition: "border 0.2s" }}>
              <div style={{ fontSize: 32, marginBottom: 14 }}>{f.icon}</div>
              <h3 style={{ color: C.text, fontSize: 16, fontWeight: 700, margin: "0 0 8px" }}>{f.title}</h3>
              <p style={{ color: C.muted, fontSize: 13, lineHeight: 1.6, margin: 0 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* DEPOIMENTOS */}
      <div style={{ maxWidth: 900, margin: "0 auto 80px", padding: "0 24px" }}>
        <h2 style={{ textAlign: "center", color: C.text, fontSize: 28, fontWeight: 900, letterSpacing: "-0.02em", marginBottom: 40 }}>O que lojistas estão dizendo</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
          {depos.map(d => (
            <div key={d.name} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: "22px 20px" }}>
              <div style={{ color: C.orange, fontSize: 16, marginBottom: 12 }}>★★★★★</div>
              <p style={{ color: C.dim, fontSize: 13, lineHeight: 1.65, margin: "0 0 16px", fontStyle: "italic" }}>"{d.text}"</p>
              <div style={{ color: C.text, fontSize: 13, fontWeight: 700 }}>{d.name}</div>
              <div style={{ color: C.muted, fontSize: 11, fontFamily: "'DM Mono', monospace" }}>{d.role}</div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA FINAL */}
      <div style={{ textAlign: "center", padding: "60px 24px 80px", borderTop: `1px solid ${C.border}` }}>
        <h2 style={{ color: C.text, fontSize: 32, fontWeight: 900, letterSpacing: "-0.02em", margin: "0 0 16px" }}>
          Pronto para vender mais?
        </h2>
        <p style={{ color: C.muted, marginBottom: 32, fontSize: 16 }}>Crie sua conta grátis e comece agora mesmo.</p>
        <button onClick={onRegister} style={{ background: `linear-gradient(135deg, ${C.orange}, ${C.orangeD})`, border: "none", borderRadius: 12, color: "#fff", padding: "16px 44px", fontSize: 17, fontWeight: 700, cursor: "pointer", fontFamily: "'DM Sans', sans-serif", boxShadow: `0 8px 32px ${C.orange}40` }}>
          Criar Conta Grátis →
        </button>
      </div>
    </div>
  );
}

// ─── AUTH PAGE ────────────────────────────────────────────────────────────────
function AuthPage({ mode, onSuccess, onSwitch, onBack }) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  function handle() {
    setErro(""); setLoading(true);
    setTimeout(() => {
      const users = getUsers();
      if (mode === "register") {
        if (!nome.trim() || !email.trim() || !senha.trim()) { setErro("Preencha todos os campos."); setLoading(false); return; }
        if (users[email]) { setErro("E-mail já cadastrado."); setLoading(false); return; }
        users[email] = { nome, senha };
        saveUsers(users);
        saveSession({ email, nome });
        onSuccess({ email, nome });
      } else {
        if (!email.trim() || !senha.trim()) { setErro("Preencha todos os campos."); setLoading(false); return; }
        const u = users[email];
        if (!u || u.senha !== senha) { setErro("E-mail ou senha incorretos."); setLoading(false); return; }
        saveSession({ email, nome: u.nome });
        onSuccess({ email, nome: u.nome });
      }
      setLoading(false);
    }, 600);
  }

  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'DM Sans', sans-serif", padding: 24 }}>
      <div style={{ position: "absolute", top: "15%", left: "50%", transform: "translateX(-50%)", width: 500, height: 300, background: `radial-gradient(ellipse, ${C.orange}12 0%, transparent 70%)`, pointerEvents: "none" }} />
      <div style={{ width: "100%", maxWidth: 400 }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 13, marginBottom: 24, fontFamily: "'DM Mono', monospace", padding: 0 }}>← Voltar</button>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ fontWeight: 900, fontSize: 26, color: C.text, letterSpacing: "-0.03em" }}>Venda<span style={{ color: C.orange }}>Mais</span> IA</div>
          <p style={{ color: C.muted, fontSize: 14, marginTop: 8 }}>{mode === "login" ? "Bem-vindo de volta 👋" : "Crie sua conta grátis 🚀"}</p>
        </div>
        <div style={s.card}>
          {mode === "register" && (
            <>
              <label style={s.label}>Seu Nome</label>
              <input value={nome} onChange={e => setNome(e.target.value)} placeholder="João Silva" style={s.input} />
            </>
          )}
          <label style={s.label}>E-mail</label>
          <input value={email} onChange={e => setEmail(e.target.value)} placeholder="voce@email.com" style={s.input} type="email" />
          <label style={s.label}>Senha</label>
          <input value={senha} onChange={e => setSenha(e.target.value)} placeholder="••••••••" style={s.input} type="password"
            onKeyDown={e => e.key === "Enter" && handle()} />
          {erro && <div style={{ color: "#f87171", fontSize: 13, marginBottom: 12, fontFamily: "'DM Mono', monospace" }}>⚠ {erro}</div>}
          <button onClick={handle} disabled={loading} style={s.btn(loading)}>
            {loading ? "Aguarde..." : mode === "login" ? "Entrar na Conta" : "Criar Conta Grátis"}
          </button>
          <p style={{ textAlign: "center", color: C.muted, fontSize: 13, margin: 0 }}>
            {mode === "login" ? "Não tem conta? " : "Já tem conta? "}
            <span onClick={onSwitch} style={{ color: C.orange, cursor: "pointer", fontWeight: 700 }}>
              {mode === "login" ? "Cadastre-se" : "Entrar"}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
const TABS = [
  { id: "descricao", label: "📦 Descrição" },
  { id: "resposta", label: "💬 Resposta" },
  { id: "campanha", label: "📣 Campanha" },
  { id: "historico", label: "📋 Histórico" },
];

const PLATAFORMAS = ["Mercado Livre", "Shopee", "Amazon", "Shopify", "Instagram", "Outro"];

function DescricaoTab({ user, onSave }) {
  const [produto, setProduto] = useState(""); const [plataforma, setPlataforma] = useState("Mercado Livre");
  const [detalhes, setDetalhes] = useState(""); const [resultado, setResultado] = useState("");
  const [loading, setLoading] = useState(false); const [copied, setCopied] = useState(false);

  async function gerar() {
    if (!produto.trim()) return; setLoading(true); setResultado("");
    const prompt = `Você é especialista em e-commerce brasileiro. Crie descrição otimizada para ${plataforma}.
Produto: ${produto}
Detalhes: ${detalhes || "Nenhum"}
Inclua: Título otimizado (até 60 chars), descrição persuasiva (3 parágrafos), 5 bullet points de benefícios, palavras-chave SEO e call-to-action. Use linguagem brasileira natural.`;
    const r = await callClaude(prompt).catch(() => "Erro de conexão.");
    setResultado(r); setLoading(false);
    onSave({ tipo: "Descrição de Produto", produto, plataforma, resultado: r });
  }

  return (
    <div>
      <p style={{ color: C.muted, fontSize: 13, marginBottom: 20 }}>Gere descrições profissionais e otimizadas para vender mais.</p>
      <label style={s.label}>Nome do Produto *</label>
      <input value={produto} onChange={e => setProduto(e.target.value)} placeholder="Ex: Tênis Nike Air Max, Fone JBL..." style={s.input} />
      <label style={s.label}>Plataforma</label>
      <select value={plataforma} onChange={e => setPlataforma(e.target.value)} style={s.input}>
        {PLATAFORMAS.map(p => <option key={p}>{p}</option>)}
      </select>
      <label style={s.label}>Detalhes Adicionais</label>
      <textarea value={detalhes} onChange={e => setDetalhes(e.target.value)} placeholder="Cor, tamanho, diferenciais, público-alvo..." rows={3} style={{ ...s.input, resize: "vertical" }} />
      <button onClick={gerar} disabled={loading || !produto.trim()} style={s.btn(loading || !produto.trim())}>
        {loading ? "Gerando..." : "✨ Gerar Descrição"}
      </button>
      {loading && <Spinner />}
      {resultado && <ResultBox text={resultado} onCopy={() => { navigator.clipboard.writeText(resultado); setCopied(true); setTimeout(() => setCopied(false), 2000); }} copied={copied} />}
    </div>
  );
}

function RespostaTab({ user, onSave }) {
  const [pergunta, setPergunta] = useState(""); const [contexto, setContexto] = useState("");
  const [tom, setTom] = useState("profissional e simpático"); const [resultado, setResultado] = useState("");
  const [loading, setLoading] = useState(false); const [copied, setCopied] = useState(false);

  async function gerar() {
    if (!pergunta.trim()) return; setLoading(true); setResultado("");
    const prompt = `Você é atendente experiente de e-commerce brasileiro. Responda de forma ${tom}.
${contexto ? `Contexto: ${contexto}\n` : ""}Mensagem do cliente: "${pergunta}"
Seja cordial, resolva o problema em até 3 parágrafos curtos, use emojis moderadamente e finalize com frase de confiança na loja.`;
    const r = await callClaude(prompt).catch(() => "Erro de conexão.");
    setResultado(r); setLoading(false);
    onSave({ tipo: "Resposta ao Cliente", produto: pergunta.slice(0, 50), plataforma: tom, resultado: r });
  }

  return (
    <div>
      <p style={{ color: C.muted, fontSize: 13, marginBottom: 20 }}>Responda clientes de forma rápida e profissional.</p>
      <label style={s.label}>Mensagem do Cliente *</label>
      <textarea value={pergunta} onChange={e => setPergunta(e.target.value)} placeholder="Cole a mensagem do cliente aqui..." rows={4} style={{ ...s.input, resize: "vertical" }} />
      <label style={s.label}>Contexto da sua loja (opcional)</label>
      <input value={contexto} onChange={e => setContexto(e.target.value)} placeholder="Ex: Loja de eletrônicos, prazo 5 dias úteis..." style={s.input} />
      <label style={s.label}>Tom da resposta</label>
      <select value={tom} onChange={e => setTom(e.target.value)} style={s.input}>
        {["profissional e simpático", "formal", "descontraído e amigável", "empático e cuidadoso"].map(t => <option key={t}>{t}</option>)}
      </select>
      <button onClick={gerar} disabled={loading || !pergunta.trim()} style={s.btn(loading || !pergunta.trim())}>
        {loading ? "Gerando..." : "💬 Gerar Resposta"}
      </button>
      {loading && <Spinner />}
      {resultado && <ResultBox text={resultado} onCopy={() => { navigator.clipboard.writeText(resultado); setCopied(true); setTimeout(() => setCopied(false), 2000); }} copied={copied} />}
    </div>
  );
}

function CampanhaTab({ user, onSave }) {
  const [produto, setProduto] = useState(""); const [objetivo, setObjetivo] = useState("aumentar vendas");
  const [canal, setCanal] = useState("Instagram"); const [resultado, setResultado] = useState("");
  const [loading, setLoading] = useState(false); const [copied, setCopied] = useState(false);

  async function gerar() {
    if (!produto.trim()) return; setLoading(true); setResultado("");
    const prompt = `Especialista em marketing digital para e-commerce brasileiro. Crie campanha completa para ${canal}.
Produto/Loja: ${produto}
Objetivo: ${objetivo}
Inclua: 3 variações de copy (curto/médio/longo), 5 hashtags principais, horário ideal para postar, ideia de criativo visual e CTA principal. Use linguagem brasileira atual que converta.`;
    const r = await callClaude(prompt).catch(() => "Erro de conexão.");
    setResultado(r); setLoading(false);
    onSave({ tipo: "Campanha de Marketing", produto, plataforma: canal, resultado: r });
  }

  return (
    <div>
      <p style={{ color: C.muted, fontSize: 13, marginBottom: 20 }}>Crie campanhas prontas para usar em qualquer canal.</p>
      <label style={s.label}>Produto ou Loja *</label>
      <input value={produto} onChange={e => setProduto(e.target.value)} placeholder="Ex: Loja de roupas femininas, Curso online..." style={s.input} />
      <label style={s.label}>Objetivo</label>
      <select value={objetivo} onChange={e => setObjetivo(e.target.value)} style={s.input}>
        {["aumentar vendas", "gerar leads", "ganhar seguidores", "lançar produto novo", "liquidação / promoção"].map(o => <option key={o}>{o}</option>)}
      </select>
      <label style={s.label}>Canal Principal</label>
      <select value={canal} onChange={e => setCanal(e.target.value)} style={s.input}>
        {["Instagram", "WhatsApp", "TikTok", "Facebook", "E-mail", "Mercado Livre"].map(c => <option key={c}>{c}</option>)}
      </select>
      <button onClick={gerar} disabled={loading || !produto.trim()} style={s.btn(loading || !produto.trim())}>
        {loading ? "Gerando..." : "📣 Criar Campanha"}
      </button>
      {loading && <Spinner />}
      {resultado && <ResultBox text={resultado} onCopy={() => { navigator.clipboard.writeText(resultado); setCopied(true); setTimeout(() => setCopied(false), 2000); }} copied={copied} />}
    </div>
  );
}

function HistoricoTab({ user }) {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => { setItems(getHistory(user.email)); }, [user.email]);

  const badges = { "Descrição de Produto": ["#f97316", "📦"], "Resposta ao Cliente": ["#3b82f6", "💬"], "Campanha de Marketing": ["#8b5cf6", "📣"] };

  if (items.length === 0) return (
    <div style={{ textAlign: "center", padding: "48px 24px", color: C.muted }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>📋</div>
      <p style={{ fontSize: 15 }}>Nenhuma geração ainda.</p>
      <p style={{ fontSize: 13 }}>Use as outras abas para gerar conteúdo — tudo aparece aqui automaticamente.</p>
    </div>
  );

  return (
    <div>
      <p style={{ color: C.muted, fontSize: 13, marginBottom: 20 }}>{items.length} geração{items.length !== 1 ? "ões" : ""} salva{items.length !== 1 ? "s" : ""}.</p>
      {selected ? (
        <div>
          <button onClick={() => setSelected(null)} style={{ background: "none", border: "none", color: C.orange, cursor: "pointer", fontSize: 13, marginBottom: 16, fontFamily: "'DM Mono', monospace", padding: 0 }}>← Voltar ao histórico</button>
          <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 14px", marginBottom: 12 }}>
            <div style={{ color: C.muted, fontSize: 11, fontFamily: "'DM Mono', monospace" }}>{selected.date} · {selected.tipo}</div>
            <div style={{ color: C.text, fontSize: 13, marginTop: 4 }}>{selected.produto}</div>
          </div>
          <ResultBox text={selected.resultado} onCopy={() => { navigator.clipboard.writeText(selected.resultado); setCopied(true); setTimeout(() => setCopied(false), 2000); }} copied={copied} />
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {items.map(item => {
            const [color, icon] = badges[item.tipo] || [C.orange, "✨"];
            return (
              <div key={item.id} onClick={() => setSelected(item)} style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 12, padding: "14px 16px", cursor: "pointer", display: "flex", alignItems: "center", gap: 14, transition: "border 0.15s" }}>
                <div style={{ fontSize: 22 }}>{icon}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span style={{ background: color + "20", border: `1px solid ${color}40`, color, fontSize: 10, padding: "2px 8px", borderRadius: 6, fontFamily: "'DM Mono', monospace" }}>{item.tipo}</span>
                  </div>
                  <div style={{ color: C.text, fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.produto}</div>
                  <div style={{ color: C.muted, fontSize: 11, fontFamily: "'DM Mono', monospace", marginTop: 2 }}>{item.date}</div>
                </div>
                <div style={{ color: C.muted, fontSize: 18 }}>›</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MainApp({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState("descricao");
  const [history, setHistory] = useState(getHistory(user.email));

  function handleSave(item) {
    const h = addToHistory(user.email, item);
    setHistory(h);
  }

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "'DM Sans', sans-serif" }}>
      {/* TOP BAR */}
      <div style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontWeight: 900, fontSize: 18, color: C.text, letterSpacing: "-0.02em" }}>
          Venda<span style={{ color: C.orange }}>Mais</span> <span style={{ color: C.muted, fontSize: 11, fontWeight: 400, fontFamily: "'DM Mono', monospace" }}>IA</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ color: C.muted, fontSize: 13 }}>Olá, <b style={{ color: C.dim }}>{user.nome}</b></span>
          <button onClick={onLogout} style={{ background: "none", border: `1px solid ${C.border}`, borderRadius: 8, color: C.muted, padding: "5px 14px", fontSize: 12, cursor: "pointer", fontFamily: "'DM Mono', monospace" }}>Sair</button>
        </div>
      </div>

      {/* TABS */}
      <div style={{ display: "flex", gap: 0, padding: "16px 16px 0", maxWidth: 640, margin: "0 auto", overflowX: "auto" }}>
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
            flex: 1, minWidth: 90, background: activeTab === tab.id ? C.surface : "transparent",
            border: `1px solid ${activeTab === tab.id ? C.orange : C.border}`,
            borderRadius: 10, color: activeTab === tab.id ? C.orange : C.muted,
            padding: "9px 6px", fontSize: 12, cursor: "pointer",
            fontFamily: "'DM Sans', sans-serif", fontWeight: 600,
            margin: "0 4px", transition: "all 0.2s", whiteSpace: "nowrap",
            position: "relative"
          }}>
            {tab.label}
            {tab.id === "historico" && history.length > 0 && (
              <span style={{ position: "absolute", top: -5, right: -5, background: C.orange, color: "#fff", borderRadius: "50%", width: 16, height: 16, fontSize: 9, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{history.length > 9 ? "9+" : history.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* CONTENT */}
      <div style={{ maxWidth: 640, margin: "16px auto 0", padding: "0 16px 60px" }}>
        <div style={{ ...s.card, animation: "fadeIn 0.25s ease" }}>
          {activeTab === "descricao" && <DescricaoTab user={user} onSave={handleSave} />}
          {activeTab === "resposta" && <RespostaTab user={user} onSave={handleSave} />}
          {activeTab === "campanha" && <CampanhaTab user={user} onSave={handleSave} />}
          {activeTab === "historico" && <HistoricoTab user={user} key={history.length} />}
        </div>
      </div>
    </div>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState("landing"); // landing | login | register | app
  const [user, setUser] = useState(null);

  useEffect(() => {
    const session = getSession();
    if (session) { setUser(session); setPage("app"); }
  }, []);

  function handleSuccess(u) { setUser(u); setPage("app"); }
  function handleLogout() { clearSession(); setUser(null); setPage("landing"); }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;900&family=DM+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: ${C.bg}; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:none; } }
        input:focus, select:focus, textarea:focus { border-color: ${C.orange} !important; box-shadow: 0 0 0 3px ${C.orange}18 !important; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: ${C.bg}; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 4px; }
      `}</style>

      {page === "landing" && <LandingPage onLogin={() => setPage("login")} onRegister={() => setPage("register")} />}
      {page === "login" && <AuthPage mode="login" onSuccess={handleSuccess} onSwitch={() => setPage("register")} onBack={() => setPage("landing")} />}
      {page === "register" && <AuthPage mode="register" onSuccess={handleSuccess} onSwitch={() => setPage("login")} onBack={() => setPage("landing")} />}
      {page === "app" && user && <MainApp user={user} onLogout={handleLogout} />}
    </>
  );
}
