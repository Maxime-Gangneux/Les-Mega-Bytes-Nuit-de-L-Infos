# Démo : concaténation dans une boucle (avant)
lignes = [f"commande-{i};{i * 3.5}" for i in range(20_000)]
csv = ""
for l in lignes:
    csv = csv + l + "\n"
print(len(csv))
