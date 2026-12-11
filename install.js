if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js');
  });
}


let deferredPrompt;
const btnInstall = document.getElementById('btnInstallerApp');

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
});

if (btnInstall) {
  btnInstall.addEventListener('click', async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
    } else {
      alert("Pour installer l'application :\n\n• Sur Android / PC (Chrome ou Edge) : clique sur le menu (⋮) en haut à droite puis sur « Installer l'application » ou « Ajouter à l'écran d'accueil ».\n\n• Sur iPhone (Safari) : appuie sur Partager puis sur « Sur l'écran d'accueil ».");
    }
  });
}
