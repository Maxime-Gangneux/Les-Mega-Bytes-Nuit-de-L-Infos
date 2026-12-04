<?php
// Exemple volontairement énergivore (PHP)
for ($i = 0; $i < count($produits); $i++) {                  // ATTENDU PHP-COUNT-FOR
    $r = mysqli_query($db, "SELECT * FROM stock WHERE id=" . $produits[$i]); // ATTENDU GEN-BDD-BOUCLE + PHP-SELECT-STAR
}
