/* Konumdan adres çıkarma: mahalle, sokak (çok kaynaklı) ve bina numarası */
function ringPts(lat,lng,m,n,rot){
  var out=[],dl=m/111320,dg=m/(111320*Math.cos(lat*Math.PI/180));
  for(var i=0;i<n;i++){var a=rot+i*2*Math.PI/n;out.push([lat+dl*Math.sin(a),lng+dg*Math.cos(a)])}
  return out;
}

async function osmNums(lat,lng){
  var ctl=typeof AbortController!=="undefined"?new AbortController():null,tm=setTimeout(function(){if(ctl)ctl.abort()},7000);
  try{
    var q='[out:json][timeout:8];(node["addr:housenumber"](around:60,'+lat+','+lng+');way["addr:housenumber"](around:60,'+lat+','+lng+'););out center tags 60;';
    var r=await fetch("https://overpass-api.de/api/interpreter",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:"data="+encodeURIComponent(q),signal:ctl?ctl.signal:undefined});
    var j=await r.json();
    return(j.elements||[]).map(function(e){var t=e.tags||{};return{no:t["addr:housenumber"],route:t["addr:street"]||"",lat:e.lat!=null?e.lat:(e.center&&e.center.lat),lng:e.lon!=null?e.lon:(e.center&&e.center.lon)}})
      .filter(function(c){return c.no&&isFinite(numInt(c.no))&&c.lat!=null&&c.lng!=null});
  }catch(e){return[]}finally{clearTimeout(tm)}
}

function pickNo(C,route,lat,lng){
  var L=C.map(function(c){c.d=mDist(lat,lng,c.lat,c.lng);return c}).sort(function(a,b){return a.d-b.d});
  if(!L.length)return null;
  var rn=normRoute(route)||normRoute(L[0].route);
  if(rn){var same=L.filter(function(c){return !c.route||normRoute(c.route)===rn});if(same.length)L=same}
  var n=L[0];
  if(n.d<=6)return{no:n.no,est:false,d:Math.round(n.d)};
  var par=numInt(n.no)%2,P=L.filter(function(c){return numInt(c.no)%2===par}),A=P[0],B=null;
  for(var i=1;i<P.length;i++){if(numInt(P[i].no)!==numInt(A.no)&&mDist(A.lat,A.lng,P[i].lat,P[i].lng)>3){B=P[i];break}}
  if(B){
    var k=Math.cos(lat*Math.PI/180)*111320,bx=(B.lng-A.lng)*k,by=(B.lat-A.lat)*111320,px=(lng-A.lng)*k,py=(lat-A.lat)*111320;
    var t=(px*bx+py*by)/(bx*bx+by*by);t=Math.max(-.5,Math.min(1.5,t));
    var raw=numInt(A.no)+t*(numInt(B.no)-numInt(A.no)),est=Math.round((raw-par)/2)*2+par;
    if(est<1)est=par?1:2;
    return{no:String(est),est:true,d:Math.round(n.d)};
  }
  return{no:n.no,est:true,d:Math.round(n.d)};
}

async function estBina(lat,lng,route,seed){
  var C=[],seen={},add=function(list){(list||[]).forEach(function(c){var k=c.no+"|"+c.lat.toFixed(5)+"|"+c.lng.toFixed(5);if(!seen[k]){seen[k]=1;C.push(c)}})};
  var osm=osmNums(lat,lng),useG=GKEY&&!GAUTH;
  add(seed);
  if(useG){
    var r1=await Promise.all(ringPts(lat,lng,25,4,Math.PI/4).map(function(p){return gRev(p[0],p[1])}));
    r1.forEach(function(r){add(gcands(r))});
  }
  add(await osm);
  var res=pickNo(C,route,lat,lng);
  if((!res||res.est&&C.length<3)&&useG){
    var r2=await Promise.all(ringPts(lat,lng,55,6,0).map(function(p){return gRev(p[0],p[1])}));
    r2.forEach(function(r){add(gcands(r))});
    res=pickNo(C,route,lat,lng)||res;
  }
  return res;
}

function junkRoute(n){
  n=String(n==null?"":n).trim();if(!n)return true;
  return /^(unnamed|adsız|isimsiz|bilinmeyen|nameless)/i.test(n)||/^[A-Za-z]{0,2}[\s\-]?\d{1,4}([\-\/]\d+)?$/.test(n)||/^(yol|road|sokak|cadde|street)$/i.test(n);
}

function groute(rs){
  var first="";
  for(var i=0;i<(rs||[]).length;i++){
    var cs=rs[i].address_components||[];
    for(var k=0;k<cs.length;k++){if((cs[k].types||[]).indexOf("route")>=0){var n=cs[k].long_name;if(!junkRoute(n))return n;if(!first)first=n}}
  }
  return junkRoute(first)?"":first;
}

function segDist(lat,lng,a,b){
  var kx=Math.cos(lat*Math.PI/180)*111320,ky=111320,px=(lng-a.lon)*kx,py=(lat-a.lat)*ky,bx=(b.lon-a.lon)*kx,by=(b.lat-a.lat)*ky,l2=bx*bx+by*by;
  var t=l2?Math.max(0,Math.min(1,(px*bx+py*by)/l2)):0,dx=px-t*bx,dy=py-t*by;
  return Math.sqrt(dx*dx+dy*dy);
}

function wayDist(lat,lng,g){
  if(!g||!g.length)return 1e9;
  if(g.length===1)return mDist(lat,lng,g[0].lat,g[0].lon);
  var d=1e9;for(var i=0;i<g.length-1;i++)d=Math.min(d,segDist(lat,lng,g[i],g[i+1]));return d;
}

