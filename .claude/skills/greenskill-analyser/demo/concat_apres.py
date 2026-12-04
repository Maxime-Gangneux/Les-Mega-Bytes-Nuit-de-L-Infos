# Démo : même résultat avec join (après)
lignes = [f"commande-{i};{i * 3.5}" for i in range(20_000)]
csv = "\n".join(lignes) + "\n"
print(len(csv))
