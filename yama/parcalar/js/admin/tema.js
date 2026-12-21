/* Yönetici tema ve görünüm ayarları */
function colIn(id,l,v){return '<div><label class="f">'+l+'</label><input id="'+id+'" type="color" value="'+v+'" oninput="thPrev()"></div>'}

function themeHtml(){
  var c=CFG,cv=function(k,d){return HEX.test(c[k]||"")?c[k]:d};
  var fo=[["","Sistem (varsayılan)"],["serif","Klasik (Georgia)"],["round","Yuvarlak (Trebuchet)"],["mono","Daktilo"]].map(function(o){return '<option value="'+o[0]+'"'+((c.font||"")===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join("");
  return '<div class="fh" style="margin-top:14px"><h3>Ana ekran görünümü</h3></div>'+
  '<div class="fc"><h4>Önizleme</h4><div id="thp" style="margin-top:10px"></div></div>'+
  '<div class="fc"><h4>Yazılar</h4>'+
    '<label class="f">Üst alan alt yazısı</label><input id="tsb" value="'+esc(c.sub)+'" oninput="thPrev()">'+
    '<label class="f">Ürün bölümü başlığı</label><input id="tpt" value="'+esc(c.ptitle)+'">'+
    '<div class="g2"><div><label class="f">Bilgi 1 (örn. süre)</label><input id="tc1" value="'+esc(c.c1)+'"></div><div><label class="f">Bilgi 2 (örn. ödeme)</label><input id="tc3" value="'+esc(c.c3)+'"></div></div>'+
    '<label class="f">Yazı tipi</label><select id="tfo" style="width:100%" onchange="thPrev()">'+fo+'</select></div>'+
  '<div class="fc"><label class="swr"><span>Özel renkler<small>Kapalıyken varsayılan yeşil tema kullanılır</small></span><span class="sw"><input type="checkbox" id="tcu"'+(c.cust?' checked':'')+' onchange="thPrev()"><i></i></span></label>'+
    '<div class="g2">'+colIn("tbg","Sayfa arka planı",cv("bg","#ffffff"))+colIn("ttx","Yazı rengi",cv("tx","#1a1a1a"))+colIn("tac","Buton / vurgu rengi",cv("ac","#16a34a"))+colIn("thx","Üst alan yazı rengi",cv("htx","#ffffff"))+colIn("th1","Üst alan rengi 1",cv("h1","#15803d"))+colIn("th2","Üst alan rengi 2",cv("h2","#0f172a"))+'</div></div>'+
  '<div class="fc"><h4>Üst alan fotoğrafı</h4><div class="dz" id="thdz" onclick="$(\'thfi\').click()"></div><input type="file" id="thfi" accept="image/*" style="display:none" onchange="thPick(this.files[0])"><div class="hint" style="margin-top:8px">Fotoğraf varsa üst alanın arkasına konur (yazı okunsun diye hafif koyulaştırılır).</div></div>'+
  '<div class="fbar"><button class="btn" onclick="themeSave()"><span>Kaydet</span><span>✓</span></button><button class="sm" onclick="themeReset()">Varsayılana dön</button></div>';
}

function thRead(){var g=function(i){return $(i).value};return{ptitle:g("tpt").trim(),sub:g("tsb").trim(),c1:g("tc1").trim(),c3:g("tc3").trim(),font:g("tfo"),cust:$("tcu").checked,bg:g("tbg"),tx:g("ttx"),ac:g("tac"),h1:g("th1"),h2:g("th2"),htx:g("thx"),himg:THIMG}}

function thPrev(){
  var e=$("thp");if(!e)return;
  var t=thRead(),T=themeCss(t),s="";
  Object.keys(T.v).forEach(function(k){s+=k+":"+T.v[k]+";"});
  e.style.cssText=s+"border-radius:14px;overflow:hidden;border:1px solid var(--br);background:var(--bg);color:var(--tx);font-family:"+(FONTS[t.font]||FONTS[""]);
  e.innerHTML='<div style="padding:14px 16px;'+(T.hb?'background:'+T.hb.replace(/"/g,"&quot;")+';':'background:linear-gradient(120deg,#15803d,#0f172a);')+'color:'+(T.hc||'#fff')+'"><b style="font-size:19px">'+esc(CFG.shop)+'</b><div style="font-size:12.5px;opacity:.88;margin-top:2px">'+esc(t.sub)+'</div></div>'+
    '<div style="padding:12px 16px;display:flex;align-items:center;gap:12px"><div style="flex:1"><b>Örnek ürün</b><div style="font-size:12.5px;color:var(--mu)">Kısa açıklama</div>₺150</div><span style="background:var(--ac);color:var(--ac2);border-radius:8px;padding:6px 14px;font-weight:700">+</span></div>';
}

function thDz(){var d=$("thdz");if(d)d.innerHTML=THIMG?'<img src="'+THIMG+'" alt=""><div style="margin-top:8px;font-size:12px">Değiştirmek için tıklayın · <button class="admlink" onclick="event.stopPropagation();THIMG=\'\';thDz();thPrev()">Kaldır</button></div>':'<div style="font-size:28px">🖼️</div>Fotoğraf ekle<br><small>tıklayıp seçin</small>'}

async function thPick(f){if(!f||f.type.indexOf("image/")!==0)return;THIMG=await img2data(f,1000);thDz();thPrev()}

async function themeSave(){if(await saveShop(Object.assign({},CFG,thRead())))alert("Kaydedildi.")}

async function themeReset(){
  if(!confirm("Tüm görünüm ayarları varsayılana dönsün mü?"))return;
  THIMG="";
  if(await saveShop(Object.assign({},CFG,{ptitle:CFG0.ptitle,sub:CFG0.sub,c1:CFG0.c1,c3:CFG0.c3,font:"",cust:false,bg:"",tx:"",ac:"",h1:"",h2:"",htx:"",himg:""})))admDraw();
}
