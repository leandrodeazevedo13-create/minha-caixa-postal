import { useEffect, useRef, useState } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from './firebase.js'
import Portaria from './pages/Portaria.jsx'
import Morador from './pages/Morador.jsx'

import {
  MORADORES_INICIAIS,
  ENCOMENDAS_INICIAIS,
  RUAS_INICIAIS,
  CONDOMINIO_UNICO,
} from './store.jsx'

export default function App() {
  const [tela, setTela] = useState(()=>{ try{ const v=new URLSearchParams(window.location.search).get('tela'); if(v==='morador'||v==='portaria'||v==='inicio') return v; const salvo=localStorage.getItem('mcp_tela'); if(salvo==='morador'||salvo==='portaria'||salvo==='inicio') return salvo; return 'portaria' }catch(e){ return 'portaria' } })
  const primeiroRender = useRef(true)
  const [moradores, setMoradores] = useState([])
  const [encomendas, setEncomendas] = useState([])
  const [ruas, setRuas] = useState(RUAS_INICIAIS)
  const [pendentesAprovacao, setPendentesAprovacao] = useState([])
  const [porteiros, setPorteiros] = useState([])
  const [chats, setChats] = useState([])
  const [config, setConfig] = useState({ horarioInicio:'08:00', horarioFim:'18:00', descanso:'5 min', chatLigado:true, mensagem:'Olá [Nome], chegou uma encomenda da [Empresa] para você! Casa [Casa] - Código [CodigoArm] - Palavra-chave: [PalavraChave] - Retirada das [Inicio] às [Fim] - [Link]' })
  const [carregando, setCarregando] = useState(true)
  const [erroFirebase, setErroFirebase] = useState('')
  // --- Ícone vivo: badge no ícone instalado + favicon da aba + título ---
  // Firestore onSnapshot já é tempo real (<1s). Isso aqui é só o reflexo visual:
  // tem encomenda = bandeirinha pra cima + badge com a quantidade. Sem encomenda = bandeirinha pra baixo.
  const aguardandoTotal = encomendas.filter((e) => e.status === 'aguardando').length
  useEffect(() => {
    try {
      const ehMorador = tela === 'morador' || new URLSearchParams(window.location.search).get('tela') === 'morador'
      const tituloBase = ehMorador ? 'Minha Caixa Postal — Morador' : 'Minha Caixa Postal — Portaria'
      document.title = aguardandoTotal > 0 ? `(${aguardandoTotal}) 📦 ${tituloBase}` : tituloBase
      // Badge no ícone instalado (Android/Chrome). iPhone ignora, mas não quebra.
      if ('setAppBadge' in navigator) {
        if (aguardandoTotal > 0) navigator.setAppBadge(aguardandoTotal)
        else if ('clearAppBadge' in navigator) navigator.clearAppBadge()
      }
      // Ícone por tela: morador = casinha laranja, portaria = guarita azul
      // Troca o manifest também, pra cada um instalar o app com o ícone certo
      let link = document.querySelector("link[rel~='icon']")
      if (!link) { link = document.createElement('link'); link.rel = 'icon'; link.type = 'image/png'; document.head.appendChild(link) }
      link.href = ehMorador ? '/icon-morador-192.png' : '/icon-portaria-192.png'
      let man = document.querySelector("link[rel='manifest']")
      if (man) man.href = ehMorador ? '/manifest-morador.webmanifest' : '/manifest-portaria.webmanifest'
    } catch (e) {}
  }, [aguardandoTotal, tela])
  // --- Atualização automática de segurança (fallback do tempo real) ---
  // O onSnapshot já atualiza na hora. Esse intervalo de 5s é só rede de segurança:
  // se a aba ficou em segundo plano / internet caiu e voltou, força o navegador a
  // revalidar o manifest + checar se tem versão nova do app instalada.
  useEffect(() => {
    const t = setInterval(() => {
      try {
        if (document.visibilityState === 'visible' && navigator.onLine) {
          fetch('/manifest.webmanifest', { cache: 'no-cache' }).catch(() => {})
        }
      } catch (e) {}
    }, 5000)
    const aoVoltar = () => { try { if (document.visibilityState === 'visible') window.dispatchEvent(new Event('mcp-precisa-atualizar')) } catch (e) {} }
    document.addEventListener('visibilitychange', aoVoltar)
    window.addEventListener('online', aoVoltar)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', aoVoltar); window.removeEventListener('online', aoVoltar) }
  }, [])

  // Mantem URL + localStorage em sync com a tela (pra o Portaria.jsx nao brigar)
  // Pula a 1a montagem: senao ele reescrevia ?tela=morador para ?tela=portaria antes de ler
  useEffect(() => {
    if (primeiroRender.current) { primeiroRender.current = false; return }
    try {
      localStorage.setItem('mcp_tela', tela)
      const url = new URL(window.location.href)
      url.searchParams.set('tela', tela)
      window.history.replaceState({}, '', url.toString())
    } catch (e) {}
  }, [tela])

  useEffect(() => {
    const ref = doc(db, 'condominios', 'ubatuba-country')
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const d = snap.data()
          setMoradores(d.moradores || MORADORES_INICIAIS)
          setEncomendas(d.encomendas || ENCOMENDAS_INICIAIS)
          setRuas(d.ruas || RUAS_INICIAIS)
          setPendentesAprovacao(d.pendentesAprovacao || [])
          setPorteiros(d.porteiros || [])
          setChats(d.chats || [])
          if (d.config) setConfig((c) => ({ ...c, ...d.config }))
        } else {
          setDoc(ref, {
            moradores: MORADORES_INICIAIS,
            encomendas: ENCOMENDAS_INICIAIS,
            ruas: RUAS_INICIAIS,
            pendentesAprovacao: [],
            porteiros: [],
            chats: [],
            config: { horarioInicio:'08:00', horarioFim:'18:00', descanso:'5 min', chatLigado:true, mensagem:'Olá [Nome], chegou uma encomenda da [Empresa] para você! Casa [Casa] - Código [CodigoArm] - Palavra-chave: [PalavraChave] - Retirada das [Inicio] às [Fim] - [Link]' },
            condominio: CONDOMINIO_UNICO,
            atualizadoEm: new Date().toISOString(),
          })
        }
        setCarregando(false)
      },
      (err) => {
        console.error(err)
        setErroFirebase('Não consegui conectar no Firebase. Verifique o .env e as regras do Firestore.')
        setMoradores(MORADORES_INICIAIS)
        setEncomendas(ENCOMENDAS_INICIAIS)
        setCarregando(false)
      }
    )
    return () => unsub()
  }, [])

  const salvarNoFirebase = async (novosMoradores, novasEncomendas, novasRuas, novosPendentes, novosPorteiros, novosChats, novaConfig) => {
    try {
      await setDoc(doc(db, 'condominios', 'ubatuba-country'), {
        moradores: novosMoradores ?? moradores,
        encomendas: novasEncomendas ?? encomendas,
        ruas: novasRuas ?? ruas,
        pendentesAprovacao: novosPendentes ?? pendentesAprovacao,
        porteiros: novosPorteiros ?? porteiros,
        chats: novosChats ?? chats,
        config: novaConfig ?? config,
        condominio: CONDOMINIO_UNICO,
        atualizadoEm: new Date().toISOString(),
      })
    } catch (e) {
      console.error('Erro ao salvar no Firebase', e)
    }
  }

  const adicionarEncomenda = (nova) => {
    const novas = [...encomendas, nova]
    setEncomendas(novas)
    salvarNoFirebase(moradores, novas, ruas)
  }

  const atualizarEncomenda = (id, patch) => {
    const novas = encomendas.map((e) => (e.id === id ? { ...e, ...patch } : e))
    setEncomendas(novas)
    salvarNoFirebase(moradores, novas, ruas)
  }

  const adicionarMorador = (novo) => {
    // Se vier com aprovado:false, vai pra pendentes (nao entra direto na lista)
    if (novo && novo.aprovado === false) { adicionarMoradorPendente(novo); return }
    const novos = [...moradores, novo]
    setMoradores(novos)
    salvarNoFirebase(novos, encomendas, ruas)
  }

  const atualizarMorador = (id, patch) => {
    const novos = moradores.map((m) => (m.id === id ? { ...m, ...patch } : m))
    setMoradores(novos)
    salvarNoFirebase(novos, encomendas, ruas)
  }

  const excluirMorador = (id) => {
    const novos = moradores.filter((m) => m.id !== id)
    setMoradores(novos)
    salvarNoFirebase(novos, encomendas, ruas)
  }

  // --- Pendentes de aprovacao (1o cadastro do Morador + adicionar na casa) ---
  const adicionarMoradorPendente = (novo) => {
    if (pendentesAprovacao.some((p) => String(p.id) === String(novo.id))) return
    if (moradores.some((m) => (m.whats || '') === (novo.whats || ''))) return
    const novos = [...pendentesAprovacao, novo]
    setPendentesAprovacao(novos)
    salvarNoFirebase(moradores, encomendas, ruas, novos)
  }

  const aprovarMoradorPendente = (id) => {
    const alvo = pendentesAprovacao.find((p) => String(p.id) === String(id))
    if (!alvo) return
    const novosPendentes = pendentesAprovacao.filter((p) => String(p.id) !== String(id))
    const novosMoradores = [...moradores, { ...alvo, aprovado: true }]
    setPendentesAprovacao(novosPendentes)
    setMoradores(novosMoradores)
    salvarNoFirebase(novosMoradores, encomendas, ruas, novosPendentes)
  }

  const recusarMoradorPendente = (id) => {
    const novos = pendentesAprovacao.filter((p) => String(p.id) !== String(id))
    setPendentesAprovacao(novos)
    salvarNoFirebase(moradores, encomendas, ruas, novos)
  }

  // setDados generico - o Portaria.jsx chama isso pra varias coisas (ruas, config, porteiros, etc.)
  const setDados = (novoOuFn) => {
    const dadosAtuais = { moradores, encomendas, ruas, pendentesAprovacao, porteiros, chats, config, condominio: CONDOMINIO_UNICO, associacao: 'Ubatuba Country' }
    const next = typeof novoOuFn === 'function' ? novoOuFn(dadosAtuais) : novoOuFn
    if (!next) return
    if (next.moradores) setMoradores(next.moradores)
    if (next.encomendas) setEncomendas(next.encomendas)
    if (next.ruas) setRuas(next.ruas)
    if (next.pendentesAprovacao) setPendentesAprovacao(next.pendentesAprovacao)
    if (next.porteiros) setPorteiros(next.porteiros)
    if (next.chats) setChats(next.chats)
    if (next.config) setConfig(next.config)
    salvarNoFirebase(next.moradores, next.encomendas, next.ruas, next.pendentesAprovacao, next.porteiros, next.chats, next.config)
  }

  if (carregando) {
    return (
      <div style={{ padding: 40, color: '#fff', background: '#111', minHeight: '100vh' }}>
        <h2>📦 Minha Caixa Postal</h2>
        <p>Conectando no Firebase...</p>
      </div>
    )
  }

  const dados = {
    moradores,
    encomendas,
    ruas,
    pendentesAprovacao,
    porteiros,
    chats,
    config,
    condominio: CONDOMINIO_UNICO,
    associacao: 'Ubatuba Country',
    porteiro: porteiros[0]?.nome || 'Porteiro',
  }

  const propsComuns = {
    dados,
    setDados,
    moradores,
    encomendas,
    ruas,
    pendentesAprovacao,
    porteiros,
    chats,
    config,
    condominio: CONDOMINIO_UNICO,
    associacao: 'Ubatuba Country',
    onAdicionarEncomenda: adicionarEncomenda,
    onAtualizarEncomenda: atualizarEncomenda,
    onAdicionarMorador: adicionarMorador,
    onAtualizarMorador: atualizarMorador,
    onExcluirMorador: excluirMorador,
    onRemoverMorador: excluirMorador,
    onAdicionarMoradorPendente: adicionarMoradorPendente,
    onAprovarMoradorPendente: aprovarMoradorPendente,
    onRecusarMoradorPendente: recusarMoradorPendente,
    onSalvarRuas: (novasRuas) => {
      setRuas(novasRuas)
      salvarNoFirebase(moradores, encomendas, novasRuas)
    },
    onEnviarChat: (nova) => {
      const novos = [...chats, nova]
      setChats(novos)
      salvarNoFirebase(moradores, encomendas, ruas, pendentesAprovacao, porteiros, novos)
    },
    onVoltar: () => setTela('inicio'),
    onIrParaMorador: () => setTela('morador'),
    onIrParaPortaria: () => setTela('portaria'),
    voltar: () => setTela('inicio'),
    telaMorador: tela === 'morador',
  }

  if (tela === 'morador') return <Morador {...propsComuns} />
  if (tela === 'inicio') {
    return (
      <div style={{ padding: 40, background: '#111', color: '#fff', minHeight: '100vh' }}>
        <h1>📦 Minha Caixa Postal</h1>
        <p>Ubatuba Country</p>
        {erroFirebase && <p style={{ color: '#ff6b6b' }}>{erroFirebase}</p>}
        <div style={{ display: 'flex', gap: 12, marginTop: 20, flexWrap: 'wrap' }}>
          <button onClick={() => setTela('portaria')} style={{ padding: '14px 20px', borderRadius: 10, background: '#2563eb', color: '#fff', border: 0, cursor: 'pointer' }}>Portaria</button>
          <button onClick={() => setTela('morador')} style={{ padding: '14px 20px', borderRadius: 10, background: '#222', color: '#fff', border: '1px solid #444', cursor: 'pointer' }}>Sou Morador</button>
        </div>
      </div>
    )
  }

  return (
    <>
      {erroFirebase && (
        <div style={{ background: '#ff6b6b', color: '#fff', padding: '8px 16px', fontSize: 13, textAlign: 'center' }}>
          {erroFirebase}
        </div>
      )}
      <Portaria {...propsComuns} />
    </>
  )
}
