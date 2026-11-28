
// ia-armario.js — CORRIGIDO 28/11: tenta 3 modelos, se um aposentar usa o próximo
export const GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY || "";
const MODELOS = ["gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-3.8-flash", "gemini-2.5-flash"]; // Nomes novos que o Google mandou: 3.5-lite primeiro (leve e novo), 3.8 depois. 2.5 por último como fallback.

export async function lerEtiquetaComIA(base64Foto) {
  if (!GEMINI_KEY) return { erro: "SEM_CHAVE", msg: "Falta VITE_GEMINI_API_KEY no .env" };
  const puro = String(base64Foto||"").replace(/^data:[^;]+;base64,/, "");
  if (!puro) return { erro: "SEM_FOTO", msg: "Foto vazia" };
  const prompt = `Você é OCR de etiqueta de encomenda brasileira (Correios, Shopee, Mercado Livre, Amazon, Jadlog, etc).
Leia TODOS os textos visíveis. Retorne APENAS JSON, sem markdown:
{"nome":"","casa":"","empresa":"","rastreio":"","tipo":"Pacote|Caixa|Envelope|Sacola|Outros","texto":""}
Regras:
- nome = nome do DESTINATÁRIO (para quem vai, não o remetente). Pode estar como "Destinatário:", "Nome:", "Para:".
- casa = número da casa/apto no endereço do destinatário. Ex: "Rua X, 45" -> "45". Se for "Casa 13" -> "13".
- empresa = Correios, Shopee, Mercado Livre, Amazon, Jadlog, Loggi, etc. Se não achar, deixe "".
- rastreio = código com 2 letras + 9 números + 2 letras (ex BR123456789BR) OU código de barras. Se não achar, deixe "".
- texto = todo o texto que você conseguiu ler, junto.
Não invente nada. Campo que não achou = "".`;
  let ultimoErro = null;
  for (const modelo of MODELOS) {
    try {
      const ctrl = new AbortController(); const timer = setTimeout(()=>ctrl.abort(), 15000); // 10s por modelo, não trava a tela
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${GEMINI_KEY}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal,
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: "image/jpeg", data: puro } }] }] })
      }); clearTimeout(timer);
      const j = await res.json();
      if (!res.ok) {
        console.warn(`GEMINI ${modelo} falhou:`, j?.error?.message);
        ultimoErro = j?.error?.message || ("HTTP "+res.status);
        // 404 = modelo aposentado, 429/500/502/503 = Google lotado -> tenta o próximo modelo, não trava.
        // 400/401/403 = chave errada / sem permissão -> aí sim para e mostra.
        if ([400,404,429,500,502,503].includes(res.status) || String(ultimoErro).toLowerCase().includes('no longer available') || String(ultimoErro).toLowerCase().includes('not available')) { continue; } // aposentado OU lotado -> pula na hora
        return { erro: "GEMINI_" + res.status, msg: ultimoErro };
      }
      const txt = j.candidates?.[0]?.content?.parts?.[0]?.text || "";
      console.log(`GEMINI OK com ${modelo}:`, txt);
      const m = txt.match(/\{[\s\S]*\}/);
      if (!m) return { erro: "IA_NAO_LEU", msg: "IA respondeu sem JSON", raw: txt };
      const out = JSON.parse(m[0]);
      if (!out.rastreio && out.texto) {
        const r = String(out.texto).match(/[A-Z]{2}\d{9}[A-Z]{2}/);
        if (r) out.rastreio = r[0];
      }
      return out;
    } catch(e){ console.error(e); ultimoErro = String(e?.message||e); }
  }
  return { erro: "TODOS_MODELOS_FALHARAM", msg: ultimoErro || "Nenhum modelo respondeu" };
}
export function gerarCodigoArmario(){ return String(Math.floor(1000 + Math.random()*9000)); }
export function portinhasLivres(encomendas){ const ocupadas = (encomendas||[]).filter(e=>e.status==="aguardando" && e.local==="armario").map(e=>e.portinha); return ["01","02","03","04","05"].filter(p=>!ocupadas.includes(p)); }
export function textoWhatsApp(e, config){ let t = (config?.mensagem || "Olá [Nome], chegou uma encomenda da [Empresa] para você! Casa [Casa] - Código [CodigoArm] - Palavra-chave: [PalavraChave] - Retirada das [Inicio] às [Fim] - [Link]"); t = t.replace("[Nome]", e.nome||"").replace("[Empresa]", e.empresa||"").replace("[Casa]", e.casa||"").replace("[CodigoArm]", e.local==="armario" ? `Armário ${e.portinha} - Código ${e.codigoArmario}` : "Na Portaria").replace("[PalavraChave]", e.palavraChave||"").replace("[Inicio]", config?.horarioInicio||"08:00").replace("[Fim]", config?.horarioFim||"18:00").replace("[Link]", window.location.origin+"/?tela=morador"); return t; }
export function abrirWhatsApp(e, config){ const fone = (e.whats||"").replace(/\D/g,""); window.open(`https://wa.me/55${fone}?text=${encodeURIComponent(textoWhatsApp(e, config))}`, "_blank"); }
export function salvarPendenteOffline(encomenda){ const arr = JSON.parse(localStorage.getItem("mcp_pendentes_offline")||"[]"); arr.push({ ...encomenda, _pendenteEnvio:true, _criadoEm: new Date().toISOString() }); localStorage.setItem("mcp_pendentes_offline", JSON.stringify(arr)); }