async function ovpQuery(q){
  var urls=["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter"];
  for(var i=0;i<urls.length;i++){
    var ctl=typeof AbortController!=="undefined"?new AbortController():null,tm=setTimeout(function(){if(ctl)ctl.abort()},9000);
    try{
      var r=await fetch(urls[i],{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:"data="+encodeURIComponent(q),signal:ctl?ctl.signal:undefined});
      if(r.ok===false)throw 0;
      var j=await r.json();if(j&&j.elements)return j.elements;
    }catch(e){}finally{clearTimeout(tm)}
  }
  return null;
}

function skRank(c){return c.d-((!c.hw||SKMIN[c.hw])?15:0)}

async function streetResolve(lat,lng){
  var C=[],add=function(n,d,src,hw){n=String(n==null?"":n).trim();if(!n||junkRoute(n)||!isFinite(d))return;C.push({n:n,d:d,src:src,hw:hw||""})};
  /* 1) Overpass: 150 m içindeki adlandırılmış yollar (geometriyle gerçek uzaklık) + çevredeki binaların addr:street kaydı */
  var q='[out:json][timeout:8];(way(around:150,'+lat+','+lng+')["highway"]["name"];node(around:45,'+lat+','+lng+')["addr:street"];way(around:45,'+lat+','+lng+')["addr:street"];);out tags geom 80;';
  var el=await ovpQuery(q);
  (el||[]).forEach(function(e){
    var t=e.tags||{};
    if(e.type==="way"&&t.highway&&t.name&&!SKBAD.test(t.highway))add(t.name,wayDist(lat,lng,e.geometry),"yol",t.highway);
    if(t["addr:street"])add(t["addr:street"],Math.max(0,(e.type==="node"?mDist(lat,lng,e.lat,e.lon):wayDist(lat,lng,e.geometry))-8),"bina","");
  });
  /* 2) Nominatim sokak düzeyi (zoom 17, sonra 16) */
  for(var z=17;z>=16&&!C.length;z--){
    try{
      var r=await fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom="+z+"&addressdetails=1&accept-language=tr&lat="+lat+"&lon="+lng);
      var j=await r.json(),a=j&&j.address;
      if(a)add(a.road||a.pedestrian||a.footway||a.path||(j.category==="highway"?j.name:""),30,"nominatim","");
    }catch(e){}
  }
  /* 3) Photon (OpenStreetMap tabanlı, başka bir sunucu) */
  if(!C.length){
    try{
      var r2=await fetch("https://photon.komoot.io/reverse?lon="+lng+"&lat="+lat+"&limit=5&radius=0.2");
      var j2=await r2.json();
      (j2.features||[]).forEach(function(f){var p=f.properties||{};add(p.street||(p.osm_key==="highway"?p.name:""),40,"photon","")});
    }catch(e){}
  }
  var by={};
  C.forEach(function(c){var k=normRoute(c.n)||c.n.toLowerCase();if(!by[k]||skRank(c)<skRank(by[k]))by[k]=c});
  var list=Object.keys(by).map(function(k){return by[k]}).sort(function(a,b){return skRank(a)-skRank(b)}).slice(0,6);
  var best=list[0];
  return{sok:(best&&best.d<=120)?best.n:"",d:best?best.d:null,list:list};
}

async function revGeo(lat,lng,deep){
  var o={il:"",ilce:"",mah:"",sok:"",no:"",apt:"",est:false,estd:0},seed=[];
  var strip=function(x){return String(x||"").replace(/\s*(Mahallesi|Mah\.?)$/i,"").trim()};
  try{
    if(GKEY&&!GAUTH){
      var rs=null;try{await loadGMaps();rs=await gRev(+lat,+lng)}catch(ge){rs=null}
      if(rs){
        o.il=gcomp(rs,["administrative_area_level_1"]);
        o.ilce=gcomp(rs,["administrative_area_level_2","locality"]);
        o.mah=strip(gcomp(rs,["administrative_area_level_4","neighborhood","sublocality_level_1","sublocality"]));
        o.sok=groute(rs);
        var ap=gcomp(rs,["premise"]);if(/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(ap))o.apt=ap;
        seed=gcands(rs);
        var rn=normRoute(o.sok),hit=seed.filter(function(c){return !rn||normRoute(c.route)===rn})[0];
        if(hit){o.no=hit.no;var dd=mDist(+lat,+lng,hit.lat,hit.lng);if(dd>40){o.est=true;o.estd=Math.round(dd)}}
      }
    }
    if(!o.ilce&&!o.mah&&!o.sok){
      var r=await fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=19&addressdetails=1&accept-language=tr&lat="+lat+"&lon="+lng);
      var j=await r.json(),a=j&&j.address;
      if(a){o.il=a.province||a.state||"";o.ilce=a.town||a.city_district||a.county||a.municipality||a.city||"";o.mah=strip(a.suburb||a.neighbourhood||a.quarter||a.hamlet||a.village);o.sok=a.road||a.pedestrian||a.footway||a.path||"";o.no=a.house_number||""}
    }
    if(deep&&(!o.sok||junkRoute(o.sok))){var sr=await streetResolve(+lat,+lng);o.sok=sr.sok;o.sokD=sr.d;o.sokList=sr.list}
    if(deep&&!o.no){var e=await estBina(+lat,+lng,o.sok,seed);if(e){o.no=e.no;o.est=!!e.est;o.estd=e.d}}
  }catch(e){}
  return o;
}
