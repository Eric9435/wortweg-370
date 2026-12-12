/* WortWeg 370 · one complete continuous list per selected CEFR level. */
(()=>{
 'use strict';
 const stylesheet=document.createElement('link');stylesheet.rel='stylesheet';stylesheet.href='./bank-browser.css?v=145';document.head.append(stylesheet);
 const $=id=>document.getElementById(id);
 const section=$('bank'),list=$('wordList'),search=$('wordSearch'),level=$('bankLevel'),counter=$('bankCount'),data=$('data');
 if(!section||!list||!search||!level||!counter||!data)return;
 let words;try{words=JSON.parse(data.textContent).bank;}catch{return;}
 if(!Array.isArray(words))return;
 // Goethe B1 reference metadata: existing WortWeg record ID, PDF page, German word fingerprint.
 // Source: supplied Goethe-Zertifikat B1 Wortliste, 2016, pp. 8–102.
 // Conservative exact headword comparison, not an exhaustive official-list transcription.
 const goetheIndex=new Map([[1,14,2877793344],[7,16,3762425245],[8,17,2271437788],[9,17,4221009792],[10,17,455432284],[31,17,1526719411],[32,17,1092940518],[33,18,3056952131],[34,18,1342099816],[35,19,509947644],[38,19,1326693857],[39,19,1235368620],[42,19,1118993850],[43,19,501405960],[44,19,3794727753],[45,20,313292234],[46,20,630797245],[47,20,1800744064],[48,20,1063516615],[49,21,3505000242],[50,21,3338227915],[51,21,711186616],[52,22,3777447150],[53,23,1477509456],[55,23,2965668588],[56,23,835181038],[59,24,2125007731],[60,24,1437486795],[61,24,769988775],[62,25,3792458734],[64,26,2617114309],[65,26,395284632],[66,26,304599680],[68,27,2560206126],[69,27,2015035480],[91,27,1741352245],[92,27,2215482310],[94,28,2526225804],[95,28,1123804838],[97,28,2068348126],[99,28,4235547767],[100,28,986752747],[103,29,2436996446],[104,29,3144841829],[105,29,3634846804],[107,29,3772794796],[108,8,2449922001],[110,29,1478281302],[111,36,3662615103],[112,30,4135177636],[114,30,2957151026],[115,30,2381727102],[121,31,2847196884],[122,31,633463314],[124,32,2797412508],[127,32,1950083831],[128,32,612771739],[129,32,2459565286],[130,8,4146038534],[133,33,592685251],[136,34,1652661535],[138,35,338736585],[140,38,1176137065],[141,38,4046890901],[142,38,2423108013],[148,13,1081752513],[150,39,1559061469],[155,39,1621946225],[156,39,1869743366],[160,39,2395343522],[161,39,2496101915],[162,39,4232749418],[165,40,3611638354],[166,40,3374768542],[169,40,27578233],[170,13,601259765],[172,40,602259321],[175,41,4151994018],[176,41,1058829695],[177,41,2310227822],[178,41,17366266],[179,41,1569559637],[181,41,2511595663],[183,42,166585484],[191,42,3861560192],[196,43,3789317662],[197,42,3314259703],[198,43,827665542],[199,44,495701199],[200,44,2078909753],[201,44,294642772],[202,44,212475817],[203,45,4066878732],[205,45,2296824205],[209,46,232390149],[210,46,2364841355],[219,46,1532135258],[223,46,691662749],[224,47,344041826],[229,47,1412778439],[241,47,96468067],[242,48,373977882],[243,48,3573846179],[245,49,158832554],[247,49,1344642628],[248,49,2340352662],[256,49,2862591563],[257,49,477198310],[260,50,1407343053],[261,50,4185447567],[262,50,1193823039],[263,51,315798437],[266,51,2916872369],[267,48,2081772443],[270,50,962964804],[274,51,3825984997],[275,51,1094220446],[276,8,1654075924],[277,52,1816099348],[278,15,169625850],[279,53,3127856346],[280,53,2151767359],[283,53,1419783002],[286,53,869194633],[293,54,4250481947],[296,54,2921172970],[297,54,3593996923],[300,55,3156180046],[307,55,3611992055],[308,55,3113872289],[310,55,1499197966],[311,56,3137865958],[312,56,1572299480],[313,57,568509907],[314,57,1590416508],[318,57,2616865440],[319,58,3219346421],[322,54,3932161299],[324,56,3775218275],[325,56,1336127812],[326,57,3710132734],[328,58,653548150],[329,58,506579708],[331,58,2536210596],[332,59,1894398805],[335,59,1959909676],[342,59,2862093178],[343,59,1608340639],[344,59,396889675],[345,60,3111484210],[346,60,52461538],[347,60,3631506418],[352,60,525727425],[353,60,2657383905],[354,60,1915838428],[355,60,2407862982],[356,60,3617530489],[357,61,2969055747],[358,62,399333718],[359,62,3149270990],[362,63,1476447130],[363,63,2013026532],[367,15,230779163],[368,64,3549386005],[369,14,321456322],[375,15,1487319127],[378,14,2104699708],[379,65,3171997284],[380,65,2252807654],[381,65,4289735886],[382,64,1828937672],[383,64,1980330407],[384,65,2224629145],[385,65,2384471955],[386,14,2521438991],[387,66,638814067],[388,66,559597202],[389,66,2296524825],[390,66,1369687092],[391,66,1222622323],[392,66,1556056132],[394,66,647598827],[412,66,841883261],[413,67,379848471],[414,67,2796843209],[415,67,728927066],[418,68,3535374393],[419,68,3319386153],[422,68,3107627028],[423,68,251802611],[424,68,3494623880],[425,68,1298818569],[426,70,1789393073],[427,71,1579966729],[428,73,1012880089],[429,74,584187641],[431,74,3061193929],[432,74,766876619],[434,74,715060837],[438,75,1101806777],[439,75,1169805495],[441,76,3354352714],[445,76,1421717541],[454,76,1959450640],[456,77,2631849759],[457,77,979269443],[473,77,675651013],[474,77,1919041417],[481,77,1681437490],[482,78,716833344],[488,78,1250644044],[489,78,1541037476],[491,78,1625075184],[492,78,1683257453],[493,79,4068237813],[496,79,1118248099],[498,78,1843401633],[503,79,3355968616],[504,79,1751528991],[505,70,1516495230],[506,70,1516495230],[509,80,1715108061],[510,80,2992519744],[511,80,1112675351],[512,81,4163394928],[513,81,3280729448],[514,81,832319440],[516,82,2524211695],[517,82,3037752961],[520,82,1058251847],[521,83,2303181096],[522,83,626703264],[523,84,2773540205],[524,84,507391187],[525,84,1732259757],[526,84,1089522334],[527,84,942544658],[529,85,3169756540],[530,85,1424474653],[531,85,3445303166],[532,85,3224442902],[534,14,2698289808],[535,85,1092377557],[536,9,2019018449],[537,86,2462814762],[542,86,3751566678],[561,87,1369462359],[563,87,95939928],[565,87,3238486205],[566,87,2130465956],[567,87,539916493],[568,88,1594918342],[569,88,3725483611],[572,89,1981535332],[573,89,1615018183],[574,90,1523888026],[575,90,1467839300],[577,90,3100848957],[578,91,2430655543],[579,91,217618044],[583,92,479326522],[585,94,193271758],[586,94,2518777204],[587,95,2049003872],[589,96,2180671032],[593,96,3524258580],[594,96,4064452487],[595,96,383959538],[596,96,1246992790],[597,96,1067701080],[602,97,3467146820],[603,97,2745564931],[604,97,3535390129],[605,97,534369729],[606,97,2712992704],[607,98,371176330],[608,98,641056894],[617,98,284676920],[618,98,1773521923],[619,98,1734324814],[621,98,1010148108],[622,98,1648867611],[623,15,526759429],[624,98,2381760450],[625,98,2178457546],[626,99,102973418],[627,99,1546953277],[629,99,687217020],[630,99,3918149029],[632,100,2533230271],[633,100,644017589],[635,100,1483209992],[636,100,833227132],[637,101,782941378],[638,101,118388877],[639,102,2070036838],[640,20,1084243736],[642,88,1398899320],[643,16,2470212298],[644,16,4181197145],[645,16,1889742930],[646,17,2115147937],[667,17,1224573834],[668,18,1707676269],[669,18,3762682243],[670,18,2281425034],[671,18,28119077],[672,18,2979576580],[673,18,2739345110],[688,19,1629722717],[689,20,2394776696],[694,21,1931936388],[695,21,3274126422],[696,21,267372661],[697,22,2801868959],[701,23,3541766043],[702,23,337129049],[704,23,351275033],[705,23,2617715139],[706,24,2568382673],[707,24,335558050],[708,24,1910281624],[709,24,1312801562],[712,25,2718240408],[716,25,2282447428],[717,25,3873740024],[727,25,2160718706],[730,25,691498611],[736,26,2267074914],[739,27,2621537886],[740,27,275972948],[744,27,1840632715],[765,28,1916497720],[775,28,1866456068],[777,23,3954091418],[781,29,2185443252],[782,29,2780500307],[790,29,4190925965],[791,29,1170560341],[792,30,2576835664],[793,30,2397310874],[800,30,1299626388],[801,30,1587612290],[802,31,818387556],[812,31,653628641],[814,32,3112241163],[819,33,2507375313],[820,34,3134146995],[821,34,3018913591],[822,34,2512307686],[830,35,1893657481],[831,35,2518370779],[832,35,1461589877],[833,35,805436083],[835,36,556258876],[836,36,4188244792],[838,37,777231373],[840,37,2514323183],[841,38,4232447721],[842,38,4129312271],[844,39,1644777820],[853,39,4262128913],[854,39,43254447],[855,39,2496101915],[856,39,1201403894],[857,39,1061214102],[859,40,2479772723],[860,40,1355994340],[863,40,3170659858],[865,8,2934209580],[866,40,1542906317],[868,41,1234667621],[869,41,1870048853],[874,41,2004899101],[875,42,1109308134],[879,42,2573562573],[880,42,2861525438],[881,14,2197985072],[883,42,1971238748],[884,43,3196000022],[885,43,205414585],[886,43,1081030458],[887,43,1450405131],[891,43,510224844],[899,44,1254368888],[900,45,2126165431],[902,45,2019242949],[903,45,633032475],[906,45,2906531158],[907,45,4170949683],[908,45,285939233],[909,46,3679674703],[914,46,3181211603],[915,46,1211012266],[916,46,2542873597],[917,46,674580914],[918,46,2680375787],[922,47,1458954419],[923,47,3706159764],[934,47,771406618],[935,47,3635260460],[943,48,2792736482],[944,48,1197424702],[949,49,1361256261],[960,49,1645801127],[963,14,2969482520],[965,49,154972792],[966,49,2262686561],[967,50,376575167],[968,50,3285693819],[969,50,1679521403],[970,50,2821761209],[971,50,1213705639],[972,50,2968784100],[973,51,3952831722],[978,51,462166059],[980,50,3342452121],[981,51,995031452],[982,51,3407158055],[994,52,2517282643],[997,53,2368239506],[998,53,3630568050],[1008,54,1444423282],[1012,54,3909373308],[1015,55,952040440],[1019,55,2764887190],[1026,55,2738657937],[1030,56,868578534],[1031,56,2043906140],[1035,57,174680225],[1037,57,198062888],[1039,57,946189858],[1040,57,2923148256],[1044,58,1406807924],[1045,58,3200269001],[1046,58,2173404646],[1047,58,4168350107],[1054,58,3060546578],[1062,59,4187154048],[1072,59,3245354405],[1076,59,710004221],[1094,60,577587836],[1095,60,831410842],[1096,61,3922369262],[1097,61,323119025],[1098,61,4146800667],[1099,61,2100172064],[1100,61,2897511814],[1101,8,1867151085],[1102,62,1652599113],[1105,62,1047251103],[1106,13,2195168301],[1110,62,3274797996],[1113,62,2153105268],[1116,62,2500471263],[1117,63,3749836278],[1118,63,2015059718],[1120,63,1730300031],[1121,63,4219490977],[1122,63,291077544],[1123,63,4097690940],[1124,63,2598507701],[1125,64,3469509626],[1126,64,1482054488],[1127,64,4280815562],[1140,65,4216083581],[1144,64,2595786283],[1145,64,1877491844],[1146,64,560120289],[1147,65,4076457579],[1151,65,2874783249],[1154,65,3045627637],[1160,66,2327380293],[1161,66,1720472926],[1163,66,4207041487],[1196,67,378847043],[1198,68,1341184607],[1200,69,1937724707],[1201,69,2351602154],[1204,69,3464890668],[1206,69,854001829],[1207,69,2632276681],[1210,69,1463599371],[1211,69,2804687811],[1213,70,1792656043],[1214,70,1060082654],[1215,70,1755226307],[1216,70,2660326625],[1217,70,995161311],[1218,71,2612851767],[1219,71,1581793398],[1236,71,232227264],[1237,71,2162949509],[1238,71,452442980],[1239,72,1949675145],[1242,72,4294436847],[1244,72,2725206740],[1245,72,3521669228],[1246,73,4007225071],[1248,73,1327521602],[1249,73,2485847366],[1251,74,2283412462],[1252,74,3239633002],[1258,74,1690540718],[1259,74,2599133159],[1266,74,2284817025],[1279,75,1348301111],[1280,75,3452752762],[1289,76,3824458024],[1302,77,3325170601],[1303,77,3710399180],[1307,77,688237220],[1309,78,1677867402],[1316,78,926010839],[1343,79,848397475],[1347,42,3644833999],[1350,20,167960852],[1351,80,3153594701],[1365,14,2502101543],[1367,81,3321241988],[1368,81,22796595],[1369,81,1533683306],[1370,82,1042152927],[1371,82,3916994858],[1374,81,263675014],[1376,84,239049763],[1377,84,2966409326],[1378,84,4172994344],[1381,84,2642694535],[1386,85,1660046384],[1389,85,986592537],[1390,85,1356602729],[1395,85,48820893],[1396,85,3551788985],[1400,86,682616738],[1402,86,3401907751],[1403,86,485024360],[1404,86,1534393840],[1405,86,4225462637],[1423,86,2620840074],[1427,86,350453037],[1433,86,1347527205],[1438,87,2336423917],[1444,88,3184877375],[1445,88,1579055493],[1446,88,867088404],[1449,90,2727236848],[1452,90,3653307306],[1454,90,717818618],[1456,90,3613740880],[1459,90,1065840342],[1460,91,1402431616],[1461,91,2184278933],[1463,91,295186808],[1464,92,423073354],[1465,92,254453039],[1466,92,2709702631],[1467,93,1301197204],[1469,93,3225723813],[1470,93,3444833539],[1471,93,1288399492],[1472,93,1924576849],[1473,93,3827938024],[1474,93,27568357],[1475,94,14622086],[1476,94,4069412467],[1481,94,1717882149],[1482,94,1925055298],[1487,96,3391259628],[1507,97,603437023],[1512,97,1625904265],[1513,97,3601367772],[1518,97,3806060011],[1540,98,1392224625],[1541,14,206626857],[1543,98,1419888674],[1547,99,708740155],[1552,99,3333178051],[1553,100,3811973760],[1557,100,2973540797],[1561,100,2799071638],[1562,100,1845613058],[1566,101,3626944176],[1568,101,2362277190],[1570,88,1600230748],[1571,89,3556231221],[1572,88,873109695],[1575,16,673101178],[1576,16,2503233809],[1577,16,2513777292],[1578,16,1335238918],[1579,17,97137503],[1580,17,1960601736],[1581,17,1526719411],[1582,17,1190687022],[1583,17,3051311725],[1584,18,1435206918],[1588,18,3007233156],[1589,18,3863372063],[1593,19,2357740776],[1608,19,597991200],[1618,20,1360746268],[1622,20,3117918070],[1626,20,525796293],[1627,22,3695594803],[1628,22,77657016],[1629,9,3030562782],[1632,22,1524881288],[1638,22,2444810970],[1640,22,3658597327],[1641,22,3559981210],[1642,23,3902588810],[1644,24,1539910222],[1652,24,786885318],[1653,24,711237402],[1660,25,917109134],[1661,25,1524268932],[1662,25,3703670093],[1663,25,1947405605],[1664,25,3412253230],[1671,26,2934222281],[1673,26,3609448639],[1674,26,335407208],[1680,26,3181999601],[1686,26,2618356107],[1703,29,3681823218],[1704,29,3802085370],[1706,29,2057635536],[1707,29,2367673549],[1708,30,1016455172],[1709,30,1614723369],[1712,30,2313422779],[1722,30,1009307255],[1723,31,15707023],[1730,31,1878697348],[1731,31,2459498767],[1739,33,1680093798],[1741,33,3236894689],[1742,33,4188457743],[1745,33,3167576141],[1746,34,1627653599],[1747,34,1259802060],[1749,35,3775757070],[1754,35,2311664868],[1756,36,3939386069],[1762,36,3868758357],[1763,36,2447070386],[1768,36,2008509486],[1769,36,735292777],[1770,36,735292777],[1781,36,3572163485],[1782,36,1391250742],[1786,37,2381075889],[1792,37,2193209468],[1798,37,2394499505],[1799,37,2497441683],[1806,37,4028716109],[1807,37,194551586],[1813,37,2645485438],[1814,37,2847722376],[1820,37,746152666],[1822,38,2946185979],[1823,38,1168285843],[1825,39,5462067],[1826,39,146350825],[1830,41,2907079240],[1831,41,2392921892],[1835,41,1581881247],[1837,41,1543656336],[1841,41,1624806461],[1847,41,1960923788],[1849,41,280293859],[1857,42,2212040812],[1869,38,1338086090],[1875,41,2830382530],[1878,43,3842026664],[1879,44,1932934731],[1880,44,578384772],[1881,44,1864516793],[1882,44,3876259398],[1883,44,1254368888],[1884,44,3048000972],[1890,44,3851827550],[1891,12,4058883137],[1892,45,3630013205],[1898,45,2525822923],[1899,45,3235598913],[1906,45,1292811385],[1907,45,2140629042],[1908,45,347498570],[1910,45,3564619664],[1916,45,1388294023],[1922,46,3181211603],[1932,46,2615065638],[1933,46,2464049462],[1941,47,4028905952],[1942,47,1443970569],[1943,48,2335185536],[1944,48,3597129381],[1947,49,1991227397],[1948,49,3183931683],[1949,49,2736716089],[1956,51,1681173292],[1965,51,2435338131],[1967,52,1209252627],[1978,53,4150354740],[1979,53,1879268656],[1981,54,2351256044],[1982,54,646995539],[1990,54,3899525791],[1996,55,617869303],[2009,56,3348010173],[2015,56,3269553042],[2016,56,592082140],[2030,58,3355111300],[2032,58,3916658783],[2033,58,2599018469],[2039,58,375045027],[2045,60,4078280125],[2046,60,3127350440],[2052,61,2424784957],[2058,61,2221330783],[2061,61,1579332303],[2063,62,1047251103],[2069,62,2120179281],[2070,62,3500767237],[2073,63,3287037671],[2079,63,2344510175],[2081,63,3385565765],[2088,65,890518598],[2093,65,3354158279],[2094,66,693248393],[2095,67,3056757412],[2096,67,1513510304],[2097,67,2046433765],[2098,66,1010685726],[2099,67,981574417],[2100,68,3080031318],[2104,69,3995689661],[2111,70,1354457291],[2113,71,3582784179],[2123,71,2276206573],[2124,71,800593441],[2125,71,837375532],[2127,71,576732108],[2141,72,2201456554],[2143,72,349876556],[2150,73,2600078839],[2152,73,3292017037],[2157,73,3494513694],[2158,73,802667158],[2159,73,95940462],[2160,12,1416001031],[2166,73,2875469544],[2171,74,3061193929],[2173,74,455993508],[2174,74,415206114],[2180,74,960584187],[2181,75,2962052542],[2190,75,4132111841],[2191,75,504271500],[2194,77,1873729614],[2197,79,2685166625],[2203,78,745975902],[2204,79,765458347],[2210,79,3679298690],[2211,80,1338812578],[2212,80,4286821895],[2213,80,3096316824],[2214,80,3801124087],[2220,80,2742816733],[2226,58,1209703050],[2227,80,165253909],[2233,80,3514213025],[2234,80,3626924546],[2235,81,2898215394],[2236,9,1863427626],[2241,81,775312833],[2242,81,2377841271],[2251,82,3037752961],[2256,12,3491909303],[2259,83,1764825945],[2260,83,3729913749],[2261,83,2080672718],[2263,83,534625226],[2264,83,4252331725],[2266,84,2721995682],[2267,84,677069315],[2268,84,1065565804],[2269,85,857944160],[2270,85,2416261988],[2273,86,977058474],[2274,86,4232864659],[2277,86,3989645300],[2282,86,3135213918],[2283,86,2854656518],[2288,87,332547165],[2294,87,1456292099],[2295,88,2761784350],[2296,89,4232018571],[2302,90,2749714553],[2308,90,3378679217],[2309,90,3378679217],[2317,90,1617322880],[2322,90,2504078805],[2323,90,2504078805],[2328,91,135196459],[2329,91,1028308982],[2334,91,1636782988],[2340,91,2555290778],[2347,91,498772005],[2353,91,1511025731],[2354,91,3396018079],[2366,92,3629859409],[2367,92,3629859409],[2368,92,3629859409],[2379,91,417272291],[2381,92,4079602484],[2383,92,3497857749],[2384,92,2628437592],[2385,92,2232222063],[2386,92,1771916050],[2388,92,1001796910],[2393,92,3567111920],[2394,93,2867991691],[2401,93,3425524602],[2408,93,953093808],[2410,94,3695128761],[2411,91,1222066187],[2416,68,2318202082],[2417,95,1123313877],[2425,95,1969834278],[2426,95,4089330637],[2439,96,1492133672],[2440,96,927706275],[2441,96,927706275],[2442,96,1975665057],[2443,96,1975665057],[2444,96,1151834070],[2448,97,2478701417],[2449,97,2871981345],[2456,98,501303617],[2457,98,496667248],[2463,98,1310702422],[2471,98,874578996],[2474,96,2978531985],[2475,96,2279242909],[2477,100,2848433725],[2481,101,1886154049],[2483,102,3945033603],[2484,17,1908699197],[2485,68,3325072046],[2490,68,534671337],[2496,89,365046115],[2497,89,3170214685],[2503,89,1912229070],[2504,89,1165538869],[2554,18,3762682243],[2572,18,1309906547],[2578,19,580626675],[2643,24,1539910222],[2660,34,4193702512],[2672,24,1524571164],[2673,24,3619068161],[2708,24,2568382673],[2755,25,2909994638],[2775,26,3163416110],[2843,30,2348234956],[2885,12,1342065326],[2956,33,488026495],[3038,36,197951379],[3044,36,2447070386],[3070,36,3804923794],[3152,39,4030511931],[3169,41,3780128371],[3179,41,1543656336],[3204,41,374317118],[3205,41,374317118],[3224,42,942950105],[3309,46,268720144],[3320,46,2542873597],[3339,49,1284000966],[3341,49,2911963785],[3346,48,3351079422],[3358,51,470468500],[3374,51,3407158055],[3414,52,1209252627],[3444,52,2383912153],[3446,54,2504713851],[3517,56,276649376],[3526,56,2151489412],[3578,57,1491472981],[3580,57,4011055647],[3624,58,573636558],[3674,60,4078280125],[3683,60,667056231],[3727,62,2942470469],[3753,63,1085823669],[3762,63,4283954010],[3777,64,349588606],[3778,64,3668378634],[3797,65,94842700],[3847,68,2109840262],[3859,69,1711015105],[3869,12,1127944291],[3872,70,3234581896],[3888,71,232227264],[3938,72,2904429121],[3963,73,4079728868],[3964,12,1416001031],[3992,9,3433271479],[4018,78,1538907385],[4035,80,165253909],[4051,80,1945569222],[4069,82,4043280932],[4070,83,661460451],[4107,84,764503004],[4108,9,2687507653],[4156,86,2938859458],[4175,86,333675689],[4185,86,3374377123],[4239,90,817300750],[4244,91,2184278933],[4245,91,1636782988],[4332,92,1570661256],[4343,93,2633416429],[4345,93,2205730968],[4381,94,433233725],[4391,91,1786032321],[4392,94,1720104724],[4416,95,2612617949],[4418,95,1123313877],[4419,95,1123313877],[4444,95,1009610307],[4484,97,739188166],[4491,98,1569634213],[4493,98,3092250326],[4507,98,1562575297],[4536,101,3561355318],[4560,101,140527728],[4562,9,2433439624],[4565,101,1325521284],[4566,101,1911282429],[4567,101,2828123016],[4577,102,3394552794],[4587,101,3907932857],[4588,102,829128189],[4589,102,99114204],[4593,68,534671337],[4621,9,1935921753],[4897,25,1748724459],[5578,44,2691058574],[7072,84,1629294752]].map(([id,page,fingerprint])=>[String(id),{page,fingerprint}]));
 const goetheNorm=s=>String(s||'').normalize('NFC').replace(/\u00ad/g,'').replace(/\s+/g,' ').trim().toLowerCase();
 const goetheHash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
 const goethePage=w=>{const m=goetheIndex.get(String(w.id));return m&&m.fingerprint===goetheHash(goetheNorm(w.de))?m.page:null};
 const goetheMatches=words.filter(w=>goethePage(w));
 const goetheUnique=new Set(goetheMatches.map(w=>goetheNorm(w.de))).size;
 const fmt=n=>Number(n).toLocaleString('en-US');
 const state={matches:[],level:'ALL',exam:'all',searchView:false};
 const resumeKey='wortweg-listening-resume-v1';
 const currentOwner=()=>String(window.WortWegAccountSnapshot?.uid||'guest');
 const keyFor=owner=>owner==='guest'?resumeKey:resumeKey+':'+owner;
 let sessionOwner='guest';
 function savedListening(owner=currentOwner()){try{return JSON.parse(localStorage.getItem(keyFor(owner))||'{}')||{};}catch{return {};}}
 function saveListening(){try{if(state.searchView||!queue[position])return;const all=savedListening(sessionOwner);all[state.level+'|'+state.exam]={id:queue[position].id,updatedAt:Date.now()};localStorage.setItem(keyFor(sessionOwner),JSON.stringify(all));}catch{}}
 function clearListening(){try{const all=savedListening(sessionOwner);all[state.level+'|'+state.exam]={finished:true,updatedAt:Date.now()};localStorage.setItem(keyFor(sessionOwner),JSON.stringify(all));window.dispatchEvent(new Event('wortweg:study-changed'));}catch{}}
 const make=(tag,cls,label)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(label!==undefined)el.textContent=label;return el;};
 const button=(label,fn)=>{const b=make('button','ww-bank-btn',label);b.type='button';b.addEventListener('click',fn);return b;};
 const chooser=make('div','ww-level-chooser');chooser.id='ww-bank-level-chooser';
 chooser.append(make('h2','','Choose vocabulary level'));chooser.append(make('p','muted','V132 · Full-screen vocabulary'));
 const grid=make('div','ww-level-grid');
 const options=[['A1','Foundation'],['A2','Everyday German'],['B1','Independent'],['B2','Upper intermediate'],['C1','Advanced'],['C2','Mastery'],['ALL','All vocabulary']];
 for(const [lv,title] of options){
  const count=lv==='ALL'?words.length:words.filter(w=>w.level===lv).length;
  const b=button('',()=>openLevel(lv));b.classList.add('ww-level-card');b.dataset.level=lv;
  b.append(make('strong','',lv==='ALL'?'All levels':lv),make('span','',title),make('small','',fmt(count)+' entries'));grid.append(b);
 }
 const official=button('Goethe B1 · official matches',()=>openLevel('ALL',true));
 official.id='ww-bank-goethe-open';official.classList.add('ww-level-card','ww-level-wide');grid.append(official);
 chooser.append(grid);
 const toolbar=make('div','ww-bank-tools');toolbar.id='ww-bank-toolbar';
 toolbar.append(button('Search vocabulary',()=>openLevel('ALL',false,true)));
 const source=make('a','ww-bank-source','Goethe official PDF');source.href='https://www.goethe.de/pro/relaunch/prf/id/Goethe-Zertifikat_B1_Wortliste.pdf';source.target='_blank';source.rel='noopener noreferrer';
 const studio=make('a','ww-bank-source','A1–B1 Vocabulary Studio');studio.href='./goethe-vocabulary-studio.html';toolbar.append(source,studio);chooser.append(toolbar);
 section.prepend(chooser);
 const detailHeading=make('div','ww-level-detail-heading');detailHeading.id='ww-bank-detail-heading';
 const detailBack=button('‹ All levels',()=>showLevels()),detailTitle=make('h2','','Vocabulary');
 detailHeading.append(detailBack,detailTitle);chooser.after(detailHeading);
 const listen=button('▶ Listen',()=>openPlayer());listen.id='ww-bank-listen';detailHeading.append(listen);
 const card=list.parentElement;card.classList.add('ww-bank-content');
 const form=search.closest('.form-grid');const spread=counter.closest('.spread');
 // Keep legacy input IDs for integration, but remove their chrome from normal level screens.
 if(form)form.hidden=true;if(spread)spread.hidden=true;
 card.querySelector('h3')?.setAttribute('hidden','');
 const searchGroup=search.parentElement;searchGroup.classList.add('ww-bank-search-group');
 const examStyle=make('style');examStyle.textContent='.ww-goethe-badge{display:inline-block;margin:4px 0 0 6px;padding:3px 7px;border-radius:6px;background:#ffedd5;color:#7c2d12;border:1px solid #fdba74;font-size:11px;font-weight:700;line-height:1.3;vertical-align:middle;white-space:normal}.ww-goethe-official{border-inline-start:3px solid #d97706!important}';document.head.append(examStyle);
 function play(word){
  closePlayer();
  if(window.WortWegAudio?.speak){window.WortWegAudio.speak(word,undefined,playbackRate());return;}
  if(typeof window.SpeechSynthesisUtterance==='function'&&window.speechSynthesis){
   const utterance=new window.SpeechSynthesisUtterance(word);utterance.lang='de-DE';
   utterance.rate=playbackRate();
   window.speechSynthesis.cancel();window.speechSynthesis.speak(utterance);
  }
 }
 function wordRow(w){
  const item=make('div','item ww-bank-entry');
  item.dataset.wordId=String(w.id);item.dataset.level=String(w.level);
  const info=make('div','ww-bank-entry-info');
  const heading=make('div','name');
  heading.append(document.createTextNode(String(w.de||'')+' '));
  heading.append(make('span','badgetext',String(w.level||'—')));
  const sourcePage=goethePage(w);
  if(sourcePage){item.classList.add('ww-goethe-official');const badge=make('span','ww-goethe-badge','Goethe B1 · p. '+sourcePage);badge.title='Matched to official Goethe B1 Wortliste, PDF page '+sourcePage;heading.append(badge);}
  info.append(heading,make('div','sub',String(w.en||'—')+' · '+String(w.mm||w.my||'—')));
  if(w.type)info.append(make('span','ww-bank-word-type',String(w.type)));
  if(w.pron)info.append(make('div','muted tiny',String(w.pron)));
  const sound=button('🔊',()=>play(w.de));
  sound.classList.add('sound','small');
  sound.setAttribute('aria-label','Hear pronunciation of '+String(w.de||''));
  item.append(info,sound);return item;
 }
 // Optional settings live on the vocabulary page, never on the listening screen.
 const prefs=make('details','ww-listen-prefs');prefs.id='ww-listen-prefs';prefs.hidden=true;
 prefs.append(make('summary','','Listening options'));
 const settings=make('div','ww-bank-player-settings');
 function control(label,el){const l=make('label','',label);l.append(el);settings.append(l);return el;}
 const startAt=control('Start at word',make('input'));startAt.type='number';startAt.min='1';startAt.step='1';startAt.value='1';
 const length=control('Listen to',make('select'));for(const [v,t] of [['all','Entire level'],['5','5 words'],['30','30 words']]){const o=make('option','',t);o.value=v;length.append(o);}
 const language=control('Audio language',make('select'));for(const [v,t] of [['both','German → Myanmar (Neural)'],['native','German → Myanmar (Device voice)'],['de','German only']]){const o=make('option','',t);o.value=v;language.append(o);}
 const speed=control('Playback speed',make('select'));speed.id='ww-bank-speed';
 const rates=[0.75,1,1.25,1.5,1.75,2,2.5],speedKey='wortweg-vocabulary-speed-v1';
 for(const rate of rates){
  const option=make('option','',rate+'×');option.value=String(rate);speed.append(option);
 }
 function playbackRate(){const rate=Number(speed.value);return rates.includes(rate)?rate:1;}
 speed.value='1';
 try{
  const saved=Number(localStorage.getItem(speedKey));
  if(rates.includes(saved))speed.value=String(saved);
 }catch{} // Listening still works when storage is disabled.
 speed.addEventListener('change',()=>{
  try{localStorage.setItem(speedKey,String(playbackRate()));}catch{}
 });
 const germanMode=control('German voice',make('select'));for(const [v,t] of [['neural','Clear neural German (recommended)'],['auto','Device German voice']]){const o=make('option','',t);o.value=v;germanMode.append(o);}
 const downloadStatus=make('p','muted','');downloadStatus.setAttribute('role','status');
 const resume=button('Resume last listening session',()=>{const saved=savedListening()[state.level+'|'+state.exam];const i=state.matches.findIndex(w=>w.id===saved?.id);if(i<0){downloadStatus.textContent='No saved listening session for this level.';return;}startAt.value=String(i+1);openPlayer();});
 resume.hidden=true;
 const downloadMy=button('↓ Myanmar offline audio (Neural)',async()=>{
  const audio=window.WortWegAudio;if(!audio?.downloadMyanmarPack){downloadStatus.textContent='Audio pack engine unavailable.';return;}
  downloadMy.disabled=true;const snapshot=state.matches.slice();
  try{downloadStatus.textContent='Checking Neural Myanmar audio pack…';const result=await audio.downloadMyanmarPack(snapshot.map(w=>w.mm||w.my||''),(n,total)=>{downloadStatus.textContent='Downloading Myanmar audio: '+n+' / '+total;});
   downloadStatus.textContent='Offline Myanmar audio ready: '+result.covered+' / '+result.total+' entries ('+result.provider+').'+(result.covered<result.total?' Some translations have no recorded audio.':'');
  }catch(e){downloadStatus.textContent=e.message;}finally{downloadMy.disabled=false;}
 });
 const downloadDe=button('↓ German offline audio (Neural)',async()=>{const a=window.WortWegAudio;if(!a?.downloadGermanPack)return;downloadDe.disabled=true;try{const r=await a.downloadGermanPack(state.matches.map(w=>w.de),(n,t)=>{downloadStatus.textContent='Downloading German: '+n+' / '+t;});downloadStatus.textContent='German offline audio: '+r.covered+' / '+r.total+' entries.';}catch(e){downloadStatus.textContent=e.message;}finally{downloadDe.disabled=false;}});
 prefs.append(settings,resume,downloadMy,downloadDe,downloadStatus);detailHeading.after(prefs);
 // Listening takes the entire viewport. The only visible control is Close.
 const player=make('div','ww-bank-player ww-bank-full-window');player.id='ww-bank-player';player.hidden=true;
 player.setAttribute('role','dialog');player.setAttribute('aria-modal','true');player.setAttribute('aria-label','Vocabulary listening player');
 const panel=make('div','ww-bank-player-panel');
 const top=make('div','ww-bank-player-top');const playerTitle=make('h2','','Listening');
 const exit=button('×',()=>closePlayer());exit.setAttribute('aria-label','Close listening player');top.append(playerTitle,exit);
 const current=make('p','ww-bank-player-de',''),meaning=make('p','ww-bank-player-my',''),english=make('p','ww-bank-player-en','');
 const ipa=make('p','ww-bank-player-ipa','');ipa.hidden=true;ipa.setAttribute('aria-label','Generated German pronunciation');
 current.lang='de';meaning.lang='my';english.lang='en';
 const count=make('p','muted ww-bank-player-count',''),status=make('p','ww-bank-player-status','');status.setAttribute('role','status');
 const progress=make('progress');progress.max=1;progress.value=0;progress.setAttribute('aria-label','Listening progress');
 const stage=make('div','ww-bank-player-stage');stage.append(current,ipa,meaning,english);
 const footer=make('div','ww-bank-player-footer');footer.append(progress,status);
 panel.append(top,count,stage,footer);player.append(panel);document.body.append(player);
 let queue=[],position=0,end=0,first=0,run=0,playing=false,previousFocus=null;
 function updatePlayer(){
  const word=queue[Math.min(position,end-1)];current.textContent=word?.de||'';meaning.textContent=word?.mm||word?.my||'';english.textContent=word?.en||'';
  const total=Math.max(0,end-first),done=Math.max(0,Math.min(position-first,total));
  count.textContent=total?fmt(Math.min(done+1,total))+' / '+fmt(total):'No words';
  progress.max=Math.max(1,total);progress.value=done;
 }
 function interrupt(){run++;playing=false;window.WortWegAudio?.cancel?.();}
 function openPlayer(){
  if(!state.matches.length)return;interrupt();sessionOwner=currentOwner();queue=state.matches.slice();
  first=position=Math.max(0,Math.min(queue.length-1,Math.floor(Number(startAt.value)||1)-1));
  end=length.value==='all'?queue.length:Math.min(queue.length,first+Number(length.value));
  const rate=playbackRate();
  prefs.open=false;previousFocus=document.activeElement;playerTitle.textContent=(state.exam==='official'?'Goethe B1':state.level==='ALL'?'All levels':state.level)+' · Listening'+(rate===1?'':' · '+rate+'×');
  ipa.hidden=true;ipa.textContent='';player.hidden=false;document.body.classList.add('ww-bank-listening-open');
  updatePlayer();exit.focus();startPlayer(rate);
 }
 function closePlayer(){
  if(player.hidden)return;if(position<end){saveListening();startAt.value=String(position+1);resume.hidden=state.searchView;window.dispatchEvent(new Event('wortweg:study-changed'));}interrupt();player.hidden=true;queue=[];
  document.body.classList.remove('ww-bank-listening-open');
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});previousFocus=null;
 }
 window.addEventListener('wortweg:german-neural-fallback',()=>{if(!player.hidden)status.textContent='German · device fallback';});
 let myError='';window.addEventListener('wortweg:myanmar-audio-error',e=>{myError=String(e.detail||'');});
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 async function startPlayer(rate){
  const audio=window.WortWegAudio;
  if(!audio?.speakAsync){status.textContent='Audio engine is not available. Reload the app.';return;}
  playing=true;const token=++run;let unavailableMyanmar=0,deviceMyanmar=0;updatePlayer();
  try{
   while(token===run&&position<end){
    const word=queue[position];saveListening();updatePlayer();ipa.hidden=true;ipa.textContent='';status.textContent='German…';
    const currentPosition=position;audio.germanIPA?.(word.de).then(p=>{if(token===run&&position===currentPosition&&p){ipa.textContent='/'+p+'/';ipa.hidden=false;}}).catch(()=>{});
    const de=await audio.speakAsync(word.de,'de',germanMode.value,rate);if(token!==run)return;
    if(!de)throw Error('German audio unavailable. Check your speech settings.');
    if(language.value!=='de'){
     const my=String(word.mm||word.my||'').trim();
     if(my&&/[\u1000-\u109f\uaa60-\uaa7f\ua9e0-\ua9ff]/.test(my)){
      await wait(350/rate);if(token!==run)return;status.textContent='Myanmar…';
      const speakMyanmar=()=>audio.speakAsync(my,'my',language.value==='both'?'neural':'auto',rate);
      myError='';let ok=await speakMyanmar();if(token!==run)return;
      const missing=()=>/audio index is out of date or unavailable/i.test(myError);
      if(!ok&&!missing()){status.textContent='Retrying Myanmar audio…';await wait(800);if(token!==run)return;myError='';ok=await speakMyanmar();if(token!==run)return;}
      if(!ok&&language.value==='both'&&audio.hasMyanmarVoice?.()){
       status.textContent='Myanmar · device voice fallback';myError='';ok=await audio.speakAsync(my,'my','auto',rate);if(token!==run)return;if(ok)deviceMyanmar++;
      }
      if(!ok){unavailableMyanmar++;status.textContent='Myanmar audio unavailable ('+unavailableMyanmar+' skipped); continuing with German.';await wait(500);if(token!==run)return;}
     }else{unavailableMyanmar++;status.textContent='Myanmar translation unavailable; continuing with German.';}
    }
    await wait(650/rate);if(token!==run)return;position++;
   }
   if(token!==run)return;playing=false;clearListening();resume.hidden=true;status.textContent='Finished.'+(deviceMyanmar?' Myanmar device voice: '+deviceMyanmar+'.':'')+(unavailableMyanmar?' Myanmar audio unavailable: '+unavailableMyanmar+'; reopen after the audio pack updates to review.':'');updatePlayer();
  }catch(e){if(token!==run)return;saveListening();interrupt();status.textContent=e.message+' Close and use Resume last listening session to retry.';updatePlayer();}
 }
 window.addEventListener('pagehide',closePlayer);
 window.addEventListener('wortweg:account',()=>{if(!player.hidden&&sessionOwner!==currentOwner())closePlayer();if(section.dataset.wwBankView==='words'){const saved=savedListening()[state.level+'|'+state.exam];resume.hidden=state.searchView||!state.matches.some(w=>w.id===saved?.id);}});
 player.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closePlayer();}else if(e.key==='Tab'){e.preventDefault();exit.focus();}});
 function render(){
  const q=search.value.trim().toLocaleLowerCase();
  state.matches=words.filter(w=>(state.level==='ALL'||w.level===state.level)&&(state.exam!=='official'||!!goethePage(w))&&(!q||[w.de,w.en,w.mm,w.my].some(t=>String(t||'').toLocaleLowerCase().includes(q))));
  list.replaceChildren();
  if(section.dataset.wwBankView!=='words')return;
  const frag=document.createDocumentFragment();
  for(const w of state.matches)frag.append(wordRow(w));
  if(!state.matches.length)frag.append(make('p','ww-bank-empty','No matching words.'));
  list.append(frag);
  startAt.max=String(Math.max(1,state.matches.length));listen.disabled=!state.matches.length;
  counter.textContent=fmt(state.matches.length)+' entries';
  detailTitle.textContent=(state.searchView?'Search vocabulary':state.exam==='official'?'Goethe B1 vocabulary':state.level==='ALL'?'All vocabulary':state.level+' vocabulary')+' · '+fmt(state.matches.length);
 }
 function showLevels(resetScroll=true){
  closePlayer();
  section.dataset.wwBankView='levels';chooser.hidden=false;detailHeading.hidden=true;prefs.hidden=true;prefs.open=false;
  list.replaceChildren();state.matches=[];search.value='';state.searchView=false;
  if(form)form.hidden=true;
  if(resetScroll){window.scrollTo?.(0,0);window.WortWegPageNavigation?.refresh?.();}
 }
 function openLevel(lv,officialOnly=false,searchView=false){
  closePlayer();
  if(!options.some(x=>x[0]===lv))lv='ALL';
  state.level=lv;state.exam=officialOnly?'official':'all';state.searchView=searchView;
  level.value=lv;search.value='';
  section.dataset.wwBankView='words';chooser.hidden=true;detailHeading.hidden=false;prefs.hidden=false;prefs.open=false;
  startAt.value='1';length.value='all';language.value='both';germanMode.value='neural';downloadStatus.textContent='';
  if(form)form.hidden=!searchView;
  render();const saved=savedListening()[state.level+'|'+state.exam];resume.hidden=state.searchView||!state.matches.some(w=>w.id===saved?.id);window.scrollTo?.(0,0);window.WortWegPageNavigation?.refresh?.();
 }
 search.oninput=()=>{closePlayer();render();};level.onchange=()=>openLevel(level.value);
 window.WortWegBank={render,openLevel,showLevels,back:()=>{if(!player.hidden){closePlayer();return true;}if(section.dataset.wwBankView!=='words')return false;showLevels();return true;},getView:()=>section.dataset.wwBankView,getSummary:()=>({total:words.length,matches:state.matches.length,shown:state.matches.length,page:1,pages:null,mode:'continuous',goetheFilter:state.exam,goetheMatched:goetheMatches.length,goetheUnique}),getGoetheSummary:()=>({matchedRecords:goetheMatches.length,uniqueEntries:goetheUnique,totalRecords:words.length}),getGoethePage:goethePage};
 showLevels(false);
 if(new URLSearchParams(window.location.search).get('goethe')==='b1'){openLevel('ALL',true);window.WortWeg?.navigate?.('bank');}
})();
