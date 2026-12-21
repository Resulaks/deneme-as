/* Varsayılan ayarlar ve varsayılan menü verisi (WhatsApp numarası, dükkan bilgileri, örnek ürünler) */
// ====== AYARLAR: işletmeye göre değiştirin ======
var PHONE="905XXXXXXXXX";  // WhatsApp numarası (+ ve baştaki 0 olmadan)
var SHOP="Ağa Döner";
var FEE=0;                 // teslimat ücreti (₺)
var MINORDER=0;            // minimum sepet tutarı (₺)
var INFO={
  about:"Taze ve özenle hazırlanan döner çeşitleri. Siparişleriniz sıcak sıcak kapınızda.",
  addr:"Örnek Mah. Örnek Sok. No:1, Nilüfer / Bursa",
  tel:"0 (224) 000 00 00",
  area:"Nilüfer ve çevre mahalleler",
  pay:"Kapıda nakit, kredi/banka kartı, yemek kartı",
  hours:[["Pazartesi","10:00","23:00"],["Salı","10:00","23:00"],["Çarşamba","10:00","23:00"],["Perşembe","10:00","23:00"],["Cuma","10:00","23:30"],["Cumartesi","10:00","23:30"],["Pazar","11:00","22:00"]]  // kapalı gün için saatleri boş bırakın: ["Pazar","",""]
};
var DUR_EX=[["Ekstra döner",40],["Kaşar peyniri",25],["Patates cipsi",15],["Acı sos",0]];
var DUR_RM=["Domates sos","Sarımsaklı mayonez","Salatalık turşusu","Patates cipsi"];
var PORS={t:"Porsiyon",c:[["Normal",0],["1,5 porsiyon",60]]};
var MENU=[
 {c:"Tavuk Döner",i:[
  {n:"Tavuk Döner Dürüm",d:"Domates sos, sarımsaklı mayonez, salatalık turşusu ve patates cipsi",p:150,e:"🌯",rm:DUR_RM,ex:DUR_EX},
  {n:"Tavuk Döner Ekmek Arası",d:"Domates sos, sarımsaklı mayonez, salatalık turşusu ve patates cipsi",p:150,e:"🥖",rm:DUR_RM,ex:DUR_EX},
  {n:"Tavuk Döner Pilav Üstü",d:"Tereyağlı pirinç pilavı ve tavuk döner",p:180,e:"🍚",rm:["Tereyağlı pilav"],ex:[["Ekstra döner",40],["Cacık",30],["Közlenmiş biber",15]],opt:PORS},
  {n:"Tavuk Döner Zurna Dürüm",d:"Domates sos, sarımsaklı mayonez, salatalık turşusu ve patates cipsi",p:230,e:"🌯",rm:DUR_RM,ex:DUR_EX},
  {n:"Tavuk Döner Kebabı Dürüm",d:"Közlenmiş soğan, domates, yeşil biber, domates sos, sarımsaklı mayonez",p:170,e:"🌯",rm:["Közlenmiş soğan","Domates","Yeşil biber","Domates sos","Sarımsaklı mayonez"],ex:DUR_EX}]},
 {c:"Et Döner",i:[
  {n:"Et Döner Dürüm",d:"Soğan, domates, yeşil biber",p:220,e:"🌯",rm:["Soğan","Domates","Yeşil biber"],ex:[["Ekstra et döner",60],["Kaşar peyniri",25],["Acı sos",0]]},
  {n:"Et Döner Pilav Üstü",d:"Tereyağlı pirinç pilavı ve et döner",p:260,e:"🍚",rm:["Tereyağlı pilav"],ex:[["Ekstra et döner",60],["Cacık",30]],opt:PORS}]},
 {c:"Yan Lezzet",i:[
  {n:"Patates Kızartması",d:"Çıtır, orta porsiyon",p:70,e:"🍟",rm:[],ex:[["Ketçap",0],["Mayonez",0],["Acı sos",0]]},
  {n:"Cacık",d:"Ev yapımı",p:40,e:"🥣",rm:[],ex:[]}]},
 {c:"İçecek",i:[
  {n:"Ayran",d:"300 ml",p:25,e:"🥛",rm:[],ex:[]},
  {n:"Kola",d:"330 ml kutu",p:50,e:"🥤",rm:[],ex:[]},
  {n:"Su",d:"500 ml",p:15,e:"💧",rm:[],ex:[]}]}
];
