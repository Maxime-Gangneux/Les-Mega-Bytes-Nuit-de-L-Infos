#!/usr/bin/env python3
"""
greenscan — pré-filtre statique des structures de code énergivores.

Rôle dans le skill GreenSkill : repérer, sans IA et sans dépendance, les lignes
suspectes (boucles de concaténation, appels réseau/BDD en boucle, allocations
dans la boucle de rendu…). Claude ne lit ensuite QUE ces extraits au lieu de
tout le dépôt : c'est ce qui rend l'analyse sobre en tokens.

Usage :
  python3 greenscan.py <chemin> [--format md|json] [--min basse|moyenne|haute]
                       [--lang cs,py,...] [--max 200] [--contexte 2]

Langages : C#, Java, Kotlin, JavaScript/TypeScript, Python, PHP, Go, Ruby, SQL,
HTML/CSS (+ fichiers lourds : images, vidéos, polices, modèles 3D).
Python 3.8+, bibliothèque standard uniquement.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
from dataclasses import dataclass, asdict, field

# --------------------------------------------------------------------------
# Langages
# --------------------------------------------------------------------------
EXTENSIONS = {
    ".cs": "cs", ".java": "java", ".kt": "kt", ".kts": "kt",
    ".js": "js", ".mjs": "js", ".cjs": "js", ".jsx": "js",
    ".ts": "js", ".tsx": "js", ".vue": "js", ".svelte": "js",
    ".py": "py", ".php": "php", ".go": "go", ".rb": "rb",
    ".sql": "sql", ".html": "html", ".htm": "html", ".css": "css", ".scss": "css",
}
C_LIKE = {"cs", "java", "kt", "js", "php", "go"}
INDENT = {"py", "rb"}

DOSSIERS_IGNORES = {
    ".git", "node_modules", "vendor", "dist", "build", "out", "bin", "obj",
    ".next", ".nuxt", "target", "__pycache__", ".venv", "venv", "env",
    ".idea", ".vscode", "coverage", ".cache", "packages", "Pods",
}
# Code tiers embarqué (pas le code de l'équipe) : chemins ignorés
CHEMINS_TIERS = re.compile(r"(^|/)(wwwroot/lib|third[_-]?party|external|bower_components|static/vendor|assets/vendor)(/|$)", re.I)
FICHIERS_TIERS = re.compile(r"^(jquery|bootstrap|popper|lodash|moment|angular|react-dom|vue|d3|three|chart)([.-].*)?\.(js|css)$", re.I)
CHEMINS_TESTS = re.compile(r"(^|/)(tests?|specs?|__tests__|\w*\.Tests|\w*\.UnitTests|\w*Tests?)(/|$)|[._-](test|spec)\.\w+$|Tests?\.cs$", re.I)
TAILLE_MAX_SOURCE = 1_000_000  # au-delà : probablement généré
LIGNE_MAX = 400               # ligne plus longue : code minifié, ignorée

# Fichiers lourds (octets) : seuil au-delà duquel on signale
LOURDS = {
    (".png", ".jpg", ".jpeg", ".bmp", ".tif", ".tiff"): (300_000, "image"),
    (".gif",): (500_000, "GIF animé"),
    (".mp4", ".mov", ".avi", ".webm"): (5_000_000, "vidéo"),
    (".ttf", ".otf"): (150_000, "police non compressée"),
    (".glb", ".gltf", ".fbx", ".obj"): (2_000_000, "modèle 3D"),
    (".wav",): (1_000_000, "audio non compressé"),
}

SEV_ORDRE = {"basse": 0, "moyenne": 1, "haute": 2}

# --------------------------------------------------------------------------
# Règles
# --------------------------------------------------------------------------
@dataclass
class Regle:
    id: str
    langs: set
    motif: re.Pattern
    sev: str            # basse | moyenne | haute
    ressource: str      # CPU | mémoire | réseau | E/S | BDD | GPU | bande passante
    titre: str
    correctif: str
    boucle: bool = False   # ne déclenche que dans une boucle (ou boucle de rendu)
    sauf: re.Pattern | None = None  # motif d'exclusion sur la même ligne


def R(id, langs, motif, sev, ressource, titre, correctif, boucle=False, sauf=None, flags=0):
    return Regle(id, set(langs.split(",")), re.compile(motif, flags), sev, ressource,
                 titre, correctif, boucle, re.compile(sauf) if sauf else None)


TOUS = "cs,java,kt,js,py,php,go,rb"
STR_LIT = r"""(?:\$?@?"|'|`|f["']|String\.|str\(|\w+\.ToString\(\)|\w+\.toString\(\))"""

REGLES = [
    # ---------------- Génériques : coût multiplié par la boucle ----------------
    R("GEN-STR-CONCAT-BOUCLE", "cs,java,kt,py,go,rb",
      r"\b(\w+)\s*\+=\s*[^;\n]*" + STR_LIT + r"|\b(\w+)\s*=\s*\2\s*\+\s*[^;\n]*" + STR_LIT,
      "haute", "CPU+mémoire", "Concaténation de chaînes dans une boucle (copie O(n²))",
      "StringBuilder (C#/Java/Kotlin), ''.join(liste) (Python), strings.Builder (Go), << ou Array#join (Ruby).",
      boucle=True),
    R("JS-STR-CONCAT-BOUCLE", "js,php",
      r"\b\w+\s*(\+=|\.=)\s*['\"`]", "basse", "CPU+mémoire",
      "Concaténation de chaînes dans une boucle",
      "Accumuler dans un tableau puis join('') (JS) / implode (PHP) si la boucle est longue ; sinon gain faible (moteurs optimisés).",
      boucle=True),
    R("GEN-HTTP-BOUCLE", TOUS,
      r"\b(fetch|axios\.\w+|\$http\.\w+|requests\.(get|post|put|patch|delete)|httpx\.\w+|urllib\.request\.urlopen|"
      r"HttpClient\.\w+|\.(GetAsync|PostAsync|PutAsync|SendAsync|GetStringAsync)|RestTemplate|WebClient|"
      r"http\.(Get|Post)|curl_exec|file_get_contents\(\s*['\"]https?|Net::HTTP)\b\s*\(?",
      "haute", "réseau", "Appel réseau dans une boucle (N allers-retours)",
      "Regrouper : endpoint de lot (batch), cache, ou requêtes parallèles bornées (Promise.all par paquets, Task.WhenAll, asyncio.gather).",
      boucle=True),
    R("GEN-BDD-BOUCLE", TOUS,
      r"\b(executeQuery|executeUpdate|prepareStatement|\.execute\(|\.query\(|mysqli_query|pg_query|"
      r"SaveChanges(Async)?\(|\.(FindAsync|FirstOrDefaultAsync|SingleOrDefaultAsync|AnyAsync|CountAsync|ToListAsync)\(|"
      r"\b_?(db|dbContext|context|ctx|Context|DbContext)\w*\.\w+\.(Find|FirstOrDefault|SingleOrDefault|First|Single|Where|Any|Count)\(|"
      r"\b_?\w*([Rr]epository|[Rr]epo)\w*\.\w+\(|"
      r"\.findOne\(|\.findById\(|\.findUnique\(|\.findFirst\(|\.objects\.get\(|\.save\(\)|"
      r"\.insertOne\(|\.updateOne\(|db\.\w+\.(find|insert|update)|\.Exec(Context)?\()",
      "haute", "BDD", "Requête base de données dans une boucle (problème N+1)",
      "Une seule requête : jointure / Include() / IN (...) / insertion par lot (executemany, AddRange+1 SaveChanges, bulk insert).",
      boucle=True, sauf=r"\.(query|execute)Selector|\b(ctx|context|c|g|canvas\w*|contexte)\.save\(|localStorage|sessionStorage"),
    R("GEN-REGEX-BOUCLE", "cs,java,kt,js,py,php,go",
      r"new Regex\(|Regex\.(IsMatch|Match|Matches|Replace|Split)\(|Pattern\.compile\(|\.matches\(\s*\"|\.replaceAll\(\s*\"|"
      r"\.split\(\s*\"[^\"]{2,}\"|new RegExp\(|re\.(compile|match|search|sub|findall|split)\(|preg_\w+\(|regexp\.(MustCompile|Compile)\(",
      "moyenne", "CPU", "Expression régulière compilée/interprétée à chaque itération",
      "Compiler une fois hors de la boucle (static readonly Regex + RegexOptions.Compiled / GeneratedRegex, Pattern statique, re.compile au niveau module).",
      boucle=True),
    R("GEN-LOG-BOUCLE", TOUS,
      r"\b(console\.(log|debug|info)|print\(|System\.out\.print|Console\.Write(Line)?|_?log(ger)?\.(debug|info|Debug|Information|Trace)|fmt\.Print|var_dump|echo\s)",
      "basse", "E/S", "Écriture de logs/console à chaque itération",
      "Sortir le log de la boucle (résumé agrégé) ou le conditionner au niveau de log.",
      boucle=True),
    R("GEN-SLEEP-POLLING", TOUS,
      r"\b(Thread\.sleep|Thread\.Sleep|Task\.Delay|time\.sleep|asyncio\.sleep|usleep|sleep\(|time\.Sleep)\b",
      "moyenne", "CPU+réseau", "Attente active / scrutation (polling) en boucle",
      "Remplacer par un mécanisme événementiel (webhook, file de messages, WebSocket/SSE, condition/await) ou backoff exponentiel.",
      boucle=True),
    R("GEN-FICHIER-BOUCLE", TOUS,
      r"\b(File\.(ReadAll\w*|WriteAll\w*|AppendAll\w*|Open\w*)|new File(Reader|Writer|InputStream|OutputStream)|"
      r"fs\.(readFileSync|writeFileSync|appendFileSync|readFile|writeFile)|open\(|fopen\(|file_put_contents|file_get_contents\(\s*\$|os\.(Open|ReadFile|WriteFile))\b",
      "moyenne", "E/S", "Ouverture/lecture/écriture de fichier à chaque itération",
      "Ouvrir une fois, écrire en flux bufferisé, ou lire tout le fichier avant la boucle.",
      boucle=True),
    R("GEN-RECHERCHE-LINEAIRE-BOUCLE", "cs,java,kt,js,py,php",
      r"\.(includes|indexOf|find|findIndex|some|Contains|IndexOf|Exists|contains|indexOf)\(|\bin_array\(|\barray_search\(|"
      r"\.(FirstOrDefault|SingleOrDefault|First|Single|Any|Where|Count)\(\s*\(?\w+\)?\s*=>",
      "moyenne", "CPU", "Recherche linéaire dans une collection à l'intérieur d'une boucle (O(n²))",
      "Indexer une fois dans un Set/HashSet/Map/dict avant la boucle (recherche O(1)).",
      boucle=True, sauf=r"(\.(includes|contains|Contains|indexOf|IndexOf)\(\s*['\"])|\bstring\b|\bstr\b|StringComparison\.|AsSpan\(|CompareInfo|"
                          r"\b_?(db|dbContext|context|ctx|Context)\w*\.\w+\.|[Rr]epository|\bQuery\.|IQueryable"),
    R("GEN-JSON-BOUCLE", TOUS,
      r"\b(JSON\.(parse|stringify)|JsonSerializer\.(Serialize|Deserialize)|JsonConvert\.|json\.(loads|dumps)|ObjectMapper\(\)|new Gson\(|json_(en|de)code)\b",
      "moyenne", "CPU+mémoire", "Sérialisation/désérialisation JSON répétée dans une boucle",
      "Sérialiser une seule fois le lot, réutiliser l'instance de sérialiseur, ou éviter l'aller-retour JSON.",
      boucle=True),
    R("GEN-ALLOC-OUTIL-BOUCLE", "cs,java,kt,js,py",
      r"new (HttpClient|SimpleDateFormat|DecimalFormat|ObjectMapper|Gson|Random|DateTimeFormatter|Intl\.\w+|TextEncoder|TextDecoder|XMLSerializer|DOMParser)\b|"
      r"\b(DateTimeFormatter\.ofPattern|random\.Random\(|SessionLocal\(\)|requests\.Session\(\))",
      "moyenne", "CPU+mémoire", "Objet coûteux recréé à chaque itération",
      "Créer l'instance une seule fois (champ statique, singleton, injection) et la réutiliser.",
      boucle=True),

    # ---------------- C# ----------------
    R("CS-HTTPCLIENT-NEW", "cs", r"new HttpClient\s*\(", "haute", "réseau",
      "HttpClient instancié à la volée (épuisement de sockets, pas de réutilisation des connexions)",
      "IHttpClientFactory / AddHttpClient, ou un HttpClient statique partagé.",
      sauf=r"Add(Scoped|Singleton|Transient)|static\s+readonly|static\s+HttpClient"),
    R("CS-ASYNC-BLOQUANT", "cs", r"\.(Result|GetAwaiter\(\)\.GetResult\(\))\b|\.Wait\(\s*\)", "moyenne", "CPU",
      "Attente synchrone d'une tâche async (thread bloqué, risque de famine du pool)",
      "Propager async/await jusqu'à l'appelant.", sauf=r"^\s*using\s|\bResult\s*[=:]|\.Result\s*=\s|ActionResult|IResult|ObjectResult|Ardalis"),
    R("CS-LINQ-COUNT", "cs", r"\.Count\(\)\s*(>|!=|>=)\s*[01]\b|\.Count\(\)\s*==\s*0", "moyenne", "CPU",
      "Count() pour tester la présence (énumère toute la séquence)",
      "Any() (s'arrête au premier élément) ou la propriété .Count/.Length si c'est une collection."),
    R("CS-LINQ-WHERE-TERMINAL", "cs", r"\.Where\([^()]*(\([^()]*\))?[^()]*\)\s*\.(First|FirstOrDefault|Single|SingleOrDefault|Any|Count|Last|LastOrDefault)\(\s*\)",
      "basse", "CPU", "Where(...).First()/Any()/Count() : double passage",
      "Passer le prédicat directement : First(pred), Any(pred), Count(pred)."),
    R("CS-TOLIST-PREMATURE", "cs", r"\.(ToList|ToArray)\(\)\s*\.(Where|Select|First|FirstOrDefault|Any|Count|OrderBy|Take|Skip)\(",
      "moyenne", "mémoire+BDD", "ToList()/ToArray() prématuré (matérialise tout, voire charge toute la table en mémoire)",
      "Composer la requête puis matérialiser à la fin ; sur EF Core, filtrer côté base."),
    R("CS-EF-SANS-NOTRACKING", "cs", r"\.(ToList|ToListAsync|ToArray|ToArrayAsync)\(", "basse", "mémoire",
      "Lecture EF Core potentiellement suivie par le change tracker",
      "AsNoTracking() pour les lectures seules ; projeter avec Select() les seules colonnes utiles.",
      sauf=r"AsNoTracking|Select\("),
    R("CS-EXCEPTION-CONTROLE", "cs", r"catch\s*\(\s*(FormatException|InvalidCastException|KeyNotFoundException|OverflowException)",
      "moyenne", "CPU", "Exception utilisée comme contrôle de flux (très coûteux)",
      "int.TryParse / Dictionary.TryGetValue / as + test de null."),
    R("CS-LOG-INTERPOLATION", "cs", r"\.Log(Trace|Debug|Information|Warning)\(\s*\$\"", "basse", "CPU+mémoire",
      "Message de log interpolé : chaîne construite même si le niveau est désactivé",
      "Message template (\"Utilisateur {Id}\", id) ou LoggerMessage source-généré."),
    R("CS-GC-COLLECT", "cs", r"GC\.Collect\(", "moyenne", "CPU", "Appel explicite au ramasse-miettes",
      "Supprimer : laisser le GC décider ; corriger la cause des allocations."),
    R("CS-STRING-FORMAT-BOUCLE", "cs", r"string\.(Format|Concat)\(|\.ToUpper\(\)|\.ToLower\(\)", "basse", "CPU+mémoire",
      "Allocation de chaîne à chaque itération (Format/ToUpper/ToLower)",
      "string.Equals(a, b, StringComparison.OrdinalIgnoreCase), Span<char>, ou formatage hors boucle.", boucle=True),
    R("CS-LIST-SANS-CAPACITE-BOUCLE", "cs", r"new (List|Dictionary|HashSet|StringBuilder)<?[^>(]*>?\(\s*\)", "basse", "mémoire",
      "Collection créée dans une boucle (réallocations successives)",
      "Créer hors boucle et Clear(), ou fixer la capacité initiale.", boucle=True),
    R("CS-ENUM-MULTIPLE", "cs", r"IEnumerable<[^>]+>\s+\w+\s*=\s*[^;]*\.(Where|Select)\(", "basse", "CPU",
      "IEnumerable différé : risque d'énumérations multiples (requête rejouée)",
      "Matérialiser une fois (ToList) si la séquence est parcourue plusieurs fois."),

    # ---------------- Java / Kotlin ----------------
    R("JAVA-BOXING", "java", r"new (Integer|Long|Double|Float|Boolean|Short|Byte|Character)\(", "basse", "mémoire",
      "Boxing explicite (constructeur déprécié, allocation inutile)", "Integer.valueOf(...) ou type primitif."),
    R("JAVA-STREAM-SIZE", "java,kt", r"\.size\(\)\s*(==|>|!=)\s*0|\.length\(\)\s*==\s*0", "basse", "CPU",
      "size()==0 au lieu de isEmpty()", "isEmpty() (O(1) garanti sur toutes les collections)."),
    R("JAVA-STREAM-COUNT", "java,kt", r"\.filter\([^)]*\)\s*\.(count|findFirst)\(\)\s*(>|!=|\.isPresent)", "basse", "CPU",
      "filter().count()>0 : parcours complet", "anyMatch(pred) (court-circuit)."),
    R("JAVA-AUTOBOXING-COLLECTION", "java", r"List<(Integer|Long|Double)>\s+\w+\s*=\s*new ArrayList", "basse", "mémoire",
      "Collection de types boxés (×4 mémoire, pression GC)", "Tableaux primitifs ou IntStream / bibliothèques primitives."),
    R("KT-SEQUENCE", "kt", r"\.(filter|map)\s*\{[^}]*\}\s*\.(filter|map|first|take)\s*[\{(]", "basse", "mémoire",
      "Chaîne d'opérations sur List (liste intermédiaire à chaque étape)", "asSequence() pour les gros volumes."),

    # ---------------- JavaScript / TypeScript ----------------
    R("JS-AWAIT-BOUCLE", "js", r"\bawait\b", "moyenne", "réseau+latence",
      "await séquentiel dans une boucle (pas de parallélisme, durée = somme)",
      "Promise.all / Promise.allSettled (par paquets bornés) ou endpoint de lot.", boucle=True,
      sauf=r"for\s+await|Promise\.(all|allSettled|race|any)|setTimeout|sleep|delay|attendre|pause|\.read\(\)"),
    R("JS-FOREACH-ASYNC", "js", r"\.forEach\(\s*async\b", "moyenne", "réseau",
      "forEach(async …) : promesses non attendues, rafale de requêtes simultanées",
      "for…of + await (séquentiel) ou Promise.all(liste.map(async …)) borné."),
    R("JS-DOM-BOUCLE", "js", r"document\.(querySelector(All)?|getElementById|getElementsBy\w+)\(", "moyenne", "CPU",
      "Requête DOM à chaque itération", "Mettre l'élément en cache hors de la boucle.", boucle=True),
    R("JS-LAYOUT-THRASHING", "js", r"\.(offset(Width|Height|Top|Left)|client(Width|Height)|scroll(Top|Height)|getBoundingClientRect\(|getComputedStyle\()",
      "haute", "CPU", "Lecture de layout dans une boucle (reflow forcé à chaque tour)",
      "Lire toutes les mesures d'abord, écrire ensuite (ou requestAnimationFrame / ResizeObserver).", boucle=True),
    R("JS-DOM-ECRITURE-BOUCLE", "js", r"\.innerHTML\s*\+=|\.appendChild\(|\.insertAdjacentHTML\(", "moyenne", "CPU",
      "Modification du DOM à chaque itération (reflows multiples)",
      "Construire un DocumentFragment ou une chaîne, puis insérer une seule fois.", boucle=True),
    R("JS-JSON-CLONE", "js", r"JSON\.parse\(\s*JSON\.stringify\(", "moyenne", "CPU+mémoire",
      "Clonage profond via JSON (sérialisation complète)", "structuredClone(obj) ou copie ciblée."),
    R("JS-SPREAD-ACCUMULATEUR", "js", r"\b(\w+)\s*=\s*[\[{]\s*\.\.\.\1\b", "moyenne", "CPU+mémoire",
      "Copie complète de l'accumulateur à chaque itération (O(n²))",
      "Muter l'accumulateur local (acc.push / acc[k] = v) ou Object.fromEntries.", boucle=True),
    R("JS-REDUCE-SPREAD", "js", r"\.reduce\(.*\.\.\.\s*(acc|a|prev|result|r|obj|o|memo)\b", "moyenne", "CPU+mémoire",
      "reduce avec spread de l'accumulateur (O(n²))", "Muter l'accumulateur ou utiliser Object.fromEntries / Map."),
    R("JS-IMPORT-LOURD", "js", r"""(import\s+\w+\s+from\s+['"](lodash|moment|rxjs)['"]|require\(\s*['"](lodash|moment)['"]\s*\))""",
      "moyenne", "bande passante", "Import complet d'une bibliothèque lourde (bundle gonflé)",
      "Import ciblé (lodash-es/fonction), API native (Intl, Date, Array) ou dayjs/date-fns."),
    R("JS-SETINTERVAL", "js", r"\bsetInterval\(", "basse", "CPU+réseau", "Minuterie périodique (scrutation possible)",
      "Vérifier : événement/WebSocket/SSE plutôt que polling ; clearInterval au démontage ; pause si onglet caché."),
    R("JS-ALLOC-BOUCLE-RENDU", "js", r"new (THREE\.)?(Vector[234]|Matrix[34]|Quaternion|Euler|Color|Box3|Sphere|Raycaster|Float32Array|Array)\(",
      "moyenne", "CPU+mémoire", "Allocation dans une boucle / boucle de rendu (pression GC, saccades)",
      "Pré-allouer hors de la boucle et réutiliser (vecteurs temporaires en champ, .set/.copy).", boucle=True),
    R("JS-GEOMETRIE-BOUCLE", "js", r"new (THREE\.)?(\w+Geometry|Mesh\w*Material|ShaderMaterial|Texture|CanvasTexture)\(",
      "haute", "GPU+mémoire", "Géométrie/matériau/texture créé à chaque itération (draw calls, mémoire GPU)",
      "Partager géométrie et matériau ; InstancedMesh pour les objets répétés ; mergeGeometries pour le statique.", boucle=True,
      sauf=r"\?\?=|useMemo"),
    R("JS-REACT-INLINE-OBJET", "js", r"(style|options|value)=\{\{", "basse", "CPU",
      "Objet littéral recréé à chaque rendu React (re-rendus enfants)",
      "Constante hors composant ou useMemo si l'enfant est mémoïsé."),
    R("JS-EFFECT-SANS-DEPS", "js", r"useEffect\(\s*\(\)\s*=>\s*\{?[^,]*\)\s*;?\s*$", "basse", "CPU+réseau",
      "useEffect sans tableau de dépendances (exécuté à chaque rendu)",
      "Ajouter le tableau de dépendances ; éviter les fetch dans un effet non borné."),

    # ---------------- Python ----------------
    R("PY-RANGE-LEN", "py", r"for\s+\w+\s+in\s+range\(\s*len\(", "basse", "CPU",
      "for i in range(len(x)) : indexation répétée", "for elt in x / enumerate(x) / zip(a, b)."),
    R("PY-APPEND-BOUCLE", "py", r"^\s*\w+\.append\(", "basse", "CPU",
      "append dans une boucle simple", "Compréhension de liste ou générateur (plus rapide, moins d'appels).", boucle=True),
    R("PY-PANDAS-ITER", "py", r"\.(iterrows|itertuples)\(\)|\.apply\(\s*lambda", "haute", "CPU",
      "Itération ligne par ligne sur un DataFrame (×10 à ×1000 plus lent)",
      "Opérations vectorisées pandas/NumPy (colonnes entières, np.where, merge)."),
    R("PY-READLINES", "py", r"\.readlines\(\)|\.read\(\)\.split", "basse", "mémoire",
      "Fichier entièrement chargé en mémoire", "Itérer sur le fichier ligne à ligne (for ligne in f)."),
    R("PY-LISTE-APPARTENANCE", "py", r"\bif\s+\w+\s+(not\s+)?in\s+\w*(list|liste|ids|items|vus|seen)\w*\b", "moyenne", "CPU",
      "Test d'appartenance dans une liste à l'intérieur d'une boucle (O(n²))",
      "Convertir en set() avant la boucle.", boucle=True),
    R("PY-DEEPCOPY", "py", r"copy\.deepcopy\(", "basse", "CPU+mémoire", "deepcopy (coûteux)", "Copie superficielle ciblée ou structures immuables.", boucle=True),
    R("PY-GLOBAL-IMPORT-FONCTION", "py", r"^\s{4,}import\s+(pandas|numpy|tensorflow|torch|matplotlib)", "basse", "CPU",
      "Import lourd à l'intérieur d'une fonction appelée souvent", "Importer au niveau module (ou volontairement paresseux si rare)."),

    # ---------------- PHP ----------------
    R("PHP-COUNT-FOR", "php", r"for\s*\([^;]*;\s*\$\w+\s*<=?\s*(count|sizeof|strlen)\(", "moyenne", "CPU",
      "count()/strlen() réévalué à chaque tour de for", "Calculer la taille une fois avant la boucle."),
    R("PHP-SELECT-STAR", "php", r"SELECT\s+\*", "basse", "BDD+réseau", "SELECT * (colonnes inutiles transférées)",
      "Lister les colonnes utiles.", flags=re.I),

    # ---------------- Go ----------------
    R("GO-DEFER-BOUCLE", "go", r"^\s*defer\s", "moyenne", "mémoire+E/S",
      "defer dans une boucle : ressources libérées seulement en fin de fonction",
      "Extraire le corps dans une fonction ou fermer explicitement.", boucle=True),
    R("GO-APPEND-SANS-CAPACITE", "go", r"\w+\s*:?=\s*\[\]\w+\{\}|var\s+\w+\s+\[\]\w+\s*$", "basse", "mémoire",
      "Slice sans capacité initiale puis append", "make([]T, 0, n) quand n est connu."),

    # ---------------- SQL (dans tout fichier) ----------------
    R("SQL-SELECT-STAR", "sql,cs,java,kt,js,py,go,rb", r"""["'`]\s*SELECT\s+\*\s+FROM|^\s*SELECT\s+\*\s+FROM""", "basse", "BDD+réseau",
      "SELECT * : colonnes inutiles lues et transférées", "Sélectionner uniquement les colonnes utiles.", flags=re.I),
    R("SQL-LIKE-JOKER-DEBUT", "sql,cs,java,kt,js,py,php,go,rb", r"LIKE\s+['\"]%|LIKE\s+'%'\s*\+|LIKE\s+CONCAT\(\s*'%'", "moyenne", "BDD",
      "LIKE '%…' : index inutilisable, parcours complet de table", "Index plein texte / trigramme, ou recherche par préfixe.", flags=re.I),
    R("SQL-FONCTION-WHERE", "sql,cs,java,kt,js,py,php,go,rb", r"WHERE\s+(LOWER|UPPER|YEAR|MONTH|DATE|CAST|SUBSTRING|TRIM)\s*\(", "moyenne", "BDD",
      "Fonction appliquée à une colonne dans WHERE (index ignoré)", "Index fonctionnel, ou réécrire le prédicat sur la valeur (intervalle de dates…).", flags=re.I),
    R("SQL-ORDER-RAND", "sql,cs,java,kt,js,py,php,go,rb", r"ORDER\s+BY\s+(RAND|RANDOM|NEWID)\s*\(", "moyenne", "BDD",
      "ORDER BY RAND() : tri complet de la table", "Échantillonnage (TABLESAMPLE) ou tirage d'identifiants.", flags=re.I),

    # ---------------- HTML / CSS ----------------
    R("HTML-IMG-SANS-LAZY", "html,js", r"<img\b(?![^>]*\bloading=)[^>]*>", "basse", "bande passante",
      "Image sans loading=\"lazy\" (téléchargée même hors écran)", "loading=\"lazy\" + width/height ; formats WebP/AVIF ; srcset."),
    R("HTML-VIDEO-AUTOPLAY", "html,js", r"<video\b[^>]*\bautoplay", "moyenne", "bande passante",
      "Vidéo en lecture automatique", "Lecture au clic, preload=\"none\", poster léger."),
    R("HTML-SCRIPT-BLOQUANT", "html", r"<script\b(?![^>]*\b(async|defer|type=\"module\"))[^>]*\bsrc=", "basse", "CPU",
      "Script bloquant le rendu", "Ajouter defer (ou async)."),
    R("CSS-IMPORT", "css", r"@import\s+url\(\s*['\"]?https?:", "basse", "bande passante",
      "@import distant (requêtes en cascade)", "Auto-héberger, sous-ensemble de police, font-display: swap."),
    R("CSS-ANIMATION-INFINIE", "css,js", r"animation[^;]*\binfinite\b", "basse", "CPU+GPU",
      "Animation infinie (consomme en continu, même invisible)",
      "Limiter, mettre en pause hors écran, respecter prefers-reduced-motion."),
]

INIT_CHAINE = re.compile(r"""\b(\w+)\s*(?::\s*str\s*)?(?::=|=)\s*(?:""|''|``|[Ss]tring\.Empty|f""|f'')\s*;?\s*$""", re.M)
CONCAT_VAR = re.compile(r"\b(\w+)\s*(?:\+=|\.=)")

# Règles dont l'impact n'est fort que dans une boucle de rendu / de jeu
RENDU_SEULEMENT = {"JS-ALLOC-BOUCLE-RENDU", "JS-GEOMETRIE-BOUCLE", "CS-LIST-SANS-CAPACITE-BOUCLE"}

# --------------------------------------------------------------------------
# Détection des boucles
# --------------------------------------------------------------------------
BOUCLE_CLIKE = re.compile(
    r"^\s*(\}\s*)?(for|foreach|while|do)\b\s*(\(|\{|$)|"     # for/foreach/while/do
    r"\bfor\s+\w+(\s*,\s*\w+)?\s*:?=\s*range\b|^\s*for\s*\{|"  # Go
    r"\.(forEach|ForEach|map|flatMap|each|times|reduce|filter|Select|SelectMany|Where|ForAll)\s*\(\s*(async\s*)?(\(?[\w\s,{}\[\]:]*\)?\s*=>|function|\w+\s*->|\{)|"  # callbacks
    r"Parallel\.For(Each)?\s*\(|requestAnimationFrame\(|setAnimationLoop\("
)
# Fonctions appelées à chaque image (boucles de rendu / de jeu)
FONCTION_CHAUDE = re.compile(
    r"^\s*(public\s+|private\s+|protected\s+|static\s+|async\s+|override\s+|void\s+)*"
    r"(function\s+)?(update|Update|FixedUpdate|LateUpdate|animate|animer|tick|render|draw|onFrame|step|loop|boucle|frame|OnGUI)\w*\s*\([^)]*\)\s*(:\s*\w+\s*)?\{"
)
BOUCLE_PY = re.compile(r"^\s*(async\s+)?(for|while)\b.*:\s*(#.*)?$")
BOUCLE_RB = re.compile(r"^\s*(for|while|until)\b|\.(each|map|times|each_with_index|select)\b\s*(do|\{)")


def nettoyer(ligne: str, lang: str) -> str:
    """Retire commentaires de fin de ligne et contenu des chaînes simples (approximation)."""
    if lang in INDENT:
        l = re.sub(r"#.*$", "", ligne)
    else:
        l = re.sub(r"//.*$", "", ligne) if "://" not in ligne else re.sub(r"(?<!:)//.*$", "", ligne)
    return l


def est_commentaire(l: str, lang: str) -> bool:
    s = l.strip()
    if not s:
        return True
    if lang in INDENT:
        return s.startswith("#")
    return s.startswith(("//", "*", "/*", "<!--", "--"))


@dataclass
class Constat:
    regle: str
    severite: str
    ressource: str
    fichier: str
    ligne: int
    code: str
    titre: str
    correctif: str
    en_boucle: bool
    profondeur: int = 0
    contexte: list = field(default_factory=list)


def analyser_fichier(chemin: str, racine: str, lang: str, nb_contexte: int) -> tuple[list, int]:
    try:
        with open(chemin, encoding="utf-8", errors="replace") as f:
            lignes = f.read().splitlines()
    except OSError:
        return [], 0
    regles = [r for r in REGLES if lang in r.langs]
    constats: list[Constat] = []
    # variables initialisées à une chaîne vide dans ce fichier : « x += n'importe quoi » en boucle = concaténation
    vars_chaines = set(INIT_CHAINE.findall("\n".join(lignes)))
    rel = os.path.relpath(chemin, racine)

    pile: list[int] = []     # profondeurs (accolades) ou indentations des boucles ouvertes
    sortes: list[str] = []   # "c" boucle classique, "cb" callback (map/forEach…), "h" fonction de rendu
    profondeur = 0
    attente_corps = ""       # sorte d'une boucle sans accolade : corps sur la ligne suivante
    bloc_commentaire = False

    def empiler(prof_ou_indent, sorte):
        pile.append(prof_ou_indent)
        sortes.append(sorte)

    def depiler():
        pile.pop()
        sortes.pop()

    for i, brute in enumerate(lignes):
        if len(brute) > LIGNE_MAX:
            continue
        s = brute.strip()
        # commentaires de bloc /* ... */
        if lang in C_LIKE or lang in ("css", "sql"):
            if bloc_commentaire:
                if "*/" in s:
                    bloc_commentaire = False
                continue
            if s.startswith("/*") and "*/" not in s:
                bloc_commentaire = True
                continue
        if est_commentaire(brute, lang):
            continue
        code = nettoyer(brute, lang)
        # Texte réellement exécuté à chaque itération sur cette ligne
        texte_boucle = code
        sorte_entete = ""

        # ---- contexte de boucle ----
        if lang in INDENT:
            indent = len(brute) - len(brute.lstrip())
            while pile and indent <= pile[-1]:
                depiler()
            deja = bool(pile)
            ouvre = BOUCLE_PY.match(code) if lang == "py" else BOUCLE_RB.search(code)
            if ouvre:
                sorte_entete = "c"
                empiler(indent, "c")
                if not deja:
                    texte_boucle = ""  # l'en-tête s'exécute une fois
            en_boucle = deja or bool(ouvre)
        else:
            deja = bool(pile) or bool(attente_corps)
            m_chaud = FONCTION_CHAUDE.match(code)
            m = None
            for m in BOUCLE_CLIKE.finditer(code):
                pass
            if m_chaud:
                sorte_entete = "h"
                texte_boucle = code[m_chaud.end():]
            elif m:
                if re.match(r"\s*(\}\s*)?(for|foreach|while)\b", code[m.start():]) and "(" in m.group(0):
                    sorte_entete = "c"
                    # sauter la condition (s'exécute à chaque tour mais n'est pas le corps)
                    j, niveau = code.index("(", m.start()), 0
                    for j in range(j, len(code)):
                        niveau += {"(": 1, ")": -1}.get(code[j], 0)
                        if niveau == 0:
                            break
                    texte_boucle = code[j + 1:]
                else:
                    sorte_entete = "c" if re.match(r"\s*(\}\s*)?(do|for)\b", code[m.start():]) else "cb"
                    texte_boucle = code[m.end():]
            if deja:
                texte_boucle = code
            en_boucle = deja or bool(sorte_entete)
            ouvertures, fermetures = code.count("{"), code.count("}")
            if attente_corps and not sorte_entete:
                if s.startswith("{"):
                    empiler(profondeur, attente_corps)
                attente_corps = ""
            if sorte_entete:
                if "{" in code:
                    avant = code[: code.index("{")]
                    empiler(profondeur + avant.count("{") - avant.count("}"), sorte_entete)
                elif sorte_entete == "c" and not texte_boucle.strip():
                    attente_corps = "c"
            profondeur += ouvertures - fermetures
            while pile and profondeur <= pile[-1]:
                depiler()

        prof = len(pile) + (1 if attente_corps and not pile else 0)

        for r in regles:
            cible = texte_boucle if r.boucle else code
            if r.boucle and not (en_boucle and cible.strip()):
                continue
            if not r.motif.search(cible):
                m_aff = CONCAT_VAR.search(cible) if r.id in ("GEN-STR-CONCAT-BOUCLE", "JS-STR-CONCAT-BOUCLE") else None
                if not (m_aff and m_aff.group(1) in vars_chaines):
                    continue
            if r.sauf and r.sauf.search(code):
                continue
            if r.id == "CS-ASYNC-BLOQUANT" and any("WhenAll" in lignes[k] for k in range(max(0, i - 8), i)):
                continue  # tâche déjà terminée par await Task.WhenAll
            ctx = []
            if nb_contexte:
                a, b = max(0, i - nb_contexte), min(len(lignes), i + nb_contexte + 1)
                ctx = [f"{n + 1}: {lignes[n][:200]}" for n in range(a, b)]
            sev, titre = r.sev, r.titre
            if r.boucle:
                if "h" in sortes or sorte_entete == "h":
                    # exécuté à chaque image (60×/s) : impact maximal
                    sev = {"basse": "moyenne", "moyenne": "haute"}.get(sev, sev)
                    titre += " — boucle de rendu (chaque image)"
                elif r.id in RENDU_SEULEMENT:
                    sev, titre = "basse", titre + " — à la construction (coût ponctuel)"
            constats.append(Constat(r.id, sev, r.ressource, rel, i + 1, s[:200], titre,
                                    r.correctif, en_boucle, prof, ctx))

        # boucles classiques imbriquées sur des collections (pas sur un petit tableau littéral)
        if sorte_entete == "c" and lang not in ("html", "css", "sql") and sortes.count("c") >= 2 \
                and not re.search(r"(of|in)\s*\[|range\(\s*\d+\s*\)|<\s*\d+\s*;", code):
            constats.append(Constat("GEN-BOUCLES-IMBRIQUEES", "basse", "CPU", rel, i + 1, s[:200],
                                    "Boucles imbriquées (complexité O(n²) ou plus)",
                                    "Vérifier les volumes ; indexer (Map/Set/dict) ou trier+fusionner pour revenir en O(n).",
                                    True, sortes.count("c")))

    # dédoublonnage : une même ligne + même règle
    vus, uniques = set(), []
    for c in constats:
        k = (c.regle, c.ligne)
        if k not in vus:
            vus.add(k)
            uniques.append(c)
    return uniques, len(lignes)


def fichiers_lourds(chemin: str, racine: str) -> Constat | None:
    ext = os.path.splitext(chemin)[1].lower()
    for exts, (seuil, nature) in LOURDS.items():
        if ext in exts:
            try:
                taille = os.path.getsize(chemin)
            except OSError:
                return None
            if taille > seuil:
                return Constat("ASSET-LOURD", "moyenne" if taille < 4 * seuil else "haute", "bande passante",
                               os.path.relpath(chemin, racine), 0, f"{taille / 1024:.0f} Ko",
                               f"Fichier {nature} lourd ({taille / 1024:.0f} Ko, seuil {seuil // 1024} Ko)",
                               "Compresser/redimensionner (WebP/AVIF, vidéo H.265/AV1, WOFF2, glTF meshopt), charger à la demande.",
                               False)
    return None


def parcourir(racine: str, langs_filtre: set | None, nb_contexte: int, sans_tests: bool = False):
    constats, stats = [], {"fichiers": 0, "lignes": 0, "par_langage": {}}
    fichiers = [racine] if os.path.isfile(racine) else None
    base = os.path.dirname(racine) if fichiers else racine
    if fichiers is None:
        fichiers = []
        for dossier, sous, noms in os.walk(racine):
            sous[:] = [d for d in sous if d not in DOSSIERS_IGNORES and not d.startswith(".")]
            fichiers.extend(os.path.join(dossier, n) for n in noms)
    for chemin in sorted(fichiers):
        nom = os.path.basename(chemin)
        relatif = os.path.relpath(chemin, base).replace(os.sep, "/")
        if CHEMINS_TIERS.search(relatif) or FICHIERS_TIERS.match(nom):
            continue
        if sans_tests and CHEMINS_TESTS.search(relatif):
            continue
        ext = os.path.splitext(nom)[1].lower()
        lourd = fichiers_lourds(chemin, base)
        if lourd:
            constats.append(lourd)
            continue
        lang = EXTENSIONS.get(ext)
        if not lang or (langs_filtre and lang not in langs_filtre):
            continue
        if ".min." in nom or nom.endswith((".d.ts", ".map")):
            continue
        try:
            if os.path.getsize(chemin) > TAILLE_MAX_SOURCE:
                continue
        except OSError:
            continue
        cs, n = analyser_fichier(chemin, base, lang, nb_contexte)
        constats.extend(cs)
        stats["fichiers"] += 1
        stats["lignes"] += n
        stats["par_langage"][lang] = stats["par_langage"].get(lang, 0) + 1
    return constats, stats


# --------------------------------------------------------------------------
# Sortie
# --------------------------------------------------------------------------
def rapport_md(constats, stats, racine, maxi):
    out = []
    par_sev = {s: [c for c in constats if c.severite == s] for s in ("haute", "moyenne", "basse")}
    out.append(f"# GreenScan — {racine}\n")
    out.append(f"{stats['fichiers']} fichiers source, {stats['lignes']} lignes analysées "
               f"({', '.join(f'{k}: {v}' for k, v in sorted(stats['par_langage'].items()))}).\n")
    out.append(f"**{len(constats)} constats** — haute : {len(par_sev['haute'])}, moyenne : {len(par_sev['moyenne'])}, basse : {len(par_sev['basse'])}.\n")
    # économie de contexte (argument « coût en tokens »)
    lignes_ctx = min(stats["lignes"], sum(max(15, len(c.contexte)) for c in constats))  # ~15 lignes relues autour de chaque constat
    if stats["lignes"]:
        out.append(f"Contexte à relire par l'IA : ~{lignes_ctx} lignes au lieu de {stats['lignes']} "
                   f"(≈ {lignes_ctx * 12:,} tokens au lieu de ≈ {stats['lignes'] * 12:,}, soit "
                   f"{100 * (1 - lignes_ctx / max(1, stats['lignes'])):.0f} % d'économie de lecture).\n".replace(",", " "))
    regles = {}
    for c in constats:
        regles[c.regle] = regles.get(c.regle, 0) + 1
    out.append("\n## Répartition par règle\n\n| Règle | Nb |\n|---|---|")
    for k, v in sorted(regles.items(), key=lambda kv: -kv[1]):
        out.append(f"| {k} | {v} |")
    n = 0
    for sev in ("haute", "moyenne", "basse"):
        if not par_sev[sev]:
            continue
        out.append(f"\n## Sévérité {sev}\n")
        for c in par_sev[sev]:
            if n >= maxi:
                out.append(f"\n… {len(constats) - n} constats supplémentaires (augmenter --max ou filtrer avec --min).")
                return "\n".join(out)
            n += 1
            loc = f"{c.fichier}:{c.ligne}" if c.ligne else c.fichier
            boucle = f" · boucle ×{c.profondeur}" if c.en_boucle and c.profondeur else ""
            out.append(f"- **[{c.regle}]** `{loc}` — {c.titre} ({c.ressource}{boucle})")
            out.append(f"  - code : `{c.code.replace('`', 'ˋ')}`")
            out.append(f"  - correctif : {c.correctif}")
            if c.contexte:
                out.append("  ```\n  " + "\n  ".join(x.replace("```", "ˋˋˋ") for x in c.contexte) + "\n  ```")
    return "\n".join(out)


def main():
    p = argparse.ArgumentParser(description="Pré-filtre statique des structures de code énergivores (GreenSkill).")
    p.add_argument("chemin", nargs="?", default=".")
    p.add_argument("--format", choices=["md", "json"], default="md")
    p.add_argument("--min", choices=list(SEV_ORDRE), default="basse", help="sévérité minimale")
    p.add_argument("--lang", help="filtre de langages : cs,java,kt,js,py,php,go,rb,sql,html,css")
    p.add_argument("--max", type=int, default=150, help="nombre max de constats détaillés (md)")
    p.add_argument("--contexte", type=int, default=0, help="lignes de contexte autour de chaque constat")
    p.add_argument("--sans-tests", action="store_true", help="ignorer les dossiers et fichiers de tests")
    p.add_argument("--regles", action="store_true", help="lister les règles et quitter")
    a = p.parse_args()

    if a.regles:
        for r in REGLES:
            print(f"{r.id:32} {r.sev:8} {','.join(sorted(r.langs)):28} {r.titre}")
        print(f"{'GEN-BOUCLES-IMBRIQUEES':32} {'moyenne':8} {'tous':28} Boucles imbriquées (≥3 niveaux de contexte)")
        print(f"{'ASSET-LOURD':32} {'moyenne':8} {'fichiers':28} Image/vidéo/police/modèle 3D lourd")
        return
    racine = os.path.abspath(a.chemin)
    if not os.path.exists(racine):
        sys.exit(f"Chemin introuvable : {racine}")
    langs = set(a.lang.split(",")) if a.lang else None
    constats, stats = parcourir(racine, langs, a.contexte, a.sans_tests)
    constats = [c for c in constats if SEV_ORDRE[c.severite] >= SEV_ORDRE[a.min]]
    constats.sort(key=lambda c: (-SEV_ORDRE[c.severite], c.fichier, c.ligne))
    if a.format == "json":
        print(json.dumps({"racine": racine, "stats": stats, "constats": [asdict(c) for c in constats]},
                         ensure_ascii=False, indent=1))
    else:
        print(rapport_md(constats, stats, racine, a.max))


if __name__ == "__main__":
    main()
