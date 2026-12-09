const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Statische Dateien aus dem aktuellen Ordner ausliefern
app.use(express.static(path.join(__dirname)));

// Alle unbekannten Routen auf die Startseite umleiten (optional)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`WonderBuild läuft auf Port ${PORT}`);
});
