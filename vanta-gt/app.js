import {
  AdditiveBlending,
  AnimationMixer,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DataTexture,
  DataTextureLoader,
  DataUtils,
  DepthTexture,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  EquirectangularReflectionMapping,
  Float32BufferAttribute,
  FloatType,
  FogExp2,
  FullScreenQuad,
  GLTFLoader,
  Group,
  HalfFloatType,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  LinearFilter,
  LinearSRGBColorSpace,
  LoopOnce,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Quaternion,
  RGBAFormat,
  RepeatWrapping,
  RingGeometry,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  WebGLRenderer,
  mergeGeometries
} from "../cinema/three.js";

// three/examples/jsm/libs/meshopt_decoder.module.js
var MeshoptDecoder = function() {
  var wasm_base = "b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuixkbeeeddddillviebeoweuecj:Gdkr;Neqo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949WboY9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVJ9V29VVbrl79IV9Rbwq:VZkdbk:XYi5ud9:du8Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxcj;abad9Uc;WFbGcjdadca0EhmaialfgPar9Rgoadfhsavaoadz:jjjjbgzceVhHcbhOdndninaeaO9nmeaPax9RaD6mdamaeaO9RaOamfgoae6EgAcsfglc9WGhCabaOad2fhXaAcethQaxaDfhiaOaeaoaeao6E9RhLalcl4cifcd4hKazcj;cbfaAfhYcbh8AazcjdfhEaHh3incbh5dnawTmbaxa8Acd4fRbbh5kcbh8Eazcj;cbfhqinaih8Fdndndndna5a8Ecet4ciGgoc9:fPdebdkaPa8F9RaA6mrazcj;cbfa8EaA2fa8FaAz:jjjjb8Aa8FaAfhixdkazcj;cbfa8EaA2fcbaAz:kjjjb8Aa8FhixekaPa8F9RaK6mva8FaKfhidnaCTmbaPai9RcK6mbaocdtc:q:G:cjbfcj:G:cjbawEhaczhrcbhlinargoc9Wfghaqfhrdndndndndndnaaa8Fahco4fRbbalcoG4ciGcdtfydbPDbedvivvvlvkar9cb83bwar9cb83bbxlkarcbaiRbdai8Xbb9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbaqaofgrcGfcbaicdfa8J9c8N1:NfghRbbag9cjjjjjw:dg8J9qE86bbarcVfcbaha8J9c8M1:NfghRbbag9cjjjjjl:dg8J9qE86bbarc7fcbaha8J9c8L1:NfghRbbag9cjjjjjd:dg8J9qE86bbarctfcbaha8J9c8K1:NfghRbbag9cjjjjje:dg8J9qE86bbarc91fcbaha8J9c8J1:NfghRbbag9cjjjj;ab:dg8J9qE86bbarc4fcbaha8J9cg1:NfghRbbag9cjjjja:dg8J9qE86bbarc93fcbaha8J9ch1:NfghRbbag9cjjjjz:dgg9qE86bbarc94fcbahag9ca1:NfghRbbai8Xbe9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbarc95fcbaha8J9c8N1:NfgiRbbag9cjjjjjw:dg8J9qE86bbarc96fcbaia8J9c8M1:NfgiRbbag9cjjjjjl:dg8J9qE86bbarc97fcbaia8J9c8L1:NfgiRbbag9cjjjjjd:dg8J9qE86bbarc98fcbaia8J9c8K1:NfgiRbbag9cjjjjje:dg8J9qE86bbarc99fcbaia8J9c8J1:NfgiRbbag9cjjjj;ab:dg8J9qE86bbarc9:fcbaia8J9cg1:NfgiRbbag9cjjjja:dg8J9qE86bbarcufcbaia8J9ch1:NfgiRbbag9cjjjjz:dgg9qE86bbaiag9ca1:NfhixikaraiRblaiRbbghco4g8Ka8KciSg8KE86bbaqaofgrcGfaiclfa8Kfg8KRbbahcl4ciGg8La8LciSg8LE86bbarcVfa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc7fa8Ka8Lfg8KRbbahciGghahciSghE86bbarctfa8Kahfg8KRbbaiRbeghco4g8La8LciSg8LE86bbarc91fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc4fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc93fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc94fa8Kahfg8KRbbaiRbdghco4g8La8LciSg8LE86bbarc95fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc96fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc97fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc98fa8KahfghRbbaiRbigico4g8Ka8KciSg8KE86bbarc99faha8KfghRbbaicl4ciGg8Ka8KciSg8KE86bbarc9:faha8KfghRbbaicd4ciGg8Ka8KciSg8KE86bbarcufaha8KfgrRbbaiciGgiaiciSgiE86bbaraifhixdkaraiRbwaiRbbghcl4g8Ka8KcsSg8KE86bbaqaofgrcGfaicwfa8Kfg8KRbbahcsGghahcsSghE86bbarcVfa8KahfghRbbaiRbeg8Kcl4g8La8LcsSg8LE86bbarc7faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarctfaha8KfghRbbaiRbdg8Kcl4g8La8LcsSg8LE86bbarc91faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc4faha8KfghRbbaiRbig8Kcl4g8La8LcsSg8LE86bbarc93faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc94faha8KfghRbbaiRblg8Kcl4g8La8LcsSg8LE86bbarc95faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc96faha8KfghRbbaiRbvg8Kcl4g8La8LcsSg8LE86bbarc97faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc98faha8KfghRbbaiRbog8Kcl4g8La8LcsSg8LE86bbarc99faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc9:faha8KfghRbbaiRbrgicl4g8Ka8KcsSg8KE86bbarcufaha8KfgrRbbaicsGgiaicsSgiE86bbaraifhixekarai8Pbw83bwarai8Pbb83bbaiczfhikdnaoaC9pmbalcdfhlaoczfhraPai9RcL0mekkaoaC6moaimexokaCmva8FTmvkaqaAfhqa8Ecefg8Ecl9hmbkdndndndnawTmbasa8Acd4fRbbgociGPlbedrbkaATmdaza8Afh8Fazcj;cbfhhcbh8EaEhaina8FRbbhraahocbhlinaoahalfRbbgqce4cbaqceG9R7arfgr86bbaoadfhoaAalcefgl9hmbkaacefhaa8Fcefh8FahaAfhha8Ecefg8Ecl9hmbxikkaATmeaza8Afhaazcj;cbfhhcbhoceh8EaYh8FinaEaofhlaa8Vbbhrcbhoinala8FaofRbbcwtahaofRbbgqVc;:FiGce4cbaqceG9R7arfgr87bbaladfhlaLaocefgofmbka8FaQfh8FcdhoaacdfhaahaQfhha8EceGhlcbh8EalmbxdkkaATmbaocl4h8Eaza8AfRbbhqcwhoa3hlinalRbbaotaqVhqalcefhlaocwfgoca9hmbkcbhhaEh8FaYhainazcj;cbfahfRbbhrcwhoaahlinalRbbaotarVhralaAfhlaocwfgoca9hmbkara8E94aq7hqcbhoa8Fhlinalaqao486bbalcefhlaocwfgoca9hmbka8Fadfh8FaacefhaahcefghaA9hmbkkaEclfhEa3clfh3a8Aclfg8Aad6mbkaXazcjdfaAad2z:jjjjb8AazazcjdfaAcufad2fadz:jjjjb8AaAaOfhOaihxaimbkc9:hoxdkcbc99aPax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaok:ysezu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnalaeci9UgrcHf6mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:kjjjb8Aav9cu83iUav9cu83i8Wav9cu83iyav9cu83iaav9cu83iKav9cu83izav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbavaiaqaDcsGfRbbgscl4gP9RcsGcdtfydbaxcefgOaPEhDavaias9RcsGcdtfydbaOaPTgzfgOascsGgPEhsaPThPdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiazfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaPfhiaOaPfhxxekaxcbalRbbgsEgHaDc;:eSgDfhOascsGhAdndnascl4gCmbaOcefhzxekaOhzavaiaC9RcsGcdtfydbhOkdndnaAmbazcefhxxekazhxavaias9RcsGcdtfydbhzkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhHascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaHhDxekaDcefhDkasce4cbasceG9R7amfgmhHkdndnaCcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhOaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkaOhsxekascefhskaPce4cbaPceG9R7amfgmhOkdndnaAcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhzaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkazhlxekalcefhlkaPce4cbaPceG9R7amfgmhzkdndnadcd9hmbabarcetfgDaH87ebaDclfaz87ebaDcdfaO87ebxekabarcdtfgDaHBdbaDcwfazBdbaDclfaOBdbkavc;abfaocitfgDaOBdbaDaHBdlavaicdtfaHBdbavc;abfaocefcsGcitfgDazBdbaDaOBdlavaicefgicsGcdtfaOBdbavc;abfaocdfcsGcitfgDaHBdbaDazBdlavaiaCTaCcsSVfgicsGcdtfazBdbaiaATaAcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnalaecvf9pmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk:4ioiue99dud99dud99dnaeTmbcbhiabhlindndnal8Uebgv:YgoJ:ji:1Salcof8UebgrciVgw:Y:vgDNJbbbZJbbb:;avcu9kEMgq:lJbbb9p9DTmbaq:Ohkxekcjjjj94hkkalclf8Uebhvalcdf8UebhxalarcefciGcetfak87ebdndnax:YgqaDNJbbbZJbbb:;axcu9kEMgm:lJbbb9p9DTmbam:Ohxxekcjjjj94hxkabaiarciGgkfcd7cetfax87ebdndnav:YgmaDNJbbbZJbbb:;avcu9kEMgP:lJbbb9p9DTmbaP:Ohvxekcjjjj94hvkalarcufciGcetfav87ebdndnawaw2:ZgPaPMaoaoN:taqaqN:tamamN:tgoJbbbbaoJbbbb9GE:raDNJbbbZMgD:lJbbb9p9DTmbaD:Ohrxekcjjjj94hrkalakcetfar87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk:Tvirud99eudndnadcl9hmbaeTmeindndnabRbbgiabcefgl8Sbbgvabcdfgo8Sbbgrf9R:YJbbuJabcifgwRbbgdce4adVgDcd4aDVgDcl4aDVgD:Z:vgqNJbbbZMgk:lJbbb9p9DTmbak:Ohxxekcjjjj94hxkaoax86bbdndnaraif:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohoxekcjjjj94hokalao86bbdndnavaifar9R:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabai86bbdndnaDadcetGadceGV:ZaqNJbbbZMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkawad86bbabclfhbaecufgembxdkkaeTmbindndnab8Vebgiabcdfgl8Uebgvabclfgo8Uebgrf9R:YJbFu9habcofgw8Vebgdce4adVgDcd4aDVgDcl4aDVgDcw4aDVgD:Z:vgqNJbbbZMgk:lJbbb9p9DTmbak:Ohxxekcjjjj94hxkaoax87ebdndnaraif:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohoxekcjjjj94hokalao87ebdndnavaifar9R:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabai87ebdndnaDadcetGadceGV:ZaqNJbbbZMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkawad87ebabcwfhbaecufgembkkk9teiucbcbyd:K:G:cjbgeabcifc98GfgbBd:K:G:cjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;LeeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiclfaeclfydbBdbaicwfaecwfydbBdbaicxfaecxfydbBdbaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk;aeedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdbaicxfalBdbaicwfalBdbaiclfalBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkk83dbcj:Gdk8Kbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbc:K:Gdkl8W:qbb";
  var wasm_simd = "b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuixkbbebeeddddilve9Weeeviebeoweuecj:Gdkr;Neqo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949WbwY9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVJ9V29VVbDl79IV9Rbqq:W9Dklbzik94evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaeai86b:q:W:cjbaecitab8Piw83i:q:G:cjbaecefgecjd9hmbkk:JBl8Aud97dur978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaialfgxar9RhodnadTgmmbavaoad;8qbbkaicefhPcj;abad9Uc;WFbGcjdadca0EhsdndndnadTmbaoadfhzcbhHinaeaH9nmdaxaP9RaD6miabaHad2fhOaPaDfhAasaeaH9RaHasfae6EgCcsfgocl4cifcd4hXavcj;cbfaoc9WGgQcetfhLavcj;cbfaQci2fhKavcj;cbfaQfhYcbh8Aaoc;ab6hEincbh3dnawTmbaPa8Acd4fRbbh3kcbh5avcj;cbfh8Eindndndndna3a5cet4ciGgoc9:fPdebdkaxaA9RaQ6mwdnaQTmbavcj;cbfa5aQ2faAaQ;8qbbkaAaCfhAxdkaQTmeavcj;cbfa5aQ2fcbaQ;8kbxekaxaA9RaX6moaoclVcbawEhraAaXfhocbhidnaEmbaxao9Rc;Gb6mbcbhlina8EalfhidndndndndndnaAalco4fRbbgqciGarfPDbedibledibkaipxbbbbbbbbbbbbbbbbpklbxlkaiaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaoclffagRb:q:W:cjbfhoxikaiaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaocwffagRb:q:W:cjbfhoxdkaiaopbbbpklbaoczfhoxekaiaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbahaocdffagRb:q:W:cjbfhokdndndndndndnaqcd4ciGarfPDbedibledibkaiczfpxbbbbbbbbbbbbbbbbpklbxlkaiczfaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaoclffagRb:q:W:cjbfhoxikaiczfaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaocwffagRb:q:W:cjbfhoxdkaiczfaopbbbpklbaoczfhoxekaiczfaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbahaocdffagRb:q:W:cjbfhokdndndndndndnaqcl4ciGarfPDbedibledibkaicafpxbbbbbbbbbbbbbbbbpklbxlkaicafaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaoclffagRb:q:W:cjbfhoxikaicafaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaocwffagRb:q:W:cjbfhoxdkaicafaopbbbpklbaoczfhoxekaicafaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbahaocdffagRb:q:W:cjbfhokdndndndndndnaqco4arfPDbedibledibkaic8Wfpxbbbbbbbbbbbbbbbbpklbxlkaic8Wfaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Ngicitpbi:q:G:cjbaiRb:q:W:cjbgipsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbaiaoclffaqRb:q:W:cjbfhoxikaic8Wfaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Ngicitpbi:q:G:cjbaiRb:q:W:cjbgipsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbaiaocwffaqRb:q:W:cjbfhoxdkaic8Wfaopbbbpklbaoczfhoxekaic8WfaopbbdaoRbbgicitpbi:q:G:cjbaiRb:q:W:cjbgipsaoRbegqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbaiaocdffaqRb:q:W:cjbfhokalc;abfhialcjefaQ0meaihlaxao9Rc;Fb0mbkkdnaiaQ9pmbaici4hlinaxao9RcK6mwa8EaifhqdndndndndndnaAaico4fRbbalcoG4ciGarfPDbedibledibkaqpxbbbbbbbbbbbbbbbbpkbbxlkaqaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spkbbahaoclffagRb:q:W:cjbfhoxikaqaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spkbbahaocwffagRb:q:W:cjbfhoxdkaqaopbbbpkbbaoczfhoxekaqaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpkbbahaocdffagRb:q:W:cjbfhokalcdfhlaiczfgiaQ6mbkkaohAaoTmoka8EaQfh8Ea5cefg5cl9hmbkdndndndnawTmbaza8Acd4fRbbglciGPlbedwbkaQTmdavcjdfa8Afhlava8Afpbdbh8Jcbhoinalavcj;cbfaofpblbg8KaYaofpblbg8LpmbzeHdOiAlCvXoQrLg8MaLaofpblbg8NaKaofpblbgypmbzeHdOiAlCvXoQrLg8PpmbezHdiOAlvCXorQLg8Fcep9Ta8Fpxeeeeeeeeeeeeeeeegap9op9Hp9rg8Fa8Jp9Ug8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9Abbbaladfgla8Ja8Ma8PpmwDKYqk8AExm35Ps8E8Fg8Fcep9Ta8Faap9op9Hp9rg8Fp9Ug8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9Abbbaladfgla8Ja8Ka8LpmwKDYq8AkEx3m5P8Es8Fg8Ka8NaypmwKDYq8AkEx3m5P8Es8Fg8LpmbezHdiOAlvCXorQLg8Fcep9Ta8Faap9op9Hp9rg8Fp9Ug8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9Abbbaladfgla8Ja8Ka8LpmwDKYqk8AExm35Ps8E8Fg8Fcep9Ta8Faap9op9Hp9rg8Fp9Ugap9Abbbaladfglaaa8Fa8Fpmlvorlvorlvorlvorp9Ugap9Abbbaladfglaaa8Fa8FpmwDqkwDqkwDqkwDqkp9Ugap9Abbbaladfglaaa8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9AbbbaladfhlaoczfgoaQ6mbxikkaQTmeavcjdfa8Afhlava8Afpbdbh8Jcbhoinalavcj;cbfaofpblbg8KaYaofpblbg8LpmbzeHdOiAlCvXoQrLg8MaLaofpblbg8NaKaofpblbgypmbzeHdOiAlCvXoQrLg8PpmbezHdiOAlvCXorQLg8Fcep:nea8Fpxebebebebebebebebgap9op:bep9rg8Fa8Jp:oeg8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9Abbbaladfgla8Ja8Ma8PpmwDKYqk8AExm35Ps8E8Fg8Fcep:nea8Faap9op:bep9rg8Fp:oeg8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9Abbbaladfgla8Ja8Ka8LpmwKDYq8AkEx3m5P8Es8Fg8Ka8NaypmwKDYq8AkEx3m5P8Es8Fg8LpmbezHdiOAlvCXorQLg8Fcep:nea8Faap9op:bep9rg8Fp:oeg8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9Abbbaladfgla8Ja8Ka8LpmwDKYqk8AExm35Ps8E8Fg8Fcep:nea8Faap9op:bep9rg8Fp:oegap9Abbbaladfglaaa8Fa8Fpmlvorlvorlvorlvorp:oegap9Abbbaladfglaaa8Fa8FpmwDqkwDqkwDqkwDqkp:oegap9Abbbaladfglaaa8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9AbbbaladfhlaoczfgoaQ6mbxdkkaQTmbcbhocbalcl4gl9Rc8FGhiavcjdfa8Afhrava8Afpbdbhainaravcj;cbfaofpblbg8JaYaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaLaofpblbg8MaKaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Faip:Rea8Falp:Tep9qg8Faap9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9Abbbaradfgraaa8LaypmwDKYqk8AExm35Ps8E8Fg8Faip:Rea8Falp:Tep9qg8Fp9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9Abbbaradfgraaa8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Faip:Rea8Falp:Tep9qg8Fp9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9Abbbaradfgraaa8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Faip:Rea8Falp:Tep9qg8Fp9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9AbbbaradfhraoczfgoaQ6mbkka8Aclfg8Aad6mbkdnaCad2goTmbaOavcjdfao;8qbbkdnammbavavcjdfaCcufad2fad;8qbbkaCaHfhHc9:hoaAhPaAmbxlkkaeTmbaDalfhrcbhocuhlinaralaD9RglfaD6mdasaeao9Raoasfae6Eaofgoae6mbkaial9RhPkcbc99axaP9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaokwbz:bjjjbkNsezu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnalaeci9UgrcHf6mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbav9cu83iUav9cu83i8Wav9cu83iyav9cu83iaav9cu83iKav9cu83izav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbavaiaqaDcsGfRbbgscl4gP9RcsGcdtfydbaxcefgOaPEhDavaias9RcsGcdtfydbaOaPTgzfgOascsGgPEhsaPThPdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiazfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaPfhiaOaPfhxxekaxcbalRbbgsEgHaDc;:eSgDfhOascsGhAdndnascl4gCmbaOcefhzxekaOhzavaiaC9RcsGcdtfydbhOkdndnaAmbazcefhxxekazhxavaias9RcsGcdtfydbhzkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhHascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaHhDxekaDcefhDkasce4cbasceG9R7amfgmhHkdndnaCcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhOaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkaOhsxekascefhskaPce4cbaPceG9R7amfgmhOkdndnaAcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhzaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkazhlxekalcefhlkaPce4cbaPceG9R7amfgmhzkdndnadcd9hmbabarcetfgDaH87ebaDclfaz87ebaDcdfaO87ebxekabarcdtfgDaHBdbaDcwfazBdbaDclfaOBdbkavc;abfaocitfgDaOBdbaDaHBdlavaicdtfaHBdbavc;abfaocefcsGcitfgDazBdbaDaOBdlavaicefgicsGcdtfaOBdbavc;abfaocdfcsGcitfgDaHBdbaDazBdlavaiaCTaCcsSVfgicsGcdtfazBdbaiaATaAcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnalaecvf9pmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk;Toio97eue97aec98Ghedndnadcl9hmbaeTmecbhdinababpbbbgicKp:RecKp:Sep;6eglaicwp:RecKp:Sep;6ealp;Geaiczp:RecKp:Sep;6egvp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egralpxbbbjbbbjbbbjbbbjgwp9op9rp;Keglpxbb;:9cbb;:9cbb;:9cbb;:9calalp;Meaoaop;Meavaravawp9op9rp;Keglalp;Mep;Kep;Kep;Jep;Negvp;Mepxbbn0bbn0bbn0bbn0grp;KepxFbbbFbbbFbbbFbbbp9oaipxbbbFbbbFbbbFbbbFp9op9qalavp;Mearp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaoavp;Mearp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbabczfhbadclfgdae6mbxdkkaeTmbcbhdinabczfgDaDpbbbgipxbbbbbbFFbbbbbbFFgwp9oabpbbbgoaipmbediwDqkzHOAKY8AEgvczp:Reczp:Sep;6eglaoaipmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;6eavczp:Sep;6egvp;Gealp;Gep;Kep;Legipxbbbbbbbbbbbbbbbbp:2egralpxbbbjbbbjbbbjbbbjgqp9op9rp;Keglpxb;:FSb;:FSb;:FSb;:FSalalp;Meaiaip;Meavaravaqp9op9rp;Keglalp;Mep;Kep;Kep;Jep;Negvp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbp9oaiavp;Mearp;Keczp:Rep9qgialavp;Mearp;KepxFFbbFFbbFFbbFFbbp9oglpmwDKYqk8AExm35Ps8E8Fp9qpkbbabaoawp9oaialpmbezHdiOAlvCXorQLp9qpkbbabcafhbadclfgdae6mbkkk;2ileue97euo97dnaec98GgiTmbcbheinabcKfpx:ji:1S:ji:1S:ji:1S:ji:1SabpbbbglabczfgvpbbbgopmlvorxmPsCXQL358E8Fgrczp:Segwpxibbbibbbibbbibbbp9qp;6egDp;NegqaDaDp;MegDaDp;KealaopmbediwDqkzHOAKY8AEgDczp:Reczp:Sep;6eglalp;MeaDczp:Sep;6egoaop;Mearczp:Reczp:Sep;6egrarp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jep;Mepxbbn0bbn0bbn0bbn0gDp;KepxFFbbFFbbFFbbFFbbgkp9oaqaop;MeaDp;Keczp:Rep9qgoaqalp;MeaDp;Keakp9oaqarp;MeaDp;Keczp:Rep9qgDpmwDKYqk8AExm35Ps8E8Fglp5eawclp:RegqpEi:T:j83ibavalp5baqpEd:T:j83ibabcwfaoaDpmbezHdiOAlvCXorQLgDp5eaqpEe:T:j83ibabaDp5baqpEb:T:j83ibabcafhbaeclfgeai6mbkkkuee97dnadcd4ae2c98GgeTmbcbhdinababpbbbgicwp:Recwp:Sep;6eaicep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbabczfhbadclfgdae6mbkkk:Sodw97euaec98Ghedndnadcl9hmbaeTmecbhdinabpxbbuJbbuJbbuJbbuJabpbbbgicKp:TeglaicYp:Tep9qgvcdp:Teavp9qgvclp:Teavp9qgop;6ep;Negvaicwp:RecKp:SegraipxFbbbFbbbFbbbFbbbgwp9ogDp:Uep;6ep;Mepxbbn0bbn0bbn0bbn0gqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9oavaDarp:Xeaiczp:RecKp:Segip:Uep;6ep;Meaqp;Keawp9op9qavaDaraip:Uep:Xep;6ep;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qavaoalcep:Rep9oalpxebbbebbbebbbebbbp9op9qp;6ep;Meaqp;KecKp:Rep9qpkbbabczfhbadclfgdae6mbxdkkaeTmbcbhdinabczfgkpxbFu9hbFu9hbFu9hbFu9habpbbbglakpbbbgrpmlvorxmPsCXQL358E8Fgvczp:TegqavcHp:Tep9qgicdp:Teaip9qgiclp:Teaip9qgicwp:Teaip9qgop;6ep;NegialarpmbediwDqkzHOAKY8AEgDpxFFbbFFbbFFbbFFbbglp9ograDczp:Segwp:Ueavczp:Reczp:SegDp:Xep;6ep;Mepxbbn0bbn0bbn0bbn0gvp;Kealp9oaiarawaDp:Uep:Xep;6ep;Meavp;Keczp:Rep9qgwaiaoaqcep:Rep9oaqpxebbbebbbebbbebbbp9op9qp;6ep;Meavp;Keczp:ReaiaDarp:Uep;6ep;Meavp;Kealp9op9qgipmwDKYqk8AExm35Ps8E8FpkbbabawaipmbezHdiOAlvCXorQLpkbbabcafhbadclfgdae6mbkkk9teiucbcbydj:G:cjbgeabcifc98GfgbBdj:G:cjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkxebcj:Gdklz:zbb";
  var detector = new Uint8Array([
    0,
    97,
    115,
    109,
    1,
    0,
    0,
    0,
    1,
    4,
    1,
    96,
    0,
    0,
    3,
    3,
    2,
    0,
    0,
    5,
    3,
    1,
    0,
    1,
    12,
    1,
    0,
    10,
    22,
    2,
    12,
    0,
    65,
    0,
    65,
    0,
    65,
    0,
    252,
    10,
    0,
    0,
    11,
    7,
    0,
    65,
    0,
    253,
    15,
    26,
    11
  ]);
  var wasmpack = new Uint8Array([
    32,
    0,
    65,
    2,
    1,
    106,
    34,
    33,
    3,
    128,
    11,
    4,
    13,
    64,
    6,
    253,
    10,
    7,
    15,
    116,
    127,
    5,
    8,
    12,
    40,
    16,
    19,
    54,
    20,
    9,
    27,
    255,
    113,
    17,
    42,
    67,
    24,
    23,
    146,
    148,
    18,
    14,
    22,
    45,
    70,
    69,
    56,
    114,
    101,
    21,
    25,
    63,
    75,
    136,
    108,
    28,
    118,
    29,
    73,
    115
  ]);
  if (typeof WebAssembly !== "object") {
    return {
      supported: false
    };
  }
  var wasm = WebAssembly.validate(detector) ? unpack(wasm_simd) : unpack(wasm_base);
  var instance;
  var ready = WebAssembly.instantiate(wasm, {}).then(function(result) {
    instance = result.instance;
    instance.exports.__wasm_call_ctors();
  });
  function unpack(data3) {
    var result = new Uint8Array(data3.length);
    for (var i = 0; i < data3.length; ++i) {
      var ch = data3.charCodeAt(i);
      result[i] = ch > 96 ? ch - 97 : ch > 64 ? ch - 39 : ch + 4;
    }
    var write = 0;
    for (var i = 0; i < data3.length; ++i) {
      result[write++] = result[i] < 60 ? wasmpack[result[i]] : (result[i] - 60) * 64 + result[++i];
    }
    return result.buffer.slice(0, write);
  }
  function decode(instance2, fun, target, count, size, source, filter) {
    var sbrk = instance2.exports.sbrk;
    var count4 = count + 3 & ~3;
    var tp = sbrk(count4 * size);
    var sp = sbrk(source.length);
    var heap = new Uint8Array(instance2.exports.memory.buffer);
    heap.set(source, sp);
    var res = fun(tp, count, size, sp, source.length);
    if (res == 0 && filter) {
      filter(tp, count4, size);
    }
    target.set(heap.subarray(tp, tp + count * size));
    sbrk(tp - sbrk(0));
    if (res != 0) {
      throw new Error("Malformed buffer data: " + res);
    }
  }
  var filters = {
    NONE: "",
    OCTAHEDRAL: "meshopt_decodeFilterOct",
    QUATERNION: "meshopt_decodeFilterQuat",
    EXPONENTIAL: "meshopt_decodeFilterExp",
    COLOR: "meshopt_decodeFilterColor"
  };
  var decoders = {
    ATTRIBUTES: "meshopt_decodeVertexBuffer",
    TRIANGLES: "meshopt_decodeIndexBuffer",
    INDICES: "meshopt_decodeIndexSequence"
  };
  var workers = [];
  var requestId = 0;
  function createWorker(url) {
    var worker = {
      object: new Worker(url),
      pending: 0,
      requests: {}
    };
    worker.object.onmessage = function(event) {
      var data3 = event.data;
      worker.pending -= data3.count;
      worker.requests[data3.id][data3.action](data3.value);
      delete worker.requests[data3.id];
    };
    return worker;
  }
  function initWorkers(count) {
    var source = "self.ready = WebAssembly.instantiate(new Uint8Array([" + new Uint8Array(wasm) + "]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = " + workerProcess.name + ";" + decode.toString() + workerProcess.toString();
    var blob = new Blob([source], { type: "text/javascript" });
    var url = URL.createObjectURL(blob);
    for (var i = workers.length; i < count; ++i) {
      workers[i] = createWorker(url);
    }
    for (var i = count; i < workers.length; ++i) {
      workers[i].object.postMessage({});
    }
    workers.length = count;
    URL.revokeObjectURL(url);
  }
  function decodeWorker(count, size, source, mode, filter) {
    var worker = workers[0];
    for (var i = 1; i < workers.length; ++i) {
      if (workers[i].pending < worker.pending) {
        worker = workers[i];
      }
    }
    return new Promise(function(resolve, reject) {
      var data3 = new Uint8Array(source);
      var id = ++requestId;
      worker.pending += count;
      worker.requests[id] = { resolve, reject };
      worker.object.postMessage({ id, count, size, source: data3, mode, filter }, [data3.buffer]);
    });
  }
  function workerProcess(event) {
    var data3 = event.data;
    self.ready.then(function(instance2) {
      if (!data3.id) {
        return self.close();
      }
      try {
        var target = new Uint8Array(data3.count * data3.size);
        decode(instance2, instance2.exports[data3.mode], target, data3.count, data3.size, data3.source, instance2.exports[data3.filter]);
        self.postMessage({ id: data3.id, count: data3.count, action: "resolve", value: target }, [target.buffer]);
      } catch (error) {
        self.postMessage({ id: data3.id, count: data3.count, action: "reject", value: error });
      }
    });
  }
  return {
    ready,
    supported: true,
    useWorkers: function(count) {
      initWorkers(count);
    },
    decodeVertexBuffer: function(target, count, size, source, filter) {
      decode(instance, instance.exports.meshopt_decodeVertexBuffer, target, count, size, source, instance.exports[filters[filter]]);
    },
    decodeIndexBuffer: function(target, count, size, source) {
      decode(instance, instance.exports.meshopt_decodeIndexBuffer, target, count, size, source);
    },
    decodeIndexSequence: function(target, count, size, source) {
      decode(instance, instance.exports.meshopt_decodeIndexSequence, target, count, size, source);
    },
    decodeGltfBuffer: function(target, count, size, source, mode, filter) {
      decode(instance, instance.exports[decoders[mode]], target, count, size, source, instance.exports[filters[filter]]);
    },
    decodeGltfBufferAsync: function(count, size, source, mode, filter) {
      if (workers.length > 0) {
        return decodeWorker(count, size, source, decoders[mode], filters[filter]);
      }
      return ready.then(function() {
        var target = new Uint8Array(count * size);
        decode(instance, instance.exports[decoders[mode]], target, count, size, source, instance.exports[filters[filter]]);
        return target;
      });
    }
  };
}();

