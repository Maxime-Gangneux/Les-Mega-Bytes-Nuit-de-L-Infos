# Démo : recherche linéaire dans une boucle O(n²) (avant)
clients = list(range(0, 40_000, 2))
commandes = list(range(20_000))
print(sum(1 for c in commandes if c in clients))
