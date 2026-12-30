// Noms des villes nouvelles. Une cité fluviale, bâtie par les gens du pays, prend un nom du pays (PAYS_LIEU, puis LOCAUX) ; une ville peuplée de colons prend un nom de la nation fondatrice.
const L = (s) => s.split(',');
/** Nations d'Europe : [villes], [villes au bord de l'eau]. Noms portés par de vrais comptoirs et de vraies villes, ou formés comme eux. */
export const NATIONS = {
  gb: [L('Fort Saint George,Fort William,Fort Saint David,Georgetown,Jamestown,Charlestown,Queenstown,Kingstown,Williamstown,Port Cornwallis,New Bristol,New Plymouth,New Exeter,Marlborough,Clarence Town,Windsor,Richmond,Hastings,Wellesley,Cornwallis,Albany,Victoria,Lancaster,Somerset Town,Stamford,Fort Marlborough,Dalhousie,Minto,Auckland,Gloucester'), L('Bridgewater,Port Clive,Riverhead,Hastings Ghat,Kingsbridge,New Greenwich,Thames Ghat,Port Canning,Henley,Wapping,New Gravesend,Diamond Harbour,Londonbridge,Port Blair,Kingsferry')],
  pt: [L('Nova Goa,São Tomé,Santa Cruz,São Paulo,Madre de Deus,São João,Vila Nova,Santo António,Nova Lisboa,Santarém,Nossa Senhora do Monte,São Miguel,Bom Jesus,Vila Real,São Francisco,Nova Évora,Santa Catarina,São Sebastião,Conceição,Nova Braga,São Jorge,Santiago,Vera Cruz,Nova Coimbra,Reis Magos'), L('Porto Novo,Porto Grande,Ribeira Grande,Porto Seguro,Boa Vista,Ponte Nova,Barra Nova,Porto Santo,Foz Nova,Ribeira de São Pedro,Porto de Santa Maria,Vila da Barra')],
  fr: [L('Fort-Louis,Saint-Louis,Fort-Dauphin,Bourbon,Port-Royal,Sainte-Marie,Saint-Thomas,Fort-Royal,Saint-Denis,Villeneuve,Nouvelle-Orléans,Montjoie,Saint-Esprit,Louisbourg,Saint-Pierre,Nouvelle-Rochelle,Belleville,Fort-Bourbon,Beaumont,Saint-Joseph,Nouvelle-Bretagne,Richelieu,Colbert,Saint-Malo-des-Indes'), L('Port-Louis,Lorient-des-Indes,Belle-Rive,Port-Dauphin,Pont-Neuf,Rivière-Neuve,Port-Colbert,Beaurivage,Pont-Saint-Louis,Entre-Deux-Eaux,Port-Saint-François,Bac-Royal')],
  nl: [L('Nieuw Amsterdam,Nieuw Haarlem,Nieuw Utrecht,Oranjestad,Willemstad,Fort Zeelandia,Nieuw Hoorn,Nieuw Middelburg,Fort Geldria,Mauritsstad,Nassau,Nieuw Delft,Fort Oranje,Nieuw Leiden,Wilhelmsburg,Nieuw Enkhuizen,Fort Gustavus,Nieuw Zwolle,Frederikstad,Nieuw Gouda'), L('Nieuw Rotterdam,Nieuwendam,Nieuwpoort,Sluis,Nieuw Vlissingen,Waterburg,Nieuwehaven,Zeeburg,Damstad,Brugstad,Rivierenburg,Oosterhaven')],
  es: [L('Nueva Cáceres,Nueva Segovia,San Felipe,Santiago,Santa Fe,Nueva Écija,San Fernando,San Miguel,Villa Real,Nueva Vizcaya,Trinidad,San José,Santo Tomás,Nueva Toledo,San Ildefonso,Santa Isabel,Villa Fernandina,Nueva Granada,San Agustín,Nueva Sevilla,Isabela,Santa Ana'), L('Puerto Real,Puerto Princesa,Vera Cruz,Puente Nuevo,San Juan del Río,Puerto Nuevo,Santa María del Puerto,Ribera Nueva,Villa del Río,Puerto de San Carlos,Barra de San Luis')],
  ru: [L('Novo-Petrovsk,Alexandrovsk,Ielizavetgrad,Novo-Arkhangelsk,Pavlovsk,Nikolaïevsk,Petropavlovsk,Troïtsk,Spassk,Iekaterinodar,Mikhaïlovsk,Vozdvijensk,Blagovechtchensk,Konstantinovsk,Voskressensk,Novo-Moskovsk'), L('Oust-Petrovsk,Krasny Iar,Bereg,Novaïa Pristan,Oust-Ielizavetsk,Rechnoï,Zaretchié,Oust-Pavlovsk')],
};
/** Peuples d'Asie et d'Afrique : [débuts], [fins], [fins au bord d'un fleuve], [fins au bord de la mer]. Un début qui finit par une espace garde la fin en capitale. */
export const LOCAUX = {
  hin: [L('Ram,Raj,Sita,Lakshman,Har,Gopal,Madho,Kishan,Bhim,Sultan,Shah,Fateh,Mirza,Gulab,Moti,Deva,Bala,Chandra'), L('pur,nagar,garh,ganj,abad'), L('ghat,ganj,pur')],
  ben: [L('Krishna,Nabin,Gopal,Hari,Kali,Madan,Sona,Rup,Jagat,Lakshmi,Narayan,Shyam,Bhairab,Mahesh,Chandi,Kumar'), L('nagar,pur,hati,danga,para'), L('ganj,khali,ghata,hat,ghat'), L('khali,char,dwip')],
  ass: [L('Jor,Tin,Dibru,Lakhi,Naga,Sona,Bor,Raha,Gola,Kamal'), L('gaon,bari,pur,guri'), L('hat,ghat,mukh')],
  ori: [L('Bala,Jagat,Kendra,Nila,Purna,Sona,Rama,Bira,Khurda,Dhenka'), L('pada,garh,pur,pali'), L('ghat,muhan,pada'), L('patna,muhan')],
  raj: [L('Udai,Jai,Kishan,Bika,Ratan,Sardar,Deog,Amar,Man,Pratap,Sujan,Hamir'), L('garh,pur,sar,mer'), L('ghat,pur')],
  guj: [L('Vira,Rander,Bhav,Jam,Surya,Nava,Rana,Man,Dev,Kapad,Megh'), L('nagar,pur,vada,gam,kot'), L('ghat,gam,vada'), L('bandar,nagar')],
  mar: [L('Shiva,Sambha,Bhima,Amba,Rama,Kole,Nim,Vad,Pimpal,Ahmad,Wai,Sinha'), L('gaon,vadi,gad,ner,nagar'), L('ghat,gaon,tir'), L('durg,gad')],
  tel: [L('Rama,Bhima,Narasa,Raja,Nanda,Venkata,Kota,Peda,China,Ganga,Vijaya,Anna'), L('konda,peta,palli,puram,varam'), L('varam,revu,lanka,palem'), L('patnam,palem')],
  kan: [L('Bana,Hosa,Rama,Chika,Dodda,Deva,Basava,Channa,Kempe,Halle'), L('halli,uru,pura,durga'), L('kere,hole,halli'), L('patna,uru')],
  mal: [L('Kotta,Chera,Malla,Puthen,Vada,Thiru,Kadu,Aru,Peru,Nila'), L('kad,puram,kunnu,cheri'), L('puzha,kadavu,kara'), L('thura,cheri,pattanam')],
  tam: [L('Tiru,Puthu,Perum,Kanchi,Raja,Chola,Nalla,Vella,Meen,Karai,Kottai,Senga'), L('puram,ur,kudi,mangalam,palayam'), L('turai,karai,aru,ur'), L('patnam,turai,kudi')],
  cin: [L('Anura,Polon,Maha,Ran,Kuru,Rata,Hambi,Weli,Kala,Minne'), L('pura,gama,gala,nuwara'), L('oya,ganga,tota'), L('tota,gama')],
  pun: [L('Guru,Fateh,Sher,Gujar,Hafiz,Rasul,Jhang,Amrit,Tara,Nur,Wazir'), L('wala,pur,kot,garh,sar'), L('pattan,wala,pur')],
  kas: [L('Pam,Anant,Sona,Avanti,Bij,Gul,Shah,Zain,Hari'), L('pur,nag,marg,gam'), L('kadal,yar,gam')],
  sin: [L('Tando ,Goth ,Mirpur ,Shah '), L('Allahyar,Muhammad,Bakhsh,Jam,Sakro,Ghulam,Karim'), L('Darya,Pattan,Bukera'), L('Bandar,Ghorabari')],
  pas: [L('Qala-i ,Dasht-i ,Deh '), L('Nau,Zaman,Bala,Shahi,Sabz,Safed,Ghazi'), L('Ab,Pul,Rud')],
  per: [L('Nur,Shah,Aliya,Farah,Sultan,Mehr,Khosrow,Abbas,Hossein,Dowlat,Safi'), L('abad,shahr'), L('rud,abad'), L('abad')],
  tki: [L('Yangi ,Qizil ,Aq ,Qara ,Katta ,Besh '), L('Qala,Tepe,Bazar,Kent,Qurgan'), L('Suv,Keçik,Darya')],
  tur: [L('Yeni ,Ak ,Kara ,Altın ,Kızıl ,Ulu ,Gök '), L('Hisar,Şehir,Kale,Pazar,Saray'), L('Köprü,Irmak,Su,Geçit'), L('Liman,İskele')],
  ara: [L('Qasr al-,Tell al-,Aïn al-,Deir al-,Bir al-,Madinat al-,Khan al-'), L('Nasr,Salam,Amal,Nour,Fath,Rahma,Hajar,Nakhl'), L('Jisr,Nahr,Shatt,Sawaqi'), L('Bahr,Marsa')],
  egy: [L('Kafr ,Minyat ,Tall ,Shubra ,Beni '), L('Hassan,Salim,Mansour,Ghanem,Aamer,Nasr'), L('en-Nil,el-Qantara,el-Maadi,el-Bahr')],
  eth: [L('Debre ,Addis ,Bahir ,Enda ,Amba '), L('Selam,Berhan,Alem,Sina,Mariam,Giyorgis'), L('Wenz,Dar,Abay')],
  som: [L('Bur ,Ceel ,War ,Beled '), L('Cad,Dheer,Hakaba,Xaawo,Weyne'), L('Webi,Jowhar'), L('Xeeb,Marsa')],
  swa: [L('Mji ,Kijiji ,Shela ,Pwani '), L('Mpya,Mkuu,Mwema,Kongwe'), L('Mtoni,Kivukoni,Mlangoni'), L('Bandarini,Pwani,Mchangani')],
  bir: [L('Shwe,Aung,Myit,Yadana,Thiri,Mingala,Nyaung,Min'), L('bo,myo,daung,gyi,zin'), L('kyi,wa,chaung,seik'), L('wa,seik')],
  tha: [L('Ban ,Bang ,Nakhon ,Chai ,Nong '), L('Kaeo,Thong,Mai,Yai,Suk,Phra,Luang'), L('Pak Nam,Tha Ruea,Khlong,Tha Mai'), L('Pak Nam,Laem,Saen')],
  lao: [L('Muang ,Ban ,Vieng ,Pak '), L('Kham,Xay,Sing,Thong,Mai,Keo'), L('Ou,Nam,Khong,Beng')],
  khm: [L('Phnom ,Prey ,Kompong ,Stung ,Wat '), L('Thom,Chhnang,Speu,Meas,Tauch,Sambor'), L('Luong,Tonle,Kraom,Chroy'), L('Som,Seila')],
  vie: [L('Tân ,Vĩnh ,Phú ,An ,Long ,Bình ,Hưng '), L('An,Yên,Thành,Lộc,Thọ,Hòa,Phúc'), L('Giang,Hà,Châu,Bến'), L('Hải,Cảng')],
  mly: [L('Kota ,Kampung ,Bukit ,Pasir '), L('Baharu,Jaya,Sentosa,Indah,Makmur,Raya'), L('Muara,Sungai,Kuala,Hulu'), L('Pantai,Tanjung,Pelabuhan')],
  jav: [L('Sido,Suko,Karang,Wono,Purwo,Mojo,Sumber,Tirto'), L('rejo,anyar,harjo,sari,mulyo'), L('kali,banyu,bengawan'), L('segara,pesisir')],
  tag: [L('Bagong ,San ,Santa ,Mabini '), L('Bayan,Silang,Pag-asa,Maligaya,Lupa'), L('Ilog,Wawa,Tulay'), L('Dagat,Look')],
  chi: [L('Xin,An,Yong,Tai,Fu,Chang,Guang,Ping,Long,Qing'), L('an,ning,cheng,yang,ping,feng'), L('jiang,he,kou,du,zhou'), L('hai,gang,pu')],
  man: [L('Yong,Ning,Fu,Xing,Kai,Hulan,Ila,Amba'), L('gang,cheng,yuan,tun'), L('ula,jiang,he')],
  mon: [L('Khara ,Kuku ,Sain ,Bayan ,Tsagaan '), L('Khoto,Balgas,Uul,Khüree,Süm'), L('Gol,Nuur,Usu')],
  tib: [L('Tashi,Samdrup,Dechen,Norbu,Lhun,Rin,Pal'), L('ling,dzong,gang,ding'), L('chu,sam,do')],
  cor: [L('Sin,Yeong,Gwang,Chang,An,Dong,Pyeong'), L('ju,seong,cheon,won'), L('cheon,gang,na'), L('po,jin,san')],
  jap: [L('Shin,Ima,Taka,Matsu,Fuji,Yoshi,Naga,Hiro'), L('mura,machi,shiro,da,yama'), L('gawa,bashi,kawa,zuka'), L('hama,zaki,minato,ura')],
};
const R = { Afghanistan: 'pas', Baloutchistan: 'pas', Pendjab: 'pun', Khorassan: 'per', 'Plateau iranien': 'per', Perse: 'per', Transoxiane: 'tki', 'Turkestan oriental': 'tki', 'Steppe kirghize': 'tki', Cachemire: 'kas', Sindh: 'sin', Hindoustan: 'hin', Malwa: 'hin', Népal: 'hin', Rajputana: 'raj', Orissa: 'ori', Bengale: 'ben', Assam: 'ass', Gujarat: 'guj', Anatolie: 'tur', Caucase: 'tur', Syrie: 'ara', Hedjaz: 'ara', Yémen: 'ara', Oman: 'ara', Mésopotamie: 'ara', Arabie: 'ara', Soudan: 'ara', Égypte: 'egy', Nubie: 'egy', Abyssinie: 'eth', Somalie: 'som', 'Côte swahilie': 'swa', Cambodge: 'khm', Siam: 'tha', Birmanie: 'bir', Annam: 'vie', Malaisie: 'mly', Sumatra: 'mly', Bornéo: 'mly', Célèbes: 'mly', 'Nouvelle-Guinée': 'mly', Java: 'jav', Philippines: 'tag', 'Chine du Sud': 'chi', 'Chine du Nord': 'chi', Formose: 'chi', Yunnan: 'chi', Sichuan: 'chi', Mandchourie: 'man', Gobi: 'mon', Mongolie: 'mon', Tibet: 'tib', Himalaya: 'tib', Corée: 'cor', Japon: 'jap' };
/** Le peuple qui nomme les lieux d'une région, à cet endroit (les langues ne suivent pas toutes les provinces). */
export function peupleLieu(region, lat, lon) {
  if (region === 'Deccan') return lon > 78.6 ? 'tel' : lat < 16.2 ? 'kan' : 'mar'; if (region === 'Malabar') return lat > 12.4 ? 'kan' : 'mal'; if (region === 'Carnatic') return lat > 13.6 ? (lon > 77.6 ? 'tel' : 'kan') : lon < 77.2 && lat > 11.8 ? 'kan' : 'tam';
  if (region === 'Ceylan') return lat > 8.7 ? 'tam' : 'cin'; if (region === 'Tonkin') return lon < 103.6 ? 'lao' : lat > 23.2 ? 'chi' : 'vie'; if (region === 'Annam') return lon < 106.4 && lat > 14 ? 'lao' : 'vie'; if (region === 'Cambodge') return lat < 11.2 && lon > 105.6 ? 'vie' : 'khm'; if (region === 'Philippines') return 'tag'; return R[region] || 'hin';
}
