const fs = require("fs");
const path = require("path");

const escapeHtml = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[ch]));

const slugify = (value) => String(value || "").toLowerCase()
  .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

module.exports = (req, res) => {
  try {
    const rawSlug = String((req.query && req.query.slug) || "").toLowerCase().trim();
    if (!/^[a-z0-9-]+$/.test(rawSlug)) {
      res.statusCode = 404;
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.end("<!doctype html><title>Not found | Listotb</title><h1>Page not found</h1><a href='/'>Return to Listotb</a>");
    }

    const dataPath = path.join(process.cwd(), "apps.json");
    const allApps = JSON.parse(fs.readFileSync(dataPath, "utf8"));
    const app = allApps[rawSlug];
    if (!app) {
      res.statusCode = 404;
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.end("<!doctype html><title>App not found | Listotb</title><h1>App not found</h1><a href='/apps/'>Browse the app directory</a>");
    }

    const name = String(app.name || rawSlug);
    const categories = [...new Set(app.categories || [])];
    const roles = [...new Set(app.roles || [])];
    const labels = [...new Set(app.labels || [])];
    const comparisons = Array.isArray(app.comparisons) ? app.comparisons : [];
    const related = [...new Set(app.related || [])];
    const canonical = "https://www.listotb.com/app/" + rawSlug + "/";
    const comparisonNames = [...new Set(comparisons.flatMap((item) => (item.subjects || []).filter((s) => s.toLowerCase() !== name.toLowerCase())))];
    const summary = (comparisonNames.length
      ? "Explore " + name + " and compare it with " + comparisonNames.slice(0, 3).join(", ") + " in the Listotb software directory."
      : "Explore " + name + " in the Listotb software directory, review related tools, and compare your workflow needs before choosing software.").slice(0, 158);
    const title = name + ": Software Profile & Related Alternatives | Listotb";
    const pills = [...categories, ...roles, ...labels].map((item) => '<span class="pill">' + escapeHtml(item) + "</span>").join("");
    const comparisonHtml = comparisons.map((item) => {
      const otherNames = [...new Set([
        ...(item.subjects || []).filter((s) => s.toLowerCase() !== name.toLowerCase()),
        ...(item.alternatives || []).map((a) => a.name).filter((s) => s && s.toLowerCase() !== name.toLowerCase())
      ])];
      const relatedLinks = otherNames.slice(0, 8).map((other) =>
        '<a href="/app/' + escapeHtml(slugify(other)) + '/">' + escapeHtml(other) + "</a>").join(" · ");
      return '<article class="comparison"><span class="eyebrow">' + escapeHtml(item.category || "Software") +
        '</span><h3><a href="/' + escapeHtml(item.slug) + '/">Alternatives to ' + escapeHtml(item.title || name) +
        '</a></h3><p>Related apps: ' + relatedLinks + '</p><a class="text-link" href="/' +
        escapeHtml(item.slug) + '/">Open comparison guide →</a></article>';
    }).join("") || "<p>This profile is part of the Listotb software directory. Related comparison pages will be added as the directory expands.</p>";
    const relatedHtml = related.slice(0, 30).map((item) =>
      '<a class="chip" href="/app/' + escapeHtml(slugify(item)) + '/">' + escapeHtml(item) + "</a>").join("");
    const jsonLd = {
      "@context": "https://schema.org",
      "@graph": [
        {"@type":"WebPage","@id":canonical+"#webpage","url":canonical,"name":title,"description":summary,"isPartOf":{"@id":"https://www.listotb.com/#website"}},
        {"@type":"Article","@id":canonical+"#article","headline":title,"description":summary,"datePublished":"2026-12-07","dateModified":"2026-12-07","mainEntityOfPage":{"@id":canonical+"#webpage"},"author":{"@type":"Organization","name":"Listotb","url":"https://www.listotb.com/"},"publisher":{"@type":"Organization","name":"Listotb","url":"https://www.listotb.com/"}},
        {"@type":"BreadcrumbList","itemListElement":[
          {"@type":"ListItem","position":1,"name":"Home","item":"https://www.listotb.com/"},
          {"@type":"ListItem","position":2,"name":"App directory","item":"https://www.listotb.com/apps/"},
          {"@type":"ListItem","position":3,"name":name,"item":canonical}
        ]}
      ]
    };
    const html = \`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>\${escapeHtml(title)}</title><meta name="description" content="\${escapeHtml(summary)}">
<meta name="keywords" content="\${escapeHtml(name + ", " + categories.join(", ") + ", software, alternatives, app guide")}">
<meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="\${canonical}">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<meta name="theme-color" content="#090b12"><meta property="og:type" content="article"><meta property="og:site_name" content="Listotb">
<meta property="og:title" content="\${escapeHtml(title)}"><meta property="og:description" content="\${escapeHtml(summary)}"><meta property="og:url" content="\${canonical}"><meta property="og:image" content="https://www.listotb.com/assets/og-image.png">
<meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">\${JSON.stringify(jsonLd).replace(/</g,"\\\\u003c")}</script>
<style>
:root{--bg:#080a10;--panel:#111827;--text:#f4f6fb;--muted:#adb7c9;--gold:#e6bd69;--line:rgba(230,189,105,.2);--accent:#f4d58b}*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 80% -10%,rgba(192,145,55,.14),transparent 36%),var(--bg);color:var(--text);font:16px/1.7 Inter,system-ui,-apple-system,Segoe UI,Arial,sans-serif}a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}.wrap{width:min(1050px,calc(100% - 32px));margin:auto}header{border-bottom:1px solid var(--line)}.nav{min-height:72px;display:flex;align-items:center;justify-content:space-between;gap:20px}.brand{display:flex;align-items:center;gap:10px;color:var(--text);font-weight:850;font-size:1.18rem}.brand img{width:39px;height:39px}.navlinks{display:flex;gap:18px;flex-wrap:wrap}.crumbs{padding:20px 0 6px;color:var(--muted);font-size:.88rem}.hero{padding:25px 0 30px}.eyebrow{color:var(--gold);font-size:.74rem;text-transform:uppercase;letter-spacing:.13em;font-weight:800}h1{font-size:clamp(2.2rem,5vw,3.5rem);line-height:1.1;margin:9px 0 14px}.lead{max-width:800px;color:#c5cede;font-size:1.08rem}.pills{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0}.pill,.chip{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:5px 10px;color:var(--gold);font-size:.81rem}.ad{margin:14px auto 27px;min-height:76px;border:1px dashed rgba(170,178,195,.18);border-radius:13px;display:grid;place-items:center;color:#778196;text-transform:uppercase;letter-spacing:.12em;font-size:.72rem}.columns{display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:22px;align-items:start}.panel,.side{background:linear-gradient(145deg,#151e2e,#0e1420);border:1px solid rgba(230,189,105,.15);border-radius:18px;padding:clamp(18px,3vw,28px)}h2{margin:0 0 13px;font-size:1.4rem}h3{margin:0 0 8px;font-size:1.05rem}p{color:#c4ccda;margin:0 0 13px}.comparison{padding:15px 0;border-bottom:1px solid rgba(170,178,195,.14)}.comparison:last-child{border:0}.comparison p{font-size:.9rem;margin:6px 0}.text-link{font-size:.9rem;font-weight:750}.chips{display:flex;gap:8px;flex-wrap:wrap}.side{position:sticky;top:18px}.check{padding-left:20px;color:#c4ccda}.check li{margin:9px 0}.foot{margin-top:48px;border-top:1px solid var(--line);padding:24px 0;color:var(--muted);font-size:.87rem}@media(max-width:800px){.columns{grid-template-columns:1fr}.side{position:static}.nav{align-items:flex-start;flex-direction:column;padding:13px 0;gap:8px}}@media(max-width:480px){.wrap{width:calc(100% - 22px)}.lead{font-size:1rem}}
</style></head><body><header><div class="wrap nav"><a class="brand" href="/"><img src="/assets/logo-mark.png" alt="Listotb logo"><span>Listotb</span></a><nav class="navlinks"><a href="/">Home</a><a href="/apps/">App directory</a></nav></div></header>
<div class="wrap"><nav class="crumbs"><a href="/">Home</a> › <a href="/apps/">App directory</a> › \${escapeHtml(name)}</nav>
<section class="hero"><span class="eyebrow">Software profile</span><h1>\${escapeHtml(name)}</h1><p class="lead">\${escapeHtml(summary)} This dedicated profile collects the Listotb directory entries connected with this application, so you can explore related tools and comparison guides from one page.</p><div class="pills">\${pills}</div></section>
<div class="ad">Advertisement</div><div class="columns"><main class="panel"><section><h2>Where \${escapeHtml(name)} appears in Listotb</h2>\${comparisonHtml}</section>
<section style="margin-top:26px"><h2>Related software</h2><p>These products appear in the same Listotb comparisons as \${escapeHtml(name)}. Open their profiles to review the shared directory context.</p><div class="chips">\${relatedHtml}</div></section>
<section style="margin-top:28px"><h2>What to check before choosing this app</h2><ul class="check"><li>Confirm the features you need are included in the current product version.</li><li>Check supported devices, operating systems, and whether it works online or offline.</li><li>Review current pricing, licensing terms, privacy information, and data-export options.</li><li>Test a normal task before migrating important files or inviting a team.</li></ul></section>
<section style="margin-top:28px"><h2>Frequently asked questions</h2><h3>Is \${escapeHtml(name)} free?</h3><p>Pricing and plan limits can change. Review the official product website for current free-plan, trial, and paid-plan details.</p><h3>What are the alternatives to \${escapeHtml(name)}?</h3><p>Use the comparison guides above to see the tools connected to \${escapeHtml(name)} in the Listotb directory. The best alternative depends on your workflow, platform, compatibility, and budget.</p><h3>Does this page guarantee compatibility?</h3><p>No. Always test your own files and required workflows before switching software.</p></section></main>
<aside class="side"><h2>Profile summary</h2><p><strong>Application:</strong><br>\${escapeHtml(name)}</p><p><strong>Category:</strong><br>\${escapeHtml(categories.join(", "))}</p><p><strong>Comparison guides:</strong><br>\${comparisons.length}</p><p><a href="/apps/">Browse the complete app directory →</a></p><p><a href="/#grid">Return to all comparisons →</a></p></aside></div>
<footer class="foot">© 2026 Listotb · <a href="/">Home</a> · <a href="/apps/">App directory</a></footer></div></body></html>\`;
    res.statusCode = 200;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.end(html);
  } catch (error) {
    console.error("Listotb app route error:", error);
    res.statusCode = 500;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end("Unable to load this app profile.");
  }
};