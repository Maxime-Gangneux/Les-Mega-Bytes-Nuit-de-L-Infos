// Exemple volontairement énergivore (C#) — chaque ligne marquée ATTENDU doit être détectée
using System.Net.Http;
public class Commandes {
    public string Export(List<Commande> commandes, AppDbContext db) {
        string csv = "";
        foreach (var c in commandes) {
            csv += c.Id + ";" + c.Total + "\n";                 // ATTENDU GEN-STR-CONCAT-BOUCLE
            var client = db.Clients.FirstOrDefault(x => x.Id == c.ClientId); // ATTENDU GEN-BDD-BOUCLE
            var http = new HttpClient();                       // ATTENDU CS-HTTPCLIENT-NEW
            var r = http.GetStringAsync("https://api/taux").Result; // ATTENDU GEN-HTTP-BOUCLE + CS-ASYNC-BLOQUANT
            if (Regex.IsMatch(c.Code, "^[A-Z]{3}")) { }        // ATTENDU GEN-REGEX-BOUCLE
        }
        if (commandes.Where(c => c.Total > 100).Count() > 0) { } // ATTENDU CS-LINQ-COUNT
        var liste = db.Commandes.ToList().Where(c => c.Total > 0); // ATTENDU CS-TOLIST-PREMATURE
        try { int.Parse("x"); } catch (FormatException) { }   // ATTENDU CS-EXCEPTION-CONTROLE
        return csv;
    }
}
public class Catalogue {
    public void Nommer(List<Article> articles, List<Marque> marques, AppDbContext _context, IRepository<Prix> _prixRepository) {
        foreach (var a in articles) {
            a.Marque = marques.FirstOrDefault(m => m.Id == a.MarqueId)?.Nom; // ATTENDU GEN-RECHERCHE-LINEAIRE-BOUCLE
            var p = _context.Prix.FirstOrDefault(x => x.ArticleId == a.Id); // ATTENDU GEN-BDD-BOUCLE
            var q = await _prixRepository.GetByIdAsync(a.Id);           // ATTENDU GEN-BDD-BOUCLE
        }
    }
}
