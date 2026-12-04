// Exemple volontairement énergivore (Go)
func lire(chemins []string) string {
	s := ""
	for _, c := range chemins {
		f, _ := os.Open(c)                                   // ATTENDU GEN-FICHIER-BOUCLE
		defer f.Close()                                      // ATTENDU GO-DEFER-BOUCLE
		s += c + "\n"                                        // ATTENDU GEN-STR-CONCAT-BOUCLE
	}
	return s
}
