// Both codes carry a complete WebRTC description, including local ICE candidates.
const maxCode=24000
export function readCode(text,kind,id) {
  const error=new Error(kind==='A' ? 'Bitte den vollständigen Einladungscode einfügen.' : 'Bitte den passenden Antwortcode einfügen.')
  if(text.length>maxCode) throw error
  const parts=text.replace(/\s/g,'').split('.')
  if(parts.length!==4 || parts[0]!=='HW1' || parts[1]!==kind ||
    !/^[a-f0-9]{16}$/.test(parts[2]) || (id && parts[2]!==id)) throw error
  let sdp
  try { sdp=atob(parts[3]) } catch { throw error }
  const candidates=sdp.match(/^a=candidate:.*$/gm)
  if(!sdp.startsWith('v=0\r\n') || !/^m=application .*webrtc-datachannel\r?$/m.test(sdp) ||
    (sdp.match(/^m=/gm)||[]).length!==1 || !candidates?.every(line=>/ typ host\b/.test(line))) throw error
  return {id:parts[2],description:{type:kind==='A' ? 'offer' : 'answer',sdp}}
}

function signal(host,connected,failed) {
  const pc=new RTCPeerConnection({iceServers:[]})
  const channel=pc.createDataChannel('hellwave-1',{negotiated:true,id:0})
  const id=Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>v.toString(16).padStart(2,'0')).join('')
  let closed=false,timer,iceTimer
  const peer={
    host,
    send(msg) {
      if(channel.readyState==='open' && (msg[0]!=='pose' || msg[4] || channel.bufferedAmount<8192))
        channel.send(JSON.stringify(msg))
    },
    close() {
      closed=true
      clearTimeout(timer)
      clearTimeout(iceTimer)
      channel.close()
      pc.close()
    },
    async code(offer) {
      if(offer) await pc.setRemoteDescription(offer.description)
      await pc.setLocalDescription(host ? await pc.createOffer() : await pc.createAnswer())
      if(pc.iceGatheringState!=='complete') await new Promise(resolve=>{
        pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete') resolve()}
        iceTimer=setTimeout(resolve,5000)
      })
      clearTimeout(iceTimer)
      if(closed) return
      const {sdp}=pc.localDescription
      if(!/^a=candidate:.* typ host\b/m.test(sdp)) throw new Error('Kein lokaler Netzwerkzugang. Prüfe die WLAN-Verbindung und die Browserfreigabe.')
      return 'HW1.'+(host ? 'A.'+id : 'B.'+offer.id)+'.'+btoa(sdp)
    },
    async accept(text) {
      const answer=readCode(text,'B',id)
      await pc.setRemoteDescription(answer.description)
      if(channel.readyState!=='open') timer=setTimeout(()=>drop('Keine Verbindung. Prüft, ob euer WLAN direkte Verbindungen erlaubt.'),18000)
    }
  }
  function drop(reason) {
    if(closed) return
    peer.close()
    failed(reason)
  }
  channel.onopen=()=>{
    clearTimeout(timer)
    if(!closed) connected(peer)
  }
  channel.onmessage=e=>{
    if(closed || typeof e.data!=='string' || e.data.length>640) return
    let msg
    try {msg=JSON.parse(e.data)} catch {return}
    if(Array.isArray(msg)) peer.ondata?.(msg)
  }
  channel.onclose=()=>drop('Die andere Person hat das Duell verlassen.')
  pc.onconnectionstatechange=()=>{
    if(pc.connectionState==='failed') drop('Keine Verbindung. Prüft die Freigabe für das lokale Netzwerk und nutzt ein WLAN ohne Geräteisolierung.')
    if(pc.connectionState==='disconnected') {
      clearTimeout(timer)
      timer=setTimeout(()=>drop('WLAN-Verbindung unterbrochen.'),5000)
    }
    if(pc.connectionState==='connected' && channel.readyState==='open') clearTimeout(timer)
  }
  return peer
}

