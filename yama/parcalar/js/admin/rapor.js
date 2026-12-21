/* Yönetici raporları ve CSV çıktısı */
function fmtDate(d){var p=String(d).split("-");return p.length===3?p[2]+"."+p[1]+"."+p[0]:d}

function dkey(d){return d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate())}

function sod(d){return new Date(d.getFullYear(),d.getMonth(),d.getDate())}

function addD(d,n){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n)}

function pdate(s){var p=String(s).split("-");return new Date(+p[0],+p[1]-1,+p[2])}

function rptList(a,b){var A=a.getTime(),B=b.getTime();return ORD.filter(function(o){return o.ts>=A&&o.ts<B&&o.status!=="İptal"&&(RPT.mode!=="done"||o.status==="Teslim edildi")})}

function rptAgg(l){var t=0,d=0,f=0;l.forEach(function(o){t+=+o.total||0;d+=+o.disc||0;f+=(+o.fee||0)+(+o.fill||0)});return{t:r2(t),c:l.length,avg:l.length?r2(t/l.length):0,d:r2(d),f:r2(f)}}

function rptKpi(title,cur,prev,pl){
  var df="";if(prev.t>0){var p=Math.round((cur.t-prev.t)/prev.t*100);df=' <span style="color:'+(p>=0?'#15803d':'#dc2626')+'">'+(p>=0?'▲ %':'▼ %')+Math.abs(p)+'</span>'}
  return '<div class="kc"><small>'+title+'</small><b>'+tl(cur.t)+'</b><small>'+cur.c+' sipariş · ort. '+tl(cur.avg)+'</small><small style="margin-top:6px">'+pl+': '+tl(prev.t)+df+'</small></div>';
}

function rptQuick(k){
  var t=sod(new Date()),f=t,e=t;
  if(k==="y"){f=e=addD(t,-1)}
  else if(k==="7")f=addD(t,-6);
  else if(k==="30")f=addD(t,-29);
  else if(k==="mo")f=new Date(t.getFullYear(),t.getMonth(),1);
  else if(k==="pm"){f=new Date(t.getFullYear(),t.getMonth()-1,1);e=new Date(t.getFullYear(),t.getMonth(),0)}
  RPT.from=dkey(f);RPT.to=dkey(e);admDraw();
}

function rptSet(){
  var f=$("rf").value,t=$("rt").value;if(!f||!t)return;
  if(f>t){var x=f;f=t;t=x}
  RPT.from=f;RPT.to=t;admDraw();
}

