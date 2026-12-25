const { chromium } = require("playwright");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage();
    await p.emulateMedia({ media: "print" });
    for (const lang of ["ca", "en", "es"])
      for (const suffix of ["", "-press", "-bw"]) {
        const base = "kit-" + lang + suffix;
        await p.goto(
          pathToFileURL(path.resolve(__dirname, base + ".html")).href,
        );
        const count = await p.evaluate(async () => {
          await Promise.all([...document.images].map(img=>img.decode()));
          return document.images.length;
        });
        if (count!==50) throw Error("Expected 50 project photos");
        const issues = await p.evaluate(() =>
          Array.from(document.querySelectorAll("section,article"))
            .filter(
              (e) =>
                e.scrollWidth > e.clientWidth + 1 ||
                e.scrollHeight > e.clientHeight + 1 ||
                (e.querySelector(":scope > b")?.textContent &&
                  e.querySelector("p").getBoundingClientRect().bottom >
                    e.querySelector("b").getBoundingClientRect().top),
            )
            .map((e) => e.innerText.slice(0, 40)),
        );
        console.log(base, issues);
        if (issues.length) process.exitCode = 1;
        await p.pdf({
          path: path.resolve(process.argv[2], "print", base + ".pdf"),
          printBackground: true,
          preferCSSPageSize: true,
        });
      }
    for (const lang of ["ca", "en", "es"]) {
      const file = path.resolve(process.argv[2], "guide-" + lang + ".html");
      await p.goto(pathToFileURL(file).href);
      // Relative links would become absolute paths on this Mac.
      await p.evaluate(() =>
        document
          .querySelectorAll('a:not([href^="#"])')
          .forEach((a) => {
            a.append(" (" + a.getAttribute("href") + ")");
            a.removeAttribute("href");
          }),
      );
      await p.pdf({
        path: file.replace(".html", ".pdf"),
        printBackground: true,
        preferCSSPageSize: true,
      });
    }
  } finally {
    await b.close();
  }
})();
