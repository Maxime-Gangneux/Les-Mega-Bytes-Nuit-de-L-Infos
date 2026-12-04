# Mesurer le gain (avant / après)

Principe : **même machine, même jeu de données, plusieurs exécutions, médiane**, machine au repos
(pas de compilation/navigateur en parallèle), mode Release/production. Toujours vérifier que la
sortie est identique avant/après.

## 1. Outil générique fourni : `scripts/mesurer.py`
```bash
python3 scripts/mesurer.py --avant "<cmd>" --apres "<cmd>" -n 10 --chauffe 2 --json mesure.json
```
- Temps réel, temps CPU (utilisateur + système) **du processus mesuré** (`os.wait4`), mémoire max (RSS).
- Énergie : compteurs **RAPL** (Intel/AMD, `/sys/class/powercap/*/energy_uj`) si lisibles — c'est l'énergie
  du package CPU entier (bruit des autres processus : multiplier les exécutions). Sinon estimation
  `temps CPU × --watts-coeur` (10 W par défaut, hypothèse à annoncer).
- Rendre RAPL lisible (Linux, temporaire) : `sudo chmod a+r /sys/class/powercap/intel-rapl:*/energy_uj`.

## 2. Micro-benchmarks par langage (pour isoler une fonction)
| Langage | Outil | Point clé |
|---|---|---|
| C# | **BenchmarkDotNet** | `[MemoryDiagnoser]` → allocations par appel ; `dotnet run -c Release` |
| Java | **JMH** | chauffe JIT obligatoire ; `-prof gc` pour les allocations |
| JS/TS | tinybench, mitata, `console.time` ; `node --cpu-prof` | éviter l'élimination de code mort |
| Python | `timeit`, `pytest-benchmark` ; `tracemalloc`/`memray` | `python -X importtime` pour le démarrage |
| PHP | `hrtime(true)`, phpbench ; Xdebug/Blackfire profiler | OPcache activé comme en prod |
| Go | `go test -bench . -benchmem` | `allocs/op` |
| SQL | `EXPLAIN ANALYZE` | lignes lues, temps, type de parcours |

Exemple BenchmarkDotNet minimal :
```csharp
[MemoryDiagnoser]
public class Concat {
    private readonly string[] _l = Enumerable.Range(0, 10_000).Select(i => $"l{i}").ToArray();
    [Benchmark(Baseline = true)] public string Avant() { var s = ""; foreach (var x in _l) s += x; return s; }
    [Benchmark] public string Apres() { var sb = new StringBuilder(); foreach (var x in _l) sb.Append(x); return sb.ToString(); }
}
// BenchmarkRunner.Run<Concat>();
```

## 3. Énergie et carbone (outils externes)
- **Scaphandre** (Hubblo) : puissance par processus via RAPL, export Prometheus/JSON.
- **CodeCarbon** : énergie + CO₂ d'un programme Python (décorateur ou `codecarbon monitor`).
- **Green Metrics Tool** (Green Coding Solutions) : mesure complète d'un scénario conteneurisé.
- `perf stat -e power/energy-pkg/ <cmd>` (Linux, droits requis).
- Web : Lighthouse, EcoIndex, **co2.js** (octets → CO₂e).

## 4. Convertir en impact
- Énergie par exécution (J) × exécutions par jour → Wh/jour → kWh/an.
- CO₂e = kWh × intensité du mix (France ≈ 50–60 gCO₂e/kWh en ACV, Europe ≈ 250, monde ≈ 475 ;
  annoncer la source utilisée).
- Côté web : Ko économisés × visites ; temps CPU client économisé × visites.

## 5. Pièges
- Mesurer en Debug, ou sans chauffe (JIT .NET/Java, cache disque) → résultats faux.
- Une seule exécution → bruit ; donner médiane et écart-type.
- Optimiser un code froid (exécuté une fois par mois) : gain réel ≈ 0, le dire.
- Le gain relatif (−99 %) impressionne mais c'est le **gain absolu × fréquence** qui compte.
- Les estimations (W par cœur, Wh par token) sont des hypothèses : toujours les afficher.