function rptCsv(){
  var a=pdate(RPT.from),b=addD(pdate(RPT.to),1),l=rptList(a,b).slice().sort(function(x,y){return x.ts-y.ts});
  var q=function(v){return '"'+String(v==null?"":v).replace(/"/g,'""')+'"'};
  var rows=[["Tarih","Saat","Ad","Telefon","Adres","Ödeme","Durum","Kupon","Ara toplam","İndirim","Teslimat","Toplam","Ürünler"]];
  l.forEach(function(o){var d=new Date(o.ts);rows.push([d.toLocaleDateString("tr-TR"),d.toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"}),o.name,o.phone,o.addr,o.pay,o.status,o.coupon||"",o.sub,o.disc||0,o.fee,o.total,(o.items||[]).map(function(x){return x.q+"x "+x.n}).join(" | ")])});
  var csv="\ufeff"+rows.map(function(r){return r.map(q).join(";")}).join("\r\n");
  var u=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),a2=document.createElement("a");
  a2.href=u;a2.download="satis-"+RPT.from+"_"+RPT.to+".csv";document.body.appendChild(a2);a2.click();
  setTimeout(function(){a2.remove();URL.revokeObjectURL(u)},500);
}

function rptHtml(){
  if(!RPT.from){var t=sod(new Date());RPT.from=dkey(addD(t,-6));RPT.to=dkey(t)}
  var now=new Date(),t0=sod(now),wk=addD(t0,-((t0.getDay()+6)%7)),mo=new Date(now.getFullYear(),now.getMonth(),1),pmo=new Date(now.getFullYear(),now.getMonth()-1,1),nmo=new Date(now.getFullYear(),now.getMonth()+1,1);
  var A=function(a,b){return rptAgg(rptList(a,b))};
  var h='<div class="fh" style="margin-top:14px"><h3>Satış raporu</h3></div>';
  h+='<div class="hint">Sayılacak siparişler: <select onchange="RPT.mode=this.value;admDraw()" style="width:auto;padding:6px 10px"><option value="all"'+(RPT.mode==="all"?' selected':'')+'>İptal hariç tümü</option><option value="done"'+(RPT.mode==="done"?' selected':'')+'>Sadece teslim edilenler</option></select></div>';
  h+='<div class="kg">'+rptKpi("Bugün",A(t0,addD(t0,1)),A(addD(t0,-1),t0),"Dün")+rptKpi("Bu hafta",A(wk,addD(wk,7)),A(addD(wk,-7),wk),"Geçen hafta")+rptKpi("Bu ay",A(mo,nmo),A(pmo,mo),"Geçen ay")+'</div>';
  var a=pdate(RPT.from),b=addD(pdate(RPT.to),1);
  h+='<div class="fc"><h4>Seçtiğiniz aralık</h4><div class="g2"><div><label class="f">Başlangıç</label><input type="date" id="rf" value="'+esc(RPT.from)+'" onchange="rptSet()"></div><div><label class="f">Bitiş</label><input type="date" id="rt" value="'+esc(RPT.to)+'" onchange="rptSet()"></div></div>'+
    '<div class="pk"><button class="pkb" onclick="rptQuick(\'y\')">Dün</button><button class="pkb" onclick="rptQuick(\'7\')">Son 7 gün</button><button class="pkb" onclick="rptQuick(\'30\')">Son 30 gün</button><button class="pkb" onclick="rptQuick(\'mo\')">Bu ay</button><button class="pkb" onclick="rptQuick(\'pm\')">Geçen ay</button></div></div>';
  if(isNaN(a)||isNaN(b)||b<=a)return h;
  var l=rptList(a,b),g=rptAgg(l);
  h+='<div class="kg"><div class="kc"><small>Toplam satış</small><b>'+tl(g.t)+'</b><small>'+esc(fmtDate(RPT.from))+' – '+esc(fmtDate(RPT.to))+'</small></div><div class="kc"><small>Sipariş sayısı</small><b>'+g.c+'</b><small>ort. sepet '+tl(g.avg)+'</small></div><div class="kc"><small>Verilen indirim</small><b>'+tl(g.d)+'</b><small>teslimat geliri '+tl(g.f)+'</small></div></div>';
  if(!g.c)return h+'<p style="color:var(--mu);text-align:center;margin:20px 0">Bu aralıkta sipariş yok.</p>';
  /* gün / ay dağılımı */
  var days=Math.round((b-a)/864e5),bk={},order=[],lab={};
  if(days<=62){for(var i=0;i<days;i++){var d=addD(a,i),k=dkey(d);bk[k]=0;order.push(k);lab[k]=pad2(d.getDate())+"."+pad2(d.getMonth()+1)}}
  l.forEach(function(o){var d=new Date(o.ts),k=days<=62?dkey(d):d.getFullYear()+"-"+pad2(d.getMonth()+1);if(!(k in bk)){bk[k]=0;order.push(k);lab[k]=days<=62?k:new Date(d.getFullYear(),d.getMonth(),1).toLocaleDateString("tr-TR",{month:"short",year:"numeric"})}bk[k]+=+o.total||0});
  if(days>62)order.sort();
  var mx=Math.max.apply(null,order.map(function(k){return bk[k]}))||1;
  h+='<div class="fc"><h4>'+(days<=62?'Günlük satış':'Aylık satış')+'</h4>'+order.map(function(k){return '<div class="rb"><span class="lb">'+esc(lab[k])+'</span><span class="tk"><i style="width:'+Math.round(bk[k]/mx*100)+'%"></i></span><span class="am">'+tl(r2(bk[k]))+'</span></div>'}).join("")+'</div>';
  /* ödeme yöntemleri */
  var pm={};l.forEach(function(o){var k=o.pay||"Belirtilmedi";pm[k]=pm[k]||{t:0,c:0};pm[k].t+=+o.total||0;pm[k].c++});
  h+='<div class="fc"><h4>Ödeme yöntemleri</h4>'+Object.keys(pm).sort(function(x,y){return pm[y].t-pm[x].t}).map(function(k){return '<div class="rb"><span style="flex:1">'+esc(k)+' <small style="color:var(--mu)">('+pm[k].c+' sipariş)</small></span><span class="am">'+tl(r2(pm[k].t))+'</span></div>'}).join("")+'</div>';
  /* en çok satanlar */
  var pr={};l.forEach(function(o){(o.items||[]).forEach(function(x){var k=x.n;pr[k]=pr[k]||{q:0,t:0};pr[k].q+=+x.q||0;pr[k].t+=(+x.q||0)*(+x.u||0)})});
  var top=Object.keys(pr).sort(function(x,y){return pr[y].q-pr[x].q}).slice(0,8);
  if(top.length)h+='<div class="fc"><h4>En çok satan ürünler</h4>'+top.map(function(k,i){return '<div class="rb"><span style="flex:1">'+(i+1)+'. '+esc(k)+'</span><span style="color:var(--mu)">'+pr[k].q+' adet</span><span class="am">'+tl(r2(pr[k].t))+'</span></div>'}).join("")+'</div>';
  h+='<button class="sm" style="margin:6px 0 20px" onclick="rptCsv()">⬇ Excel için CSV indir</button>';
  return h;
}