// rpm.json
var rpm_default = [[0, 0], [23.8, 0], [24.55, 570], [25.23, 3070], [26.35, 1220], [27.2, 4590], [28, 3120], [29, 5490], [31.5, 8170], [31.87, 5250], [34, 6980], [35.1, 7890], [35.9, 7270], [37, 8360], [37.33, 5700], [40.4, 8300], [40.74, 5890], [44.4, 8430], [44.76, 6260], [49, 8110], [51.6, 6530], [52.2, 8030], [53.45, 7190], [54.48, 8120], [55.15, 7090], [57.4, 8490], [57.73, 6190], [61.8, 8270], [64.3, 6410], [65.45, 7950], [66.54, 6980], [69.9, 8380], [70.25, 6120], [74.6, 8310], [76.1, 6300], [76.67, 7990], [77.66, 6240], [78.35, 8170], [79, 7260], [80, 8130], [81, 6890], [82.16, 8200], [83, 7230], [83.54, 6650], [84.85, 8650], [85.12, 6480], [87.77, 8810], [88.04, 6740], [91.48, 8850], [91.74, 6910], [96.85, 8810], [97.12, 6880], [103.54, 8820], [103.81, 7e3], [110.91, 8970], [111.18, 7080], [112.32, 7360], [115.17, 8750], [115.45, 7520], [119, 9210]];

// pace.js
var beat = 30 / 64;
var smooth = (a, b, t) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
var sceneBeat = (t) => Math.max(t / beat * 23 / 32, t / beat - 9);
var lineBeat = 112.3;
var ramp = [[0, 0], [28, 0], [29, 8], [32, 33], [34, 44], [36, 51], [38, 62], [41, 79], [44, 87], [49, 94], [52, 89], [55, 81], [58, 89], [61, 94], [65, 89], [68, 81], [71, 90], [74, 94], [76, 90], [79, 69], [81, 62], [82, 61], [84, 64], [86, 71], [88, 79], [91, 87], [94, 90], [98, 92], [102, 93], [106, 94], [110, 95.5], [112.3, 97], [115, 100], [119, 103]];
function sample(table, b) {
  for (let i = 1; i < table.length; i++) {
    const [a, x] = table[i - 1], [c, y] = table[i];
    if (b <= c) return x + (y - x) * (b - a) / (c - a);
  }
  return table.at(-1)[1];
}
var rpmAt = (b) => sample(rpm_default, b);
var shifts = rpm_default.filter(([b, v], i) => b > 28 && b - rpm_default[i - 1][0] < 0.45 && rpm_default[i - 1][1] - v > 1400).map(([b]) => b - 0.16);
var meters = new Float64Array(12101);
var speed = (b) => sample(ramp, b);
for (let i = 1; i < meters.length; i++) meters[i] = meters[i - 1] + 5e-3 * beat * (speed(i / 100) + speed((i - 1) / 100));
function motion(b) {
  const u = Math.min(12099, Math.max(0, b * 100)), j = Math.floor(u);
  return [sample(ramp, b), meters[j] + (u - j) * (meters[j + 1] - meters[j])];
}
var station = (b) => motion(b)[1];
var tunnels = [[42.4, 57.2], [74.9, 90.35]].map((pair) => pair.map(station));
var finish = station(lineBeat) + 2.26;
var roof = (b) => smooth(9.68, 21.82, b);
var opening = (b) => smooth(1.08, 9.12, b);
var throttleCurve = [[0, 0], [23.28, 0], [24.19, 0.72], [25.85, 0.72], [26.4, 0.14], [27.44, 1], [33, 1], [34, 0.53], [35.15, 0.92], [36.35, 0.74], [37, 1], [49, 1], [52, 0.56], [53.4, 0.93], [55, 0.71], [56, 1], [62, 1], [65, 0.6], [67, 0.92], [68, 0.8], [69, 1], [74, 1], [76.9, 0.17], [78, 0.69], [79, 0.94], [80.6, 0.68], [82, 0.95], [82.8, 0.8], [83.55, 0.66], [84.04, 1], [119, 1]];
var throttle = (b) => sample(throttleCurve, b);
var slides = [
  [31.35, 34.42, 35.8, 37.9, 0.22],
  [51.2, 52.9, 53.7, 55.85, -0.18],
  [64.25, 65.95, 66.8, 68.8, -0.215],
  [77.36, 79.82, 82.92, 85.99, 0.412]
];
function drift(b) {
  let a = 0;
  for (const [start, peak, hold, end, angle] of slides) {
    if (b <= start - 0.72 || b >= end + 1.29) continue;
    const slip = smooth(start, peak, b) - smooth(hold, end, b);
    a += angle * (slip * (1 + 0.095 * Math.sin((b - peak) * 3.14) - 0.12 * smooth(peak, hold, b)) - 0.14 * (smooth(start - 0.72, start - 0.21, b) - smooth(start - 0.21, start + 0.3, b)) - 0.13 * (smooth(end - 0.21, end + 0.41, b) - smooth(end + 0.41, end + 1.29, b)));
  }
  return a;
}
var duel = [[0, 168], [54, 85], [56, 47], [58, 17], [59, 8], [60, 3.8], [62, -3.4], [64, -7.2], [65, -6.6], [67, -1.8], [69, 3.3], [70, 4.5], [71, 3.7], [73, -1.9], [75, -6.6], [77, -7.2], [79, -4.3], [80.8, -1.46], [82.18, -0.41], [83.05, 0.09], [84, 0.54], [85, 1.03], [87, 2.51], [89, 5.03], [91, 7.6], [94, 10.25], [98, 13.08], [102, 15.92], [106, 19.5], [110, 24.1], [112.3, 27.4], [115, 33.35], [119, 47.31]];
function rivalGap(b) {
  const i = Math.max(0, Math.min(duel.length - 2, duel.findLastIndex((p) => p[0] <= b)));
  const [a, x] = duel[i], [c, y] = duel[i + 1], u = (b - a) / (c - a);
  const slope = (j) => {
    const [t, v] = duel[Math.max(0, j - 1)], [s, w] = duel[Math.min(duel.length - 1, j + 1)];
    return (w - v) / (s - t);
  };
  return x + (y - x) * smooth(a, c, b) + (c - a) * u * (1 - u) * ((1 - u) * slope(i) - u * slope(i + 1));
}

