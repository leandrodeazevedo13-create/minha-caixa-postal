
// ia-armario.js — Encaixa no seu layout atual. NÃO troca layout.
// Colar em src/ia-armario.js e importar no Portaria.jsx

// 1) CHAVE GEMINI — coloque no .env: VITE_GEMINI_API_KEY=sua_chave
// Pegar em: https://aistudio.google.com/app/apikey  (Google AI Studio > Get API Key)
export const GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY || "";

// 2) IA PELA FOTO — manda foto da etiqueta, volta JSON preenchido
export async function lerEtiquetaComIA(base64Foto) {
  if (!GEMINI_KEY) return { erro: "SEM_CHAVE", msg: "Falta a chave do Gemini no .env" };
  const prompt = `Leia a etiqueta de encomenda nesta foto. Retorne APENAS JSON: {"nome":"","casa":"","empresa":"","rastreio":"","tipo":"Pacote|Caixa|Envelope|Sacola|Outros","confianca":0-100}. Se não conseguir ler um campo, deixe "" vazio. Não invente.`;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_KEY}`, {
    method: "POST", headers: {"Content-Type":"application/json"},
    body: JSON.stringify({ contents:[{ parts:[{ text: prompt }, { inline_data:{ mime_type:"image/jpeg", data: base64Foto } }] }] })
  });
  const j = await res.json();
  try {
    const txt = j.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const m = txt.match(/\{[\s\S]*\}/);
    return JSON.parse(m ? m[0] : txt);
  } catch(e){ return { erro:"IA_NAO_LEU", raw: j }; }
}

// 3) ARMÁRIO — gera código + controla ocupação
export function gerarCodigoArmario(){ return String(Math.floor(1000 + Math.random()*9000)); } // ex: 4829
export function portinhasLivres(encomendas){
  const ocupadas = encomendas.filter(e=>e.status==="aguardando" && e.local==="armario").map(e=>e.portinha);
  return ["01","02","03","04","05"].filter(p=>!ocupadas.includes(p));
}
// 4) WHATSAPP PRÉ-PRONTO — não envia sozinho, só abre pronto
export function textoWhatsApp(e, config){
  let t = (config?.mensagem || "Olá [Nome], chegou uma encomenda da [Empresa] para você! Casa [Casa] - Código [CodigoArm] - Palavra-chave: [PalavraChave] - Retirada das [Inicio] às [Fim] - [Link]");
  t = t.replace("[Nome]", e.nome||"").replace("[Empresa]", e.empresa||"").replace("[Casa]", e.casa||"")
        .replace("[CodigoArm]", e.local==="armario" ? `Armário ${e.portinha} - Código ${e.codigoArmario}` : "Na Portaria")
        .replace("[PalavraChave]", e.palavraChave||"").replace("[Inicio]", config?.horarioInicio||"08:00").replace("[Fim]", config?.horarioFim||"18:00")
        .replace("[Link]", window.location.origin+"/?tela=morador");
  return t;
}
export function abrirWhatsApp(e, config){
  const fone = (e.whats||"").replace(/\D/g,"");
  window.open(`https://wa.me/55${fone}?text=${encodeURIComponent(textoWhatsApp(e, config))}`, "_blank");
}
// 5) CAMPO PISCANDO — classe CSS: .campo-faltando { animation: pisca 0.8s infinite; border:2px solid #facc15; background:#fef9c3; }
// No Portaria.jsx: className={campoVazio ? "campo-faltando" : ""} e travar salvar se algum campoVazio
// 6) OFFLINE PWA — salvar pendente
export function salvarPendenteOffline(encomenda){
  const arr = JSON.parse(localStorage.getItem("mcp_pendentes_offline")||"[]");
  arr.push({ ...encomenda, _pendenteEnvio:true, _criadoEm: new Date().toISOString() });
  localStorage.setItem("mcp_pendentes_offline", JSON.stringify(arr));
}
// Quando voltar internet: window.addEventListener("online", ()=>{ const p=JSON.parse(localStorage.getItem("mcp_pendentes_offline")||"[]"); p.forEach(x=>onAdicionarEncomenda(x)); localStorage.removeItem("mcp_pendentes_offline"); })
