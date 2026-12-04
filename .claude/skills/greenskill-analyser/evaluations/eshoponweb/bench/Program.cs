// Micro-benchmark GreenSkill sur eShopOnWeb : reproduit le code avant / après correctif.
using System.Diagnostics;
using System.Net;
using System.Text;
using Microsoft.Extensions.DependencyInjection;

var mode = args[0];
var n = args.Length > 1 ? int.Parse(args[1]) : 500;
const string Url = "http://127.0.0.1:5099/catalog-items";

switch (mode)
{
    case "serveur": Serveur(); break;
    case "http-avant": await HttpAvant(n); break;
    case "http-apres": await HttpApres(n); break;
    case "lookup-avant": Lookup(n, avant: true); break;
    case "lookup-apres": Lookup(n, avant: false); break;
}

// Serveur HTTP local avec keep-alive, renvoie un JSON de catalogue (~3 Ko) comme l'API eShop.
static void Serveur()
{
    var corps = Encoding.UTF8.GetBytes("{\"catalogItems\":[" + string.Join(",",
        Enumerable.Range(1, 12).Select(i => $"{{\"id\":{i},\"name\":\"{(i == 1 ? ".NET Bot Black Sweatshirt" : "Article " + i)}\",\"description\":\"Lorem ipsum dolor sit amet consectetur\",\"price\":19.5,\"pictureUri\":\"/images/products/{i}.png\",\"catalogTypeId\":2,\"catalogBrandId\":2}}")) + "]}");
    var l = new HttpListener();
    l.Prefixes.Add("http://127.0.0.1:5099/");
    l.Start();
    Console.WriteLine("pret");
    var ports = new HashSet<int>();
    while (true)
    {
        var c = l.GetContext();
        if (c.Request.Url!.AbsolutePath == "/stats")
        {
            var r = Encoding.UTF8.GetBytes(ports.Count.ToString());
            ports.Clear();
            c.Response.OutputStream.Write(r);
            c.Response.Close();
            continue;
        }
        ports.Add(c.Request.RemoteEndPoint.Port);
        c.Response.ContentType = "application/json";
        c.Response.ContentLength64 = corps.Length;
        c.Response.OutputStream.Write(corps);
        c.Response.Close();
    }
}

// AVANT (ApiHealthCheck d'origine) : new HttpClient() à chaque vérification, réponse non libérée.
static async Task HttpAvant(int n)
{
    int ok = 0;
    for (int i = 0; i < n; i++)
    {
        var client = new HttpClient();
        var response = await client.GetAsync(Url);
        var pageContents = await response.Content.ReadAsStringAsync();
        if (pageContents.Contains(".NET Bot Black Sweatshirt")) ok++;
    }
    Console.WriteLine($"ok={ok}");
}

// APRÈS : client issu d'IHttpClientFactory (pool de connexions partagé), réponse libérée.
static async Task HttpApres(int n)
{
    var services = new ServiceCollection();
    services.AddHttpClient();
    using var sp = services.BuildServiceProvider();
    var fabrique = sp.GetRequiredService<IHttpClientFactory>();
    int ok = 0;
    for (int i = 0; i < n; i++)
    {
        var client = fabrique.CreateClient();
        using var response = await client.GetAsync(Url);
        var pageContents = await response.Content.ReadAsStringAsync();
        if (pageContents.Contains(".NET Bot Black Sweatshirt")) ok++;
    }
    Console.WriteLine($"ok={ok}");
}

// Association marque/type : FirstOrDefault par article (avant) vs dictionnaires (après).
static void Lookup(int nbArticles, bool avant)
{
    var nbMarques = Math.Max(5, nbArticles / 10);
    var marques = Enumerable.Range(1, nbMarques).Select(i => new Ref(i, "Marque " + i)).ToList();
    var types = Enumerable.Range(1, nbMarques).Select(i => new Ref(i, "Type " + i)).ToList();
    var rnd = new Random(42);
    var articles = Enumerable.Range(1, nbArticles).Select(i => new Article(rnd.Next(1, nbMarques + 1), rnd.Next(1, nbMarques + 1))).ToList();
    int repetitions = Math.Max(1, 20_000_000 / (nbArticles * nbMarques));
    var sw = Stopwatch.StartNew();
    long alloc0 = GC.GetAllocatedBytesForCurrentThread();
    for (int r = 0; r < repetitions; r++)
    {
        if (avant)
        {
            foreach (var a in articles)
            {
                a.Marque = marques.FirstOrDefault(b => b.Id == a.MarqueId)?.Nom;
                a.Type = types.FirstOrDefault(t => t.Id == a.TypeId)?.Nom;
            }
        }
        else
        {
            var nm = new Dictionary<int, string>(marques.Count);
            foreach (var b in marques) nm.TryAdd(b.Id, b.Nom);
            var nt = new Dictionary<int, string>(types.Count);
            foreach (var t in types) nt.TryAdd(t.Id, t.Nom);
            foreach (var a in articles)
            {
                a.Marque = nm.GetValueOrDefault(a.MarqueId);
                a.Type = nt.GetValueOrDefault(a.TypeId);
            }
        }
    }
    sw.Stop();
    long alloc = GC.GetAllocatedBytesForCurrentThread() - alloc0;
    Console.WriteLine($"{(avant ? "avant" : "apres")};{nbArticles};{nbMarques};{sw.Elapsed.TotalMicroseconds / repetitions:F2};{alloc / repetitions}");
}

record Ref(int Id, string Nom);
class Article(int marqueId, int typeId)
{
    public int MarqueId { get; } = marqueId;
    public int TypeId { get; } = typeId;
    public string? Marque { get; set; }
    public string? Type { get; set; }
}