// exhaust.js
function pipes(scene2) {
  const group = new Group();
  scene2.add(group);
  const vapor = new InstancedBufferGeometry();
  vapor.copy(new PlaneGeometry(1, 1));
  const add = (name) => {
    const a = new InstancedBufferAttribute(new Float32Array(4 * 240), 4);
    a.setUsage(DynamicDrawUsage);
    vapor.setAttribute(name, a);
    return a;
  };
  const positions = add("origin"), params = add("phase");
  const shader = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
  attribute vec4 origin,phase;
  varying vec2 p;
  varying vec4 field;
  void main(){
   p=position.xy*2.;
   vec3 eye=normalize(cameraPosition-origin.xyz);
   vec3 axis=normalize(vec3(1.,.029,phase.w));
   vec3 crossflow=cross(eye,axis);
   vec3 side=normalize(crossflow+vec3(0.,.0001,0.));
   vec3 along=normalize(cross(side,eye));
   vec3 pt=origin.xyz+phase.x*(side*p.y+along*p.x*(1.+length(crossflow)*2.5));
   field=vec4(phase.y,phase.z,origin.w*smoothstep(0.,.083,pt.y)*smoothstep(.26,.83,distance(pt,cameraPosition)),phase.w);
   gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
  }`,
    fragmentShader: `
  varying vec2 p;
  varying vec4 field;
  float hash(vec2 x){vec3 a=fract(x.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
  float n(vec2 x){vec2 q=floor(x),v=fract(x);v=v*v*(3.-2.*v);return mix(mix(hash(q),hash(q+vec2(1,0)),v.x),mix(hash(q+vec2(0,1)),hash(q+1.),v.x),v.y);}
  void main(){
   float r=dot(p,p);if(r>1.)discard;
   vec2 q=p*vec2(2.7,2.1)+field.y;
   q.x-=field.x*3.4;q.y+=sin(q.x*1.4+field.x*5.)*.46;
   float v=.57*n(q)+.29*n(q*2.46)+.14*n(q*5.);
   vec3 c=mix(vec3(.37,.43,.53),vec3(.81,.84,.86),v);
   c+=vec3(.68,.072,.013)*exp(-field.x*18.);
   gl_FragColor=vec4(c,field.z*(1.-smoothstep(.0,.95,r))*smoothstep(.24,.72,v));
  }`
  });
  const mist = new Mesh(vapor, shader);
  mist.renderOrder = 8;
  mist.frustumCulled = false;
  group.add(mist);
  const glow = new MeshBasicMaterial({ color: new Color(3.3, 0.42, 0.071), transparent: true, depthWrite: false, blending: AdditiveBlending });
  const outlets = [];
  for (const side of [-1, 1]) for (const z of [0.423, 0.597]) {
    const x = z < 0.5 ? 2.32 : 2.271;
    const ring = new Mesh(new RingGeometry(0.038, 0.055, 40), glow);
    ring.rotation.y = Math.PI * 0.5;
    ring.position.set(x, 0.25, side * z);
    group.add(ring);
    outlets.push(ring.position);
  }
  const burst = (b, c, w) => Math.exp(-(((b - c) / w) ** 2));
  return (b, speed2, rpm, path) => {
    group.visible = b > 24;
    if (!group.visible) return 0;
    const firing = 0.88 * burst(b, 25.76, 0.41) + 1.2 * burst(b, 27.11, 0.48) + 1.1 * burst(b, 28.14, 0.37);
    const hit = shifts.concat([51.44, 64.14, 75.94, 77.5, 83.93]).reduce((a, c) => a + burst(b, c, 0.27), 0);
    const idle = 0.21 + 0.19 * smooth(1500, 7e3, rpm);
    const flow = idle + firing + 0.59 * hit + 0.55 * burst(b, 29, 1.32);
    glow.opacity = (0.02 + 0.46 * firing + 0.36 * hit) * (0.88 + 0.12 * Math.sin(b * 58));
    let i = 0;
    for (const start of outlets) {
      for (let j = 0; j < 60; j++) {
        const key = i * 3.731;
        const t = (j / 60 + b * beat * (1.26 + 0.18 * Math.sin(key))) % 1;
        const twist = Math.sin(key * 8.63 + t * 5.9), lift = Math.sin(key * 13 + t * 3);
        const d = t * (2.2 + speed2 * 0.088 + flow * 1.41);
        const spread = (0.03 + 0.29 * t + 0.41 * t * t) * (0.87 + 0.2 * flow);
        const z = start.z + spread * twist + Math.sign(start.z) * t * 0.18 + d * path.slide * 0.61;
        const y = 0.25 + 0.32 * t * t + spread * lift * 0.6;
        const alpha = flow * (1 - t) ** 1.84 * smooth(0, 0.046, t) * 0.125;
        positions.setXYZW(i, start.x + d, y, z, alpha);
        params.setXYZW(i, 0.055 + t * (0.47 + 0.15 * flow), t, key, path.slide * 0.62);
        i++;
      }
    }
    vapor.instanceCount = i;
    positions.needsUpdate = params.needsUpdate = true;
    return flow;
  };
}
function rubber(scene2) {
  const m = new MeshBasicMaterial({ color: 460555, transparent: true, vertexColors: true, depthWrite: false, side: DoubleSide });
  const strips = Array.from({ length: 2 }, () => {
    const g = new PlaneGeometry(1, 1, 1, 79), pos = g.attributes.position;
    const cols = new BufferAttribute(new Float32Array(160 * 4), 4);
    g.setAttribute("color", cols);
    const o = new Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = -1;
    scene2.add(o);
    return { pos, cols, o, point: [0, 0], next: [0, 0] };
  });
  return (path, b) => {
    for (const { o } of strips) o.visible = b >= 28;
    if (b < 28) return;
    for (let i = 0; i < 80; i++) {
      const t = i * 0.038, a = b - t / beat;
      path.trail(t, strips[0].point, strips[1].point);
      path.trail(t + 0.01, strips[0].next, strips[1].next);
      const opacity = Math.min(0.81, Math.abs(drift(a)) * 1.98 + 0.46 * (smooth(28, 28.7, a) - smooth(30.4, 31.1, a))) * (1 - smooth(2.08, 3, t));
      for (const { pos, cols, point: [x, z], next: [u, v] } of strips) {
        const k = 0.164 / (Math.hypot(x - u, z - v) || 1);
        for (let j = 0; j < 2; j++) {
          const e = k * (j * 2 - 1);
          pos.setXYZ(i * 2 + j, x + (z - v) * e, -4e-3, z + (u - x) * e);
          cols.setXYZW(i * 2 + j, 1, 1, 1, opacity);
        }
      }
    }
    for (const { pos, cols } of strips) pos.needsUpdate = cols.needsUpdate = true;
  };
}

// lanes.json
var lanes_default = [[37.4, 40.7, -1], [41.15, 44.2, 1], [44.65, 47.85, 1], [48.25, 51.7, -1], [52.4, 55.7, -1], [56.3, 59.55, 1], [62.9, 66, 0.9], [66.4, 69.9, -0.9]];

// passes.json
var passes_default = [[39.7, 0, 22], [41, 1, 24], [42, 0, 22], [43.8, -1, 23], [44.9, -1, 23], [46.85, 0, 26], [47.9, -1, 23], [49.3, 0, 26], [50, -1, 24], [51.15, 1, 22], [52.9, 1, 22], [54.94, 0, 23], [56.12, 1, 23], [57.72, 1, 26], [60.22, 1, 25], [62.9, 1, 24], [66, 0, 26], [70.6, 1, 22], [73.3, 1, 24]];

// road.js
var { sin, cos, atan2 } = Math;
var width = 3.72;
function arc(a, b, d, e = 0.22) {
  const t = Math.max(0, Math.min(1, (d - a) / (b - a)));
  return t < e ? t * t / (2 * e * (1 - e)) : t > 1 - e ? 1 - (1 - t) ** 2 / (2 * e * (1 - e)) : (t - e * 0.5) / (1 - e);
}
var heading = (s) => 0.91 * arc(10, 173, s, 0.14) - 0.72 * arc(342, 610, s) - 0.94 * arc(640, 896, s) + 0.37 * arc(937, 1131, s) - 1.03 * arc(1174, 1447, s) - 0.46 * arc(1490, 1660, s) + 2.05 * arc(1765, 2069, s, 0.21) - 0.44 * arc(2089, 2280, s) + 0.26 * arc(2288, 2520, s) - 0.34 * arc(2530, 2840, s) - 0.45 * arc(3518, 3900, s);
var data = new Float32Array(6144 * 4);
var X = 384;
var Z = 0;
for (let j = 0; j < 6144; j++) {
  const a = heading(j - 384);
  data.set([X, Z, cos(a), sin(a)], 4 * j);
  const mid = heading(j - 383.5);
  X -= cos(mid);
  Z += sin(mid);
}
var routeMap = new DataTexture(data, 6144, 1, RGBAFormat, FloatType);
routeMap.needsUpdate = true;
function lane(b) {
  let z = 0;
  for (const [start, end, sign] of lanes_default) {
    const u = Math.min(1, Math.max(0, (b - start) / (end - start)));
    z += sign * width * u * u * u * (10 + u * (6 * u - 15));
  }
  return z + 1.9 * (smooth(33.35, 35.72, b) - smooth(35.72, 38.55, b)) - 1.2 * (smooth(75.24, 77.97, b) - smooth(77.97, 81.6, b)) + 2.56 * (smooth(78.53, 82.6, b) - smooth(82.6, 89.55, b)) + 3.65 * (smooth(88.38, 94.37, b) - smooth(99.45, 106.02, b)) + 0.86 * smooth(106.3, 111, b);
}
function offset(s, z) {
  const j = Math.floor(s), i = 4 * (j + 384), k = s - j;
  const mix2 = (n) => data[i + n] + k * (data[i + n + 4] - data[i + n]);
  return [mix2(0) + z * mix2(3), mix2(1) + z * mix2(2)];
}
function pose(b) {
  const [v, d] = motion(b), z = lane(b);
  const [x, y] = offset(d, z);
  const [x1, y1] = offset(d + 0.25, lane(b + 0.25 / (beat * Math.max(1, v))));
  let direction = atan2(y1 - y, x - x1);
  if (d < 173) {
    const dt = 0.05 / (beat * Math.max(1, v));
    const lateral = (lane(b + dt) - lane(b - dt)) / 0.1;
    const curvature = (heading(d + 0.05) - heading(d - 0.05)) / 0.1;
    direction = heading(d) + atan2(lateral, 1 - z * curvature);
  }
  return { x, y, d, v, direction, yaw: direction + drift(b) };
}
function highway(b) {
  const { x, y, d, v, yaw, direction } = pose(b), c = cos(yaw), s = sin(yaw);
  const rate = (pose(b + 0.04).direction - pose(Math.max(0, b - 0.04)).direction) / (0.08 * beat);
  const slide = drift(b);
  const yawRate = rate + (drift(b + 0.05) - drift(b - 0.05)) / (0.1 * beat);
  const front = Math.atan2(yawRate * 1.5 + v * Math.sin(-slide), Math.max(1, v * Math.cos(slide)));
  const wheelAngle = front - 0.125 * slide + Math.atan2(1.55 * rate, Math.max(10, v)) + 0.065 * yawRate;
  const steer = Math.max(-0.94, Math.min(0.94, wheelAngle * 3.25));
  const slip = direction - heading(d);
  const bend = rate * v;
  const transform = (X3, Z3) => [c * (X3 - x) - s * (Z3 - y), s * (X3 - x) + c * (Z3 - y)];
  function point(station2, across) {
    const [X3, Z3] = offset(station2, across);
    return [...transform(X3, Z3), heading(station2) - yaw];
  }
  // Both rear tyres share the same pose. Write both contact points per sample.
  function trail(t, left, right) {
    const h = pose(Math.max(0, b - t / beat));
    const [X3, Z3] = transform(h.x, h.y), a = h.yaw - yaw;
    const ca = cos(a), sa = sin(a), cx = X3 + 1.62 * ca, cz = Z3 - 1.62 * sa;
    left[0] = cx - 0.96 * sa;
    left[1] = cz - 0.96 * ca;
    right[0] = cx + 0.96 * sa;
    right[1] = cz + 0.96 * ca;
  }
  return { x, y, yaw, steer, wheelAngle, bend, slip, slide, point, trail, drift: lane(b - 0.95) - lane(b), c, s };
}
function otherCar(b, dist, i, road) {
  const [at, side, v] = passes_default[i];
  const s = station(at) + (Math.max(b, 36) - at) * beat * v;
  if (Math.abs(s - dist) > 165 || b < 34) return [500, 0, 0];
  return road.point(s, side * width + 0.045 * Math.sin(at));
}
function redLine(b) {
  const open = -width + 0.11 * Math.sin(b * 0.55);
  const close = smooth(78.65, 80.71, b) - smooth(85.65, 89.44, b);
  const clearance = 2.67 + 0.85 * Math.abs(drift(b));
  return open * (1 - close) + (lane(b) - clearance) * close;
}
function competitor(b, d, path) {
  const [x, z, a] = path.point(d - rivalGap(b), redLine(b));
  const rate = (redLine(b + 0.02) - redLine(b - 0.02)) / (station(b + 0.02) - station(b - 0.02) || 1);
  return [x, z, a + Math.atan(rate) + (0.27 + 0.24 * smooth(76, 80, b)) * drift(b)];
}
var roadGLSL = `
uniform vec4 trackFrame;
uniform highp sampler2D routeMap;
vec3 warp(vec3 p,float d){
 float id=d-p.x+384.;
 int i=int(floor(id));
 vec4 a=mix(texelFetch(routeMap,ivec2(i,0),0),texelFetch(routeMap,ivec2(i+1,0),0),fract(id));
 vec2 q=a.xy+p.z*a.wz-trackFrame.xy;
 vec2 v=mat2(trackFrame.z,trackFrame.w,-trackFrame.w,trackFrame.z)*q;
 return vec3(v.x,p.y,v.y);
}`;

// garage.js
function garage(scene2) {
  const room = new Group(), door = new Group();
  room.add(door);
  scene2.add(room);
  const paint = (color, roughness = 0.6, metalness = 0.24) => new MeshStandardMaterial({ color, roughness, metalness });
  const glow = (r, g, b) => new MeshBasicMaterial({ color: new Color(r, g, b) });
  const concrete = paint(3554118), steel = paint(5398647, 0.33, 0.68), black = paint(1053724), red = paint(9710366, 0.36), enamel = paint(1712944, 0.29, 0.5);
  const amber = glow(3.7, 0.66, 0.088), cool = glow(2.9, 3.8, 5.2), ivory = paint(14867150);
  const batches = /* @__PURE__ */ new Map();
  function box(m, x, y, z, l, h, w, r = 0) {
    const g = new BoxGeometry(l, h, w).rotateZ(r).translate(x, y, z);
    const list2 = batches.get(m) ?? [];
    list2.push(g);
    batches.set(m, list2);
  }
  function sign(str, x, y, z, rotation, w, h, colour) {
    const canvas = Reel.canvas ? new OffscreenCanvas(1, 1) : document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = Math.round(1024 * h / w);
    const c = canvas.getContext("2d");
    c.fillStyle = colour;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "900 " + Math.floor(canvas.height * 1.12) + "px Helvetica,Arial";
    c.fillText(str, 512, canvas.height * 0.535, 1012);
    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    const o = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    o.position.set(x, y, z);
    o.rotation.y = rotation;
    room.add(o);
  }
  box(black, 1, 4.72, 0, 15, 0.19, 11.24);
  box(concrete, 8.41, 2.36, 0, 0.38, 4.72, 11.26);
  box(black, -6.34, 4.18, 0, 0.66, 1.02, 11.3);
  box(amber, -5.98, 3.68, 0, 0.062, 0.044, 6.71);
  sign("V A N T A     /     3 0", -5.988, 4.13, 0, Math.PI / 2, 3.42, 0.37, "#e4ecff");
  sign("V A N T A     /     3 0", -6.69, 4.18, 0, -Math.PI / 2, 4.35, 0.52, "#f3f4fa");
  box(amber, -6.68, 3.73, 0, 0.052, 0.052, 6.93);
  for (const j of [-1, 1]) {
    box(cool, -6.53, 1.94, j * 3.49, 0.062, 3.53, 0.068);
    box(amber, -6.53, 0.42, j * 3.67, 0.062, 0.58, 0.12);
    box(concrete, 1, 2.32, j * 5.48, 15, 4.64, 0.18);
    box(enamel, -6.26, 1.9, j * 4.47, 0.48, 3.92, 2.18);
    box(steel, -6.09, 1.91, j * 3.41, 0.32, 3.84, 0.15);
    box(cool, -5.91, 1.87, j * 3.43, 0.036, 3.5, 0.039);
    box(black, 1, 0.55, j * 5.34, 14.8, 1.1, 0.18);
    box(amber, 1, 1.1, j * 5.228, 14.7, 0.037, 0.032);
    box(steel, 1, 0.14, j * 5.18, 14.7, 0.152, 0.14);
    for (let i = 0; i < 6; i++) {
      const x = -5.6 + i * 2.63;
      box(black, x, 2.39, j * 5.12, 0.36, 4.66, 0.61);
      box(steel, x - 0.12, 2.39, j * 4.79, 0.055, 4.64, 0.05);
      box(steel, x, 4.38, j * 2.51, 0.25, 0.28, 5.32);
      box(cool, x, 4.2, j * 2.4, 0.094, 0.046, 3.05);
      box(cool, x, 2.49, j * 4.768, 0.052, 2.18, 0.04);
      box(amber, x, 0.54, j * 4.767, 0.083, 0.62, 0.035);
    }
    box(black, 0.33, 4.15, j * 1.15, 12.37, 0.112, 0.25);
    box(cool, 0.33, 4.08, j * 1.15, 12.37, 0.017, 0.085);
    for (let i = 0; i < 4; i++) {
      const x = 1.52 + i * 1.25;
      box(i === 0 || i === 3 ? red : enamel, x, 0.51, j * 4.51, 1.19, 0.95, 0.74);
      box(steel, x, 1.018, j * 4.51, 1.21, 0.07, 0.86);
      for (let k = 0; k < 5; k++) box(black, x, 0.235 + k * 0.164, j * 4.122, 1.039, 0.024, 0.033);
      box(enamel, x, 1.94, j * 5.17, 1.21, 1.54, 0.21);
      for (let k = 0; k < 4; k++) box(steel, x, 1.55 + 0.22 * k, j * 5.03, 0.91, 0.032, 0.061);
    }
    sign("30", -4.52, 2.21, j * 5.334, j > 0 ? Math.PI : 0, 1.52, 1.46, "#cad4e7");
    sign("P I T    /    V A N T A", -0.42, 2.27, j * 5.34, j > 0 ? Math.PI : 0, 2.04, 0.31, "#ced5de");
  }
  for (const [m, list2] of batches) room.add(new Mesh(mergeGeometries(list2), m));
  const slats = [];
  for (let i = 0; i < 21; i++) {
    const o = new Group();
    const slab = new Mesh(new BoxGeometry(0.086, 0.184, 6.78), i % 4 ? steel : enamel);
    const lip = new Mesh(new BoxGeometry(0.019, 0.019, 6.77), i === 0 ? amber : black);
    lip.position.set(0.046, -0.081, 0);
    o.add(slab, lip);
    door.add(o);
    slats.push(o);
  }
  const key = new PointLight(12115967, 0, 11, 2), edge = new PointLight(16745535, 0, 10, 2);
  room.add(key, edge);
  key.position.set(-5.85, 1.7, 0);
  edge.position.set(2.2, 1.92, -2.57);
  return (b, d, path) => {
    const [x, z, yaw] = path.point(0, 0);
    room.position.set(x, 0, z);
    room.rotation.y = yaw;
    const a = opening(b), fall = 1 - smooth(4, 12, d);
    key.intensity = fall * (2 + 79 * a);
    edge.intensity = 26 * fall;
    slats.forEach((slat, i) => {
      const t = (i + 0.5) * 0.193 + a * 3.82;
      const angle = Math.min(Math.PI * 0.5, Math.max(0, (t - 3.43) / 0.509));
      slat.rotation.z = -angle;
      slat.position.set(-6.23 + 0.509 * (1 - Math.cos(angle)) + Math.max(0, t - 3.43 - 0.509 * Math.PI / 2), Math.min(t, 3.43) + 0.509 * Math.sin(angle), 0);
    });
  };
}

// opponent.js
function pilot(scene2) {
  const fabric = new MeshStandardMaterial({ color: 1381915, roughness: 0.87 });
  const leather = new MeshStandardMaterial({ color: 1645603, roughness: 0.57 });
  const trim = new MeshStandardMaterial({ color: 10167067, roughness: 0.52 });
  const shell = new MeshPhysicalMaterial({ color: 1513758, metalness: 0.53, roughness: 0.23, clearcoat: 1, clearcoatRoughness: 0.12 });
  const glass = new MeshStandardMaterial({ color: 6369824, roughness: 0.115, metalness: 0.93 });
  const buckle = new MeshStandardMaterial({ color: 8751240, metalness: 0.85, roughness: 0.37 });
  const up = new Vector3(0, 1, 0);
  const suit = new Group(), helmet = new Group(), hands = new Group();
  scene2.add(suit, helmet, hands);
  function part(group, g, m, x, y, z) {
    const o = new Mesh(g, m);
    o.position.set(x, y, z);
    group.add(o);
    return o;
  }
  function ell(group, m, x, y, z, a, b, c) {
    const o = part(group, new SphereGeometry(1, 24, 16), m, x, y, z);
    o.scale.set(a, b, c);
    return o;
  }
  function link(group, m, a, b, r, s = r) {
    const start = new Vector3(...a), end = new Vector3(...b), mid = start.clone().lerp(end, 0.5);
    const o = part(group, new CylinderGeometry(s, r, start.distanceTo(end), 20), m, ...mid);
    o.quaternion.setFromUnitVectors(up, end.sub(start).normalize());
    return o;
  }
  const profile = [[-0.149, 0.073, -0.041], [-0.14, 0.104, -0.04], [-0.097, 0.125, -0.024], [-0.059, 0.135, -9e-3], [0.01, 0.14, -4e-3], [0.061, 0.135, 0], [0.095, 0.117, 5e-3], [0.121, 0.093, 0.01], [0.143, 0.056, 7e-3], [0.152, 1e-3, 0]];
  function band(m, rows, angle = Math.PI) {
    const points = [], index = [];
    rows.forEach(([y, r, x], j) => {
      for (let i = 0; i <= 56; i++) {
        const a = angle * (2 * i / 56 - 1), k = j * 57 + i;
        points.push(x - r * 1.086 * Math.cos(a), y, r * 0.93 * Math.sin(a));
        if (j * i) index.push(k - 58, k - 57, k, k - 58, k, k - 1);
      }
    });
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(points, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    m.side = DoubleSide;
    part(helmet, g, m, 0, 0, 0);
  }
  band(shell, profile);
  band(leather, [[-0.052, 0.141, -0.014], [9e-3, 0.144, -0.011], [0.063, 0.14, -9e-3]], 1.56);
  band(glass, [[-0.04, 0.144, -0.014], [0.012, 0.148, -0.012], [0.052, 0.143, -0.01]], 1.48);
  band(trim, [[0.066, 0.135, 0], [0.072, 0.132, 0]]);
  band(leather, [[-0.145, 0.099, -0.041], [-0.137, 0.111, -0.039]]);
  for (const y of [-0.102, -0.09, -0.078]) ell(helmet, fabric, -0.16, y, 0, 8e-3, 38e-4, 0.043);
  helmet.position.set(0.79, 1.103, 0.377);
  ell(suit, fabric, 0.776, 0.697, 0.377, 0.146, 0.338, 0.203).rotation.z = -0.12;
  ell(suit, leather, 0.801, 0.937, 0.377, 0.097, 0.144, 0.106);
  hands.position.set(0.266, 0.88, 0.377);
  for (const s of [-1, 1]) {
    ell(helmet, buckle, -6e-3, 7e-3, 0.135 * s, 0.021, 0.021, 4e-3);
    ell(helmet, shell, -6e-3, 7e-3, 0.139 * s, 0.012, 0.012, 4e-3);
    const shoulder = [0.73, 0.87, 0.377 + s * 0.177], elbow = [0.556, 0.69, 0.377 + s * 0.222];
    ell(suit, fabric, ...shoulder, 0.096, 0.094, 0.084);
    link(suit, fabric, shoulder, elbow, 0.085, 0.061);
    ell(suit, fabric, ...elbow, 0.065, 0.066, 0.06);
    link(suit, fabric, elbow, [0.338, 0.88, 0.377 + s * 0.189], 0.062, 0.047);
    link(suit, leather, [0.399, 0.825, 0.377 + s * 0.198], [0.335, 0.883, 0.377 + s * 0.189], 0.056, 0.046);
    link(suit, trim, [0.367, 0.854, 0.377 + s * 0.195], [0.362, 0.859, 0.377 + s * 0.194], 0.052, 0.051);
    link(suit, trim, [0.422, 0.81, 0.377 + s * 0.201], [0.407, 0.823, 0.377 + s * 0.197], 0.052, 0.052);
    const belt = part(suit, new BoxGeometry(0.025, 0.38, 0.058), trim, 0.663, 0.762, 0.377 + s * 0.109);
    belt.rotation.z = -0.23;
    belt.rotation.x = s * 0.21;
    ell(suit, trim, 0.721, 0.935, 0.377 + s * 0.14, 0.074, 0.028, 0.039);
    ell(hands, leather, 0.045, 0.022, s * 0.18, 0.061, 0.048, 0.036);
    ell(hands, fabric, 0.069, 4e-3, s * 0.189, 0.043, 0.046, 0.041);
    ell(hands, trim, 0.046, 0.027, s * 0.213, 0.032, 0.024, 6e-3);
    for (let k = 0; k < 4; k++) {
      const y = 0.057 - k * 0.021;
      ell(hands, leather, -5e-3, y, s * (0.177 - y * y * 0.98), 0.037, 0.012, 0.029);
      ell(hands, fabric, -0.026, y, s * (0.165 - y * y * 0.98), 0.016, 0.011, 0.021);
    }
    ell(hands, leather, 0.028, 0.046, 0.143 * s, 0.02, 0.04, 0.018).rotation.x = -s * 0.63;
  }
  for (const group of [helmet, suit, hands]) {
    const batches = /* @__PURE__ */ new Map();
    for (const o of group.children) {
      o.updateMatrix();
      const list2 = batches.get(o.material) ?? [];
      const g = o.geometry.applyMatrix4(o.matrix);
      g.deleteAttribute("uv");
      list2.push(g);
      batches.set(o.material, list2);
    }
    group.clear();
    for (const [m, list2] of batches) group.add(new Mesh(mergeGeometries(list2), m));
  }
  return (time, steer, cabin) => {
    helmet.visible = !cabin;
    helmet.rotation.set(0.015 * Math.cos(time * 4), 0.036 * Math.sin(time * 1.2) - steer * 0.26, 0.058 + 0.012 * Math.sin(time * 2));
    hands.rotation.x = -steer;
  };
}

// rival.js
function rival(scene2, model) {
  const pivot = new Group();
  pivot.add(model);
  scene2.add(pivot);
  model.rotation.y = -Math.PI / 2;
  model.scale.set(0.827, 0.94, 0.932);
  const seat = new Group();
  seat.scale.setScalar(0.91);
  seat.position.set(-0.18, -0.055, 0.029);
  pivot.add(seat);
  const driver = pilot(seat);
  const wheels2 = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    if (o.name.endsWith("Paint")) {
      o.material = new MeshPhysicalMaterial({ color: 14292491, metalness: 0.41, roughness: 0.21, clearcoat: 1, clearcoatRoughness: 0.115 });
    }
    if (o.name === "screen") o.material = new MeshStandardMaterial({ color: 462874, metalness: 0.58, roughness: 0.13 });
    if (o.name === "head" || o.name === "tail") o.material = new MeshBasicMaterial({ color: o.name === "tail" ? new Color(3, 0.012, 2e-3) : new Color(2.2, 2.52, 3.2) });
    if (o.name.startsWith("wheel")) {
      const g = o.geometry.clone();
      g.computeBoundingBox();
      const center = g.boundingBox.getCenter(new Vector3());
      g.translate(-center.x, -center.y, -center.z);
      o.geometry = g;
      o.position.copy(center);
      wheels2.push(o);
    }
  });
  const shadow = new Mesh(new PlaneGeometry(6.91, 3.38).rotateX(-Math.PI / 2), new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec2 v;void main(){vec2 d=v*v;gl_FragColor=vec4(.001,.002,.005,.98*exp(-3.9*dot(d,d)));}"
  }));
  pivot.add(shadow);
  return (b, dist, path) => {
    pivot.visible = b >= 55;
    if (!pivot.visible) return;
    const [x, z, a] = competitor(b, dist, path);
    driver(b * 0.46875, path.steer * 0.25, false);
    pivot.position.set(x, 0, z);
    pivot.rotation.y = a;
    for (const o of wheels2) o.rotation.x = (dist - rivalGap(b)) / 0.36;
  };
}

// director.js
var mix = MathUtils.lerp;
var cuts = [
  [0, [6.61, 0.93, 2.83, -0.61, 1.14, -0.38, 38, 0], [5.97, 1.46, 0.24, -1.29, 0.77, 0, 35, 0]],
  [9.27, [-4.61, 0.38, 2.41, -0.61, 0.72, 0, 32, -2], [-4.22, 0.71, 2.67, -0.37, 0.76, 0.07, 28, 0]],
  [11.36, [-1.92, 2.72, 3.49, 0.69, 1.03, 0, 36, 3], [0.89, 2.74, 3.43, 0.85, 1.03, 0, 35, 0]],
  [15.92, [2.79, 2.17, 1.61, 1.14, 1.02, 0.06, 39, -3], [1.88, 2.11, 2.17, 0.92, 1.017, 0, 33, 0]],
  [19.5, [0.36, 1.81, 2.43, 0.85, 1.06, 0, 34, 0], [-0.83, 1.52, 2.17, 0.72, 0.99, 0.1, 35, -1]],
  [21.7, [0.17, 1.162, 0.187, 0.589, 1.172, 0.38, 47, -2], [0.19, 1.159, 0.424, 0.588, 1.17, 0.38, 43, 0]],
  [23.1, [0.242, 0.465, 0.486, -0.046, 0.381, 0.281, 39, 3], [0.179, 0.413, 0.444, -0.064, 0.388, 0.26, 35, -2]],
  [25.5, [3.39, 0.25, 1.55, 2.26, 0.316, 0.424, 33, -3], [3.86, 0.37, 1.98, 2.09, 0.37, 0.1, 34, 0]],
  [28.65, [5.92, 0.88, 0.98, -0.08, 0.81, 0, 36, 0], [6.22, 0.96, -0.49, -0.42, 0.67, 0.07, 42, 0]],
  [32.45, [-4.81, 0.54, 2.72, -0.27, 0.71, 0.61, 36, -1.25], [-5.27, 0.87, 2.43, -0.19, 0.72, 0.87, 35, 1.4]],
  [34.26, [5.7, 0.64, -1.05, -0.37, 0.66, 0.4, 38, 0], [6.27, 1.31, 0.51, -1.04, 0.49, 0.1, 44, -1]],
  [38.56, [5.7, 0.69, 0.86, -0.21, 0.57, 0.04, 43, -2], [5.67, 0.79, -0.06, -1.23, 0.64, 0, 49, 0]],
  [43, [0.49, 1.114, 0.38, -1.09, 0.755, 0.38, 76, 1], [0.51, 1.119, 0.39, -1.26, 0.741, 0.39, 71, 0]],
  [46.45, [6.6, 1.76, 0.53, -0.75, 0.61, 0, 44, 0], [5.29, 0.54, 0.15, -0.4, 0.68, 0, 47, -1]],
  [51.13, [6.29, 1.25, 1.1, -0.07, 0.54, -0.34, 39, 1], [7.32, 2.15, 0.03, -0.73, 0.57, 0.06, 38, 0]],
  [55.65, [5.36, 0.74, -0.46, -0.1, 0.6, 0, 41, 1], [6.34, 1.36, 0.49, -0.92, 0.55, 0, 42, 0]],
  [58.52, [-5.07, 0.46, 1.51, -0.22, 0.63, -0.39, 36, 2], [-8.61, 1.46, -1.73, -0.38, 0.61, -1.93, 31, -1]],
  [62, [7.37, 1.03, -0.81, -0.5, 0.57, -1.42, 38, 1], [8.73, 3.3, -1.01, -0.97, 0.55, -1.66, 36, 0]],
  [65.2, [8.88, 3.21, -1.43, -1.05, 0.52, -2.71, 39, 1], [7.5, 1.23, -1.76, -0.34, 0.7, -2.21, 42, 0]],
  [69.94, [-9.61, 1.76, -1.77, -0.26, 0.66, -1.72, 29, 1], [-8.18, 0.67, -1.39, -0.43, 0.64, -1.74, 34, -1]],
  [73.7, [6.31, 0.82, 0.02, -0.42, 0.54, -1.04, 43, 0], [5.15, 0.4, 0.89, -0.62, 0.61, -0.47, 49, 1]]
];
var pursuit = [
  [73.7, 6.44, 0.87, 0.01, -0.42, 0.55, -1.25, 43, 0],
  [76.6, 5.69, 0.61, 0.02, -0.65, 0.63, -0.92, 47, 1],
  [77.7, 5.54, 0.35, 0.47, -0.51, 0.6, -0.76, 48, 1.1],
  [78.9, 4.96, 0.29, 2.31, -0.31, 0.6, -0.51, 46, -1],
  [79.96, 3.47, 0.33, 3.83, -0.37, 0.62, -0.23, 43, -3],
  [80.93, 1.9, 0.37, 4.02, -0.24, 0.59, 0.12, 43, -2.6],
  [81.67, 1.89, 0.35, 3.83, -0.1, 0.57, 0.25, 43, -2.2],
  [82.81, 4.22, 0.57, 3.04, -0.14, 0.64, -0.76, 49, -1.4],
  [83.94, 5.87, 0.59, 0.91, 0.11, 0.66, -1.23, 47, -0.3],
  [85.6, 6.08, 0.68, -0.94, 0.24, 0.66, -1.47, 45, 1.2],
  [87.54, 6.71, 0.75, -1.42, -0.27, 0.63, -1.49, 48, 0.5],
  [89.42, 5.83, 0.51, -1.34, -0.69, 0.65, -0.83, 50, -0.7],
  [90.87, 5.04, 0.35, -0.88, -0.82, 0.65, -0.26, 48, -0.4],
  [92.3, 5.65, 0.55, 0.26, -0.77, 0.66, 0.01, 48, -0.7],
  [94.15, 5.36, 0.44, 1.04, -1.07, 0.64, 0.26, 52, 0.32],
  [96.45, 4.76, 0.32, 1.29, -0.34, 0.65, 0.62, 54, 1.23],
  [98.45, 5.54, 0.7, 0.81, -0.93, 0.63, 0.1, 48, 0.32],
  [100.52, 5.82, 1.36, -0.58, -0.53, 0.56, -0.26, 43, -0.45],
  [102.33, 3.34, 0.57, -3.55, 0.29, 0.63, -0.41, 45, -1.3],
  [103.92, -0.68, 0.38, -4.37, -0.25, 0.67, -0.17, 44, -0.7],
  [105.72, -4.58, 0.48, -3.46, -0.23, 0.57, -0.59, 38, 1.1],
  [107.45, -5.65, 0.68, -1.78, 0.08, 0.6, -1.04, 36, 0.3],
  [108.34, -5.26, 0.93, -2.46, 0.15, 0.53, -0.82, 36, -0.5],
  [109.33, -3.8, 1.34, -4.08, 0.21, 0.46, -0.45, 35, -1],
  [110.18, -0.48, 2.05, -4.95, 0.03, 0.41, -0.11, 36, -1.5],
  [111.07, 4.28, 3.91, -5.34, -0.16, 0.32, -0.33, 34, -1.15],
  [112.3, 10.42, 6.66, -4.42, -0.63, 0.28, -0.57, 34, -0.4],
  [113.35, 17.1, 8.65, -3.82, 0.14, 0.29, -0.95, 34, 0],
  [114.32, 29.02, 10.51, -3.08, 3.42, 0.35, -1.12, 33, 0],
  [115.5, 54.41, 13.68, -2.52, 11.28, 2.85, -1.46, 30.8, 0],
  [117.15, 94.04, 19.98, -1.74, 16.25, 11.92, -1.9, 28.4, 0],
  [119, 145.65, 26.15, -1.11, 19.36, 23.14, -2.76, 27.5, 0]
];
function track(b) {
  const i = Math.min(pursuit.length - 2, pursuit.findLastIndex((p) => p[0] <= b));
  const a = pursuit[i], c = pursuit[i + 1], h = c[0] - a[0], u = (b - a[0]) / h;
  const slope = (k, j) => {
    const l = pursuit[Math.max(0, k - 1)], r = pursuit[Math.min(pursuit.length - 1, k + 1)];
    return (r[j] - l[j]) / (r[0] - l[0]);
  };
  return a.map((v, j) => mix(v, c[j], smooth(0, 1, u)) + h * u * (1 - u) * ((1 - u) * slope(i, j) - u * slope(i + 1, j))).slice(1);
}
function shot(camera2, t, path) {
  const b = Math.min(119, t / beat), i = cuts.findLastIndex((c) => c[0] <= b);
  const [start, a, z] = cuts[i], u = (b - start) / ((cuts[i + 1]?.[0] || 119) - start);
  const p = b >= 73.7 ? track(b) : a.map((v, j) => mix(v, z[j], 0.61 * u + 0.39 * smooth(0, 1, u)));
  if (start === 0) {
    const v = smooth(0, 1, u);
    for (let j = 0; j < p.length; j++) p[j] = mix(a[j], z[j], v);
  }
  const [speed2, dist] = motion(b), rpm = rpmAt(b);
  const cabin = start === 43;
  if (cabin) {
    p[5] += path.slip * 0.88;
    p[7] -= path.steer * 5;
  }
  const insert = start === 23.1;
  if (b >= 32.45 && b < 73.7 && !insert && !cabin) {
    const chase = p[0] > 0;
    if (chase && b < 59) {
      p[2] += path.drift * 0.52;
      p[5] += path.drift * 0.21;
    }
    const arc2 = path.slide * ([34.26, 51.13, 65.2].includes(start) ? 1.42 : 1) + (chase ? 0.06 : -0.035) * Math.sin(Math.PI * u) * Math.sign(path.slide) * smooth(0, 0.19, Math.abs(path.slide));
    for (const j of [0, 3]) {
      const x = p[j], z2 = p[j + 2];
      p[j] = x * Math.cos(arc2) - z2 * Math.sin(arc2);
      p[j + 2] = x * Math.sin(arc2) + z2 * Math.cos(arc2);
    }
    p[7] += MathUtils.clamp(-path.bend * 0.105, -2.5, 2.5) - path.slide * 5.6;
    p[6] += Math.abs(path.slide) * 5;
  }
  const shake = (1 - smooth(109, 113, b)) * speed2 * (insert ? 15e-6 : 79e-6) * (1 + 1.45 * Math.abs(path.slide));
  camera2.position.set(p[0], p[1] + shake * Math.sin(t * 39), p[2] + shake * Math.cos(t * 32));
  camera2.fov = p[6];
  camera2.lookAt(p[3], p[4], p[5]);
  camera2.rotateZ(p[7] * Math.PI / 180);
  camera2.updateProjectionMatrix();
  const lag = b > 111 ? (track(Math.min(119, b + 0.01))[0] - track(b - 0.01)[0]) / ((Math.min(119, b + 0.01) - b + 0.01) * beat) : 0;
  return { b, start, speed: speed2, rpm, dist, cabin, insert, travelRate: Math.max(0, speed2 - lag) };
}

// wake.js
var { abs, min, max, sin: sin2, exp } = Math;
var sat = (n) => max(0, min(1, n));
var smooth2 = (a, b, x) => MathUtils.smoothstep(x, a, b);
var vertexShader = `
attribute vec4 centre;
attribute vec4 span;
attribute vec4 flow;
varying vec2 st;
varying vec4 shape;
void main(){
 st=position.xy*2.;
 vec3 P=centre.xyz;
 vec3 stream=normalize(vec3(1.,flow.x,flow.y));
 vec3 view=normalize(cameraPosition-P);
 vec3 up=cross(view,stream);
 float axial=length(up);
 vec3 lateral=normalize(up+vec3(0.,.0001,0.));
 vec3 tangent=normalize(cross(lateral,view));
 float extent=mix(span.y,span.x,axial);
 float angle=flow.w;
 vec2 q=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*st;
 vec3 world=P+tangent*(q.x*extent)+lateral*(q.y*span.y);
 vec4 eye=viewMatrix*vec4(world,1.);
 shape=vec4(centre.w*smoothstep(.14,.96,-eye.z)*smoothstep(-.15,.035,world.y),span.z,span.w,flow.z);
 gl_Position=projectionMatrix*eye;
}`;
var fragmentShader = `
varying vec2 st;
varying vec4 shape;
uniform float day;
float hash(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 float r=dot(st,st);
 if(r>1.||shape.x<.0001)discard;
 float a=shape.x;
 vec3 c=mix(vec3(.33,.418,.528),vec3(.68,.562,.442),day);
 if(shape.z<.5){
  vec2 p=st*vec2(2.8,1.94)+shape.y;
  p.x-=shape.w*1.8;
  p.y+=.61*sin(p.x*1.8+shape.w*3.);
  float n=.51*noise(p)+.29*noise(p*2.12+shape.w)+.14*noise(p*4.6)+.06*noise(p*10.);
  float fall=1.-smoothstep(.04,1.,r);
  a*=smoothstep(.21,.75,n)*fall*fall;
  c*=.64+.73*n;
 }else{
  a*=pow(1.-r,2.);
  c*=1.47;
 }
 gl_FragColor=vec4(c,a);
}`;
function wake(scene2) {
  const g = new InstancedBufferGeometry();
  g.copy(new PlaneGeometry(1, 1));
  const attrs = ["centre", "span", "flow"].map((k) => {
    const a = new InstancedBufferAttribute(new Float32Array(4 * 960), 4).setUsage(DynamicDrawUsage);
    g.setAttribute(k, a);
    return a;
  });
  const day = { value: 0 };
  const mesh = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { day }, vertexShader, fragmentShader }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  scene2.add(mesh);
  let seed = 3223;
  const rnd = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const motes = Array.from({ length: 600 }, (_, i) => ({
    side: i % 2 ? 1 : -1,
    offset: rnd(),
    spread: rnd(),
    lift: rnd(),
    twist: rnd() * 6.28,
    grain: i >= 170,
    period: i < 170 ? 0.62 + 0.23 * rnd() : 0.22 + 0.27 * rnd(),
    strength: 0.51 + 0.74 * rnd()
  }));
  const traces = Array.from({ length: 2 }, () => Array.from({ length: 52 }, () => [0, 0, 0]));
  return (time, speed2, path, sun, { exposed, wind: crosswind }, [rx, rz, angle]) => {
    day.value = +sun;
    mesh.visible = speed2 > 1;
    if (!mesh.visible) return;
    const b = time / beat;
    for (let i = 0; i < traces[0].length; i++) {
      const age = i / 60, at = b - age / beat;
      path.trail(age, traces[0][i], traces[1][i]);
      const lateral = lane(at);
      const launch = exp(-(((at - 29.6) / 1.35) ** 2));
      const scrub = abs(drift(at)) * (0.63 + 0.37 * throttle(at));
      for (let j = 0; j < 2; j++) {
        const track2 = abs(lateral + (j ? 0.96 : -0.96));
        const seam = exp(-(((track2 - width / 2) / 0.36) ** 2));
        traces[j][i][2] = 0.046 + 0.68 * exposed + 0.49 * seam + 1.94 * launch + (7.7 - 3.65 * smooth2(76, 79, at)) * scrub + 0.28 * sat(abs(path.slip) * 10) + 0.22 * sat(abs(path.bend) / 16);
      }
    }
    const fade = smooth2(1, 5, speed2), wind = smooth2(10, 68, speed2);
    let n = 0;
    for (const { side, offset: offset2, spread, lift, twist, grain, period, strength } of motes) {
      const a = (time / period + offset2) % 1, t = a * period;
      const pos = t * 60, i = Math.floor(pos), q2 = pos - i;
      const row = traces[side > 0 ? 1 : 0], l = row[i], r = row[i + 1];
      const distance = l[0] + q2 * (r[0] - l[0]) - 1.62;
      const load = l[2] + q2 * (r[2] - l[2]);
      const swirl = sin2(twist + a * 6.6);
      const air = grain ? 0.9 : 0.55 + 0.25 * spread;
      const x = 1.69 + distance * air + t * 1.1;
      const z = crosswind * t * t * 13 + side * 0.96 + (l[1] + q2 * (r[1] - l[1]) - side * 0.96) * air + side * (0.047 + 0.17 * spread + a * (0.75 + spread * 1.99) + swirl * a * 0.36);
      const h = 0.31 * exposed * a + (grain ? 0.053 + t * (lift * 5.1 - 5.2 * t) : 0.086 + 0.093 * lift + a * (0.09 + lift * (0.99 + 1.24 * abs(path.slide))) + a * 0.22 * swirl);
      if (h < 0.01) continue;
      const opacity = fade * strength * load * (1 - a) ** 1.35 * smooth2(0, 0.059, a);
      if (opacity < 2e-3) continue;
      const length = grain ? 0.018 + wind * (0.09 + spread * 0.82) : 0.29 + 0.059 * speed2 * (0.22 + a * 1.29);
      const radius = grain ? 3e-3 + lift * 0.012 : 0.132 + 0.19 * spread + a * (1.13 + 2.16 * abs(path.slide));
      attrs[0].setXYZW(n, x, h, z, opacity * (grain ? 0.58 : 0.29) * (1 - 0.38 * smooth2(81, 83, b)));
      attrs[1].setXYZW(n, length, radius, offset2 * 58, +grain);
      attrs[2].setXYZW(n, 0.01 + 0.04 * swirl, side * (0.035 + 0.064 * spread) + path.slip * 0.4 + path.slide, a, 0);
      n++;
    }
    for (let j = 0; j < 48; j++) {
      const { side, offset: offset2, lift, spread, twist } = motes[j];
      const age = (time * (3.1 + 1.5 * spread) + offset2) % 1;
      const f = smooth2(0, 0.08, age) * (1 - age) ** 2;
      const x = 1.6 + age * (1.16 + wind * 3.57);
      const z = side * (1.116 + spread * 0.143 + age * (0.12 + spread * 0.66));
      const y = 0.036 + 0.086 * lift + age * lift * 0.51;
      const weight = 0.15 + 0.75 * traces[side > 0 ? 1 : 0][0][2];
      attrs[0].setXYZW(n, x, y, z, fade * f * weight * 0.23);
      attrs[1].setXYZW(n, 0.27 + age * 1.39, 0.067 + age * 0.35, twist * 27, 0);
      attrs[2].setXYZW(n, 0.088 * lift, side * 0.11, age, 0);
      n++;
    }
    if (exposed > 0 && b > 55 && Math.abs(rx) < 55) {
      const c = Math.cos(angle), s = Math.sin(angle);
      for (let j = 0; j < 186; j++) {
        const { side, offset: offset2, lift, spread, twist, strength } = motes[j];
        const age = (time * (1.7 + 0.63 * spread) + offset2) % 1;
        const dt = age * (0.39 + 0.115 * lift), distance = speed2 * dt * 0.57;
        const ax = 1.71 + distance;
        const az = side * (0.96 + age * (0.42 + spread * 1.47)) + dt * dt * crosswind * 13;
        const h = 0.053 + dt * (1.92 + lift * 3.32 - 3.61 * dt);
        const opacity = exposed * strength * 0.206 * (1 - age) ** 1.58 * smooth2(0, 0.063, age);
        attrs[0].setXYZW(n, rx + c * ax + s * az, h, rz - s * ax + c * az, opacity);
        attrs[1].setXYZW(n, 0.64 + age * 4.5, 0.15 + age * 1.67, twist * 27, 0);
        attrs[2].setXYZW(n, 0.028, -s + crosswind * 0.32 + side * 0.082, age, 0);
        n++;
      }
      for (let j = 0; j < 112; j++) {
        const { offset: offset2, spread, lift, twist } = motes[j];
        const age = (time * (1.36 + 0.29 * lift) + offset2) % 1;
        const z = -5.74 + age * 12.7;
        const along = (time * 55 + spread * 42) % 42 - 7.3;
        const f = smooth2(0, 0.2, age) * (1 - smooth2(0.65, 1, age)) * smooth2(0, 3, along + 7.3) * (1 - smooth2(26, 34, along));
        const opacity = 0.085 * f * crosswind ** 2 * (0.6 + 0.39 * sin2(twist + time * 3.2));
        attrs[0].setXYZW(n, along, 0.08 + 0.69 * lift * age, z, opacity);
        attrs[1].setXYZW(n, 1.3 + lift * 2, 0.11 + 0.37 * age, twist * 67, 0);
        attrs[2].setXYZW(n, 0.06, 2.45, age, 0);
        n++;
      }
    }
    g.instanceCount = n;
    for (const a of attrs) a.needsUpdate = true;
  };
}

// weather.js
var [[enterA, exitA], [enterB]] = tunnels;
function weather(d, t) {
  const exposed = smooth(6.6, 10, d) * (1 - smooth(enterA - 1, enterA + 5, d) + smooth(exitA - 3, exitA + 4, d) - smooth(enterB - 1, enterB + 4, d));
  const gust = smooth(exitA - 2, exitA + 62, d) * (1 - smooth(enterB - 8, enterB + 5, d));
  const wind = gust * (0.78 + 0.15 * Math.sin(3.2 * t) + 0.07 * Math.sin(t * 6.3));
  return { exposed, wind, storm: 1 - smooth(enterB + 42, enterB + 195, d) };
}
function rainfall(scene2) {
  const g = new InstancedBufferGeometry();
  g.copy(new PlaneGeometry(1, 1));
  let seed = 3329;
  const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  g.instanceCount = 40500;
  g.setAttribute("drop", new InstancedBufferAttribute(Float32Array.from({ length: g.instanceCount * 4 }, rand), 4));
  const u = { origin: { value: new Vector2() }, frame: { value: new Vector2() }, clock: { value: 0 }, travel: { value: 0 }, velocity: { value: new Vector2() }, wind: { value: 0 } };
  const rain2 = new Mesh(g, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: u,
    vertexShader: `
   attribute vec4 drop;
   uniform vec2 origin,frame,velocity;
   uniform float clock,travel,wind;
   varying vec3 stripe;
   void main(){
    vec2 size=vec2(66.,66.);
    float fall=6.8+drop.w*3.7;
    float h=fract(drop.y-clock*fall/11.)*11.;
    vec2 drift=vec2(-.4,1.25)*clock+vec2(-19.,16.)*(.78*clock-.15*cos(3.2*clock)/3.2-.07*cos(clock*6.3)/6.3)*step(650.,travel);
    vec2 xy=mod(drop.xz*size+drift-origin+size*.5,size)-size*.5;
    mat2 rot=mat2(frame.x,frame.y,-frame.y,frame.x);
    vec2 ground=rot*xy;
    float station=travel-xy.x*frame.x+xy.y*frame.y;
    float outside=smoothstep(6.69,6.93,station)*(1.-smoothstep(${enterA - 1},${enterA + 0.1},station)+smoothstep(${exitA},${exitA + 1},station)-smoothstep(${enterB - 1},${enterB + 0.1},station));
    vec3 p=vec3(ground.x,h,ground.y);
    float dist=length(p-cameraPosition);
    float alpha=outside*smoothstep(.95,3.6,dist)*(1.-smoothstep(16.,31.,length(xy)));
    if(alpha<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec2 shift=rot*(vec2(-.4,1.25)+vec2(-19.,16.)*wind)+velocity;
    vec3 vel=vec3(shift.x,-fall,shift.y);
    float moving=smoothstep(0.,74.,velocity.x);
    float exposure=mix(.031,.0077,moving)*(.64+.62*drop.w);
    vec3 side=normalize(cross(vel,cameraPosition-p));
    float width=max(.007,.00101*dist);
    p+=position.x*side*width+position.y*exposure*vel;
    stripe=vec3(position.xy*2.,alpha*(.195+.54*pow(drop.w,3.))*(1.-.31*moving+.14*wind)*smoothstep(-.01,.045,p.y));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
    fragmentShader: `
   varying vec3 stripe;
   void main(){
    float a=stripe.z*(1.-stripe.x*stripe.x)*(1.-stripe.y*stripe.y);
    gl_FragColor=vec4(.62,.79,.96,a);
   }`
  }));
  rain2.frustumCulled = false;
  rain2.renderOrder = 9;
  rain2.material.forceSinglePass = true;
  scene2.add(rain2);
  return (d, path, speed2, t, sky3) => {
    rain2.visible = d < enterA + 34 || d > exitA - 34 && d < enterB + 34;
    if (!rain2.visible) return;
    u.clock.value = t;
    u.wind.value = sky3.wind;
    u.travel.value = d;
    u.origin.value.set(path.x, path.y);
    u.frame.value.set(path.c, path.s);
    u.velocity.value.set(speed2 * Math.cos(path.slide), speed2 * Math.sin(path.slide));
  };
}

// pilot.js
var V = (...v) => new Vector3(...v);
var Y = V(0, 1, 0);
var Z2 = V(0, 0, 1);
var X2 = V(1, 0, 0);
var Q = () => new Quaternion();
var turn = (axis2, angle) => Q().setFromAxisAngle(axis2, angle);
var world = (o) => o.getWorldPosition(V());
function align(bone, child, target) {
  const start = world(bone);
  const delta = Q().setFromUnitVectors(world(child).sub(start).normalize(), target.clone().sub(start).normalize());
  const parent = bone.parent.getWorldQuaternion(Q());
  bone.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent));
}
function pilot2(scene2, { scene: driver, animations: animations2 }) {
  scene2.add(driver);
  driver.scale.setScalar(0.747);
  driver.rotation.y = -Math.PI / 2;
  driver.position.set(0.743, 0.107, 0.377);
  driver.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    o.material.envMapIntensity = 0.54;
    const pupil = o.name.startsWith("Pupil");
    o.material.roughness = pupil ? 0.21 : 0.57;
    if (pupil) {
      o.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
     vec3 reflection=reflect(-normalize(vViewPosition),normal);
     vec2 spot=(reflection.xy-vec2(-.29,.43))*vec2(.98,1.08);
     float catchlight=exp(-dot(spot,spot)*72.)*smoothstep(.26,.62,reflection.z);
     outgoingLight+=vec3(.88,.95,1.)*catchlight;
     #include <opaque_fragment>`);
      };
    }
  });
  const get = (n) => driver.getObjectByName(n);
  const head2 = get("Head"), neutral = head2.quaternion.clone();
  function faceClip(name, filter) {
    const clip2 = animations2.find((c) => c.name === name);
    const curves = clip2.tracks.filter((k) => filter.test(k.name)).map((track2) => {
      const [joint, property] = track2.name.split(".");
      return { target: get(joint)[property], curve: track2.createInterpolant() };
    });
    return (progress) => {
      const t = clip2.duration * MathUtils.clamp(progress, 0, 1);
      for (const { target, curve } of curves) target.fromArray(curve.evaluate(t));
    };
  }
  const blink = faceClip("Blink", /^(UpperLid|LowerLid|Eye)_/);
  const wink = faceClip("Wink", /^(UpperLid|LowerLid|Lip|Eye)_/);
  const pupils = [get("Eye_L"), get("Eye_R")];
  const arms = [];
  for (const [tag, side] of [["L", 1], ["R", -1]]) {
    const joint = (n) => get(n + "_" + tag);
    const upper = joint("UpperArm"), lower = joint("Forearm"), hand = joint("Hand");
    const leg = joint("Thigh"), shin = joint("Shin");
    align(leg, shin, V(0.31, 0.531, 0.377 + side * 0.117));
    align(shin, joint("Foot"), V(0.143, 0.285, 0.377 + side * 0.122));
    const fingers = ["Index", "Little", "Middle", "Thumb"].map(joint);
    const rest2 = [upper, lower, hand].map((o) => o.quaternion.clone());
    arms.push({ upper, lower, hand, side, rest: rest2, fingers });
  }
  const ankle = get("Foot_R"), toes = get("Toe_R");
  const footRest = ankle.quaternion.clone();
  const glint = new PointLight(16770225, 0.19, 1.25);
  glint.position.set(0.22, 1.46, 0.27);
  scene2.add(glint);
  return (time, steer, cabin, road, b) => {
    driver.visible = true;
    glint.intensity = b >= 21.7 && b < 23.1 ? 0.235 : 0.082;
    const duck = 1 - MathUtils.smoothstep(b, 10.5, 15.7);
    driver.position.y = 0.107 - 0.066 * duck + 3e-3 * Math.sin(17 * time);
    const press = throttle(b);
    const target = V(0.036 + 0.092 * (1 - MathUtils.smoothstep(b, 23.18, 23.65)), 0.302, 0.235).sub(V(-0.113, 0.569, 0.253)).applyAxisAngle(Z2, -press * 0.36).add(V(-0.113, 0.569, 0.253));
    ankle.position.copy(ankle.parent.worldToLocal(target.clone()));
    ankle.quaternion.copy(footRest);
    align(ankle, toes, target.clone().add(V(-0.03, 0.108, 6e-3).applyAxisAngle(Z2, -0.36 * press)));
    const portrait = b >= 21.7 && b < 23.1;
    const pose2 = (b - 21.88) / 1.09;
    wink(pose2);
    if (!portrait) blink((time + 0.63) % 3.72 / 0.333333);
    const peek = smooth(21.71, 22.04, b) - smooth(22.68, 23.05, b);
    const tilt = smooth(22.01, 22.32, b) - smooth(22.53, 22.93, b);
    pupils.forEach((eye, i) => {
      eye.quaternion.premultiply(turn(Y, (i ? 0.12 : -0.095) * peek)).premultiply(turn(X2, -0.055 * peek));
    });
    const look = MathUtils.clamp(road.bend * 7e-3 + road.slip * 2.4, -0.29, 0.29);
    const glance = -0.17 * peek + 0.11 * smooth(22.17, 22.92, b) * (1 - smooth(22.92, 23.32, b));
    head2.quaternion.copy(neutral).premultiply(turn(Y, look + glance)).premultiply(turn(X2, 0.085 * duck + 0.025 * Math.sin(time * 4))).premultiply(turn(Z2, MathUtils.clamp(-5e-3 * road.bend, -0.105, 0.105) - 0.095 * tilt));
    for (const { upper, lower, hand, side, rest: rest2, fingers } of arms) {
      ;
      [upper, lower, hand].forEach((j, k) => j.quaternion.copy(rest2[k]));
      const palm = V(0.039, 0.019, side * 0.175).applyAxisAngle(V(1, 0.214, 0).normalize(), -steer).add(V(0.266, 0.877, 0.377));
      const shoulder = world(upper), a = world(lower).distanceTo(shoulder), r = world(hand).distanceTo(world(lower));
      const dir = palm.clone().sub(shoulder), d = Math.min(a + r - 1e-4, dir.length());
      dir.normalize();
      const down = V(0, -1, side * 0.49);
      down.addScaledVector(dir, -dir.dot(down)).normalize();
      const m = (a * a - r * r + d * d) / (2 * d);
      const elbow = shoulder.addScaledVector(dir, m).addScaledVector(down, Math.sqrt(Math.max(0, a * a - m * m)));
      align(upper, lower, elbow);
      align(lower, hand, palm);
      align(hand, fingers[2], palm.clone().add(V(-0.06, 9e-3, -0.017 * side)));
    }
  };
}

