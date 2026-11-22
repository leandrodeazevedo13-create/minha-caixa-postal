import React, { useState, useEffect, useMemo } from 'react'
// ============================================================
// Morador.jsx - TELA UNICA DO MORADOR (separada da Portaria)
// Como usar no App.jsx:
//   import Morador from './pages/Morador.jsx'
//   // onde hoje voce renderiza <Portaria ... />
//   {tela === 'morador' ? <Morador dados={dados} setDados={setDados} onAdicionarMorador={...} onAtualizarEncomenda={...} /> : <Portaria ... />}
//   // ou direto pela URL: /?tela=morador  ->  App.jsx le o param e renderiza <Morador />
// Sem botao de Portaria aqui dentro - eh uma tela unica de interacao com o condominio.
// Login = telefone + senha (criada no 1o cadastro). 1o cadastro vai p/ ADM aprovar.
// Adicionar morador na mesma residencia tambem vai p/ ADM aprovar.
// ============================================================
function lerLS(chave, padrao){ try{ const v=localStorage.getItem(chave); return v ? JSON.parse(v) : padrao }catch(e){ return padrao } }
function salvarLS(chave, valor){ try{ localStorage.setItem(chave, JSON.stringify(valor)) }catch(e){} }
function corTipo(tipo){ const t=String(tipo||'').toLowerCase(); if(t.includes('carta')||t.includes('envelope')||t.includes('tal')) return '#0EA5E9'; if(t.includes('pacote')) return '#8B5CF6'; return '#F59E0B' }
function diasDesde(iso){ if(!iso) return 0; const d=new Date(iso); if(isNaN(d)) return 0; return Math.floor((Date.now()-d.getTime())/86400000) }
export default function Morador(props){
  const dadosBruto = props.dados || {}
  const moradoresBase = dadosBruto.moradores || lerLS('mcp_moradores', [])
  const encomendasBase = dadosBruto.encomendas || lerLS('mcp_encomendas', [])
  const ruasBase = dadosBruto.ruas || lerLS('mcp_ruas', ['Rua das Mangueiras','Rua das Pitangueiras','Rua dos Ipês'])
  const pendentesBase = dadosBruto.pendentesAprovacao || lerLS('mcp_pendentes_aprovacao', [])
  const configBase = { horarioInicio:'08:00', horarioFim:'18:00', chatLigado:true, ...(dadosBruto.config||{}) }
  const setDados = props.setDados || null
  // Espelho local: se o App.jsx nao salvar, o localStorage segura (mesma estrategia dos porteiros)
  const [moradoresLocal,setMoradoresLocal]=useState(moradoresBase)
  const [pendentesLocal,setPendentesLocal]=useState(pendentesBase)
  const [chatsLocal,setChatsLocal]=useState(()=>lerLS('mcp_chats', []))
  const moradores = useMemo(()=>{ const mapa=new Map(); [...moradoresBase, ...moradoresLocal].forEach(m=>{ if(m && m.id) mapa.set(String(m.id), m) }); return [...mapa.values()] }, [JSON.stringify(moradoresBase), JSON.stringify(moradoresLocal)])
  const encomendas = encomendasBase
  const ruas = ruasBase
  const pendentes = useMemo(()=>{ const mapa=new Map(); [...pendentesBase, ...pendentesLocal].forEach(m=>{ if(m && m.id) mapa.set(String(m.id), m) }); return [...mapa.values()] }, [JSON.stringify(pendentesBase), JSON.stringify(pendentesLocal)])
  const [tema,setTema]=useState(()=>{ try{ return localStorage.getItem('mcp_tema')||'escuro' }catch(e){ return 'escuro' } })
  const trocarTema=(t)=>{ setTema(t); try{ localStorage.setItem('mcp_tema', t) }catch(e){} }
  const escuro = tema==='escuro'
  const C = { bg: escuro?'#0f0f0f':'#f1f5f9', card: escuro?'#1a1a1a':'#ffffff', card2: escuro?'#222':'#f8fafc', texto: escuro?'#fff':'#111', sub: escuro?'#aaa':'#64748b', borda: escuro?'#333':'#e2e8f0', inputBg: escuro?'#000':'#fff', inputTexto: escuro?'#fff':'#111', modal: escuro?'#1a1a1a':'#ffffff', modalTexto: escuro?'#fff':'#111' }
  const inputSt = { width:'100%', padding:'10px 12px', borderRadius:10, border:'1px solid '+C.borda, background:C.inputBg, color:C.inputTexto, fontSize:14, boxSizing:'border-box' }
  // Sessao: quem esta logado fica salvo ate sair
  const [sessao,setSessao]=useState(()=>lerLS('mcp_morador_sessao', null))
  const [tela,setTela]=useState(()=>{ const s=lerLS('mcp_morador_sessao', null); return s ? 'principal' : 'login' })
  const [msg,setMsg]=useState('')
  useEffect(()=>{ if(!msg) return; const t=setTimeout(()=>setMsg(''),4000); return ()=>clearTimeout(t) },[msg])
  // Login
  const [loginTelefone,setLoginTelefone]=useState('')
  const [loginSenha,setLoginSenha]=useState('')
  const [mostrarSenha,setMostrarSenha]=useState(false)
  // 1o cadastro
  const [cadNome,setCadNome]=useState('')
  const [cadRua,setCadRua]=useState('')
  const [cadCasa,setCadCasa]=useState('')
  const [cadTelefone,setCadTelefone]=useState('')
  const [cadSenha,setCadSenha]=useState('')
  const [cadSenha2,setCadSenha2]=useState('')
  // Adicionar morador na mesma residencia (vai p/ ADM aprovar)
  const [addNome,setAddNome]=useState('')
  const [addTelefone,setAddTelefone]=useState('')
  const [addSenha,setAddSenha]=useState('')
  const [addRelacao,setAddRelacao]=useState('Familiar')
  // Chat
  const [chatInput,setChatInput]=useState('')
  const [aba,setAba]=useState('minhas') // minhas | chat | config
  const [fotoAmpliada,setFotoAmpliada]=useState(null)
  const [qrEncomenda,setQrEncomenda]=useState(null)
  const [manterConectado,setManterConectado]=useState(true)
  const [subAba,setSubAba]=useState('aguardando')
  const [mostrarAddMorador,setMostrarAddMorador]=useState(false) // aguardando | historico (dentro de Encomendas, igual protótipo)
  const gerarPayloadQRMulti=()=>{ try{ return JSON.stringify({ tipo:'MCP-RETIRADA', multi:true, morador: moradorLogado?.nome, casa: String(moradorLogado?.casa||''), endereco: moradorLogado?.endereco||'', condominio:'ubatuba-country', geradoEm: new Date().toISOString(), encomendas: minhasAguardando.map(e=>({ encomendaId:String(e.id), codigoArm:e.codigoArm, cod:e.cod, empresa:e.empresa, palavraChave:e.palavraChave||'' })) }) }catch(err){ return '' } }
  const gerarPayloadQR=(e)=>{ try{ return JSON.stringify({ tipo:'MCP-RETIRADA', encomendaId:String(e.id), codigoArm:e.codigoArm, cod:e.cod, empresa:e.empresa, morador: moradorLogado?.nome||e.morador, casa: String(moradorLogado?.casa||e.casa), endereco: moradorLogado?.endereco||e.endereco, palavraChave: e.palavraChave||'', condominio:'ubatuba-country', geradoEm: new Date().toISOString() }) }catch(err){ return '' } }
  const moradorLogado = sessao ? moradores.find(m=>String(m.id)===String(sessao.id)) || sessao : null
  const minhas = moradorLogado ? encomendas.filter(e=>e.morador===moradorLogado.nome || (String(e.casa)===String(moradorLogado.casa) && (e.endereco||'')===(moradorLogado.endereco||''))) : []
  const minhasAguardando = minhas.filter(e=>e.status==='aguardando')
  const minhasEntregues = minhas.filter(e=>e.status==='entregue')
  const moradoresDaMinhaCasa = moradorLogado ? moradores.filter(m=>(m.endereco||'')===(moradorLogado.endereco||'')) : []
  const [chatLidoAteMorador,setChatLidoAteMorador]=useState(()=>{ try{ const v=localStorage.getItem('mcp_chat_visto_morador'); return v?Number(v):0 }catch(e){ return 0 } })
  const meuChat = [...(props.chats||[]), ...chatsLocal].filter((c,i,arr)=> arr.findIndex(x=> String(x.id)===String(c.id) && x.texto===c.texto)===i).filter(c=> (c.de==='Portaria' && (!c.moradorId || c.moradorId===String(moradorLogado?.id) || c.morador===moradorLogado?.nome)) || c.moradorId===String(moradorLogado?.id) || c.morador===moradorLogado?.nome)
  const maxIdChatMorador = Math.max(0, ...meuChat.map(c=>Number(c.id)||0))
  useEffect(()=>{ try{ if(!localStorage.getItem('mcp_chat_visto_morador')){ setChatLidoAteMorador(maxIdChatMorador); localStorage.setItem('mcp_chat_visto_morador', String(maxIdChatMorador)) } }catch(e){} },[])
  useEffect(()=>{ if(aba==='chat'){ setChatLidoAteMorador(maxIdChatMorador); try{ localStorage.setItem('mcp_chat_visto_morador', String(maxIdChatMorador)) }catch(e){} } },[aba, maxIdChatMorador])
  const chatNaoLidasMorador = meuChat.filter(c=>c.de==='Portaria' && (Number(c.id)||0) > chatLidoAteMorador)
  const enviarParaAprovacao=(novo)=>{
    // 1) Tenta o App.jsx (Firebase / estado global) - eh onde o ADM aprova em Portaria.jsx
    if(props.onAdicionarMoradorPendente) props.onAdicionarMoradorPendente(novo)
    else if(setDados) setDados(prev=>{ const base=prev||dadosBruto; return { ...base, pendentesAprovacao:[...(base.pendentesAprovacao||[]), novo] } })
    // 2) Espelho local - se o App nao salvar, nao perde o cadastro
    const novaLista=[...pendentesLocal, novo]; setPendentesLocal(novaLista); salvarLS('mcp_pendentes_aprovacao', novaLista)
  }
  const fazerLogin=()=>{
    const tel = loginTelefone.replace(/\D/g,'')
    if(!tel || !loginSenha){ setMsg('Digite telefone e senha.'); return }
    const achado = moradores.find(m=>(m.whats||'').replace(/\D/g,'')===tel)
    if(!achado){ setMsg('Telefone não encontrado. Se é seu primeiro acesso, faça o cadastro abaixo.'); return }
    if((achado.senha||'')!==loginSenha){ setMsg('Senha incorreta. Fala com a portaria se esqueceu.'); return }
    if(achado.aprovado===false){ setMsg('Seu cadastro ainda está aguardando aprovação do ADM. Aguarde um pouco e tente de novo.'); return }
    setSessao(achado); salvarLS('mcp_morador_sessao', achado); setTela('principal'); setAba('minhas'); setMsg('Bem-vindo, '+achado.nome.split(' ')[0]+'!')
  }
  const fazerCadastro=()=>{
    if(!cadNome.trim()){ setMsg('Digite seu nome completo.'); return }
    if(!cadRua){ setMsg('Selecione sua rua (a lista é a que a portaria cadastrou).'); return }
    if(!cadCasa.trim()){ setMsg('Digite sua casa / apto.'); return }
    if(cadTelefone.replace(/\D/g,'').length < 10){ setMsg('Digite um telefone / WhatsApp válido.'); return }
    if(cadSenha.length < 4){ setMsg('Crie uma senha com no mínimo 4 dígitos.'); return }
    if(cadSenha!==cadSenha2){ setMsg('As senhas não conferem.'); return }
    const enderecoFinal = cadRua.trim()+' '+cadCasa.trim()
    const jaExiste = moradores.find(m=>(m.whats||'').replace(/\D/g,'')===cadTelefone.replace(/\D/g,''))
    if(jaExiste){ setMsg('Esse telefone já tem cadastro. Faça login com ele.'); return }
    const jaPendente = pendentes.find(m=>(m.whats||'').replace(/\D/g,'')===cadTelefone.replace(/\D/g,''))
    if(jaPendente){ setMsg('Você já enviou cadastro e está aguardando aprovação do ADM.'); return }
    const novo = { id: Date.now(), nome: cadNome.trim(), rua: cadRua.trim(), casa: cadCasa.trim(), whats: cadTelefone.trim(), endereco: enderecoFinal, senha: cadSenha, aprovado:false, origem:'morador-1o-acesso', dataCadastro: new Date().toISOString() }
    enviarParaAprovacao(novo)
    setMsg('✅ Cadastro enviado! Aguarde o ADM aprovar. Quando aprovar, você entra com telefone + senha.')
    setCadNome(''); setCadRua(''); setCadCasa(''); setCadTelefone(''); setCadSenha(''); setCadSenha2('')
    setTela('login')
  }
  const adicionarMoradorNaCasa=()=>{
    if(!moradorLogado){ setMsg('Faça login primeiro.'); return }
    if(!addNome.trim()){ setMsg('Digite o nome de quem mora com você.'); return }
    if(addTelefone.replace(/\D/g,'').length < 10){ setMsg('Digite o telefone dele(a).'); return }
    if(addSenha.length < 4){ setMsg('Crie uma senha (mínimo 4 dígitos) pra ele(a) entrar.'); return }
    const jaExiste = moradores.find(m=>(m.whats||'').replace(/\D/g,'')===addTelefone.replace(/\D/g,''))
    if(jaExiste){ setMsg('Esse telefone já tem cadastro.'); return }
    const novo = { id: Date.now(), nome: addNome.trim(), rua: moradorLogado.rua, casa: moradorLogado.casa, whats: addTelefone.trim(), endereco: moradorLogado.endereco, senha: addSenha, aprovado:false, origem:'morador-adicionou', indicadoPor: moradorLogado.nome, relacao: addRelacao, dataCadastro: new Date().toISOString() }
    enviarParaAprovacao(novo)
    setMsg('✅ '+addNome.trim()+' enviado para o ADM aprovar. Quando aprovar, ele(a) entra com o próprio telefone + senha.')
    setAddNome(''); setAddTelefone(''); setAddSenha(''); setAddRelacao('Familiar')
  }
  const enviarChat=()=>{
    if(!chatInput.trim() || !moradorLogado) return
    const nova = { id: Date.now(), de:'Morador', morador: moradorLogado.nome, moradorId: String(moradorLogado.id), casa: moradorLogado.casa, texto: chatInput.trim(), hora: new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}), data: new Date().toISOString() }
    const novaLista=[...chatsLocal, nova]; setChatsLocal(novaLista); salvarLS('mcp_chats', novaLista)
    if(props.onEnviarChat) props.onEnviarChat(nova)
    setChatInput(''); setMsg('Mensagem enviada para a portaria.')
  }
  const sair=()=>{ setSessao(null); try{ localStorage.removeItem('mcp_morador_sessao') }catch(e){}; setTela('login'); setLoginTelefone(''); setLoginSenha(''); setMsg('Você saiu. Até logo!') }
  // ===== LOGIN / 1o CADASTRO =====
  if(tela==='login' || tela==='cadastro'){
    return (
      <div style={{background:C.bg,color:C.texto,minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
        <div style={{maxWidth:460,width:'100%'}}>
          <div style={{textAlign:'center',marginBottom:16}}><div style={{width:64,height:64,margin:'0 auto',borderRadius:16,background:'linear-gradient(135deg,#7c3aed,#2563eb)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:32}}>📦</div><h1 style={{margin:'10px 0 2px'}}>Minha Caixa Postal</h1><span style={{fontSize:11,background:'#222',border:'1px solid #333',padding:'3px 10px',borderRadius:20,color:'#aaa'}}>Exclusivo para Moradores</span></div>
          {msg && <div className="toast">{msg}</div>}
          {tela==='login' ? (
            <div className="card" style={{background:C.card,color:C.texto}}>
              <h2 style={{marginTop:0}}>Bem-vindo de volta</h2><p style={{color:C.sub,fontSize:13,marginTop:-6}}>Acompanhe suas encomendas, autorize retiradas e fale com a portaria.</p>
              <label>Telefone ou e-mail cadastrado</label><input style={inputSt} value={loginTelefone} onChange={e=>setLoginTelefone(e.target.value)} placeholder="DDD + número" />
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><label>Senha de acesso</label><button className="btn-small" style={{background:'none',color:'#7c9cff',padding:0}} onClick={()=>setMsg('Esqueceu a senha? Fala com a portaria que ela redefine pra você.')}>Esqueci a senha</button></div><div style={{display:'flex',gap:8}}><input style={{...inputSt,flex:1}} type={mostrarSenha?'text':'password'} value={loginSenha} onChange={e=>setLoginSenha(e.target.value)} placeholder="Sua senha" /><button className="btn-small" onClick={()=>setMostrarSenha(!mostrarSenha)}>{mostrarSenha?'🙈':'👁'}</button></div>
              <label style={{display:'flex',gap:8,alignItems:'center',fontSize:13,cursor:'pointer'}}><input type="checkbox" checked={manterConectado} onChange={e=>setManterConectado(e.target.checked)} /> Manter conectado neste aparelho</label>
              <button className="btn-primary" style={{background:'linear-gradient(90deg,#7c3aed,#2563eb)',padding:'14px'}} onClick={fazerLogin}>Entrar no App →</button>
              <button className="btn-ghost" style={{width:'100%',marginTop:10}} onClick={()=>setTela('cadastro')}>Primeiro acesso? Solicite liberação na portaria</button>
              <p style={{fontSize:12,color:C.sub,textAlign:'center'}}>Sem cadastro? A portaria te cadastra ou você faz aqui — vai pra aprovação do ADM.</p>
            </div>
          ) : (
            <div className="card" style={{background:C.card,color:C.texto}}>
              <h2 style={{marginTop:0}}>Primeiro acesso — seu cadastro</h2><p style={{color:C.sub,fontSize:13,marginTop:-6}}>Preencha e envie. O ADM aprova e aí você entra com telefone + senha.</p>
              <label>Nome completo *</label><input style={inputSt} value={cadNome} onChange={e=>setCadNome(e.target.value)} placeholder="Seu nome completo" />
              <label>Rua * — só as ruas cadastradas pela portaria</label><select style={inputSt} value={cadRua} onChange={e=>setCadRua(e.target.value)}><option value="">Selecione sua rua</option>{ruas.map(r=><option key={r} value={r}>{r}</option>)}</select>
              <label>Casa / Apto *</label><input style={inputSt} value={cadCasa} onChange={e=>setCadCasa(e.target.value)} placeholder="Ex: 45" />
              {cadRua && cadCasa && <div style={{background: escuro?'#222':'#eef2ff',padding:10,borderRadius:10,fontSize:13}}>Endereço que vai ficar: <b>{cadRua} {cadCasa}</b></div>}
              <label>Telefone / WhatsApp * — vai ser seu login</label><input style={inputSt} value={cadTelefone} onChange={e=>setCadTelefone(e.target.value)} placeholder="DDD + número" />
              <label>Crie uma senha * — mínimo 4 dígitos</label><input style={inputSt} type="password" value={cadSenha} onChange={e=>setCadSenha(e.target.value)} placeholder="Ex: 1234" />
              <label>Repita a senha *</label><input style={inputSt} type="password" value={cadSenha2} onChange={e=>setCadSenha2(e.target.value)} placeholder="Repita a senha" />
              <button className="btn-primary" onClick={fazerCadastro}>Enviar cadastro para aprovação do ADM</button>
              <button className="btn-ghost" style={{width:'100%',marginTop:10}} onClick={()=>setTela('login')}>← Já tenho cadastro — fazer login</button>
            </div>
          )}
          <div style={{textAlign:'center',marginTop:12}}><button className="btn-small" onClick={()=>trocarTema(escuro?'claro':'escuro')}>{escuro?'☀️ Claro':'🌙 Escuro'}</button></div>
        </div>
      </div>
    )
  }
  // ===== PRINCIPAL DO MORADOR =====
  return (
    <div style={{background:C.bg,color:C.texto,minHeight:'100vh',padding:16}}>
      <div style={{maxWidth:720,margin:'0 auto'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:8}}>
          <div><p style={{color:C.sub,margin:0,fontSize:13}}>Olá, {moradorLogado?.nome?.split(' ')[0]}</p><h1 style={{margin:'2px 0'}}>Olá, {moradorLogado?.nome}</h1><p style={{color:C.sub,margin:0,fontSize:13}}>🏠 {moradorLogado?.endereco} • Casa {moradorLogado?.casa}</p></div>
          <div style={{display:'flex',gap:8}}><button className="btn-ghost" onClick={()=>trocarTema(escuro?'claro':'escuro')}>{escuro?'☀️ Claro':'🌙 Escuro'}</button><button className="btn-ghost" onClick={sair}>🚪 Sair</button></div>
        </div>
        {msg && <div className="toast">{msg}</div>}
        <div style={{display:'flex',gap:8,margin:'12px 0',flexWrap:'wrap'}}>
          <button className={aba==='minhas'?'btn-primary':'btn-ghost'} style={{flex:1}} onClick={()=>setAba('minhas')}>📦 Minhas encomendas ({minhasAguardando.length})</button>
          <button className={aba==='chat'?'btn-primary':'btn-ghost'} style={{flex:1}} onClick={()=>setAba('chat')}>💬 Chat com portaria{chatNaoLidasMorador.length>0 && aba!=='chat' ? ' ✉️ '+chatNaoLidasMorador.length : ''}</button>
          <button className={aba==='config'?'btn-primary':'btn-ghost'} style={{flex:1}} onClick={()=>setAba('config')}>⚙ Minha casa</button>
        </div>
        {aba==='minhas' && (<div>
          <div style={{background:'linear-gradient(135deg,#7c3aed,#2563eb)',color:'#fff',borderRadius:16,padding:18,marginBottom:12}}><span style={{fontSize:11,background:'rgba(255,255,255,0.2)',padding:'3px 10px',borderRadius:20}}>Aguardando na Portaria</span><h2 style={{margin:'10px 0 4px'}}>Você tem {minhasAguardando.length} encomenda{minhasAguardando.length===1?'':'s'}<br/>pronta{minhasAguardando.length===1?'':'s'} para retirada</h2><p style={{margin:0,fontSize:13,opacity:0.85}}>Portaria Central • Caixa Postal • {moradorLogado?.endereco} • Casa {moradorLogado?.casa}</p>{minhasAguardando.length>0 && <button style={{marginTop:14,background:'#fff',color:'#111',border:0,padding:'12px 16px',borderRadius:10,fontWeight:700,width:'100%',cursor:'pointer'}} onClick={()=>setQrEncomenda({__multi:true})}>📷 Gerar QR Code de Retirada</button>}</div>
          <div style={{display:'flex',gap:8,marginBottom:12}}><button className={subAba==='aguardando'?'btn-primary':'btn-ghost'} style={{flex:1}} onClick={()=>setSubAba('aguardando')}>Aguardando {minhasAguardando.length}</button><button className={subAba==='historico'?'btn-primary':'btn-ghost'} style={{flex:1}} onClick={()=>setSubAba('historico')}>Histórico Retiradas {minhasEntregues.length}</button></div>
          {subAba==='aguardando' ? (<div>
          <div className="card" style={{background:C.card,color:C.texto}}><b>Aguardando retirada: {minhasAguardando.length}</b> • Já retiradas: {minhasEntregues.length} • Retirada das {configBase.horarioInicio} às {configBase.horarioFim}</div>
          <h3>📦 Aguardando retirada</h3>
          {minhasAguardando.length===0 && <p>Nenhuma encomenda aguardando 🎉</p>}
          {minhasAguardando.map(e=>(<div key={e.id} className="item" style={{display:'flex',gap:12,alignItems:'center',background:C.card2}}><div style={{width:48,height:48,borderRadius:12,background:corTipo(e.tipo),color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,cursor:'pointer',fontSize:20}} onClick={()=>setFotoAmpliada(e)}>📦</div><div style={{flex:1}}><b>{e.empresa}</b><p style={{margin:'2px 0',fontSize:13,color:C.sub}}>{e.codigoArm} • {e.cod||''} • Pacote {e.tamanho}</p><p style={{margin:0,fontSize:12,color:C.sub}}>Chegou {e.horaChegada} {diasDesde(e.data||e.dataCadastro)>=3?`• ⚠️ há ${diasDesde(e.data||e.dataCadastro)} dias`:''} • Palavra-chave: <b>{e.palavraChave||'—'}</b></p><button className="btn-small" style={{background:'#1e5eff',color:'#fff',marginTop:6}} onClick={()=>setQrEncomenda(e)}>📷 Mostrar QR</button></div></div>))}
          </div>) : (<div>
          <h3>✅ Histórico Retiradas</h3>
          {minhasEntregues.length===0 && <p>Nenhuma retirada ainda.</p>}
          {minhasEntregues.map(e=>(<div key={e.id} className="item" style={{display:'flex',gap:12,alignItems:'center',background:C.card2}}><div style={{width:40,height:40,borderRadius:20,background:'#16a34a',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>✓</div><div style={{flex:1}}><b>{e.empresa}</b> <span style={{fontSize:11,background:'#16a34a',color:'#fff',padding:'2px 8px',borderRadius:10}}>Retirado</span><p style={{margin:'2px 0',fontSize:13,color:C.sub}}>{e.codigoArm} • {e.cod||''} • Pacote {e.tamanho}</p><p style={{margin:0,fontSize:12,color:C.sub}}>Retirado em {e.dataRetirou} às {e.horaRetirou} • Por: {e.quemRetirou}</p></div></div>))}
          </div>)}
          <h3 style={{display:'none'}}>✅ Já retiradas</h3>

        </div>)}
        {aba==='chat' && (<div className="card" style={{background:C.card,color:C.texto}}><h2 style={{marginTop:0}}>💬 Chat com a portaria</h2>{!configBase.chatLigado && <p style={{color:'#ffcc00'}}>Chat desligado pela portaria no momento.</p>}{meuChat.length===0 && <p>Nenhuma mensagem ainda. Manda um oi pra portaria 👋</p>}{meuChat.map(c=>(<div key={c.id} className="item" style={{background:C.card2}}><b>{c.de==='Morador'?'Você':c.de}:</b> {c.texto} <span style={{fontSize:11,color:C.sub}}>• {c.hora||''}</span></div>))}<input style={inputSt} value={chatInput} onChange={e=>setChatInput(e.target.value)} placeholder="Digite sua mensagem para a portaria..." /><button className="btn-primary" onClick={enviarChat}>Enviar</button></div>)}
        {aba==='config' && (<div className="card" style={{background:C.card,color:C.texto}}><h2 style={{marginTop:0}}>⚙ Minha casa</h2><p><b>{moradorLogado?.nome}</b> • {moradorLogado?.endereco} • Casa {moradorLogado?.casa} • {moradorLogado?.whats}</p><h3>👥 Quem mora aqui ({moradoresDaMinhaCasa.length})</h3>{moradoresDaMinhaCasa.map(m=>(<p key={m.id}>• {m.nome} • {m.whats} {m.id===moradorLogado?.id?'(você)':''}</p>))}<button className="btn-ghost" style={{width:'100%',marginTop:12}} onClick={()=>setMostrarAddMorador(!mostrarAddMorador)}>{mostrarAddMorador?'▲ Ocultar':'➕ Adicionar morador nesta casa'}</button>{mostrarAddMorador && (<><h3>➕ Adicionar morador nesta residência</h3><p style={{fontSize:13,color:C.sub}}>Ele(a) vai usar o próprio telefone + senha pra entrar. O ADM precisa aprovar antes.</p><label>Nome completo *</label><input style={inputSt} value={addNome} onChange={e=>setAddNome(e.target.value)} placeholder="Nome de quem mora com você" /><label>Telefone / WhatsApp * — vai ser o login dele(a)</label><input style={inputSt} value={addTelefone} onChange={e=>setAddTelefone(e.target.value)} placeholder="DDD + número" /><label>Senha pra ele(a) — mínimo 4 dígitos *</label><input style={inputSt} type="password" value={addSenha} onChange={e=>setAddSenha(e.target.value)} placeholder="Ex: 1234" /><label>Relação com você</label><select style={inputSt} value={addRelacao} onChange={e=>setAddRelacao(e.target.value)}><option>Familiar</option><option>Cônjuge</option><option>Filho(a)</option><option>Pai / Mãe</option><option>Funcionário / Caseiro</option><option>Outro</option></select><div style={{background: escuro?'#222':'#eef2ff',padding:10,borderRadius:10,fontSize:13}}>Endereço que vai ficar: <b>{moradorLogado?.endereco}</b> (mesma casa que você — não dá pra trocar)</div><button className="btn-primary" onClick={adicionarMoradorNaCasa}>Enviar para aprovação do ADM</button></>)}<p style={{fontSize:13,color:C.sub}}>Preenche aqui que vai para a administração aprovar. Endereço travado na sua casa.</p><h3 style={{marginTop:20}}>🔐 Minha senha</h3><p style={{fontSize:13,color:C.sub}}>Pra trocar a senha, fala com a portaria. Ela redefine pra você.</p><button className="btn-ghost" style={{width:'100%'}} onClick={sair}>🚪 Sair da minha conta</button></div>)}
        <style>{`@keyframes piscarChat{ 0%,100%{ opacity:1 } 50%{ opacity:0.35 } } .chat-piscando{ animation:piscarChat 1s infinite; }`}</style>
        <div style={{position:'fixed',bottom:0,left:0,right:0,background: escuro?'#111':'#fff',borderTop:'1px solid '+C.borda,display:'flex',justifyContent:'space-around',padding:'8px 0',zIndex:50}}><button style={{background:'none',border:0,color: aba==='minhas'?'#7c3aed':C.sub,cursor:'pointer'}} onClick={()=>setAba('minhas')}>📦<br/><span style={{fontSize:11}}>Encomendas</span></button><button style={{background:'none',border:0,color: aba==='config'?'#7c3aed':C.sub,cursor:'pointer'}} onClick={()=>setAba('config')}>🏠<br/><span style={{fontSize:11}}>Residência</span></button><button style={{background:'none',border:0,color: aba==='chat'?'#7c3aed':C.sub,cursor:'pointer',animation: (chatNaoLidasMorador.length>0 && aba!=='chat') ? 'piscarChat 1s infinite' : 'none'}} onClick={()=>setAba('chat')}>💬{chatNaoLidasMorador.length>0 && aba!=='chat' ? ' ✉️ '+chatNaoLidasMorador.length : ''}<br/><span style={{fontSize:11}}>Chat Portaria</span></button></div>
        <div style={{height:60}}></div>
        {qrEncomenda && (<div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.9)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:16}} onClick={()=>setQrEncomenda(null)}><div style={{background:'#fff',color:'#111',padding:20,borderRadius:16,maxWidth:420,width:'100%',textAlign:'center'}} onClick={e=>e.stopPropagation()}><h2 style={{margin:'0 0 4px'}}>📷 Mostre na portaria</h2><p style={{fontSize:13,color:'#555',margin:'0 0 12px'}}>A portaria lê o QR, confere seus dados e confirma a entrega.</p><img src={'https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=10&data='+encodeURIComponent(qrEncomenda.__multi ? gerarPayloadQRMulti() : gerarPayloadQR(qrEncomenda))} alt="QR para retirar" style={{width:280,height:280,borderRadius:12,border:'2px solid #111'}} /><p style={{margin:'12px 0 2px'}}><b>{qrEncomenda.__multi ? (minhasAguardando.length+' encomendas para retirar') : (qrEncomenda.codigoArm+' • '+qrEncomenda.empresa)}</b></p><p style={{margin:0,fontSize:13,color:'#555'}}>{moradorLogado?.nome} • {moradorLogado?.endereco} • Casa {moradorLogado?.casa}</p><p style={{margin:'6px 0 0',fontSize:14}}>{qrEncomenda.__multi ? minhasAguardando.map(e=>e.codigoArm+' • '+e.empresa+' • '+e.palavraChave).join('  |  ') : ('Palavra-chave: ')}<b>{qrEncomenda.__multi ? '' : (qrEncomenda.palavraChave||'—')}</b></p><p style={{fontSize:12,color:'#888'}}>Se o QR não ler, fala a palavra-chave que a portaria confirma do mesmo jeito.</p><button className="btn-small" style={{marginTop:12}} onClick={()=>setQrEncomenda(null)}>Fechar</button></div></div>)}
        {fotoAmpliada && (<div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.85)',zIndex:999,display:'flex',alignItems:'center',justifyContent:'center',padding:16}} onClick={()=>setFotoAmpliada(null)}><div style={{background:C.modal,color:C.modalTexto,padding:16,borderRadius:14,maxWidth:600,width:'100%'}} onClick={e=>e.stopPropagation()}><b>{fotoAmpliada.codigoArm} • {fotoAmpliada.morador}</b>{fotoAmpliada.foto && !String(fotoAmpliada.foto).startsWith('blob:') ? <img src={fotoAmpliada.foto} alt="" style={{width:'100%',borderRadius:12,marginTop:12}} /> : <div style={{background:'#1e5eff',color:'#fff',padding:24,borderRadius:12,marginTop:12,textAlign:'center',fontSize:32,fontWeight:900}}>{fotoAmpliada.codigoArm}</div>}<button className="btn-small" style={{marginTop:12}} onClick={()=>setFotoAmpliada(null)}>Fechar</button></div></div>)}
      </div>
    </div>
  )
}
