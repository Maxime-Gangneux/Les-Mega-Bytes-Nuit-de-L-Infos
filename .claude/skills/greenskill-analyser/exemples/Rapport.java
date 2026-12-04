// Exemple volontairement énergivore (Java)
public class Rapport {
    String generer(List<Ligne> lignes, Connection cn) throws Exception {
        String s = "";
        for (Ligne l : lignes) {
            s += l.nom + ",";                                      // ATTENDU GEN-STR-CONCAT-BOUCLE
            PreparedStatement ps = cn.prepareStatement("SELECT * FROM prix WHERE id=?"); // ATTENDU GEN-BDD-BOUCLE + SQL-SELECT-STAR
            if (l.code.matches("[0-9]+")) { }                      // ATTENDU GEN-REGEX-BOUCLE
            SimpleDateFormat f = new SimpleDateFormat("yyyy");     // ATTENDU GEN-ALLOC-OUTIL-BOUCLE
        }
        if (lignes.size() == 0) return "";                         // ATTENDU JAVA-STREAM-SIZE
        return s;
    }
}