// traffic.js
function traffic(scene2, bytes) {
  const materials2 = [
    new MeshStandardMaterial({ color: 16777215, metalness: 0.51, roughness: 0.22 }),
    new MeshStandardMaterial({ color: 1253425, metalness: 0.65, roughness: 0.11 }),
    new MeshBasicMaterial({ color: new Color(3.8, 4.5, 5.4) }),
    new MeshBasicMaterial({ color: new Color(3.1, 0.019, 6e-3) }),
    new MeshStandardMaterial({ color: 9805734, roughness: 0.35, metalness: 0.71 }),
    new MeshStandardMaterial({ color: 1382171, roughness: 0.51 })
  ];
  const layers = [[], []];
  for (let offset2 = 0; offset2 < bytes.byteLength; ) {
    const [level, m, n, k] = new Uint32Array(bytes, offset2, 4);
    offset2 += 16;
    const vertices = new Int16Array(bytes, offset2, n);
    offset2 += 2 * n;
    const g = new BufferGeometry(), pos = new Float32Array(n / 2), norm = new Float32Array(n / 2);
    for (let i = 0; i < n / 2; i++) {
      const j = i + 3 * Math.floor(i / 3);
      pos[i] = vertices[j] / 1e4;
      norm[i] = vertices[j + 3] / 32767;
    }
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("normal", new BufferAttribute(norm, 3));
    g.setIndex(new BufferAttribute(new Uint32Array(bytes, offset2, k), 1));
    offset2 += k * 4;
    const obj = new InstancedMesh(g, materials2[m], passes_default.length);
    obj.frustumCulled = false;
    layers[level].push({ obj, paint: m === 0 });
    scene2.add(obj);
  }
  const shadow = new InstancedMesh(new PlaneGeometry(6.8, 3.36).rotateX(-Math.PI / 2), new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec2 v;void main(){vec2 d=v*v;gl_FragColor=vec4(.001,.002,.005,.96*exp(-3.9*dot(d,d)));}"
  }), passes_default.length);
  shadow.frustumCulled = false;
  scene2.add(shadow);
  const colors = [14278626, 9113622, 1197170, 11448244, 3948618, 14996668, 3166289, 7084818, 14213612];
  const cars = passes_default.map(([b, side, v], i) => ({
    i,
    color: new Color(colors[i % colors.length]),
    size: [1, 0.93, 1.07, 0.96, 1.02][i % 5],
    height: [1, 1.1, 0.95, 1.04][i % 4]
  }));
  const o = new Object3D();
  return (b, dist, road, camera2) => {
    const counts = [0, 0];
    let total = 0;
    for (const { i, color, size, height } of cars) {
      const [x, z, yaw] = otherCar(b, dist, i, road);
      if (Math.abs(x) > 154 || b < 14) continue;
      o.rotation.y = yaw;
      const level = +(Math.abs(x - camera2.position.x) > 32), n = counts[level]++;
      o.position.set(x, 0, z);
      o.scale.set(size, height, 0.89);
      o.updateMatrix();
      shadow.setMatrixAt(total++, o.matrix);
      for (const { obj, paint } of layers[level]) {
        obj.setMatrixAt(n, o.matrix);
        if (paint) obj.setColorAt(n, color);
      }
    }
    shadow.count = total;
    shadow.instanceMatrix.needsUpdate = true;
    layers.forEach((layer, i) => {
      for (const { obj } of layer) {
        obj.count = counts[i];
        obj.visible = obj.count > 0;
        obj.instanceMatrix.needsUpdate = true;
        if (obj.instanceColor) obj.instanceColor.needsUpdate = true;
      }
    });
  };
}

