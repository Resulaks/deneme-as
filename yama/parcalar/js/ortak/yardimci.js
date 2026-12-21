/* Genel yardımcılar (kısayollar, biçimlendirme, kaçışlama, bildirim kutusu) */
function $(i){return document.getElementById(i)}

function tl(x){return "₺"+x.toLocaleString("tr-TR")}

function save(){try{localStorage.setItem("cart2",JSON.stringify(cart))}catch(e){}}

function toast(t,ms){
  var e=$("toast");if(!e){e=document.createElement("div");e.id="toast";document.body.appendChild(e)}
  e.textContent=t;e.className="show";clearTimeout(e._t);e._t=setTimeout(function(){e.className=""},ms||2600);
}

function mm(s){var a=s.split(":");return +a[0]*60+ +a[1]}

function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}

/* onclick="fn('…')" gibi satır içi JS bağlamı için güvenli metin: harf/rakam dışındaki her karakter \xNN / \uNNNN olarak kaçırılır (esc burada yetmez) */
function ja(s){return String(s==null?"":s).replace(/[^A-Za-z0-9 _.\-@:\/#+,]/g,function(c){var h=c.charCodeAt(0);return h<256?"\\x"+("0"+h.toString(16)).slice(-2):"\\u"+("0000"+h.toString(16)).slice(-4)})}

function normPhone(v){var d=String(v||"").replace(/\D/g,"");if(d.indexOf("00")===0)d=d.slice(2);if(d.charAt(0)==="0")d="90"+d.slice(1);else if(d.length===10)d="90"+d;return d}

function r2(x){return Math.round(x*100)/100}

function pad2(n){return n<10?"0"+n:""+n}
