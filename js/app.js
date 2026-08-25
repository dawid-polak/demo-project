/* app.js — punkt startowy aplikacji */
(function () {
  Storage.load(); // przy pierwszym uruchomieniu tworzy dane demonstracyjne
  Theme.start();

  document.getElementById("menuToggle").addEventListener("click", function () {
    document.getElementById("sidebar").classList.toggle("open");
  });

  Router.start();
})();