// three/examples/jsm/loaders/HDRLoader.js
var HDRLoader = class extends DataTextureLoader {
  /**
      * Constructs a new RGBE/HDR loader.
      *
      * @param {LoadingManager} [manager] - The loading manager.
      */
  constructor(manager) {
    super(manager);
    this.type = HalfFloatType;
  }
  /**
      * Parses the given RGBE texture data.
      *
      * @param {ArrayBuffer} buffer - The raw texture data.
      * @return {DataTextureLoader~TexData} An object representing the parsed texture data.
      */
  parse(buffer) {
    const rgbe_read_error = 1, rgbe_write_error = 2, rgbe_format_error = 3, rgbe_memory_error = 4, rgbe_error = function(rgbe_error_code, msg) {
      switch (rgbe_error_code) {
        case rgbe_read_error:
          throw new Error("THREE.HDRLoader: Read Error: " + (msg || ""));
        case rgbe_write_error:
          throw new Error("THREE.HDRLoader: Write Error: " + (msg || ""));
        case rgbe_format_error:
          throw new Error("THREE.HDRLoader: Bad File Format: " + (msg || ""));
        default:
        case rgbe_memory_error:
          throw new Error("THREE.HDRLoader: Memory Error: " + (msg || ""));
      }
    }, RGBE_VALID_PROGRAMTYPE = 1, RGBE_VALID_FORMAT = 2, RGBE_VALID_DIMENSIONS = 4, NEWLINE = "\n", fgets = function(buffer2, lineLimit, consume) {
      const chunkSize = 128;
      lineLimit = !lineLimit ? 1024 : lineLimit;
      let p = buffer2.pos, i = -1, len = 0, s = "", chunk = String.fromCharCode.apply(null, new Uint16Array(buffer2.subarray(p, p + chunkSize)));
      while (0 > (i = chunk.indexOf(NEWLINE)) && len < lineLimit && p < buffer2.byteLength) {
        s += chunk;
        len += chunk.length;
        p += chunkSize;
        chunk = String.fromCharCode.apply(null, new Uint16Array(buffer2.subarray(p, p + chunkSize)));
      }
      if (-1 < i) {
        if (false !== consume) buffer2.pos += len + i + 1;
        return s + chunk.slice(0, i);
      }
      return false;
    }, RGBE_ReadHeader = function(buffer2) {
      const magic_token_re = /^#\?(\S+)/, gamma_re = /^\s*GAMMA\s*=\s*(\d+(\.\d+)?)\s*$/, exposure_re = /^\s*EXPOSURE\s*=\s*(\d+(\.\d+)?)\s*$/, format_re = /^\s*FORMAT=(\S+)\s*$/, dimensions_re = /^\s*\-Y\s+(\d+)\s+\+X\s+(\d+)\s*$/, header = {
        valid: 0,
        /* indicate which fields are valid */
        string: "",
        /* the actual header string */
        comments: "",
        /* comments found in header */
        programtype: "RGBE",
        /* listed at beginning of file to identify it after "#?". defaults to "RGBE" */
        format: "",
        /* RGBE format, default 32-bit_rle_rgbe */
        gamma: 1,
        /* image has already been gamma corrected with given gamma. defaults to 1.0 (no correction) */
        exposure: 1,
        /* a value of 1.0 in an image corresponds to <exposure> watts/steradian/m^2. defaults to 1.0 */
        width: 0,
        height: 0
        /* image dimensions, width/height */
      };
      let line, match;
      if (buffer2.pos >= buffer2.byteLength || !(line = fgets(buffer2))) {
        rgbe_error(rgbe_read_error, "no header found");
      }
      if (!(match = line.match(magic_token_re))) {
        rgbe_error(rgbe_format_error, "bad initial token");
      }
      header.valid |= RGBE_VALID_PROGRAMTYPE;
      header.programtype = match[1];
      header.string += line + "\n";
      while (true) {
        line = fgets(buffer2);
        if (false === line) break;
        header.string += line + "\n";
        if ("#" === line.charAt(0)) {
          header.comments += line + "\n";
          continue;
        }
        if (match = line.match(gamma_re)) {
          header.gamma = parseFloat(match[1]);
        }
        if (match = line.match(exposure_re)) {
          header.exposure = parseFloat(match[1]);
        }
        if (match = line.match(format_re)) {
          header.valid |= RGBE_VALID_FORMAT;
          header.format = match[1];
        }
        if (match = line.match(dimensions_re)) {
          header.valid |= RGBE_VALID_DIMENSIONS;
          header.height = parseInt(match[1], 10);
          header.width = parseInt(match[2], 10);
        }
        if (header.valid & RGBE_VALID_FORMAT && header.valid & RGBE_VALID_DIMENSIONS) break;
      }
      if (!(header.valid & RGBE_VALID_FORMAT)) {
        rgbe_error(rgbe_format_error, "missing format specifier");
      }
      if (!(header.valid & RGBE_VALID_DIMENSIONS)) {
        rgbe_error(rgbe_format_error, "missing image size specifier");
      }
      return header;
    }, RGBE_ReadPixels_RLE = function(buffer2, w2, h2) {
      const scanline_width = w2;
      if (
        // run length encoding is not allowed so read flat
        scanline_width < 8 || scanline_width > 32767 || // this file is not run length encoded
        (2 !== buffer2[0] || 2 !== buffer2[1] || buffer2[2] & 128)
      ) {
        return new Uint8Array(buffer2);
      }
      if (scanline_width !== (buffer2[2] << 8 | buffer2[3])) {
        rgbe_error(rgbe_format_error, "wrong scanline width");
      }
      const data_rgba = new Uint8Array(4 * w2 * h2);
      if (!data_rgba.length) {
        rgbe_error(rgbe_memory_error, "unable to allocate buffer space");
      }
      let offset2 = 0, pos = 0;
      const ptr_end = 4 * scanline_width;
      const rgbeStart = new Uint8Array(4);
      const scanline_buffer = new Uint8Array(ptr_end);
      let num_scanlines = h2;
      while (num_scanlines > 0 && pos < buffer2.byteLength) {
        if (pos + 4 > buffer2.byteLength) {
          rgbe_error(rgbe_read_error);
        }
        rgbeStart[0] = buffer2[pos++];
        rgbeStart[1] = buffer2[pos++];
        rgbeStart[2] = buffer2[pos++];
        rgbeStart[3] = buffer2[pos++];
        if (2 != rgbeStart[0] || 2 != rgbeStart[1] || (rgbeStart[2] << 8 | rgbeStart[3]) != scanline_width) {
          rgbe_error(rgbe_format_error, "bad rgbe scanline format");
        }
        let ptr = 0, count;
        while (ptr < ptr_end && pos < buffer2.byteLength) {
          count = buffer2[pos++];
          const isEncodedRun = count > 128;
          if (isEncodedRun) count -= 128;
          if (0 === count || ptr + count > ptr_end) {
            rgbe_error(rgbe_format_error, "bad scanline data");
          }
          if (isEncodedRun) {
            const byteValue = buffer2[pos++];
            for (let i = 0; i < count; i++) {
              scanline_buffer[ptr++] = byteValue;
            }
          } else {
            scanline_buffer.set(buffer2.subarray(pos, pos + count), ptr);
            ptr += count;
            pos += count;
          }
        }
        const l = scanline_width;
        for (let i = 0; i < l; i++) {
          let off = 0;
          data_rgba[offset2] = scanline_buffer[i + off];
          off += scanline_width;
          data_rgba[offset2 + 1] = scanline_buffer[i + off];
          off += scanline_width;
          data_rgba[offset2 + 2] = scanline_buffer[i + off];
          off += scanline_width;
          data_rgba[offset2 + 3] = scanline_buffer[i + off];
          offset2 += 4;
        }
        num_scanlines--;
      }
      return data_rgba;
    };
    const RGBEByteToRGBFloat = function(sourceArray, sourceOffset, destArray, destOffset) {
      const e = sourceArray[sourceOffset + 3];
      const scale = Math.pow(2, e - 128) / 255;
      destArray[destOffset + 0] = sourceArray[sourceOffset + 0] * scale;
      destArray[destOffset + 1] = sourceArray[sourceOffset + 1] * scale;
      destArray[destOffset + 2] = sourceArray[sourceOffset + 2] * scale;
      destArray[destOffset + 3] = 1;
    };
    const RGBEByteToRGBHalf = function(sourceArray, sourceOffset, destArray, destOffset) {
      const e = sourceArray[sourceOffset + 3];
      const scale = Math.pow(2, e - 128) / 255;
      destArray[destOffset + 0] = DataUtils.toHalfFloat(Math.min(sourceArray[sourceOffset + 0] * scale, 65504));
      destArray[destOffset + 1] = DataUtils.toHalfFloat(Math.min(sourceArray[sourceOffset + 1] * scale, 65504));
      destArray[destOffset + 2] = DataUtils.toHalfFloat(Math.min(sourceArray[sourceOffset + 2] * scale, 65504));
      destArray[destOffset + 3] = DataUtils.toHalfFloat(1);
    };
    const byteArray = new Uint8Array(buffer);
    byteArray.pos = 0;
    const rgbe_header_info = RGBE_ReadHeader(byteArray);
    const w = rgbe_header_info.width, h = rgbe_header_info.height, image_rgba_data = RGBE_ReadPixels_RLE(byteArray.subarray(byteArray.pos), w, h);
    let data3, type;
    let numElements;
    switch (this.type) {
      case FloatType:
        numElements = image_rgba_data.length / 4;
        const floatArray = new Float32Array(numElements * 4);
        for (let j = 0; j < numElements; j++) {
          RGBEByteToRGBFloat(image_rgba_data, j * 4, floatArray, j * 4);
        }
        data3 = floatArray;
        type = FloatType;
        break;
      case HalfFloatType:
        numElements = image_rgba_data.length / 4;
        const halfArray = new Uint16Array(numElements * 4);
        for (let j = 0; j < numElements; j++) {
          RGBEByteToRGBHalf(image_rgba_data, j * 4, halfArray, j * 4);
        }
        data3 = halfArray;
        type = HalfFloatType;
        break;
      default:
        throw new Error("THREE.HDRLoader: Unsupported type: " + this.type);
    }
    return {
      width: w,
      height: h,
      data: data3,
      header: rgbe_header_info.string,
      gamma: rgbe_header_info.gamma,
      exposure: rgbe_header_info.exposure,
      type,
      colorSpace: LinearSRGBColorSpace,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      generateMipmaps: false,
      flipY: true
    };
  }
  /**
      * Sets the texture type.
      *
      * @param {(HalfFloatType|FloatType)} value - The texture type to set.
      * @return {HDRLoader} A reference to this loader.
      */
  setDataType(value) {
    this.type = value;
    return this;
  }
};

