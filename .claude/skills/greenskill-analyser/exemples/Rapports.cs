// Exemple volontairement énergivore (C#, suite)
public class Rapports {
    private readonly ILogger _logger;
    public void Generer(List<Ligne> lignes, string filtre) {
        _logger.LogInformation($"Génération de {lignes.Count} lignes"); // ATTENDU CS-LOG-INTERPOLATION
        var premiere = lignes.Where(l => l.Actif).First();        // ATTENDU CS-LINQ-WHERE-TERMINAL
        foreach (var l in lignes) {
            if (l.Nom.ToLower() == filtre.ToLower()) { }          // ATTENDU CS-STRING-FORMAT-BOUCLE
            var tampon = new List<string>();                      // ATTENDU CS-LIST-SANS-CAPACITE-BOUCLE
            var json = JsonSerializer.Serialize(l);               // ATTENDU GEN-JSON-BOUCLE
        }
        GC.Collect();                                             // ATTENDU CS-GC-COLLECT
        string resultat = "";
        for (int i = 0; i < lignes.Count; i++)
            resultat += lignes[i].Nom;                            // ATTENDU GEN-STR-CONCAT-BOUCLE
    }
}
