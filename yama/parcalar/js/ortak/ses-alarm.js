/* Yeni sipariş sesli alarmı */
function unlockAudio(){try{if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state==="suspended")AC.resume()}catch(e){}}

function tone(t,f){var o=AC.createOscillator(),g=AC.createGain();o.connect(g);g.connect(AC.destination);o.frequency.value=f;g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.start(t);o.stop(t+.26)}

function beep(){try{unlockAudio();if(!AC||AC.state!=="running")return;var t=AC.currentTime;tone(t,880);tone(t+.3,1100)}catch(e){}}

function newCount(){return ORD.filter(ordLive).length}

function alarmTick(){
  if(!DB)loadOrd();
  var n=ADMIN?newCount():0;
  document.title=n?"🔔 ("+n+") Yeni sipariş – "+SHOP:SHOP+" – Online Sipariş";
  if(n)beep();
  if(ADMIN)drawCbar();
}