// batch.js
function batchDetails(root) {
  const groups = /* @__PURE__ */ new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.morphTargetInfluences || o.children.length || o.material.transparent || !o.visible || /^(Window_switch|Rocker_tip|Starter|Rotary|Mode_pointer|Filler|Fuel_cap|Exhaust|Cabin_speaker|Acoustic_grille|Instrument|Tachometer|Equaliser)/.test(o.name) || /^(Blade_|Ice|Signal|Ruby|Core|BrakeLight)/.test(o.material.name)) return;
    const k = [/^(Brake_|Disc_|Rotor_|Turn_marks|Cross_drilled)/.test(o.name), o.parent.id, o.material.id, !!o.geometry.index, ...Object.keys(o.geometry.attributes).sort()].join(":");
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(o);
  });
  for (const list2 of groups.values()) {
    if (list2.length < 2) continue;
    const first = list2[0], parent = first.parent;
    const geometry = mergeGeometries(list2.map((o) => {
      o.updateMatrix();
      return o.geometry.clone().applyMatrix4(o.matrix);
    }));
    if (!geometry) continue;
    const mesh = new Mesh(geometry, first.material);
    mesh.name = "Detail_" + first.name;
    parent.add(mesh);
    for (const o of list2) parent.remove(o);
  }
}

// instruments.js
function instruments(car2) {
  const root = car2.getObjectByName("Ride_height");
  car2.traverse((o) => {
    if (/^(Tachometer|Equaliser)/.test(o.name)) o.visible = false;
  });
  function screen(w, h, x, y, z, tilt) {
    const canvas = Reel.canvas ? new OffscreenCanvas(1, 1) : document.createElement("canvas");
    canvas.width = 960;
    canvas.height = Math.round(960 * h / w);
    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = 4;
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: tex }));
    mesh.rotation.set(0, Math.PI / 2, tilt, "ZYX");
    mesh.position.set(x, y, z);
    root.add(mesh);
    const g = canvas.getContext("2d");
    function text(msg, x2, y2, px, color = "#f4f5f9", align2 = "left") {
      g.font = "600 " + px + "px system-ui";
      g.textAlign = align2;
      g.fillStyle = color;
      g.fillText(msg, x2, y2);
    }
    return { g, text, paint() {
      tex.needsUpdate = true;
    } };
  }
  const gauge = screen(0.383, 0.133, 0.188, 0.939, 0.378, 0);
  const info = screen(0.306, 0.157, 0.194, 0.851, -0.012, 0.17);
  const pass = screen(0.296, 0.071, 0.159, 0.856, -0.375, 0);
  const lamps = [];
  car2.traverse((o) => {
    if (/^RevLamp/.test(o.material?.name)) lamps[+o.material.name.slice(-2)] = o.material;
  });
  let key = "", at = -1;
  const cold = "#9cabb6", bright = "#fff9f3", red = "#ff443b", gold = "#ffb269";
  function line(g, x, y, X3, Y2, c, w = 2) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(X3, Y2);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  }
  function arc2(g, x, y, r, a, b, c, w) {
    g.beginPath();
    g.arc(x, y, r, a, b);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  }
  function base(g, h) {
    const fade = g.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, "#1f2530");
    fade.addColorStop(0.45, "#0c1016");
    fade.addColorStop(1, "#08090c");
    g.fillStyle = fade;
    g.fillRect(0, 0, 960, h);
  }
  return function(t, rpm, speed2, state, mode, playing, title, close) {
    const n = [rpm / 24 | 0, speed2, state.roof, state.lights, mode, playing, title, "sixteen", state.brake, state.assist, state.clutch, state.high, state.low].join();
    function $2(id) {
      return document.getElementById(id);
    }
    if (n === key && !playing) return false;
    key = n;
    at = t;
    lamps.forEach((m, i) => {
      const on = rpm > 2350 + Math.min(i, 10 - i) * 1150;
      m.color.setHex(on ? i === 5 ? 16722214 : i < 3 || i > 7 ? 16759904 : 16738339 : 5313814);
      m.emissive.copy(m.color);
      m.emissiveIntensity = on ? 2.6 : 0;
    });
    const { g, text } = gauge;
    base(g, 360);
    text(speed2, 480, 184, 117, bright, "center");
    text("km/h", 480, 222, 25, cold, "center");
    text(state.clutch ? "N" : state.brake ? "BRAKE" : speed2 ? "D" : "P", 144, 144, 44, state.brake ? red : bright, "center");
    text(state.assist ? "PILOT" : state.high ? "HIGH" : state.low ? "LOW" : "GT", 816, 144, 41, state.assist ? "#7bf8fa" : cold, "center");
    line(g, 80, 264, 880, 264, "#333842", 8);
    line(g, 80, 264, 80 + 800 * rpm / 9200, 264, rpm > 7650 ? red : gold, 8);
    gauge.paint();
    const { g: c, text: put } = info;
    base(c, 510);
    put("VANTA    /    16", 47, 58, 32);
    put(state.roof ? "ROADSTER" : "COUP\xC9", 910, 56, 28, red, "right");
    line(c, 43, 85, 917, 85, "#56606d");
    put(playing ? "NOW PLAYING" : "DRIVE MODE", 48, 148, 25, cold);
    put(playing ? title.slice(0, 14) : "V16 GT", 45, 220, 51);
    put(state.assist ? "PILOT" : mode, 913, 220, 32, gold, "right");
    for (let i = 0; i < 75; i++) {
      const h = playing ? Math.abs(Math.sin(i * 0.34 + t * 4e-3) * Math.cos(i * 0.8 - t * 5e-3)) : Math.min(1, rpm / 8100) * (0.7 + 0.25 * Math.sin(i * 0.36 + t * 5e-3));
      c.fillStyle = playing || i < rpm / 120 ? i > 59 ? red : gold : "#465360";
      c.fillRect(47 + 11.6 * i, 303 - 57 * h, 7, 8 + 114 * h);
    }
    line(c, 43, 399, 917, 399, "#424a56");
    put(state.lights ? "LIGHTS  ON" : "LIGHTS  OFF", 48, 457, 28, cold);
    put(Math.round(rpm / 10) * 10 + " rpm", 910, 457, 32, bright, "right");
    info.paint();
    const { g: b, text: write } = pass;
    base(b, 250);
    write("V A N T A", 52, 132, 70, bright);
    write(state.assist ? "PILOT" : { sixteen: "V16   GT", deep: "V8", gt: "GT   NA", race: "RACE" }["sixteen"], 914, 123, 55, cold, "right");
    line(b, 45, 179, 915, 179, "#484c53", 9);
    line(b, 45, 179, 45 + 870 * rpm / 9100, 179, red, 10);
    pass.paint();
    return true;
  };
}

