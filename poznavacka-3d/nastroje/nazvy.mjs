// Slovník: anglický název v modelu -> stabilní ID, latinsky, česky, oblast.
// "=" na začátku sloupce ID znamená část většího svalu: =id_celku|část latinsky|část česky
export const T = `
# kosti, lebka
Frontal bone|os_frontale|os frontale|kost čelní|hlava
* parietal bone|os_parietale|os parietale|kost temenní|hlava
Occipital bone|os_occipitale|os occipitale|kost týlní|hlava
* temporal bone|os_temporale|os temporale|kost spánková|hlava
Sphenoid bone|os_sphenoidale|os sphenoidale|kost klínová|hlava
Ethmoid|os_ethmoidale|os ethmoidale|kost čichová|hlava
Vomer|vomer|vomer|kost radličná|hlava
* inferior nasal concha|concha_nasalis_inferior|concha nasalis inferior|dolní skořepa nosní|hlava
* lacrimal bone|os_lacrimale|os lacrimale|kost slzní|hlava
* nasal bone|os_nasale|os nasale|kost nosní|hlava
* maxilla|maxilla|maxilla|horní čelist|hlava
* palatine bone|os_palatinum|os palatinum|kost patrová|hlava
* zygomatic bone|os_zygomaticum|os zygomaticum|kost lícní|hlava
Mandible|mandibula|mandibula|dolní čelist|hlava
Hyoid bone|os_hyoideum|os hyoideum|jazylka|krk
# kosti, trup
Atlas|vertebra_c1|atlas (vertebra cervicalis I)|nosič, první krční obratel|páteř
Axis|vertebra_c2|axis (vertebra cervicalis II)|čepovec, druhý krční obratel|páteř
Sacrum|os_sacrum|os sacrum|kost křížová|páteř
Manubrium|=sternum|manubrium sterni|rukojeť hrudní kosti
Body of sternum|=sternum|corpus sterni|tělo hrudní kosti
Xiphoid process|=sternum|processus xiphoideus|mečovitý výběžek
# kosti, horní končetina
* clavicle|clavicula|clavicula|klíční kost|horní končetina
* scapula|scapula|scapula|lopatka|horní končetina
* humerus|humerus|humerus|kost pažní|horní končetina
* radius|radius|radius|kost vřetenní|horní končetina
* ulna|ulna|ulna|kost loketní|horní končetina
* scaphoid|os_scaphoideum|os scaphoideum|kost loďkovitá (ruky)|horní končetina
* lunate|os_lunatum|os lunatum|kost poloměsíčitá|horní končetina
* triquetral|os_triquetrum|os triquetrum|kost trojhranná|horní končetina
* pisiform|os_pisiforme|os pisiforme|kost hrášková|horní končetina
* trapezium|os_trapezium|os trapezium|kost mnohohranná větší|horní končetina
* trapezoid|os_trapezoideum|os trapezoideum|kost mnohohranná menší|horní končetina
* capitate|os_capitatum|os capitatum|kost hlavatá|horní končetina
* hamate|os_hamatum|os hamatum|kost hákovitá|horní končetina
# kosti, dolní končetina
* hip bone|os_coxae|os coxae|kost pánevní|dolní končetina
* femur|femur|femur|kost stehenní|dolní končetina
* patella|patella|patella|čéška|dolní končetina
* tibia|tibia|tibia|kost holenní|dolní končetina
* fibula|fibula|fibula|kost lýtková|dolní končetina
* talus|talus|talus|kost hlezenní|dolní končetina
* calcaneus|calcaneus|calcaneus|kost patní|dolní končetina
Navicular bone of * foot|os_naviculare|os naviculare|kost loďkovitá (nohy)|dolní končetina
* cuboid bone|os_cuboideum|os cuboideum|kost krychlová|dolní končetina
* medial cuneiform bone|os_cuneiforme_mediale|os cuneiforme mediale|vnitřní kost klínová|dolní končetina
* intermediate cuneiform bone|os_cuneiforme_intermedium|os cuneiforme intermedium|střední kost klínová|dolní končetina
* lateral cuneiform bone|os_cuneiforme_laterale|os cuneiforme laterale|zevní kost klínová|dolní končetina
# chrupavky
* lateral nasal cartilage|cartilago_nasi_lateralis|cartilago nasi lateralis|boční chrupavka nosu|hlava
* major alar cartilage|cartilago_alaris_major|cartilago alaris major|velká chrupavka nosního křídla|hlava
Septal nasal cartilage|cartilago_septi_nasi|cartilago septi nasi|chrupavka nosní přepážky|hlava
Thyroid cartilage|cartilago_thyroidea|cartilago thyroidea|chrupavka štítná|krk
Cricoid cartilage|cartilago_cricoidea|cartilago cricoidea|chrupavka prstencová|krk
# svaly hlavy
* frontalis|=m_occipitofrontalis|venter frontalis|čelní bříško
* temporalis|m_temporalis|musculus temporalis|spánkový sval|hlava
* superficial part of masseter|=m_masseter|pars superficialis|povrchová část
* deep part of masseter|=m_masseter|pars profunda|hluboká část
* superior head of lateral pterygoid|=m_pterygoideus_lateralis|caput superius|horní hlava
* inferior head of lateral pterygoid|=m_pterygoideus_lateralis|caput inferius|dolní hlava
* medial pterygoid|m_pterygoideus_medialis|musculus pterygoideus medialis|vnitřní křídlový sval|hlava
* orbital part of orbicularis oculi|=m_orbicularis_oculi|pars orbitalis|očnicová část
* palpebral part of orbicularis oculi|=m_orbicularis_oculi|pars palpebralis|víčková část
* orbicularis oris|m_orbicularis_oris|musculus orbicularis oris|kruhový sval ústní|hlava
* corrugator supercilii|m_corrugator_supercilii|musculus corrugator supercilii|svrašťovač obočí|hlava
* procerus|m_procerus|musculus procerus|štíhlý sval nosu|hlava
* nasalis|m_nasalis|musculus nasalis|nosní sval|hlava
* levator labii superioris|m_levator_labii_superioris|musculus levator labii superioris|zdvihač horního rtu|hlava
* zygomaticus major|m_zygomaticus_major|musculus zygomaticus major|velký sval lícní|hlava
* zygomaticus minor|m_zygomaticus_minor|musculus zygomaticus minor|malý sval lícní|hlava
* risorius|m_risorius|musculus risorius|smíchový sval|hlava
* depressor anguli oris|m_depressor_anguli_oris|musculus depressor anguli oris|stahovač ústního koutku|hlava
* depressor labii inferioris|m_depressor_labii_inferioris|musculus depressor labii inferioris|stahovač dolního rtu|hlava
* mentalis|m_mentalis|musculus mentalis|bradový sval|hlava
# svaly krku
* sternocleidomastoid|m_sternocleidomastoideus|musculus sternocleidomastoideus|zdvihač hlavy (kývač)|krk
* digastric venter anterior|=m_digastricus|venter anterior|přední bříško
* digastric venter posterior|=m_digastricus|venter posterior|zadní bříško
* stylohyoid|m_stylohyoideus|musculus stylohyoideus|bodcojazylkový sval|krk
* mylohyoid|m_mylohyoideus|musculus mylohyoideus|čelistojazylkový sval|krk
* geniohyoid|m_geniohyoideus|musculus geniohyoideus|bradojazylkový sval|krk
* sternohyoid|m_sternohyoideus|musculus sternohyoideus|hrudojazylkový sval|krk
* sternothyroid|m_sternothyroideus|musculus sternothyroideus|hrudoštítný sval|krk
* thyrohyoid|m_thyrohyoideus|musculus thyrohyoideus|štítojazylkový sval|krk
* omohyoid|m_omohyoideus|musculus omohyoideus|lopatkojazylkový sval|krk
* scalenus anterior|m_scalenus_anterior|musculus scalenus anterior|přední kloněný sval|krk
* scalenus medius|m_scalenus_medius|musculus scalenus medius|střední kloněný sval|krk
* scalenus posterior|m_scalenus_posterior|musculus scalenus posterior|zadní kloněný sval|krk
* longus capitis|m_longus_capitis|musculus longus capitis|dlouhý sval hlavy|krk
* longus colli obliqua inferior|=m_longus_colli|pars obliqua inferior|dolní šikmá část
* longus colli obliqua superior|=m_longus_colli|pars obliqua superior|horní šikmá část
* longus colli recta|=m_longus_colli|pars recta|přímá část
* rectus capitis anterior|m_rectus_capitis_anterior|musculus rectus capitis anterior|přední přímý sval hlavy|krk
* rectus capitis lateralis|m_rectus_capitis_lateralis|musculus rectus capitis lateralis|postranní přímý sval hlavy|krk
# svaly zad
Descending part of * trapezius|=m_trapezius|pars descendens|sestupná část
Transverse part of * trapezius|=m_trapezius|pars transversa|příčná část
Ascending part of * trapezius|=m_trapezius|pars ascendens|vzestupná část
* latissimus dorsi|m_latissimus_dorsi|musculus latissimus dorsi|široký sval zádový|záda
* levator scapulae|m_levator_scapulae|musculus levator scapulae|zdvihač lopatky|záda
* rhomboid major|m_rhomboideus_major|musculus rhomboideus major|velký rombický sval|záda
* rhomboid minor|m_rhomboideus_minor|musculus rhomboideus minor|malý rombický sval|záda
* serratus posterior superior|m_serratus_posterior_superior|musculus serratus posterior superior|zadní horní pilovitý sval|záda
* serratus posterior inferior|m_serratus_posterior_inferior|musculus serratus posterior inferior|zadní dolní pilovitý sval|záda
* splenius capitis|m_splenius_capitis|musculus splenius capitis|řemenový sval hlavy|záda
* splenius cervicis|m_splenius_cervicis|musculus splenius cervicis|řemenový sval krku|záda
* iliocostalis cervicis|=m_iliocostalis|pars cervicis|krční část
* iliocostalis thoracis|=m_iliocostalis|pars thoracis|hrudní část
* iliocostalis lumborum|=m_iliocostalis|pars lumborum|bederní část
* longissimus capitis|=m_longissimus|longissimus capitis|hlavová část
* longissimus cervicis|=m_longissimus|longissimus cervicis|krční část
* longissimus thoracis|=m_longissimus|longissimus thoracis|hrudní část
* spinalis thoracis|m_spinalis|musculus spinalis|trnový sval|záda
* semispinalis capitis|=m_semispinalis|semispinalis capitis|hlavová část
* semispinalis cervicis|=m_semispinalis|semispinalis cervicis|krční část
* semispinalis thoracis|=m_semispinalis|semispinalis thoracis|hrudní část
* multifidus cervicis|=mm_multifidi|multifidus cervicis|krční část
* multifidus thoracis|=mm_multifidi|multifidus thoracis|hrudní část
* multifidus lumborum|=mm_multifidi|multifidus lumborum|bederní část
* rotatores|mm_rotatores|musculi rotatores|otáčivé svaly páteře|záda
* rectus capitis posterior major|m_rectus_capitis_posterior_major|musculus rectus capitis posterior major|velký zadní přímý sval hlavy|záda
* rectus capitis posterior minor|m_rectus_capitis_posterior_minor|musculus rectus capitis posterior minor|malý zadní přímý sval hlavy|záda
* obliquus capitis superior|m_obliquus_capitis_superior|musculus obliquus capitis superior|horní šikmý sval hlavy|záda
* obliquus capitis inferior|m_obliquus_capitis_inferior|musculus obliquus capitis inferior|dolní šikmý sval hlavy|záda
* levatores costarum breves|=mm_levatores_costarum|levatores costarum breves|krátké zdvihače
* levatores costarum longi|=mm_levatores_costarum|levatores costarum longi|dlouhé zdvihače
# svaly hrudníku
Clavicular part of * pectoralis major|=m_pectoralis_major|pars clavicularis|klíčková část
Sternocostal part of * pectoralis major|=m_pectoralis_major|pars sternocostalis|hrudní a žeberní část
Abdominal part of * pectoralis major|=m_pectoralis_major|pars abdominalis|břišní část
* pectoralis minor|m_pectoralis_minor|musculus pectoralis minor|malý prsní sval|hrudník
* subclavius|m_subclavius|musculus subclavius|podklíčkový sval|hrudník
* serratus anterior|m_serratus_anterior|musculus serratus anterior|přední pilovitý sval|hrudník
External intercostal muscle|mm_intercostales_externi|musculi intercostales externi|zevní mezižeberní svaly|hrudník
* internal intercostal|mm_intercostales_interni|musculi intercostales interni|vnitřní mezižeberní svaly|hrudník
* innermost intercostal|mm_intercostales_intimi|musculi intercostales intimi|nejvnitřnější mezižeberní svaly|hrudník
* transversus thoracis|m_transversus_thoracis|musculus transversus thoracis|příčný sval hrudní|hrudník
Diaphragm|diaphragma|diaphragma|bránice|hrudník
# svaly břicha a pánve
* rectus abdominis|m_rectus_abdominis|musculus rectus abdominis|přímý sval břišní|břicho
* external oblique|m_obliquus_externus_abdominis|musculus obliquus externus abdominis|zevní šikmý sval břišní|břicho
* internal oblique|m_obliquus_internus_abdominis|musculus obliquus internus abdominis|vnitřní šikmý sval břišní|břicho
* transversus abdominis|m_transversus_abdominis|musculus transversus abdominis|příčný sval břišní|břicho
* quadratus lumborum|m_quadratus_lumborum|musculus quadratus lumborum|čtyřhranný sval bederní|břicho
* pubococcygeus|m_pubococcygeus|musculus pubococcygeus|stydkokostrční sval|pánev
* iliococcygeus|m_iliococcygeus|musculus iliococcygeus|kyčlokostrční sval|pánev
* puborectalis|m_puborectalis|musculus puborectalis|stydkokonečníkový sval|pánev
* coccygeus|m_coccygeus|musculus coccygeus|kostrční sval|pánev
# svaly horní končetiny
Clavicular part of * deltoid|=m_deltoideus|pars clavicularis|klíčková část
Acromial part of * deltoid|=m_deltoideus|pars acromialis|nadpažková část
Spinal part of * deltoid|=m_deltoideus|pars spinalis|hřebenová část
* supraspinatus|m_supraspinatus|musculus supraspinatus|nadhřebenový sval|horní končetina
* infraspinatus muscle|m_infraspinatus|musculus infraspinatus|podhřebenový sval|horní končetina
* teres minor|m_teres_minor|musculus teres minor|malý oblý sval|horní končetina
* teres major|m_teres_major|musculus teres major|velký oblý sval|horní končetina
* subscapularis|m_subscapularis|musculus subscapularis|podlopatkový sval|horní končetina
Long head of * biceps brachii|=m_biceps_brachii|caput longum|dlouhá hlava
Short head of * biceps brachii|=m_biceps_brachii|caput breve|krátká hlava
* coracobrachialis|m_coracobrachialis|musculus coracobrachialis|hákový sval|horní končetina
* brachialis|m_brachialis|musculus brachialis|hluboký sval pažní|horní končetina
Long head of * triceps brachii|=m_triceps_brachii|caput longum|dlouhá hlava
Lateral head of * triceps brachii|=m_triceps_brachii|caput laterale|zevní hlava
Medial head of * triceps brachii|=m_triceps_brachii|caput mediale|vnitřní hlava
* anconeus|m_anconeus|musculus anconeus|loketní sval|horní končetina
Humeral head of * pronator teres|=m_pronator_teres|caput humerale|pažní hlava
Ulnar head of * pronator teres|=m_pronator_teres|caput ulnare|loketní hlava
* flexor carpi radialis|m_flexor_carpi_radialis|musculus flexor carpi radialis|zevní ohýbač zápěstí|horní končetina
* palmaris longus|m_palmaris_longus|musculus palmaris longus|dlouhý sval dlaňový|horní končetina
Humeral head of * flexor carpi ulnaris|=m_flexor_carpi_ulnaris|caput humerale|pažní hlava
Ulnar head of * flexor carpi ulnaris|=m_flexor_carpi_ulnaris|caput ulnare|loketní hlava
* flexor digitorum superficialis|m_flexor_digitorum_superficialis|musculus flexor digitorum superficialis|povrchový ohýbač prstů|horní končetina
* flexor digitorum profundus|m_flexor_digitorum_profundus|musculus flexor digitorum profundus|hluboký ohýbač prstů|horní končetina
* flexor pollicis longus|m_flexor_pollicis_longus|musculus flexor pollicis longus|dlouhý ohýbač palce ruky|horní končetina
* pronator quadratus|m_pronator_quadratus|musculus pronator quadratus|čtyřhranný pronátor|horní končetina
* brachioradialis|m_brachioradialis|musculus brachioradialis|vřetenní sval|horní končetina
* extensor carpi radialis longus|m_extensor_carpi_radialis_longus|musculus extensor carpi radialis longus|dlouhý zevní natahovač zápěstí|horní končetina
* extensor carpi radialis brevis|m_extensor_carpi_radialis_brevis|musculus extensor carpi radialis brevis|krátký zevní natahovač zápěstí|horní končetina
* extensor carpi ulnaris|m_extensor_carpi_ulnaris|musculus extensor carpi ulnaris|vnitřní natahovač zápěstí|horní končetina
* extensor digitorum|m_extensor_digitorum|musculus extensor digitorum|natahovač prstů ruky|horní končetina
* extensor digiti minimi|m_extensor_digiti_minimi|musculus extensor digiti minimi|natahovač malíku|horní končetina
* supinator|m_supinator|musculus supinator|supinátor předloktí|horní končetina
* abductor pollicis longus|m_abductor_pollicis_longus|musculus abductor pollicis longus|dlouhý odtahovač palce|horní končetina
* extensor pollicis brevis|m_extensor_pollicis_brevis|musculus extensor pollicis brevis|krátký natahovač palce ruky|horní končetina
* extensor pollicis longus|m_extensor_pollicis_longus|musculus extensor pollicis longus|dlouhý natahovač palce ruky|horní končetina
* extensor indicis|m_extensor_indicis|musculus extensor indicis|natahovač ukazováku|horní končetina
* abductor pollicis brevis|m_abductor_pollicis_brevis|musculus abductor pollicis brevis|krátký odtahovač palce ruky|horní končetina
* flexor pollicis brevis|m_flexor_pollicis_brevis|musculus flexor pollicis brevis|krátký ohýbač palce ruky|horní končetina
* opponens pollicis|m_opponens_pollicis|musculus opponens pollicis|oponující sval palce|horní končetina
Oblique head of * adductor pollicis|=m_adductor_pollicis|caput obliquum|šikmá hlava
Transverse head of * adductor pollicis|=m_adductor_pollicis|caput transversum|příčná hlava
Abductor digiti minimi of * hand|m_abductor_digiti_minimi_manus|musculus abductor digiti minimi manus|odtahovač malíku ruky|horní končetina
Flexor digiti minimi brevis of * hand|m_flexor_digiti_minimi_brevis_manus|musculus flexor digiti minimi brevis manus|krátký ohýbač malíku ruky|horní končetina
Opponens digiti minimi of * hand|m_opponens_digiti_minimi_manus|musculus opponens digiti minimi manus|oponující sval malíku ruky|horní končetina
Set of lumbricals of * hand|mm_lumbricales_manus|musculi lumbricales manus|červovité svaly ruky|horní končetina
Set of palmar interossei of * hand|mm_interossei_palmares|musculi interossei palmares|dlaňové mezikostní svaly|horní končetina
Set of dorsal interossei of * hand|mm_interossei_dorsales_manus|musculi interossei dorsales manus|hřbetní mezikostní svaly ruky|horní končetina
# svaly dolní končetiny
* psoas major|m_psoas_major|musculus psoas major|velký sval bederní|dolní končetina
* iliacus|m_iliacus|musculus iliacus|kyčelní sval|dolní končetina
* gluteus maximus|m_gluteus_maximus|musculus gluteus maximus|velký sval hýžďový|dolní končetina
* gluteus medius|m_gluteus_medius|musculus gluteus medius|střední sval hýžďový|dolní končetina
* gluteus minimus|m_gluteus_minimus|musculus gluteus minimus|malý sval hýžďový|dolní končetina
* tensor fasciae latae|m_tensor_fasciae_latae|musculus tensor fasciae latae|napínač stehenní povázky|dolní končetina
* piriformis|m_piriformis|musculus piriformis|hruškovitý sval|dolní končetina
* obturator internus|m_obturatorius_internus|musculus obturatorius internus|vnitřní ucpávající sval|dolní končetina
* obturator externus|m_obturatorius_externus|musculus obturatorius externus|zevní ucpávající sval|dolní končetina
* gemellus superior|m_gemellus_superior|musculus gemellus superior|horní dvojčetný sval|dolní končetina
* gemellus inferior|m_gemellus_inferior|musculus gemellus inferior|dolní dvojčetný sval|dolní končetina
* quadratus femoris|m_quadratus_femoris|musculus quadratus femoris|čtyřhranný sval stehenní|dolní končetina
* sartorius|m_sartorius|musculus sartorius|krejčovský sval|dolní končetina
* rectus femoris|m_rectus_femoris|musculus rectus femoris|přímý sval stehenní|dolní končetina
* vastus lateralis|m_vastus_lateralis|musculus vastus lateralis|zevní hlava čtyřhlavého svalu|dolní končetina
* vastus medialis|m_vastus_medialis|musculus vastus medialis|vnitřní hlava čtyřhlavého svalu|dolní končetina
* vastus intermedius|m_vastus_intermedius|musculus vastus intermedius|prostřední hlava čtyřhlavého svalu|dolní končetina
* pectineus|m_pectineus|musculus pectineus|hřebenový sval|dolní končetina
* adductor longus|m_adductor_longus|musculus adductor longus|dlouhý přitahovač|dolní končetina
* adductor brevis|m_adductor_brevis|musculus adductor brevis|krátký přitahovač|dolní končetina
* adductor magnus|m_adductor_magnus|musculus adductor magnus|velký přitahovač|dolní končetina
* adductor minimus|m_adductor_minimus|musculus adductor minimus|nejmenší přitahovač|dolní končetina
* gracilis|m_gracilis|musculus gracilis|štíhlý sval stehenní|dolní končetina
Long head of * biceps femoris|=m_biceps_femoris|caput longum|dlouhá hlava
Short head of * biceps femoris|=m_biceps_femoris|caput breve|krátká hlava
* semitendinosus|m_semitendinosus|musculus semitendinosus|pološlašitý sval|dolní končetina
* semimembranosus|m_semimembranosus|musculus semimembranosus|poloblanitý sval|dolní končetina
* tibialis anterior|m_tibialis_anterior|musculus tibialis anterior|přední sval holenní|dolní končetina
* extensor digitorum longus|m_extensor_digitorum_longus|musculus extensor digitorum longus|dlouhý natahovač prstů nohy|dolní končetina
* extensor hallucis longus|m_extensor_hallucis_longus|musculus extensor hallucis longus|dlouhý natahovač palce nohy|dolní končetina
* fibularis tertius|m_fibularis_tertius|musculus fibularis tertius|třetí sval lýtkový|dolní končetina
* fibularis longus|m_fibularis_longus|musculus fibularis longus|dlouhý sval lýtkový|dolní končetina
* fibularis brevis|m_fibularis_brevis|musculus fibularis brevis|krátký sval lýtkový|dolní končetina
Medial head of * gastrocnemius|=m_gastrocnemius|caput mediale|vnitřní hlava
Lateral head of * gastrocnemius|=m_gastrocnemius|caput laterale|zevní hlava
* soleus|m_soleus|musculus soleus|šikmý sval lýtkový|dolní končetina
* plantaris|m_plantaris|musculus plantaris|chodidlový sval|dolní končetina
* popliteus|m_popliteus|musculus popliteus|zákolenní sval|dolní končetina
* tibialis posterior|m_tibialis_posterior|musculus tibialis posterior|zadní sval holenní|dolní končetina
* flexor digitorum longus|m_flexor_digitorum_longus|musculus flexor digitorum longus|dlouhý ohýbač prstů nohy|dolní končetina
* flexor hallucis longus|m_flexor_hallucis_longus|musculus flexor hallucis longus|dlouhý ohýbač palce nohy|dolní končetina
* extensor hallucis brevis|m_extensor_hallucis_brevis|musculus extensor hallucis brevis|krátký natahovač palce nohy|dolní končetina
* abductor hallucis|m_abductor_hallucis|musculus abductor hallucis|odtahovač palce nohy|dolní končetina
Medial head of * flexor hallucis brevis|=m_flexor_hallucis_brevis|caput mediale|vnitřní hlava
Lateral head of * flexor hallucis brevis|=m_flexor_hallucis_brevis|caput laterale|zevní hlava
Oblique head of * adductor hallucis|=m_adductor_hallucis|caput obliquum|šikmá hlava
Transverse head of * adductor hallucis|=m_adductor_hallucis|caput transversum|příčná hlava
* flexor digitorum brevis|m_flexor_digitorum_brevis|musculus flexor digitorum brevis|krátký ohýbač prstů nohy|dolní končetina
* quadratus plantae|m_quadratus_plantae|musculus quadratus plantae|čtyřhranný sval chodidlový|dolní končetina
Abductor digiti minimi of * foot|m_abductor_digiti_minimi_pedis|musculus abductor digiti minimi pedis|odtahovač malíku nohy|dolní končetina
Flexor digiti minimi brevis of * foot|m_flexor_digiti_minimi_brevis_pedis|musculus flexor digiti minimi brevis pedis|krátký ohýbač malíku nohy|dolní končetina
Opponens digiti minimi of * foot|m_opponens_digiti_minimi_pedis|musculus opponens digiti minimi pedis|oponující sval malíku nohy|dolní končetina
First lumbrical of * foot|=mm_lumbricales_pedis|lumbricalis I|první
Second lumbrical of * foot|=mm_lumbricales_pedis|lumbricalis II|druhý
Third lumbrical of * foot|=mm_lumbricales_pedis|lumbricalis III|třetí
Fourth lumbrical of * foot|=mm_lumbricales_pedis|lumbricalis IV|čtvrtý
First plantar interosseous of * foot|=mm_interossei_plantares|interosseus plantaris I|první
Second plantar interosseous of * foot|=mm_interossei_plantares|interosseus plantaris II|druhý
Third plantar interosseous of * foot|=mm_interossei_plantares|interosseus plantaris III|třetí
# vazivo a šlachy
* iliotibial tract|tractus_iliotibialis|tractus iliotibialis|kyčloholenní pruh|dolní končetina|vazivo
* calcaneal tendon|tendo_calcaneus|tendo calcaneus (Achillis)|Achillova šlacha|dolní končetina|vazivo
Flexor retinaculum of * wrist|retinaculum_musculorum_flexorum|retinaculum musculorum flexorum|vazivový pruh ohýbačů zápěstí|horní končetina|vazivo
Linea alba|linea_alba|linea alba|bílá čára|břicho|vazivo
* posterior layer of thoracolumbar fascia|fascia_thoracolumbalis|fascia thoracolumbalis|hrudobederní povázka|záda|vazivo
`;
// Celky, které jsou v modelu rozdělené na části
export const CELKY = `
sternum|sternum|hrudní kost|hrudník|bone
m_occipitofrontalis|musculus occipitofrontalis|týlněčelní sval|hlava
m_masseter|musculus masseter|zevní žvýkací sval|hlava
m_pterygoideus_lateralis|musculus pterygoideus lateralis|zevní křídlový sval|hlava
m_orbicularis_oculi|musculus orbicularis oculi|kruhový sval oční|hlava
m_digastricus|musculus digastricus|dvojbříškový sval|krk
m_longus_colli|musculus longus colli|dlouhý sval krku|krk
m_trapezius|musculus trapezius|trapézový sval|záda
m_iliocostalis|musculus iliocostalis|kyčložeberní sval|záda
m_longissimus|musculus longissimus|nejdelší sval zádový|záda
m_semispinalis|musculus semispinalis|polotrnový sval|záda
mm_multifidi|musculi multifidi|rozeklané svaly|záda
mm_levatores_costarum|musculi levatores costarum|zdvihače žeber|záda
m_pectoralis_major|musculus pectoralis major|velký prsní sval|hrudník
m_deltoideus|musculus deltoideus|deltový sval|horní končetina
m_biceps_brachii|musculus biceps brachii|dvojhlavý sval pažní|horní končetina
m_triceps_brachii|musculus triceps brachii|trojhlavý sval pažní|horní končetina
m_pronator_teres|musculus pronator teres|oblý pronátor|horní končetina
m_flexor_carpi_ulnaris|musculus flexor carpi ulnaris|vnitřní ohýbač zápěstí|horní končetina
m_adductor_pollicis|musculus adductor pollicis|přitahovač palce ruky|horní končetina
m_biceps_femoris|musculus biceps femoris|dvojhlavý sval stehenní|dolní končetina
m_gastrocnemius|musculus gastrocnemius|dvojhlavý sval lýtkový|dolní končetina
m_flexor_hallucis_brevis|musculus flexor hallucis brevis|krátký ohýbač palce nohy|dolní končetina
m_adductor_hallucis|musculus adductor hallucis|přitahovač palce nohy|dolní končetina
mm_lumbricales_pedis|musculi lumbricales pedis|červovité svaly nohy|dolní končetina
mm_interossei_plantares|musculi interossei plantares|chodidlové mezikostní svaly|dolní končetina
`;
// Poznámky k chrupavkám a vazivu, které databáze kostí a svalů neobsahuje
const POZN = {
  "tractus_iliotibialis": "Zesílený zevní pruh stehenní povázky. Upínají se do něj m. tensor fasciae latae a část m. gluteus maximus. Končí na zevním kondylu kosti holenní.",
  "tendo_calcaneus": "Společná šlacha trojhlavého svalu lýtkového, nejsilnější šlacha těla. Upíná se na hrbol kosti patní (tuber calcanei).",
  "retinaculum_musculorum_flexorum": "Uzavírá karpální tunel (canalis carpi), kterým prochází n. medianus a šlachy ohýbačů prstů. Útlak nervu v tunelu je syndrom karpálního tunelu.",
  "linea_alba": "Vazivový pruh mezi přímými břišními svaly od mečovitého výběžku ke stydké sponě. Vzniká zkřížením aponeuróz plochých břišních svalů.",
  "fascia_thoracolumbalis": "Obaluje hluboké zádové svaly. Začíná od ní m. latissimus dorsi. Model ukazuje její zadní list.",
  "disci_intervertebrales": "Skládá se z vazivového prstence (anulus fibrosus) a rosolovitého jádra (nucleus pulposus). Mezi atlasem a čepovcem ploténka není.",
  "cartilago_thyroidea": "Největší chrupavka hrtanu. Její výstupek (prominentia laryngea) je vidět na krku jako ohryzek.",
  "cartilago_cricoidea": "Jediná chrupavka hrtanu, která tvoří uzavřený prstenec. Leží pod chrupavkou štítnou.",
  "cartilago_septi_nasi": "Tvoří přední část nosní přepážky.",
  "cartilago_alaris_major": "Vyztužuje nosní křídlo a špičku nosu.",
  "cartilago_nasi_lateralis": "Navazuje na kost nosní a tvoří bok hřbetu nosu."
};
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
const RIM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const RAD = ['', 'první', 'druhý', 'třetí', 'čtvrtý', 'pátý', 'šestý', 'sedmý', 'osmý', 'devátý', 'desátý', 'jedenáctý', 'dvanáctý'];
const RADs = RAD.map(s => s.replace(/ý$/, 'é')), RADz = RAD.map(s => s.replace(/ý$/, 'á'));
const cap = s => s[0].toUpperCase() + s.slice(1);

