import { chromium } from "playwright";

const errors = [];
const failed = [];
const glbResponses = [];
const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"]
});
try {
  const page = await browser.newPage({ viewport: { width: 393, height: 873 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("requestfailed", request => failed.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on("response", response => {
    if (response.url().endsWith(".glb")) glbResponses.push({ url: response.url(), status: response.status() });
  });

  const response = await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle", timeout: 60000 });
  if (!response?.ok()) throw new Error("Página inicial não respondeu com sucesso.");
  try {
    await page.waitForSelector("#stage canvas", { timeout: 15000 });
  } catch (error) {
    const diagnostics = await page.evaluate(() => ({
      title: document.title,
      stageExists: !!document.querySelector("#stage"),
      stageHtml: document.querySelector("#stage")?.innerHTML?.slice(0, 1200),
      loadingText: document.querySelector("#stageLoading")?.textContent,
      scripts: [...document.scripts].map(script => script.src || script.textContent?.slice(0, 160))
    }));
    throw new Error("Canvas 3D ausente. Diagnóstico: " + JSON.stringify({ diagnostics, errors, failed }) + " | " + error.message);
  }
  await page.waitForFunction(() => {
    const canvas = document.querySelector("#stage canvas");
    return canvas && canvas.width > 0 && canvas.height > 0;
  }, { timeout: 15000 });
  await page.waitForTimeout(5000);

  const initial = await page.locator("#stage canvas").count();
  if (initial !== 1) throw new Error("Canvas 3D não foi criado corretamente.");

  await page.locator('.category-tab[data-tab="top"]').click();
  for (const value of ["tee", "hoodie"]) {
    await page.locator('.choice-card[data-key="top"][data-value="' + value + '"]').click();
    await page.waitForTimeout(800);
  }
  await page.locator('.category-tab[data-tab="bottom"]').click();
  for (const value of ["shorts", "skirt", "pants"]) {
    await page.locator('.choice-card[data-key="bottom"][data-value="' + value + '"]').click();
    await page.waitForTimeout(500);
  }
  await page.locator('.category-tab[data-tab="glasses"]').click();
  await page.locator('.choice-card[data-key="glasses"][data-value="round"]').click();
  await page.locator('.category-tab[data-tab="hat"]').click();
  await page.locator('.choice-card[data-key="hat"][data-value="beanie"]').click();
  await page.locator("#saveBtn").click();
  const saveMessage = await page.locator("#saveMessage").textContent();
  if (!saveMessage?.includes("salvo")) throw new Error("Salvar personagem não confirmou.");

  const layout = await page.evaluate(() => ({
    viewport: innerWidth,
    document: document.documentElement.scrollWidth,
    canvas: !!document.querySelector("#stage canvas"),
    canvasWidth: document.querySelector("#stage canvas")?.clientWidth
  }));
  if (layout.document > layout.viewport + 2) throw new Error("Há rolagem horizontal no layout mobile.");

  if (glbResponses.length < 10) throw new Error("Os modelos GLB modulares esperados não foram carregados. Respostas: " + JSON.stringify(glbResponses));
  const glbFailures = glbResponses.filter(item => item.status < 200 || item.status >= 300);
  if (glbFailures.length) throw new Error("Um ou mais GLBs responderam com erro HTTP.");
  const seriousErrors = errors.filter(message => !/favicon/i.test(message));
  if (seriousErrors.length) throw new Error("Erros no navegador: " + seriousErrors.join(" | "));
  if (failed.length) throw new Error("Requisições falharam: " + JSON.stringify(failed));

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.locator("#stage").screenshot({ path: "/tmp/family-character-studio-mobile.png" });
  console.log(JSON.stringify({ result: "PASS", viewport: "393x873", canvas: initial, glbResponses, layout, saveMessage, screenshot: "/tmp/family-character-studio-mobile.png", visualTarget: "continuous-waist-and-fuller-trouser-mesh-v3" }, null, 2));
} finally {
  await browser.close();
}