// scenery.js
var TAU = 2 * Math.PI;
function panorama(sunset) {
  const w = 768, h = 384, data3 = new Float32Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let a = TAU * (i / w - 0.5), y = Math.sin((j / h - 0.5) * Math.PI);
    let z = Math.sin(a), x = Math.cos(a), f = (c, s) => Math.exp(-((y - c) ** 2) / s / s);
    const v = 0.031 + 0.096 * Math.max(y, 0) + 0.32 * f(0.31, 0.34) + 0.13 * f(-0.06, 0.06);
    const strip = f(0.47 + 0.092 * x, 0.036) * 4.1 + f(0.076, 0.014) * 2.1 + f(0.81, 0.082) * 1.8;
    const flash = (0.5 + 0.5 * Math.cos(7 * a)) ** 26;
    const glow = sunset ? f(0.12, 0.16) * (0.64 + 0.58 * z) : f(0.39, 0.43) * flash;
    const key = v + strip * (0.46 + 0.54 * z * z) * (sunset ? 0.47 : 1);
    data3.set([key * 0.72 + glow * 2.18, key * 0.93 + glow * 0.66, key * 1.24 + glow * 0.24, 1], (j * w + i) * 4);
  }
  const t = new DataTexture(data3, w, h, RGBAFormat, FloatType);
  t.mapping = EquirectangularReflectionMapping;
  t.needsUpdate = true;
  return t;
}
var vertexShader2 = `varying vec3 p; void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
var head = `varying vec3 p;
uniform float route,travel,lateral,glow,brake,storm,clock;
float sat(float a){return clamp(a,0.,1.);}
float noise(vec2 a){
 vec3 v=fract(a.xyx*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float soft(vec2 a){vec2 f=fract(a);a=floor(a);f=f*f*(3.-2.*f);return mix(mix(noise(a),noise(a+vec2(1,0)),f.x),mix(noise(a+vec2(0,1)),noise(a+1.),f.x),f.y);}
float bell(float a){return exp(-a*a);}
void paint(vec3 c){gl_FragColor=vec4(pow(max(c,vec3(0)),vec3(2.2)),1.);}
`;
var ground = head + `varying vec2 roadUV;
void main(){
 float a=roadUV.x-travel,z=roadUV.y,b=abs(z),f=length(p-cameraPosition);
 float station=-a;
 float daylight=1.;
 for(int i=0;i<2;i++){
   vec2 range=i==0?vec2(${tunnels[0].join(",")}):vec2(${tunnels[1].join(",")});
   daylight-=smoothstep(range.x-3.,range.x+13.,station)*(1.-smoothstep(range.y-13.,range.y+3.,station));
 }
 float w=max(.007,fwidth(z)*.7);
 float rough=soft(vec2(a*6.,z*56.))-.5, flecks=noise(floor(vec2(a*82.,z*134.)))-.5;
 float lane=1.-smoothstep(.068,.068+w,abs(b-1.86));
 lane*=1.-smoothstep(1.46,1.56+fwidth(a),abs(mod(a,8.7)-4.35));
 float curb=1.-smoothstep(.08,.08+w,abs(b-5.59));
 float joints=1.-smoothstep(.012,.012+w,abs(mod(a,7.5)-3.75));
 float pool=bell((mod(a+3.,15.)-7.5)*.28);
 vec3 c=mix(vec3(.088,.115,.15)+pool*vec3(.043,.066,.098),vec3(.148,.156,.179),daylight);
 float drift=soft(vec2(a*.4,z*3.))-.5;
 c+=.06*drift+(.065*rough+.072*flecks*exp(-f*.063))*(1.-smoothstep(21.,110.,f));
 c-=.024*bell((b-.91)*3.)+.044*joints;
 float joint=1.-smoothstep(.035,.12+fwidth(a),abs(mod(a,18.63)-9.315));
 c*=1.-.24*joint;
 float marker=bell((b-5.18)*4.9)*(1.-smoothstep(.44,.58+fwidth(a),abs(mod(a,6.27)-3.13)));
 c+=vec3(.68,.67,.57)*marker;
 c+=vec3(.51,.55,.59)*lane+vec3(.88,.39,.09)*curb;
 vec3 r=reflect(normalize(p-cameraPosition),vec3(0,1,0));
 float v=max(.07,r.y);
 float u=z+r.z*5.45/v+.34*rough+.11*flecks;
 float m=a+r.x*5.45/v+.42*rough;
 float bank=bell((abs(u)-2.65)*1.5)+.39*bell((abs(u)-5.28)*1.1);
 float spill=bell((abs(z)-5.87)*1.36)+.27*bell((abs(z)-4.)*1.1);
 c+=mix(vec3(.38,.58,.8)*bank*(.43+.24*cos(.42*m))*(1.+rough)+spill*vec3(.54,.16,.032),
 vec3(.85,.375,.14)*pow(max(0.,dot(r,normalize(vec3(-.89*cos(lateral)+.42*sin(lateral),.135,-.42*cos(lateral)-.89*sin(lateral))))),13.)*(.56+.5*rough*(1.-smoothstep(18.,86.,f)))+vec3(.095,.12,.17)*pow(1.-v,2.),daylight);
 // Rain darkens exposed asphalt. The softer second reflection follows
 // the lamp spacing. Ripples break up the reflections at the pit apron.
 float wet=daylight*storm*smoothstep(6.64,6.94,station);
 if(wet>.001){
  float shine=.57+.31*soft(vec2(a*.65,z*3.))+.23*rough;
  float edge=bell((abs(z)-4.64-.33*rough)*1.17);
  float lightPole=bell((mod(a+step(0.,-z)*7.5+7.5,15.)-7.5)*.42);
  float lamp=bell((abs(u)-3.69)*1.5)*(.6+.36*cos(.419*m));
  vec3 wetRoad=vec3(.11,.16,.217)*(.58+shine)+vec3(.395,.597,.812)*(lamp+edge*lightPole*.72)*shine;
  wetRoad+=vec3(.62,.202,.042)*edge*bell((mod(a+3.75,7.5)-3.75)*.89)*shine;
  c=mix(c,wetRoad+vec3(.28,.34,.4)*lane+.055*flecks,wet*.83);
  if(f<24.){
   vec2 tile=vec2(a,z)*3.6;
   float phase=fract(clock*3.32+noise(floor(tile)));
   float ring=length(fract(tile)-.5+.13*vec2(noise(floor(tile)+3.)-.5,noise(floor(tile)+5.)-.5));
   c+=wet*(1.-smoothstep(9.,23.,f))*(1.-phase)*.16*bell((ring-phase*.47)*21.);
  }
 }
 float pit=smoothstep(-6.42,-6.12,a);
 float stripe=1.-smoothstep(.029,.039+w,abs(b-1.68));
 float hatch=step(.49,fract((a+z*.6)*2.4))*step(abs(a+5.86),.225);
 vec3 epoxy=vec3(.139,.155,.193)+.022*rough+.026*drift+.025*flecks;
 epoxy+=.14*bell((abs(u)-1.15)*3.)+.1*bell((mod(m,2.63)-1.31)*3.4);
 epoxy+=vec3(.46,.48,.52)*stripe+vec3(.78,.39,.082)*hatch;
 epoxy+=vec3(.12,.147,.2)*bell((a+5.9)*.27)*bell(b*.31);
 c=mix(c,epoxy,pit);
 float shoulder=smoothstep(5.03,5.07,b)*(1.-smoothstep(5.55,5.6,b));
 float apex=smoothstep(1765.,1794.,station)*(1.-smoothstep(2035.,2066.,station))*step(0.,z);
 c=mix(c,mix(vec3(.88,.095,.03),vec3(.89),step(2.8,mod(a,5.6))),shoulder*max(apex,.78*smoothstep(2140.,2180.,station))*.85);
 float line=a+${finish.toFixed(4)};
 if(line<0.&&line>-3.2){
   float check=mod(floor(-line/.8)+floor(z/.8),2.);
   c=vec3(mix(.055,.94,check))+.04*rough;
 }
 if(abs(line-.095)<.065)c=vec3(1.,.72,.22);
 // Gantry shadows sweep across the asphalt on the final straight.
 float spanShadow=bell((mod(line+29.5,59.)-29.5)*.62)*smoothstep(2200.,2240.,station);
 c*=1.-.27*spanShadow;
 float headlamp=bell((p.x+5.9)*.233)*bell((abs(p.z)-.75)*.72)*smoothstep(1.78,2.98,-p.x);
 c+=glow*headlamp*(1.-.6*route)*vec3(.22,.29,.36)*(1.+rough*.35);
 c+=vec3(.48,.021,.012)*bell((p.x-2.55)*1.05)*bell(p.z*.85)*brake*(1.+rough*.75);
 float shade=bell(pow(abs(p.x)*.443,3.))*bell(pow(abs(p.z)*.98,3.));
 c*=1.-.94*shade;
 float tire=bell((abs(p.x-.06)-1.55)*2.92)*bell((abs(p.z)-.97)*5.7);
 c*=1.-.9*tire;
 c*=1.-.44*route*bell(pow(abs(p.x-.94)*.362,3.))*bell(pow(abs(p.z-.49)*.72,3.));
 c=mix(c,mix(vec3(.064,.102,.157),mix(vec3(.62,.5,.44),vec3(.39,.49,.61),storm),route),smoothstep(32.,182.+clamp(cameraPosition.y-2.,0.,12.)*25.,f));
 float horizon=smoothstep(302.,577.,f);
 // Blend into the skydome through the same transmittance as distant rails.
 paint(c);
 gl_FragColor.a=1.-horizon;
}`;
var sky = head + `
uniform vec4 trackFrame;
uniform sampler2D skyMap;
void main(){
 vec3 d=normalize(p-cameraPosition);
 float a=atan(d.z,d.x),h=d.y;
 float u=fract((a-lateral)/6.2831853+.6-.57);
 vec3 light=texture2D(skyMap,vec2(u,.5+asin(clamp(h-.03,-.99,.99))/3.14159265)).rgb;
 vec3 sun=normalize(vec3(-.89*cos(lateral)+.42*sin(lateral),.14,-.42*cos(lateral)-.89*sin(lateral)));
 float s=length(d-sun);
 float warm=exp(-s*1.9);
 vec3 c=light*vec3(.72,.47,.37)*(.39+.55*warm);
 c+=vec3(.7,.22,.047)*exp(-s*4.);
 c+=vec3(.069,.035,.022)*exp(-abs(h)*14.);
 c=mix(c,vec3(.028,.044,.068)+vec3(.44,.12,.035)*warm,1.-smoothstep(-.16,-.047,h));
 // World azimuth keeps the sun, cloud shelves and reflection aligned
 // through the orbit and the rising camera.
 vec2 world=vec2(d.x*cos(lateral)+d.z*sin(lateral),d.z*cos(lateral)-d.x*sin(lateral));
 float az=atan(-world.y,-world.x)-.461;
 float dusk=smoothstep(1770.,2090.,travel);
 float disk=length(vec2(az,h-.075));
 float west=dusk*(1.-smoothstep(.71,1.42,abs(az)));
 if(west>.0){
  float halo=exp(-disk*6.2);
  vec3 air=mix(vec3(1.77,.492,.115),vec3(.51,.184,.24),smoothstep(.01,.175,h));
  air=mix(air,vec3(.079,.099,.202),smoothstep(.13,.31,h));
  air+=vec3(1.44,.604,.108)*halo;
  vec2 uv=vec2(az*5.,h*33.)+vec2(16.8,7.2);
  uv.y+=1.07*soft(uv*.48)+.21*soft(uv*2.7);
  float n=.49*soft(uv)+.26*soft(uv*2.05)+.15*soft(uv*4.1)+.07*soft(uv*8.25)+.03*soft(uv*17.);
  float cover=smoothstep(.39,.593,n)*smoothstep(.038,.161,h)*smoothstep(.034,.145,disk);
  vec3 edge=vec3(1.96,.595,.122)*(.45+.85*halo);
  vec3 cloud=mix(edge,vec3(.154,.073,.137)+.16*halo,smoothstep(.437,.648,n));
  air=mix(air,cloud,cover);
  air+=vec3(.78,.409,.119)*exp(-disk*18.)+vec3(2.4,1.58,.31)*exp(-disk*46.);
  air+=vec3(7.8,6.24,2.42)*(1.-smoothstep(.021,.022,disk));
  for(int i=0;i<2;i++){
   float k=float(i);
   float x=(az+.7*k)*(8.+4.*k);
   float ridge=.005+.038*soft(vec2(x,3.))+.012*soft(vec2(x*3.,4.))+.003*soft(vec2(x*15.,9.))-.024*k;
   vec3 hills=mix(vec3(.483,.178,.137),vec3(.194,.099,.144),k)+halo*vec3(.78,.288,.078);
   air=mix(air,hills,1.-smoothstep(ridge-.002,ridge+.001,h));
  }
  air+=vec3(.37,.191,.073)*exp(-abs(h+.006)*51.);
  c=mix(c,air,west*(1.-smoothstep(.32,.59,h)));
 }
 if(storm>0.){
  vec2 uv=world*vec2(3.,2.7)/(max(h,0.)+.34)+clock*vec2(.042,.012);
  float n=.51*soft(uv)+.26*soft(uv*2.11)+.15*soft(uv*4.35)+.08*soft(uv*8.8);
  vec3 bank=mix(vec3(.037,.067,.113),vec3(.258,.367,.492),n*n);
  bank+=vec3(.118,.146,.157)*exp(-abs(h)*11.);
  c=mix(c,bank,storm);
 }
 if(h<-.007&&dusk>0.){
  vec2 hit=cameraPosition.xz+d.xz*(cameraPosition.y+14.)/max(.01,-h);
  vec2 uv=mat2(trackFrame.z,-trackFrame.w,trackFrame.w,trackFrame.z)*hit+trackFrame.xy;
  float n=soft(uv*vec2(1.87,.31)+clock*.21)-.5;
  float swell=soft(uv*vec2(.32,.065)+clock*.086)-.5;
  float reach=smoothstep(-.57,-.017,h);
  float ripple=(.81*n+.39*swell)*smoothstep(.032,.146,-h);
  vec3 lake=mix(vec3(.064,.075,.147),vec3(.47,.174,.146),reach)+vec3(.15,.13,.18)*ripple;
  lake+=vec3(.91,.337,.067)*bell(az*5.)*reach*(.79+ripple);
  lake+=vec3(4.3,1.97,.26)*bell((az+.182*ripple)*26.)*max(.0,.33+ripple)*smoothstep(-.48,-.09,h);
  c=mix(c,lake,smoothstep(.008,.052,-h)*smoothstep(2840.,3050.,travel));
 }
 gl_FragColor=vec4(c,1.);
}`;
function scenery(scene2, skyMap, materials2) {
  const uniform = Object.fromEntries(["route", "travel", "lateral", "glow", "brake", "storm", "clock"].map((k) => [k, { value: 0 }]));
  function shade(g, fragmentShader2) {
    const ob = new Mesh(g, new ShaderMaterial({ uniforms: uniform, vertexShader: vertexShader2, fragmentShader: fragmentShader2, side: DoubleSide }));
    scene2.add(ob);
    return ob;
  }
  uniform.skyMap = { value: skyMap };
  const dome = shade(new SphereGeometry(724, 48, 24), sky);
  uniform.routeMap = { value: routeMap };
  uniform.trackFrame = { value: new Vector4() };
  const road = shade(new PlaneGeometry(1210, 12.8, 816, 2), ground);
  road.material.transparent = true;
  road.renderOrder = -20;
  road.material.forceSinglePass = true;
  road.material.vertexShader = roadGLSL + `
  uniform float travel;
  varying vec3 p;
  varying vec2 roadUV;
  void main(){
   vec3 q=(modelMatrix*vec4(position,1.)).xyz;
   roadUV=q.xz;
   p=warp(q,travel);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`;
  road.frustumCulled = false;
  road.rotation.x = -Math.PI / 2;
  road.position.y = -8e-3;
  const corridor = new Group(), bridge = new Group();
  scene2.add(corridor, bridge);
  const steel = new MeshStandardMaterial({ color: 2634823, roughness: 0.72 }), charcoal = new MeshStandardMaterial({ color: 1054241, roughness: 0.86 });
  const white = new MeshBasicMaterial({ color: new Color(1.6, 2.5, 3.8) });
  const amber = new MeshBasicMaterial({ color: new Color(3.6, 0.47, 0.043) });
  const red = new MeshBasicMaterial({ color: new Color(1.5, 0.053, 0.011) });
  const silver = new MeshStandardMaterial({ color: 8950177, metalness: 0.4, roughness: 0.45 });
  uniform.portal = { value: new Vector2() };
  function material(mat, indoors) {
    mat = mat.clone();
    mat.customProgramCacheKey = () => indoors ? "covered" : "open";
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.routeMap = uniform.routeMap;
      shader.uniforms.trackFrame = uniform.trackFrame;
      shader.uniforms.travel = uniform.travel;
      shader.uniforms.portal = uniform.portal;
      shader.vertexShader = roadGLSL + "\nuniform vec2 portal;uniform float travel;\n" + shader.vertexShader.replace("#include <project_vertex>", `
    vec4 vtx=modelMatrix*instanceMatrix*vec4(transformed,1.);
    ${indoors ? "vtx.x=clamp(vtx.x,travel-portal.y,travel-portal.x);" : ""}
    vec4 mvPosition=viewMatrix*vec4(warp(vtx.xyz,travel),1.);
    gl_Position=projectionMatrix*mvPosition;`);
    };
    return mat;
  }
  const trails = [];
  const variants = /* @__PURE__ */ new Map();
  const geo = new BoxGeometry(), rail = new BoxGeometry(1, 1, 1, 260, 1, 1);
  function line(group, x, y, z, l, h, w, m, repeat = 0, tilt = 0, skew = 0) {
    const n = repeat ? Math.ceil((group === bridge ? 323 : 153) / repeat) : 0;
    const id = m.id + ":" + group.id;
    if (!variants.has(id)) variants.set(id, material(m, group === corridor));
    const ob = new InstancedMesh(l > 50 ? rail : geo, variants.get(id), n * 2 + 1);
    ob.frustumCulled = false;
    const o = new Object3D();
    o.rotation.set(tilt, 0, skew);
    o.scale.set(l, h, w);
    for (let i = -n; i <= n; i++) {
      o.position.set(x + i * repeat, y, z);
      o.updateMatrix();
      ob.setMatrixAt(i + n, o.matrix);
    }
    group.add(ob);
    return ob;
  }
  function streak(x, y, z, length, h, colour, repeat) {
    const mat = new MeshBasicMaterial({ color: colour, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide });
    const lights = line(bridge, x, y, z, 1, h, 1, mat, repeat);
    const shape = new PlaneGeometry(1, 1, 14, 2);
    const weights = [];
    for (let i = 0; i < shape.attributes.position.count; i++) {
      const u = shape.attributes.position.getX(i) + 0.5, v = shape.attributes.position.getY(i);
      const a = Math.pow(1 - u, 1.7) * Math.min(1, 14 * u) * (1 - 2 * Math.abs(v));
      weights.push(a, a, a);
      shape.attributes.position.setX(i, u);
    }
    shape.setAttribute("color", new Float32BufferAttribute(weights, 3));
    lights.geometry = shape;
    lights.material.forceSinglePass = true;
    const exposure = { value: 0 };
    const shaderSetup = lights.material.onBeforeCompile;
    lights.material.onBeforeCompile = (shader) => {
      shaderSetup(shader);
      shader.uniforms.exposure = exposure;
      shader.vertexShader = "uniform float exposure;\n" + shader.vertexShader.replace("vec4(transformed,1.)", "vec4(transformed.x*exposure,transformed.yz,1.)");
    };
    lights.material.customProgramCacheKey = () => "reflector";
    trails.push({ exposure, length, lights });
  }
  line(corridor, 0, 5.92, 0, 370, 0.3, 14, charcoal);
  line(corridor, 0, 5.59, 0, 0.32, 0.36, 12, steel, 3.75);
  line(corridor, 0, 5.23, 0, 0.19, 0.057, 5.3, white, 15);
  for (let j of [-1, 1]) {
    line(corridor, 0, 2.9, j * 6.53, 380, 6, 0.5, steel);
    line(corridor, 0, 4.95, j * 5.53, 380, 2.19, 0.27, charcoal, 0, -j * 0.76);
    line(corridor, 0, 5.32, j * 2.66, 360, 0.18, 0.48, charcoal);
    line(corridor, 0, 5.211, j * 2.66, 6.3, 0.032, 0.253, white, 7.5);
    line(corridor, 0, 3.96, j * 5.942, 360, 0.066, 0.14, white);
    line(corridor, 0, 2.27, j * 6.21, 357, 1.9, 0.16, charcoal);
    line(corridor, 0, 2.4, j * 6.07, 1.62, 3.71, 0.16, steel, 7.5, 0, -0.31);
    line(corridor, -0.85, 2.43, j * 5.965, 0.087, 3.47, 0.045, white, 7.5, 0, -0.31);
    line(corridor, 0, 1.15, j * 5.94, 360, 0.062, 0.083, amber);
    line(corridor, 0, 0.41, j * 5.93, 360, 0.82, 0.34, charcoal);
    line(corridor, 0, 0.27, j * 5.72, 2.35, 0.088, 0.037, amber, 3.75);
    for (const y of [0.21, 0.39, 0.68]) line(bridge, 0, y, j * 6.04, 580, 0.124, 0.18, steel);
    line(bridge, 0, 0.75, j * 6.04, 580, 0.072, 0.18, silver);
    line(bridge, 0, 0.35, j * 6.07, 0.19, 0.88, 0.185, silver, 2.5);
    line(bridge, 0, 0.77, j * 6.04, 0.161, 0.058, 0.16, amber, 7.5);
    line(bridge, 0, -0.23, j * 6.05, 580, 0.57, 0.54, charcoal);
    line(bridge, 0, -0.86, j * 5.65, 580, 0.91, 0.57, steel);
    line(bridge, 0, -7.77, j * 3.84, 1.12, 13.57, 1.41, charcoal, 30);
    const dx = j < 0 ? 7.5 : 0;
    line(bridge, dx, 3.82, j * 6.14, 0.27, 7.7, 0.25, steel, 15, 0, -0.06);
    line(bridge, dx + 0.22, 7.63, j * 5.02, 0.28, 0.22, 2.51, steel, 15);
    line(bridge, dx + 0.22, 7.49, j * 4.79, 0.254, 0.073, 1.81, white, 15);
    line(bridge, dx + 0.22, 7.77, j * 6.14, 0.136, 0.106, 0.106, red, 15);
    line(bridge, dx + 0.04, 2.42, j * 5.97, 0.204, 2.56, 0.096, white, 15);
    line(bridge, dx + 0.04, 1.14, j * 5.96, 0.23, 0.31, 0.134, amber, 15);
    line(bridge, dx, 1.23, j * 5.96, 0.37, 1.64, 0.14, steel, 7.5);
    line(bridge, dx, 1.58, j * 5.84, 0.26, 0.56, 0.114, amber, 7.5);
    line(bridge, dx, 1.05, j * 5.82, 0.31, 0.215, 0.14, white, 7.5);
    line(bridge, dx, 0.54, j * 5.91, 0.35, 0.21, 0.12, white, 2.5);
    line(bridge, dx, 0.28, j * 5.892, 1.13, 0.096, 0.063, amber, 3.75);
    streak(dx, 0.53, j * 5.82, 2.22, 0.21, new Color(1.2, 1.38, 1.75), 2.5);
    streak(dx, 1.58, j * 5.76, 4.58, 0.45, new Color(3.55, 0.53, 0.045), 7.5);
    streak(dx + 0.04, 2.76, j * 5.85, 2.9, 2.58, new Color(0.63, 0.94, 1.32), 15);
    streak(dx + 0.2, 7.4, j * 4.76, 4.2, 0.38, new Color(1.6, 2.2, 3.1), 15);
  }
  const portals = tunnels.flat().map((station2) => {
    const group = new Group();
    scene2.add(group);
    for (const j of [-1, 1]) {
      line(group, 0, 3.1, j * 7.92, 1.7, 6.4, 3.34, charcoal);
      line(group, 0, 2.48, j * 6.19, 1.8, 5, 0.105, amber);
      for (let i = 0; i < 4; i++) line(group, 0, 1.02 + i * 0.82, j * 6.74, 1.78, 0.21, 0.65, white);
    }
    line(group, 0, 6.56, 0, 1.7, 2.45, 19.18, charcoal);
    line(group, 0, 5.3, 0, 1.78, 0.108, 12.56, amber);
    line(group, 0, 6.98, 0, 1.78, 0.087, 18.87, white);
    for (const j of [-1, 0, 1]) line(group, 0, 6.17, j * 3.72, 1.78, 0.13, 1.53, white);
    return { group, station: station2 };
  });
  for (const j of [-1, 1]) {
    line(corridor, 0, 0.91, j * 5.88, 1.47, 0.13, 0.06, white, 15);
    for (const dir of [-1, 1]) line(corridor, 1.06, 2.38 + dir * 0.295, j * 5.93, 0.19, 0.84, 0.05, amber, 15, 0, -dir * 0.78);
  }
  const spans = Array.from({ length: 15 }, (_, i) => {
    const group = new Group();
    scene2.add(group);
    const distance = finish + (i - 14) * 59;
    if (i !== 14) line(group, 0, 6.08, 0, 0.34, 0.61, 13, steel);
    if (i !== 14) line(group, 0, 5.74, 0, 0.36, 0.055, 11.86, white);
    for (const j of [-1, 1]) {
      line(group, 0, 3.02, j * 6.17, 0.36, 6.04, 0.4, steel);
      line(group, 0, 2.27, j * 5.935, 0.37, 2.99, 0.071, amber);
      if (i !== 14) line(group, 0, 6.23, j * 4.38, 0.38, 0.13, 2.61, amber);
    }
    if (i === 14) for (const side of [-1, 1]) {
      for (let h = 0; h < 12; h++) for (let k = 0; k < 3; k++) {
        line(group, 0, 0.3 + h * 0.51, side * (6.24 + k * 0.51), 0.58, 0.51, 0.51, (k + h) % 2 ? white : charcoal);
      }
      line(group, 0, 6.24, side * 6.76, 0.6, 0.13, 1.6, amber);
    }
    return { group, distance };
  });
  const env = [panorama(false), skyMap];
  const body = materials2["Obsidian \u2022 satin"];
  body.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { route: uniform.route, travel: uniform.travel });
    shader.fragmentShader = "uniform float route,travel;\n" + shader.fragmentShader.replace("#include <opaque_fragment>", `
   vec3 P=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
   vec3 N=normalize((vec4(normal,0.)*viewMatrix).xyz);
   vec3 V=normalize(cameraPosition-P);
   vec3 R=reflect(-V,N);
   float F=.042+.61*pow(1.-clamp(dot(V,N),0.,1.),4.);
   float side=(6.-sign(R.z)*P.z)/max(abs(R.z),.001);
   float h=P.y+side*R.y;
   float a=P.x+side*R.x-travel;
   float wall=exp(-pow(abs(h-1.17)*4.,2.))*.86;
   float bar=exp(-pow(abs(mod(a-h*.32,7.5)-3.75)*4.4,2.))*smoothstep(.1,1.6,h)*(1.-smoothstep(3.9,5.3,h));
   float rail=exp(-pow(abs(h-.54)*2.1,2.));
   float post=exp(-pow(abs(mod(a+step(0.,R.z)*7.5+7.5,15.)-7.5)*1.7,2.))*smoothstep(.25,1.,h)*(1.-smoothstep(7.,9.,h));
   vec3 reflection=mix(vec3(3.4,.37,.045)*wall+vec3(1.9,2.95,4.2)*bar,vec3(1.8,.91,.41)*rail+vec3(.78,1.04,1.39)*post,route);
   outgoingLight*=1.-route*(.62*post+.82*(1.-smoothstep(-.4,.54,h)));
   outgoingLight+=reflection*F*smoothstep(.035,.26,abs(R.z));
   #include <opaque_fragment>`);
  };
  const fog = [new FogExp2(1319735, 0.019), new FogExp2(9336961, 9e-3)];
  const key = new DirectionalLight(12770815, 2.4), rim = new DirectionalLight(16755573, 2.2);
  key.position.set(-3, 5, 3);
  rim.position.set(-5, 1, -6);
  const bounce = new HemisphereLight(14740991, 6121095, 0.57);
  scene2.add(key, rim, bounce);
  const light = new PointLight(11526143, 45, 12, 2);
  scene2.add(light);
  const stormTint = new Color(7374746), rainRim = new Color(11062527);
  return (dist, path, on, time, rate, sky3, seconds) => {
    uniform.storm.value = sky3.storm;
    uniform.clock.value = seconds;
    const streakPower = smooth(20, 106, rate);
    for (const { lights, length, exposure } of trails) {
      exposure.value = length * streakPower;
      lights.visible = rate > 20;
      lights.material.opacity = 0.94 * streakPower;
    }
    const range = dist < (tunnels[0][1] + tunnels[1][0]) / 2 ? tunnels[0] : tunnels[1];
    const [a, b] = range;
    const day = smooth(5, 16, dist) * (1 - smooth(a - 4, a + 7, dist) + smooth(b - 8, b + 4, dist));
    const sun = day > 0.5 && sky3.storm < 0.5;
    uniform.portal.value.set(a, b);
    for (const { group, distance } of spans) {
      group.position.x = dist - distance;
      group.visible = Math.abs(group.position.x) < 179;
    }
    for (const { group, station: station2 } of portals) {
      group.visible = Math.abs(dist - station2) < 181;
      group.position.x = dist - station2;
    }
    uniform.trackFrame.value.set(path.x, path.y, path.c, path.s);
    const lane2 = 0;
    uniform.route.value = day;
    uniform.travel.value = dist;
    uniform.lateral.value = path.yaw;
    uniform.glow.value = on;
    uniform.brake.value = 0.46;
    dome.visible = bridge.visible = true;
    corridor.visible = dist > a - 181 && dist < b + 181;
    scene2.background = fog[0].color;
    road.position.z = lane2;
    bridge.position.set(dist % 30, 0, lane2);
    corridor.position.set(dist % 15, 0, lane2);
    scene2.environment = env[+sun];
    scene2.environmentIntensity = sun ? 0.47 : 0.33 + 0.38 * opening(time / beat);
    if (sky3.storm && day > 0) scene2.environmentIntensity *= 1 - 0.35 * day;
    scene2.environmentRotation.y = sun ? 2.953 - path.yaw : 0.085 * Math.sin(dist * 0.26 + time) + 0.11 * Math.sin(time * 0.37);
    scene2.fog = fog[0];
    scene2.fog.color.setHex(1319735).lerp(fog[1].color, day).lerp(stormTint, day * sky3.storm);
    scene2.fog.density = 0.015 - day * (6e-3 + 58e-4 * smooth(110, 116, time / beat));
    scene2.fog.density += 31e-4 * sky3.exposed;
    rim.color.setHex(16755573).lerp(rainRim, day * sky3.storm);
    const [lx, lz] = path.point(dist - ((dist + time * 1.65 + 7.5) % 15 - 7.5), 1.56);
    light.position.set(lx, 4.75, lz);
    rim.position.set(-5 * path.c + 6 * path.s, 1, -5 * path.s - 6 * path.c);
    light.intensity = (1 - day) * (12 + 51 * smooth(4, 14, dist)) + day * 11;
    rim.intensity = 1.18 + day * 2.67;
    key.intensity = 0.42 + 0.86 * opening(time / beat) - day * 0.47;
    return day;
  };
}

// lens.js
function optics(renderer2, scene2, camera2) {
  const rt = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthTexture: new DepthTexture(1, 1) });
  const light = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const u = { rival: { value: new Vector3() }, jet: { value: 0 }, slide: { value: 0 }, base: { value: rt.texture }, depth: { value: rt.depthTexture }, px: { value: new Vector2() }, blur: { value: 0 }, glare: { value: light.texture }, fade: { value: 1 }, back: { value: new Matrix4() }, proj: { value: new Matrix4() }, time: { value: 0 }, vehicle: { value: 0 } };
  const pass = (f) => new FullScreenQuad(new ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: "varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: `
 varying vec2 st;uniform sampler2D base,depth,glare;uniform vec2 px;uniform vec3 rival; uniform float jet,slide;uniform float blur,fade,time,vehicle;uniform mat4 back,proj;
 ` + f }));
  const bloom = pass(`void main(){
  vec3 c=vec3(0.);
  for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++)c+=max(vec3(0.),min(vec3(5.),texture2D(base,st+px*vec2(x,y)*1.7).rgb)-.68);
  gl_FragColor=vec4(c*.04,1.);}`);
  const finish2 = pass(`
 void main(){
   vec3 c=texture2D(base,st).rgb;
   float z=texture2D(depth,st).r;
   vec4 w=back*vec4(st*2.-1.,2.*z-1.,1.);w/=w.w;
   float outside=max(abs(w.z)-1.24,abs(w.x)-2.92);
   bool hero=outside<0.&&w.y>.001;
   vec2 twin=w.xz-rival.xy;
   twin=mat2(cos(rival.z),sin(rival.z),-sin(rival.z),cos(rival.z))*twin;
   bool racer=abs(twin.x)<2.71&&abs(twin.y)<1.19&&w.y>.008&&w.y<1.5;
   if(jet>.1){
    vec4 nozzle=proj*vec4(2.35,.26,.51,1.);
    vec4 tip=proj*vec4(4.61,.42,.63,1.);
    if(nozzle.w>.24&&tip.w>.14&&nozzle.w<7.&&w.x>2.35){
     vec2 a=nozzle.xy/nozzle.w*.5+.5, b=tip.xy/tip.w*.5+.5;
     vec2 d=b-a;
     float along=clamp(dot(st-a,d)/max(dot(d,d),.0001),0.,1.);
     float r=length(st-a-along*d);
     float amt=jet*(1.-smoothstep(.01,.23,r))*min(1.,along*4.);
     c=texture2D(base,st+px*amt*vec2(sin(st.y*178.+time*29.),cos(st.x*167.+time*32.))*2.6).rgb;
    }
   }
   bool passing=abs(w.x)<7.&&abs(w.z)>2.3&&abs(w.z)<5.27&&w.y>.018&&w.y<1.86;
   float peripheral=smoothstep(.16,.54,length((st-.5)*vec2(1.1,.75)));
   float rate=hero?vehicle:racer?0.:passing?blur*.52:blur*(1.+.46*peripheral);
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   // Integrate angular exposure only on the two outboard wheel faces.
   vec2 hub=w.xy-vec2(w.x<0.?-1.49:1.61,.411);
   bool rolling=blur>0.&&length(hub)<.367&&abs(w.z)>.99&&abs(w.z)<1.16;
   vec2 redHub=vec2(twin.x,w.y)-(twin.x<0.?vec2(-1.447,.363):vec2(1.368,.376));
   bool spoke=racer&&abs(twin.y)>.855&&length(redHub)<.34;
   if(spoke||rolling){
    if(spoke)hub=redHub;
    float spin=clamp(blur*.65,0.,.53);
    for(int i=0;i<8;i++){
     float a=(float(i)-3.5)*spin*.125;
     vec2 d=mat2(cos(a),sin(a),-sin(a),cos(a))*hub-hub;
     vec3 move=spoke?vec3(d.x*cos(rival.z),d.y,-d.x*sin(rival.z)):vec3(d,0.);
     vec4 p=proj*(w+vec4(move,0.));
     c+=texture2D(base,p.xy/p.w*.5+.5).rgb;
    }
    c/=9.;
   }else if(abs(rate)>.001&&w.y<17.){
    vec4 p=proj*(w+vec4(rate,0,rate*slide,0));
    vec2 v=clamp(p.xy/p.w*.5+.5-st,vec2(-.19),vec2(.19));
    vec3 center=c;
    for(int i=1;i<=12;i++){
     vec2 q=st-v*((float(i)-jitter)/12.-.5);
     float f=texture2D(depth,q).r;
     vec3 s=texture2D(base,q).rgb;
     vec4 hit=back*vec4(q*2.-1.,2.*f-1.,1.);
     vec2 peer=hit.xz/hit.w-rival.xy;
     peer=mat2(cos(rival.z),sin(rival.z),-sin(rival.z),cos(rival.z))*peer;
     bool nearRed=abs(peer.x)<2.65&&abs(peer.y)<1.2&&hit.y>.005*hit.w&&hit.y<1.52*hit.w;
     bool blocked=nearRed||abs(hit.z)<1.245*hit.w&&abs(hit.x)<2.92*hit.w&&hit.y>.002*hit.w;
     c+=(!hero&&!racer&&blocked)||f<z-.0006?center:s;
    }
    c/=13.;
   }
   vec3 h=texture2D(glare,st).rgb*.14;
   for(int i=0;i<12;i++){
    float a=float(i)*2.39996;
    vec2 stepv=vec2(cos(a)*1.7,sin(a))*px*float(i+1)*2.62;
    h+=texture2D(glare,st+stepv).rgb*.043;
   }
   // Keep the yellow driver's skin and cockpit trim out of the red
   // channel halo. The garage lamps retain a restrained glow in close-up.
   float cabinClose=smoothstep(8.85,9.32,time)*(1.-smoothstep(10.84,11.18,time));
   c+=h*mix(mix(.58,.26,smoothstep(48.,52.,time)),.028,cabinClose);
   // As the crane clears the deck, scatter low sunset light over the far
   // piers and into the water. Keep the nearer traffic out of the haze.
   vec4 nearPlane=back*vec4(0.,0.,-1.,1.);
   vec3 eye=nearPlane.xyz/nearPlane.w;
   if(eye.y>6.6){
    vec3 ray=normalize(w.xyz-eye);
    float range=length(w.xyz-eye);
    float coast=1.-smoothstep(.065,.43,abs(ray.z));
    float depth=smoothstep(154.,378.,range);
    float shore=smoothstep(-.135,-.073,ray.y)*(1.-smoothstep(-.069,-.012,ray.y));
    float amber=exp(-pow(abs(ray.z+.166)*4.9,2.));
    vec3 air=vec3(.25,.134,.158)+amber*vec3(.69,.291,.064);
    c=mix(c,air,coast*shore*depth*smoothstep(6.6,12.,eye.y));
   }
   vec2 q=st-.5;
   c*=1.04-.71*dot(q,q);
   c=min(c,vec3(12.));c=c*(1.+.082*c)/(1.+.78*c);
   c=pow(max(c,vec3(0.)),vec3(.461));
   c=mix(vec3(dot(c,vec3(.27,.63,.1))),c,1.11);
   c=c*1.085-.033;
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy+fract(time)*47.,vec2(.06711056,.00583715))));
   gl_FragColor=vec4((c+.012*(grain-.5))*fade,1.);
 }`);
  return (speed2, fade, time, rival2, jet, slide) => {
    const { width: w, height: h } = renderer2.domElement;
    if (w !== rt.width || h !== rt.height) {
      rt.setSize(w, h);
      light.setSize(Math.ceil(w / 5), Math.ceil(h / 5));
      u.px.value.set(1 / w, 1 / h);
    }
    renderer2.setRenderTarget(rt);
    renderer2.render(scene2, camera2);
    u.time.value = time;
    u.fade.value = fade;
    u.back.value.multiplyMatrices(camera2.matrixWorld, camera2.projectionMatrixInverse);
    u.proj.value.multiplyMatrices(camera2.projectionMatrix, camera2.matrixWorldInverse);
    u.rival.value.set(...rival2);
    u.jet.value = jet;
    u.slide.value = slide;
    u.blur.value = speed2 * 0.0205;
    u.vehicle.value = 0;
    renderer2.setRenderTarget(light);
    bloom.render(renderer2);
    renderer2.setRenderTarget(null);
    finish2.render(renderer2);
  };
}

// film.js
var $ = (id) => document.getElementById(id);
var stage = Reel.size || $("stage");
var S = (a, b, t) => MathUtils.smoothstep(t, a, b);
var renderer = new WebGLRenderer({ canvas: Reel.canvas, powerPreference: "high-performance", alpha: false });
var scene = new Scene();
var camera = new PerspectiveCamera(26, 16 / 9, 0.02, 990);
camera.zoom = camera.aspect / 2.14;
var list = { model: "gt.glb", driver: "../cinema/yellow-v4.glb", sky: "evening.hdr", fleet: "fleet.bin", rival: "vespero.glb" };
var data2 = {};
await Promise.all(Object.entries(list).map(async ([id, url]) => {
  const response = await fetch(new URL(url, import.meta.url));
  if (!response.ok) throw Error(url + " " + response.status);
  data2[id] = await response.arrayBuffer();
}));
var read = (id) => data2[id];
var fleet = traffic(scene, read("fleet"));
var hdr = new HDRLoader().parse(read("sky"));
var sky2 = new DataTexture(hdr.data, hdr.width, hdr.height, RGBAFormat, HalfFloatType);
sky2.flipY = true;
sky2.mapping = EquirectangularReflectionMapping;
sky2.minFilter = sky2.magFilter = LinearFilter;
sky2.wrapS = RepeatWrapping;
sky2.needsUpdate = true;
var { scene: car, animations } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(read("model"), "");
var pit = garage(scene);
var race = rival(scene, (await new GLTFLoader().parseAsync(read("rival"), "")).scene);
var mixer = new AnimationMixer(car);
var clip = animations[0];
mixer.clipAction(clip).setLoop(LoopOnce, 1).play();
var byName = (n) => car.getObjectByName(n);
var materials = {};
car.traverse((o) => {
  if (!o.isMesh) return;
  const m = o.material;
  if (m.transparent) {
    m.depthWrite = false;
    m.forceSinglePass = true;
  }
  if (m.name.startsWith("Crystal")) {
    o.renderOrder = 4;
    m.opacity = m.name.endsWith("ruby") ? 0.31 : 0.23;
    m.roughness = 0.16;
  }
  if (m.name.startsWith("Smoke \u2022")) {
    m.opacity = 0.4;
    m.roughness = 0.18;
  }
  if (m.name.includes("Obsidian")) {
    m.color.setHex(1382688);
    m.roughness = 0.215;
    m.envMapIntensity = 1.18;
    m.metalness = 0.57;
    m.clearcoat = 0.84;
    m.clearcoatRoughness = 0.12;
  }
  if (m.name === "Halo") {
    m.color.setHex(1316119);
    m.emissive.setHex(16532513);
    m.emissiveIntensity = 2.3;
  }
  if (/^(Cast gunmetal|Forged web|Cradle|Relieved casting|Hydraulic body|Coil enamel|Gaiter)/.test(m.name)) {
    m.metalness = 0;
    m.roughness = 0.98;
  }
  materials[m.name] = m;
});
car.traverse((o) => {
  if (o.isMesh && /^(Bolt_thread|Machined_thread|Vent_vane|Thread_crest|Cage_web|Bearing_ball|Wear_tab|Turn_marks|Bore_lip|Retainer_pin|Blind_bore|Friction_slot|Raceway)/.test(o.name)) o.visible = false;
});
batchDetails(car);
var dashboard = instruments(car);
scene.add(car);
var rider = pilot2(scene, await new GLTFLoader().parseAsync(read("driver"), ""));
var wheels = ["FL", "FR", "RL", "RR"].map((id, i) => {
  const o = byName("Spin_" + id);
  return { o, origin: o.quaternion.clone(), side: i % 2 ? 1 : -1 };
});
var slipDistance = new Float64Array(11903);
for (let i = 1; i < slipDistance.length; i++) {
  const b = i * 0.01;
  slipDistance[i] = slipDistance[i - 1] + 0.01 * beat * (motion(b)[0] * Math.abs(drift(b)) * 0.55 * throttle(b) + 11 * S(27.9, 28.6, b) * (1 - S(29, 31, b)));
}
var wheel = byName("Handwheel");
var axis = new Vector3(1, 0.214, 0).normalize();
var zAxis = new Vector3(0, 0, 1);
var q = new Quaternion();
var pedal = byName("Throttle");
var footLight = new PointLight(16766636, 0, 0.951);
footLight.position.set(0.131, 0.527, 0.442);
scene.add(footLight);
var ambient = new PointLight(16740427, 0.35, 1.59);
ambient.position.set(0.76, 1.09, 0.01);
scene.add(ambient);
var exhaust = pipes(scene);
var marks = rubber(scene);
var dust = wake(scene);
var rain = rainfall(scene);
var studio = scenery(scene, sky2, materials);
var draw = optics(renderer, scene, camera);
if (!Reel.canvas) stage.prepend(renderer.domElement);
function resize() {
  const w = Math.min(1248, Math.max(2, Math.round(stage.clientWidth * Math.min(1.5, Reel.size?.devicePixelRatio || devicePixelRatio))));
  renderer.setSize(w, Math.round(w / camera.aspect), false);
}
function emit(n, c, k) {
  const m = materials[n];
  if (!m) return;
  m.color.setHex(k ? c : 1184274);
  m.emissive.setHex(c);
  m.emissiveIntensity = k;
}
function render(seconds) {
  const t = sceneBeat(seconds) * beat;
  const path = highway(t / beat);
  const { b, start, speed: speed2, rpm, dist, insert, cabin, travelRate } = shot(camera, t, path);
  const roof2 = roof(b);
  mixer.setTime(84 * roof2 / 12);
  for (const ob of rest) {
    ob.position.copy(ob.userData.home);
    ob.quaternion.copy(ob.userData.rotation);
  }
  const u = b * 100, j = Math.floor(u), spin = slipDistance[j] + (u - j) * (slipDistance[j + 1] - slipDistance[j]);
  wheels.forEach(({ o, origin, side }, i) => o.quaternion.copy(origin).multiply(q.setFromAxisAngle(zAxis, side * (dist + (i > 1 ? spin : 0)) / 0.395)));
  const steer = path.steer;
  const k = Math.tan(path.wheelAngle);
  steerLeft.rotation.y = Math.atan(k / (1 - 0.28 * k));
  steerRight.rotation.y = Math.atan(k / (1 + 0.28 * k));
  wheel.quaternion.setFromAxisAngle(axis, -steer);
  pedal.rotation.z = -0.36 * throttle(b);
  footLight.intensity = insert ? 0.128 : 0;
  rider(t, steer, cabin, path, b);
  pit(b, dist, path);
  race(b, dist, path);
  const light = 0.035 + 0.965 * S(22.8, 24.3, b);
  for (const n of ["Ice \u2022 running light", "Blade_L", "Blade_R"]) emit(n, 14874111, 3.6 * light);
  emit("Signal_L", 16739333, 0);
  emit("Signal_R", 16739333, 0);
  for (const n of ["Ruby \u2022 running light", "Core"]) emit(n, 16716298, 2.13);
  emit("WingStop", 16717064, 0);
  emit("WindowStop", 16716041, 0);
  emit("BrakeLight", 16715784, 0);
  ambient.intensity = cabin ? 0.52 : 0.14;
  dashboard(1e3 * t, Math.round(rpm), Math.round(speed2 * 3.6), { lights: true, roof: !!roof2, brake: false }, "SPORT", false, "", true);
  const strength = exhaust(b, speed2, rpm, path);
  marks(path, b);
  const sky3 = weather(dist, seconds);
  rain(dist, path, speed2, seconds, sky3);
  const daylight = studio(dist, path, light, t, travelRate, sky3, seconds);
  const redPose = competitor(b, dist, path);
  dust(t, speed2, path, daylight * (1 - sky3.storm), sky3, redPose);
  fleet(b, dist, path, camera);
  draw(travelRate, 1, t, redPose, strength, path.slide);
}
var steerLeft = byName("Steer_FL"), steerRight = byName("Steer_FR");
var rest = ["Hood", "Fuel", "Door_L", "Door_R", "Steer_FL", "Steer_FR", "Stay_L", "Stay_R", "Ram_L", "Ram_R", "Seat_L", "Seat_R"].map(byName);
for (const o of rest) {
  o.userData.home = o.position.clone();
  o.userData.rotation = o.quaternion.clone();
}
// Keep both sunset views. The exit at 47.5 needs the tunnel materials, but the
// rival is out of frame there. At 55.12 both cars and the finish gate are in
// view, so the rival's four sunset shader variants are ready before playback.
resize();
for (const shotTime of [2.61, 31.8, 47.5, 55.12]) {
  render(shotTime);
  await new Promise(requestAnimationFrame);
}
Reel.mount({ duration: 60, frame: render, resize, keys: { j: (r) => r.seek(13.1, true) } });
