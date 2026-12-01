/* =====================================================
   Orça Fácil | dados e regras (salvos no navegador)
   Para a nuvem (várias contas), veja supabase.sql e o README.
   ===================================================== */
var Dados = (function () {
  var K = "orca-facil-v1";
  var MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  var ST = { rascunho: "Rascunho", enviado: "Enviado", aprovado: "Aprovado", recusado: "Recusado" };

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function hoje() { return iso(new Date()); }
  function parse(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDias(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return iso(d); }
  function difDias(a, b) { return Math.round((parse(a) - parse(b)) / 86400000); }
  function fmt(s) { var p = s.split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
  function money(n) { return "R$ " + Number(n || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function qtd(n) { return Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 3 }); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function mesNome(ym) { var p = ym.split("-"); return MESES[+p[1] - 1] + " de " + p[0]; }
  function mesMais(ym, n) { var p = ym.split("-"), d = new Date(+p[0], +p[1] - 1 + n, 1); return d.getFullYear() + "-" + pad(d.getMonth() + 1); }
  function digitos(t) { return String(t || "").replace(/\D/g, ""); }
  function foneWa(t) { var d = digitos(t); if (d.length <= 11) d = "55" + d; return d; }
  function maskFone(v) {
    var d = digitos(v).slice(0, 11), o = "";
    if (d.length > 0) o = "(" + d.slice(0, 2);
    if (d.length >= 3) o += ") " + d.slice(2, d.length > 10 ? 7 : 6);
    if (d.length > (d.length > 10 ? 7 : 6)) o += "-" + d.slice(d.length > 10 ? 7 : 6);
    return o;
  }
  function num4(n) { return String(n).padStart(4, "0"); }

  function seed() {
    return {
      perfil: { nome: "", fone: "", cidade: "", doc: "", validade: 7, pgto: "50% na aprovação e 50% na entrega", obs: "Materiais não inclusos, salvo quando descritos no orçamento.", proximo: 1 },
      clientes: [], catalogo: [], orcs: []
    };
  }
  var db;
  function load() {
    try { db = JSON.parse(localStorage.getItem(K)); } catch (e) { db = null; }
    if (!db || !db.perfil) db = seed();
    db.clientes = db.clientes || []; db.catalogo = db.catalogo || []; db.orcs = db.orcs || [];
    return db;
  }
  function save() { try { localStorage.setItem(K, JSON.stringify(db)); } catch (e) {} }
  load();

  /* ---------- cálculo ---------- */
  function total(o) {
    var sub = 0;
    (o.itens || []).forEach(function (i) { sub += Math.round((+i.q || 0) * (+i.p || 0) * 100) / 100; });
    var d = 0;
    if (o.desc && +o.desc.val > 0) d = o.desc.tipo === "p" ? Math.round(sub * Math.min(100, +o.desc.val)) / 100 : Math.min(sub, +o.desc.val);
    return { sub: Math.round(sub * 100) / 100, desc: Math.round(d * 100) / 100, total: Math.round((sub - d) * 100) / 100 };
  }
  function linha(i) { return Math.round((+i.q || 0) * (+i.p || 0) * 100) / 100; }
  function venc(o) { return addDias(o.data, +o.validade || 0); }
  function vencido(o) { return (o.status === "enviado" || o.status === "rascunho") && hoje() > venc(o); }
  function diasSemResposta(o) { return o.status === "enviado" ? difDias(hoje(), o.enviadoEm || o.data) : 0; }

  /* ---------- orçamentos ---------- */
  function novo() {
    var p = db.perfil;
    return { id: uid(), num: null, clienteId: null, cliente: "", fone: "", end: "", titulo: "", itens: [{ d: "", q: 1, u: "", p: 0 }], desc: { tipo: "v", val: 0 },
      validade: +p.validade || 7, data: hoje(), pgto: p.pgto || "", obs: p.obs || "", status: "rascunho", pago: false };
  }
  function achar(id) { return db.orcs.filter(function (o) { return o.id === id; })[0]; }
  function guardaCliente(o) {
    var nome = (o.cliente || "").trim(); if (!nome) return;
    var c = db.clientes.filter(function (x) { return x.nome.toLowerCase() === nome.toLowerCase(); })[0];
    if (!c) { c = { id: uid(), nome: nome }; db.clientes.push(c); }
    c.fone = o.fone || c.fone || ""; c.end = o.end || c.end || ""; o.clienteId = c.id;
  }
  function salvar(o) {
    o = JSON.parse(JSON.stringify(o));
    o.itens = o.itens.filter(function (i) { return String(i.d || "").trim() || +i.p > 0; });
    if (!o.num) { o.num = db.perfil.proximo || 1; db.perfil.proximo = o.num + 1; }
    guardaCliente(o);
    var i = db.orcs.map(function (x) { return x.id; }).indexOf(o.id);
    if (i < 0) db.orcs.push(o); else db.orcs[i] = o;
    save(); return o;
  }
  function status(id, s) {
    var o = achar(id); if (!o) return;
    o.status = s;
    if (s === "enviado" && !o.enviadoEm) o.enviadoEm = hoje();
    if (s === "aprovado") o.aprovadoEm = hoje();
    if (s !== "aprovado") { o.pago = false; delete o.aprovadoEm; }
    save(); return o;
  }
  function pago(id, v) { var o = achar(id); if (o) { o.pago = !!v; save(); } return o; }
  function apagar(id) { db.orcs = db.orcs.filter(function (o) { return o.id !== id; }); save(); }
  function duplicar(id) {
    var o = achar(id); if (!o) return null;
    var c = JSON.parse(JSON.stringify(o)); c.id = uid(); c.num = null; c.status = "rascunho"; c.pago = false; c.data = hoje(); delete c.enviadoEm; delete c.aprovadoEm;
    return c;
  }

  /* ---------- catálogo ---------- */
  function salvaCat(c) {
    var i = db.catalogo.map(function (x) { return x.id; }).indexOf(c.id);
    if (i < 0) db.catalogo.push(c); else db.catalogo[i] = c; save();
  }
  function apagaCat(id) { db.catalogo = db.catalogo.filter(function (c) { return c.id !== id; }); save(); }

  /* ---------- resumo do mês (pela data do orçamento) ---------- */
  function doMes(ym) { return db.orcs.filter(function (o) { return o.data.slice(0, 7) === ym; }); }
  function resumo(ym) {
    var l = doMes(ym), r = { n: l.length, rascunho: 0, enviado: 0, aprovado: 0, recusado: 0, vAprov: 0, vAberto: 0, vReceber: 0, vRecebido: 0 };
    l.forEach(function (o) {
      var t = total(o).total; r[o.status]++;
      if (o.status === "aprovado") { r.vAprov += t; if (o.pago) r.vRecebido += t; else r.vReceber += t; }
      if (o.status === "enviado") r.vAberto += t;
    });
    var dec = r.aprovado + r.recusado; r.taxa = dec ? Math.round(r.aprovado / dec * 100) : null;
    return r;
  }

  /* ---------- textos de WhatsApp ---------- */
  function primeiro(n) { return String(n || "").trim().split(/\s+/)[0] || ""; }
  function texto(o) {
    var t = total(o), p = db.perfil, L = [];
    L.push("Olá" + (o.cliente ? ", " + primeiro(o.cliente) : "") + "! Segue o orçamento nº " + num4(o.num || 0) + (o.titulo ? " (" + o.titulo + ")" : "") + (p.nome ? " de *" + p.nome + "*" : "") + ":");
    L.push("");
    o.itens.forEach(function (i) { L.push("• " + (i.d || "Item") + " — " + qtd(i.q) + (i.u ? " " + i.u : "") + " x " + money(i.p) + " = " + money(linha(i))); });
    L.push("");
    if (t.desc > 0) L.push("Desconto: -" + money(t.desc));
    L.push("*Total: " + money(t.total) + "*");
    if (o.pgto) L.push("Pagamento: " + o.pgto);
    L.push("Válido até " + fmt(venc(o)) + ".");
    L.push("");
    L.push("Posso confirmar para você? Qualquer dúvida é só responder aqui.");
    return L.join("\n");
  }
  function textoSeguir(o) {
    var t = total(o);
    return "Olá" + (o.cliente ? ", " + primeiro(o.cliente) : "") + "! Tudo bem? Passando para saber se você conseguiu olhar o orçamento nº " + num4(o.num) + " (" + money(t.total) + "). Ele é válido até " + fmt(venc(o)) + ". Se quiser ajustar algo, me avise que eu refaço sem problema.";
  }
  function linkWa(fone, txt) { return "https://wa.me/" + foneWa(fone) + "?text=" + encodeURIComponent(txt); }

  /* ---------- exemplo ---------- */
  function demo() {
    var h = hoje();
    db.perfil.nome = db.perfil.nome || "Silva Elétrica e Reparos"; db.perfil.fone = db.perfil.fone || "(12) 99249-8702"; db.perfil.cidade = db.perfil.cidade || "São José dos Campos - SP";
    if (!db.catalogo.length) db.catalogo = [
      { id: uid(), nome: "Ponto de tomada novo", un: "un", preco: 85 }, { id: uid(), nome: "Troca de disjuntor", un: "un", preco: 60 },
      { id: uid(), nome: "Instalação de chuveiro", un: "un", preco: 120 }, { id: uid(), nome: "Mão de obra (hora)", un: "h", preco: 70 },
      { id: uid(), nome: "Cabo flexível 2,5 mm", un: "m", preco: 4.5 }
    ];
    db.orcs = db.orcs.filter(function (o) { return !o.demo; });
    var clientes = [["Marcos Oliveira", "(12) 99111-2233", "Rua das Acácias, 120"], ["Renata Campos", "(12) 98877-4455", "Av. Cassiano Ricardo, 800"], ["Condomínio Vila Verde", "(12) 3922-1000", "Rua Verde, 55"], ["Paulo Mendes", "(12) 99654-1020", "Rua Ipê, 14"], ["Larissa Duarte", "(12) 99300-7788", "Rua do Sol, 301"], ["Bruno Teixeira", "(12) 99777-1212", "Rua Lima, 9"]];
    var servicos = [
      ["Troca de quadro de luz", [["Quadro de distribuição 12 discos", 1, "un", 380], ["Disjuntores", 8, "un", 42], ["Mão de obra", 1, "", 450]]],
      ["Instalação de tomadas", [["Ponto de tomada novo", 6, "un", 85], ["Cabo flexível 2,5 mm", 40, "m", 4.5]]],
      ["Revisão elétrica geral", [["Mão de obra (hora)", 6, "h", 70], ["Material de apoio", 1, "", 90]]],
      ["Iluminação de jardim", [["Refletores LED", 6, "un", 95], ["Cabo e conexões", 1, "", 160], ["Mão de obra", 1, "", 300]]],
      ["Instalação de chuveiro", [["Instalação de chuveiro", 1, "un", 120]]],
      ["Troca de fiação do banheiro", [["Mão de obra", 1, "", 520], ["Fios e conexões", 1, "", 210]]]
    ];
    var plano = [["aprovado", -18, true], ["aprovado", -12, false], ["recusado", -10], ["enviado", -5], ["enviado", -2], ["rascunho", 0], ["aprovado", -6, false], ["enviado", -1]];
    plano.forEach(function (pl, k) {
      var c = clientes[k % clientes.length], s = servicos[k % servicos.length], dt = addDias(h, pl[1]);
      var o = { id: uid(), num: db.perfil.proximo++, clienteId: null, cliente: c[0], fone: c[1], end: c[2], titulo: s[0],
        itens: s[1].map(function (i) { return { d: i[0], q: i[1], u: i[2], p: i[3] }; }), desc: k % 3 === 0 ? { tipo: "p", val: 5 } : { tipo: "v", val: 0 },
        validade: 7, data: dt, pgto: db.perfil.pgto, obs: db.perfil.obs, status: pl[0], pago: !!pl[2], demo: true };
      if (pl[0] !== "rascunho") o.enviadoEm = dt; if (pl[0] === "aprovado") o.aprovadoEm = addDias(dt, 2);
      guardaCliente(o); db.orcs.push(o);
    });
    save();
  }

  function exportar() { return JSON.stringify({ app: "orca-facil", v: 1, em: new Date().toISOString(), dados: db }, null, 1); }
  function importar(txt) {
    var d = JSON.parse(txt); d = d && d.dados ? d.dados : d;
    if (!d || !d.perfil || !Array.isArray(d.orcs)) throw new Error("Arquivo inválido");
    db = d; save(); load();
  }
  function reset() { db = seed(); save(); }

  return {
    get db() { return db; }, load: load, save: save, reset: reset, ST: ST,
    uid: uid, hoje: hoje, addDias: addDias, difDias: difDias, fmt: fmt, money: money, qtd: qtd, esc: esc, mesNome: mesNome, mesMais: mesMais, digitos: digitos, foneWa: foneWa, maskFone: maskFone, num4: num4,
    total: total, linha: linha, venc: venc, vencido: vencido, diasSemResposta: diasSemResposta,
    novo: novo, achar: achar, salvar: salvar, status: status, pago: pago, apagar: apagar, duplicar: duplicar,
    salvaCat: salvaCat, apagaCat: apagaCat, doMes: doMes, resumo: resumo,
    texto: texto, textoSeguir: textoSeguir, linkWa: linkWa, demo: demo, exportar: exportar, importar: importar
  };
})();