export function setupLobby(onConnect,onLeave) {
  const $=id=>document.getElementById(id)
  const dialog=$('lobby'), status=$('pairStatus'), action=$('pairAction')
  const outgoing=$('myCode'), incoming=$('theirCode')
  let pending
  function reset() {
    pending?.close()
    pending=null
    outgoing.value=incoming.value=''
    $('saveCode').removeAttribute('href')
    $('codeFile').value=''
    $('sendCode').hidden=$('enterCode').hidden=action.hidden=true
    $('chooseRole').hidden=false
    status.textContent=''
    $('backPair').textContent='Zurück zum Hauptmenü'
    $('copyCode').textContent='Kopieren'
  }
  function failed(reason) {
    if(dialog.open) {
      reset()
      status.textContent=reason
    } else onLeave(reason)
  }
  function connected(peer) {
    pending=null
    dialog.close()
    reset()
    onConnect(peer)
  }
  function showCode(code) {
    outgoing.value=code
    $('saveCode').href='data:text/plain;charset=utf-8,'+encodeURIComponent(code)
    $('saveCode').download=pending.host ? 'Hellwave-Einladung.txt' : 'Hellwave-Antwort.txt'
    $('sendCode').hidden=false
    $('myLabel').textContent=pending.host ? '1 · Einladung weitergeben' : 'Antwortcode zurückgeben'
  }
  function requestCode(host) {
    $('enterCode').hidden=action.hidden=false
    $('theirLabel').textContent=host ? '2 · Antwortcode einfügen' : 'Einladungscode einfügen'
    action.textContent=host ? 'Verbinden' : 'Antwort erzeugen'
    incoming.focus()
  }
  function choose() {
    $('chooseRole').hidden=true
    $('backPair').textContent='Abbrechen'
    status.textContent=''
  }
  $('duelButton').onclick=()=>{
    reset()
    dialog.showModal()
    if(!window.RTCPeerConnection) {
      $('chooseRole').hidden=true
      status.textContent='WebRTC fehlt. Bitte öffne das Spiel in einem aktuellen Browser.'
    }
  }
  $('createPair').onclick=async()=>{
    choose()
    status.textContent='Einladung wird erstellt …'
    let peer
    try {
      peer=pending=signal(true,connected,failed)
      const code=await peer.code()
      if(peer!==pending) return
      showCode(code)
      requestCode(true)
      status.textContent=''
    } catch {
      if(!peer || peer===pending) failed('Keine Einladung möglich. Prüfe die Freigabe für dein lokales Netzwerk.')
    }
  }
  $('joinPair').onclick=()=>{choose();requestCode(false)}
  action.onclick=async()=>{
    status.textContent=''
    action.disabled=true
    let peer=pending
    try {
      if(peer?.host) {
        await peer.accept(incoming.value)
        if(peer!==pending) return
        status.textContent='Direkte Verbindung wird aufgebaut …'
      } else {
        const offer=readCode(incoming.value,'A')
        peer=pending=signal(false,connected,failed)
        const code=await peer.code(offer)
        if(peer!==pending) return
        showCode(code)
        status.textContent='Schick diesen Code an die einladende Person. Lass das Fenster offen.'
      }
      $('enterCode').hidden=action.hidden=true
      incoming.value=''
    } catch (e) {
      if(peer!==pending) return
      if(!pending?.host) {pending?.close();pending=null}
      status.textContent=e.name==='Error' ? e.message : 'Code nicht nutzbar. Erstelle eine neue Einladung.'
    } finally {action.disabled=false}
  }
  $('loadCode').onclick=()=>$('codeFile').click()
  $('codeFile').onchange=async e=>{
    const file=e.target.files[0]
    if(!file) return
    try {
      if(file.size>maxCode) throw new Error()
      const code=await file.text()
      if(e.target.files[0]!==file) return
      incoming.value=code
      status.textContent=''
      action.focus()
    } catch {
      status.textContent='Bitte öffne die kleine Textdatei mit dem Spielcode.'
    }
  }
  $('copyCode').onclick=async()=>{
    try {
      await navigator.clipboard.writeText(outgoing.value)
      $('copyCode').textContent='Kopiert'
    } catch {
      outgoing.select()
      status.textContent='Der Code ist markiert. Kopiere ihn mit ⌘C oder Strg+C.'
    }
  }
  outgoing.onclick=()=>outgoing.select()
  $('backPair').onclick=()=>{
    if($('chooseRole').hidden && window.RTCPeerConnection) reset()
    else dialog.close()
  }
  dialog.oncancel=reset
}
