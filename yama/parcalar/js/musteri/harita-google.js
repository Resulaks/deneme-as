/* Google Haritalar: yükleme, adres arama, ters geocode */
function gmErr(c){
  var t=c==="nokey"?"Google Haritalar anahtarı tanımlı değil. <b>firebase-config.js</b> içindeki <b>GMAPS_KEY</b> alanına API anahtarınızı yazın (README’de adım adım anlatıldı).":
    c==="auth"?"Google Haritalar anahtarı bu siteye izin vermiyor. Anahtardaki “Web sitesi kısıtlaması”na bu sitenin adresini ve Maps JavaScript API + Geocoding API’nin etkin olduğunu kontrol edin.":
    "Harita yüklenemedi. İnternet bağlantınızı kontrol edin.";
  return '<p style="padding:14px;color:var(--mu);font-size:13px;line-height:1.5">'+t+'</p>';
}

function loadGMaps(){
  if(window.__ckDecl)return Promise.reject("nokey");
  if(window.google&&google.maps&&google.maps.Map)return Promise.resolve();
  if(!GKEY)return Promise.reject("nokey");
  if(GP)return GP;
  GP=new Promise(function(res,rej){
    window.__gmInit=function(){res()};
    var s=document.createElement("script");
    s.src="https://maps.googleapis.com/maps/api/js?key="+encodeURIComponent(GKEY)+"&language=tr&region=TR&callback=__gmInit";
    s.async=true;s.onerror=function(){GP=null;rej("net")};document.head.appendChild(s);
    setTimeout(function(){if(!(window.google&&google.maps&&google.maps.Map)){GP=null;rej("timeout")}},window.__gmTimeout||8000);
  });
  return GP;
}

function gcomp(rs,types){
  for(var t=0;t<types.length;t++)for(var i=0;i<rs.length;i++){var c=rs[i].address_components||[];
    for(var j=0;j<c.length;j++)if(c[j].types.indexOf(types[t])>=0)return c[j].long_name}
  return "";
}

async function geocode(qs,nobias){
  var sl=nobias?null:shopLoc();
  if(GKEY&&!GAUTH){
    var gerr=false;
    try{
      await loadGMaps();
      var G=new google.maps.Geocoder();
      for(var i=0;i<qs.length;i++){
        var req={address:qs[i],region:"TR",componentRestrictions:{country:"TR"}};
        if(sl)req.bounds=new google.maps.LatLngBounds({lat:sl.lat-.5,lng:sl.lng-.6},{lat:sl.lat+.5,lng:sl.lng+.6});
        var r=await new Promise(function(ok){G.geocode(req,function(res,st){
          if(st==="OK"&&res&&res[0])ok(res[0]);else if(st==="ZERO_RESULTS")ok(null);else{if(st==="REQUEST_DENIED"||st==="OVER_QUERY_LIMIT"||st==="OVER_DAILY_LIMIT")GAUTH=true;console.warn("Geocoding:",st);ok("err")}})});
        if(r==="err"){gerr=true;break}
        if(r){var l=r.geometry.location;return{lat:l.lat(),lng:l.lng(),q:qs[i],fa:r.formatted_address||"",pm:!!r.partial_match}}
      }
    }catch(e){gerr=true}
    if(!gerr)return null;
  }
  /* Yedek: OpenStreetMap Nominatim */
  var bias=sl?"&viewbox="+(sl.lng-.6)+","+(sl.lat+.6)+","+(sl.lng+.6)+","+(sl.lat-.6):"";
  for(var k=0;k<qs.length;k++){
    if(k)await new Promise(function(r){setTimeout(r,1100)});
    try{
      var r2=await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=tr&accept-language=tr"+bias+"&q="+encodeURIComponent(qs[k]));
      var a=await r2.json();if(a&&a[0]&&isFinite(a[0].lat)&&isFinite(a[0].lon))return{lat:+a[0].lat,lng:+a[0].lon,q:qs[k]};
    }catch(e){}
  }
  return null;
}

function gcands(rs){
  var out=[];(rs||[]).forEach(function(r){
    var no="",rt="",loc=r.geometry&&r.geometry.location;
    (r.address_components||[]).forEach(function(k){if(k.types.indexOf("street_number")>=0)no=k.long_name;if(k.types.indexOf("route")>=0)rt=k.long_name});
    if(no&&loc&&isFinite(numInt(no)))out.push({no:no,route:rt,lat:loc.lat(),lng:loc.lng()});
  });
  return out;
}

function gRev(lat,lng){return new Promise(function(ok){try{new google.maps.Geocoder().geocode({location:{lat:lat,lng:lng},language:"tr"},function(r,st){if(st==="REQUEST_DENIED"||st==="OVER_QUERY_LIMIT"||st==="OVER_DAILY_LIMIT")GAUTH=true;ok(st==="OK"?r:null)})}catch(e){ok(null)}})}
