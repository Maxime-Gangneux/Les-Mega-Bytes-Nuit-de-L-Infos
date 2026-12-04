// Cas réels rencontrés sur des projets open source : AUCUNE de ces lignes ne doit être signalée.
using Ardalis.Result;
public class CatalogueService {
    public async Task<List<Article>> Lister() {
        var tMarques = _marques.Lister();
        var tArticles = _http.Get<List<Article>>("articles");
        await Task.WhenAll(tMarques, tArticles);
        var marques = tMarques.Result;
        var articles = tArticles.Result;
        foreach (var mot in mots) {
            var i = texte.IndexOf('}', debut);
            if (format.Contains(unite.Symbole, StringComparison.OrdinalIgnoreCase)) { }
            var k = mot.AsSpan().IndexOf("x".AsSpan(), StringComparison.Ordinal);
        }
        builder.Services.AddScoped(sp => new HttpClient { BaseAddress = new Uri(adresse) });
        return articles;
    }
}
public class Spec : Specification<Article> {
    public Spec(params int[] ids) { Query.Where(c => ids.Contains(c.Id)); }   // traduit en SQL IN (...)
}