/** anglický klíč -> {id, latin, czech, region, type} | {part, latin, czech} */
export function slovnik() {
  const S = new Map(), I = new Map();
  const put = (en, id, latin, czech, region, type, extra = {}) => { S.set(en, { item: id }); I.set(id, { id, type, latin, czech, region, ...extra }); };
  for (const l of CELKY.trim().split('\n')) { const [id, latin, czech, region, type = 'muscle'] = l.split('|'); I.set(id, { id, type, latin, czech, region }); }
  for (const l of T.trim().split('\n')) {
    if (l[0] === '#') continue;
    const [en, id, latin, czech, region, typ] = l.split('|');
    if (id[0] === '=') { if (!I.has(id.slice(1))) throw Error('chybí celek ' + id); S.set(en, { item: id.slice(1), latin, czech }); continue; }
    const type = typ ? 'connective' : /^mm?_|^diaphragma/.test(id) ? 'muscle' : /^cartilago/.test(id) ? 'cartilage' : 'bone';
    put(en, id, latin, czech, region, type);
  }
  for (let i = 1; i <= 12; i++) {
    const druh = i <= 7 ? 'pravé' : i <= 10 ? 'nepravé' : 'volné';
    put(`* ${ORD[i]} rib`, `costa_${i}`, `costa ${RIM[i]}`, `${RADs[i]} žebro`, 'hrudník', 'bone', { note: `Patří mezi žebra ${druh} (${i <= 7 ? 'costae verae' : i <= 10 ? 'costae spuriae' : 'costae fluctuantes'}).` });
    if (i <= 7) put(`* ${ORD[i]} costal cartilage`, `cartilago_costalis_${i}`, `cartilago costalis ${RIM[i]}`, `chrupavka ${RADs[i].replace(/é$/, 'ého')} žebra`, 'hrudník', 'cartilage');
    put(`${cap(ORD[i])} thoracic vertebra`, `vertebra_th${i}`, `vertebra thoracica ${RIM[i]}`, `${RAD[i]} hrudní obratel (Th${i})`, 'páteř', 'bone');
    S.set(`Intervertebral disk of ${ORD[i]} thoracic vertebra`, { item: 'disci_intervertebrales', latin: i < 12 ? `mezi Th${i} a Th${i + 1}` : 'mezi Th12 a L1', czech: '' });
    if (i >= 3 && i <= 7) { put(`${cap(ORD[i])} cervical vertebra`, `vertebra_c${i}`, `vertebra cervicalis ${RIM[i]}` + (i === 7 ? ' (vertebra prominens)' : ''), `${RAD[i]} krční obratel (C${i})`, 'páteř', 'bone'); S.set(`Intervertebral disk of ${ORD[i]} cervical vertebra`, { item: 'disci_intervertebrales', latin: i < 7 ? `mezi C${i} a C${i + 1}` : 'mezi C7 a Th1', czech: '' }); }
    if (i <= 5) { put(`${cap(ORD[i])} lumbar vertebra`, `vertebra_l${i}`, `vertebra lumbalis ${RIM[i]}`, `${RAD[i]} bederní obratel (L${i})`, 'páteř', 'bone'); S.set(`Intervertebral disk of ${ORD[i]} lumbar vertebra`, { item: 'disci_intervertebrales', latin: i < 5 ? `mezi L${i} a L${i + 1}` : 'mezi L5 a S1', czech: '' }); }
    if (i <= 5) {
      put(`* ${ORD[i]} metacarpal bone`, `os_metacarpale_${i}`, `os metacarpale ${RIM[i]}`, `${RADz[i]} kost záprstní`, 'horní končetina', 'bone');
      put(`* ${ORD[i]} metatarsal bone`, `os_metatarsale_${i}`, `os metatarsale ${RIM[i]}`, `${RADz[i]} kost nártní`, 'dolní končetina', 'bone');
    }
  }
  S.set('Intervertebral disk of axis', { item: 'disci_intervertebrales', latin: 'mezi C2 a C3', czech: '' });
  I.set('disci_intervertebrales', { id: 'disci_intervertebrales', type: 'cartilage', latin: 'discus intervertebralis', czech: 'meziobratlová ploténka', region: 'páteř' });
  const fr = [['thumb', 'palce', 'pollicis'], ['index finger', 'ukazováku', 'indicis'], ['middle finger', 'prostředníku', 'digiti medii'], ['ring finger', 'prsteníku', 'digiti anularis'], ['little finger', 'malíku', 'digiti minimi']];
  const fn = [['big toe', 'palce nohy', 'hallucis'], ['second toe', 'druhého prstu nohy', 'digiti II pedis'], ['third toe', 'třetího prstu nohy', 'digiti III pedis'], ['fourth toe', 'čtvrtého prstu nohy', 'digiti IV pedis'], ['little toe', 'malíku nohy', 'digiti minimi pedis']];
  const cl = [['Proximal', 'proximalis', 'základní'], ['Middle', 'media', 'střední'], ['Distal', 'distalis', 'koncový']];
  for (const [kde, sada, reg] of [['manus', fr, 'horní končetina'], ['pedis', fn, 'dolní končetina']]) sada.forEach(([e, c, l], k) => cl.forEach(([E, L, C], j) => {
    if (k === 0 && j === 1) return;
    put(`${E} phalanx of * ${e}`, `phalanx_${L}_${k + 1}_${kde}`, `phalanx ${L} ${l}`, `${C} článek ${c}${kde === 'manus' && k === 0 ? ' ruky' : ''}`, reg, 'bone');
  }));
  const zu = [['central secondary incisor', 'incisivus_medialis', 'incisivus medialis', 'střední řezák', 1], ['lateral secondary incisor', 'incisivus_lateralis', 'incisivus lateralis', 'postranní řezák', 2], ['secondary canine', 'caninus', 'caninus', 'špičák', 3], ['first secondary premolar', 'premolaris_1', 'premolaris primus', 'první třenový zub', 4], ['second secondary premolar', 'premolaris_2', 'premolaris secundus', 'druhý třenový zub', 5], ['first secondary molar', 'molaris_1', 'molaris primus', 'první stolička', 6], ['second secondary molar', 'molaris_2', 'molaris secundus', 'druhá stolička', 7]];
  for (const [e, id, l, c, n] of zu) for (const [E, L, C, q] of [['upper', 'superior', 'horní', [2, 1]], ['lower', 'inferior', 'dolní', [3, 4]]])
    put(`* ${E} ${e} tooth`, `dens_${id}_${L}`, `dens ${l} ${L}`, `${C} ${c}`, 'hlava', 'tooth', { note: `Zub ${q[0]}${n} vlevo, ${q[1]}${n} vpravo (značení FDI).` });
  for (const [id, note] of Object.entries(POZN)) I.get(id).note = note;
  for (let i = 1; i <= 7; i++) I.get(`cartilago_costalis_${i}`).note = i === 1 ? 'Spojuje první žebro s rukojetí hrudní kosti.' : 'Spojuje pravé žebro přímo s hrudní kostí.';
  return { S, I };
}
