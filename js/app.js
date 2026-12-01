/* =====================================================
   Orça Fácil | interface
   Abas: Painel, Orçamentos, Catálogo, Ajustes
   Telas cheias: editor do orçamento e documento (PDF/WhatsApp)
   ===================================================== */
(function () {
  var D = Dados, db = D.db, $ = function (id) { return document.getElementById(id); }, esc = D.esc, money = D.money;
  var st = { tab: "painel", ym: D.hoje().slice(0, 7), filtro: "todos", busca: "", view: null, draft: null };
  var ICON = {
    painel: '<rect x="3.5" y="3.5" width="7" height="9" rx="2"/><rect x="13.5" y="3.5" width="7" height="5" rx="2"/><rect x="13.5" y="11.5" width="7" height="9" rx="2"/><rect x="3.5" y="15.5" width="7" height="5" rx="2"/>',
    orcs: '<path d="M6 3.5h8l4.5 4.5v11a2 2 0 01-2 2H6a2 2 0 01-2-2v-13a2 2 0 012-2z"/><path d="M14 3.5V8h4.5M8 13h7M8 17h5"/>',
    catalogo: '<path d="M4 8l8-4 8 4-8 4-8-4z"/><path d="M4 12.5l8 4 8-4M4 16.5l8 4 8-4"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>'
  };
  var NOMES = { painel: "Painel", orcs: "Orçamentos", catalogo: "Catálogo", ajustes: "Ajustes" };
  function ico(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + "</svg>"; }
  function toast(m) { var t = $("toast"); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 2600); }
  function numero(v) { var s = String(v == null ? "" : v).trim(); if (!s) return 0; if (s.indexOf(",") > -1) s = s.replace(/\./g, "").replace(",", "."); var n = parseFloat(s); return n >= 0 ? n : 0; }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function dm(s) { var p = s.split("-"); return p[2] + "/" + p[1]; }
  function nv(n) { return n ? (n % 1 ? n.toFixed(2) : String(n)).replace(".", ",") : ""; }
  function mesBar() { return '<div class="datebar"><button type="button" class="arrow" data-m="-1" aria-label="Mês anterior">‹</button><div class="dt">' + cap(D.mesNome(st.ym)) + '</div><button type="button" class="arrow" data-m="1" aria-label="Próximo mês">›</button></div>'; }
  function tagSt(o) {
    var s = o.status;
    if (s === "aprovado") return '<span class="tag ok">Aprovado' + (o.pago ? " · pago" : "") + "</span>";
    if (s === "recusado") return '<span class="tag bad">Recusado</span>';
    if (D.vencido(o)) return '<span class="tag warn2">Vencido em ' + dm(D.venc(o)) + "</span>";
    if (s === "enviado") return '<span class="tag open">Enviado' + (D.diasSemResposta(o) > 0 ? " há " + D.diasSemResposta(o) + (D.diasSemResposta(o) === 1 ? " dia" : " dias") : " hoje") + "</span>";
    return '<span class="tag">Rascunho</span>';
  }
  function cardOrc(o, extra) {
    return '<div class="al ' + o.status + '"><button type="button" data-abre="' + o.id + '" style="all:unset;cursor:pointer;display:flex;flex-direction:column;gap:6px"><span class="al-top"><b>' + esc(o.cliente || "Sem cliente") + '</b><span class="v">' + money(D.total(o).total) + '</span></span><span class="sub-l">Nº ' + D.num4(o.num) + (o.titulo ? " · " + esc(o.titulo) : "") + "</span><span>" + tagSt(o) + "</span></button>" + (extra ? '<div class="acts">' + extra + "</div>" : "") + "</div>";
  }

  /* ---------- painel ---------- */
  function viewPainel() {
    var r = D.resumo(st.ym), p = db.perfil;
    var seg = ["rascunho", "enviado", "aprovado", "recusado"].map(function (k) { return '<i class="f-' + k + '" style="flex-grow:' + (r[k] || 0) + ';flex-basis:0" title="' + D.ST[k] + '"></i>'; }).join("");
    var aten = db.orcs.filter(function (o) { return (o.status === "enviado" && (D.diasSemResposta(o) >= 3 || D.vencido(o))) || (o.status === "aprovado" && !o.pago); })
      .sort(function (a, b) { return (a.status === "enviado" ? 0 : 1) - (b.status === "enviado" ? 0 : 1) || D.diasSemResposta(b) - D.diasSemResposta(a); });
    var lista = aten.map(function (o) {
      return cardOrc(o, o.status === "enviado" ? '<button type="button" class="btn small primary" data-seguir="' + o.id + '">Cobrar resposta</button><button type="button" class="btn small" data-aprova="' + o.id + '">Aprovado</button>' : '<button type="button" class="btn small primary" data-paga="' + o.id + '">Marcar como pago</button>');
    }).join("");
    return (!p.nome ? '<section class="card perfilcard"><h2>Complete seus dados</h2><p class="help">O nome do seu negócio e o WhatsApp aparecem no orçamento em PDF.</p><button type="button" class="btn dark" data-tab="ajustes">Preencher agora</button></section>' : "") +
      mesBar() + '<section class="card hero"><span class="lbl">Aprovado em ' + D.mesNome(st.ym) + '</span><div class="big">' + money(r.vAprov) + '</div><div class="funil" role="img" aria-label="Orçamentos por situação">' + (r.n ? seg : "") + '</div><p>' + r.n + (r.n === 1 ? " orçamento" : " orçamentos") + " no mês" + (r.taxa != null ? " · " + r.taxa + "% aprovados" : "") + "</p>" +
      '<div class="legenda" style="color:#CBD6DA"><span><i class="f-rascunho"></i>' + r.rascunho + ' rascunho</span><span><i class="f-enviado"></i>' + r.enviado + ' enviados</span><span><i class="f-aprovado"></i>' + r.aprovado + ' aprovados</span><span><i class="f-recusado"></i>' + r.recusado + " recusados</span></div></section>" +
      '<div class="pills two"><div class="pill"><b>' + money(r.vAberto) + "</b><span>Aguardando resposta</span></div><div class=\"pill\"><b>" + money(r.vReceber) + "</b><span>A receber</span></div></div>" +
      '<h2 style="font-size:18px">Precisam de atenção</h2>' + (lista ? '<div class="list">' + lista + "</div>" : '<div class="card empty">' + (db.orcs.length ? "Nada pendente por enquanto. 🎉" : "Crie seu primeiro orçamento ou carregue dados de exemplo em Ajustes.") + "</div>") +
      '<button type="button" class="btn primary fab" id="novo">+ Novo orçamento</button>';
  }

  /* ---------- lista de orçamentos ---------- */
  function viewOrcs() {
    var q = st.busca.trim().toLowerCase(), f = st.filtro;
    var l = db.orcs.filter(function (o) { return (f === "todos" || o.status === f) && (!q || (o.cliente + " " + (o.titulo || "") + " " + D.num4(o.num)).toLowerCase().indexOf(q) > -1); })
      .sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : b.num - a.num; });
    return '<h1 style="font-size:24px">Orçamentos</h1><input class="search" id="busca" type="search" placeholder="Buscar por cliente, serviço ou número" value="' + esc(st.busca) + '" aria-label="Buscar orçamento">' +
      '<div class="chips" role="group" aria-label="Filtro">' + [["todos", "Todos"], ["rascunho", "Rascunhos"], ["enviado", "Enviados"], ["aprovado", "Aprovados"], ["recusado", "Recusados"]].map(function (c) { return '<button type="button" class="chip" data-f="' + c[0] + '" aria-pressed="' + (f === c[0]) + '">' + c[1] + "</button>"; }).join("") + "</div>" +
      (l.length ? '<div class="list">' + l.map(function (o) { return cardOrc(o); }).join("") + "</div>" : '<div class="card empty">' + (db.orcs.length ? "Nenhum orçamento neste filtro." : "Nenhum orçamento ainda. Toque em “Novo orçamento”.") + "</div>") +
      '<button type="button" class="btn primary fab" id="novo">+ Novo orçamento</button>';
  }

  /* ---------- catálogo ---------- */
  function viewCat() {
    var l = db.catalogo.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, "pt-BR"); });
    return '<h1 style="font-size:24px">Catálogo</h1><p class="help">Serviços e materiais que você usa sempre. Ao montar um orçamento, é só tocar para adicionar.</p>' +
      (l.length ? '<div class="list">' + l.map(function (c) { return '<button type="button" class="li" data-editcat="' + c.id + '"><span><b>' + esc(c.nome) + "</b><small>" + (c.un ? "por " + esc(c.un) : "valor fixo") + '</small></span><b class="num">' + money(c.preco) + "</b></button>"; }).join("") + "</div>" : '<div class="card empty">Seu catálogo está vazio.<br>Cadastre os itens que mais vende para orçar mais rápido.</div>') +
      '<button type="button" class="btn primary fab" id="novoCat">+ Novo item</button>';
  }
  function sheetCat(id) {
    var c = id ? db.catalogo.filter(function (x) { return x.id === id; })[0] : { nome: "", un: "", preco: 0 };
    return '<h2 id="sh-t">' + (id ? "Editar item" : "Novo item") + '</h2><form id="fCat" data-id="' + (id || "") + '" style="display:flex;flex-direction:column;gap:12px">' +
      '<div class="field"><label for="c-n">Nome</label><input id="c-n" required maxlength="80" value="' + esc(c.nome) + '" placeholder="Ex.: Instalação de chuveiro"></div>' +
      '<div class="row"><div class="field"><label for="c-u">Unidade (opcional)</label><input id="c-u" maxlength="10" value="' + esc(c.un) + '" placeholder="un, m², h"></div><div class="field"><label for="c-p">Valor (R$)</label><input id="c-p" inputmode="decimal" required value="' + nv(c.preco) + '" placeholder="0,00"></div></div>' +
      '<div class="err" id="c-e"></div><button class="btn primary block" type="submit">Salvar item</button>' + (id ? '<button type="button" class="btn danger block" data-delcat="' + id + '">Excluir item</button>' : "") + '<button type="button" class="btn block" data-fecha>Cancelar</button></form>';
  }
  function sheetPick() {
    var l = db.catalogo;
    return '<h2 id="sh-t">Adicionar do catálogo</h2>' + (l.length ? '<div class="list">' + l.map(function (c) { return '<button type="button" class="li" data-pick="' + c.id + '"><span><b>' + esc(c.nome) + "</b><small>" + (c.un ? "por " + esc(c.un) : "") + '</small></span><b class="num">' + money(c.preco) + "</b></button>"; }).join("") + "</div>" : '<div class="empty">Catálogo vazio. Cadastre itens na aba Catálogo.</div>') + '<button type="button" class="btn block" data-fecha>Fechar</button>';
  }

  /* ---------- ajustes ---------- */
  function viewAjustes() {
    var p = db.perfil;
    return '<h1 style="font-size:24px">Ajustes</h1><form class="card" id="fPerfil"><h2 style="font-size:17px">Seu negócio</h2><p class="help">Aparece no topo do orçamento em PDF.</p>' +
      '<div class="field"><label for="p-n">Nome do negócio ou seu nome</label><input id="p-n" maxlength="60" value="' + esc(p.nome) + '" placeholder="Ex.: Silva Elétrica"></div>' +
      '<div class="row"><div class="field"><label for="p-f">WhatsApp</label><input id="p-f" inputmode="tel" maxlength="15" value="' + esc(p.fone) + '" placeholder="(12) 99999-9999"></div><div class="field"><label for="p-d">CPF ou CNPJ (opcional)</label><input id="p-d" maxlength="20" value="' + esc(p.doc) + '"></div></div>' +
      '<div class="field"><label for="p-c">Cidade</label><input id="p-c" maxlength="60" value="' + esc(p.cidade) + '" placeholder="Cidade - UF"></div>' +
      '<div class="row"><div class="field"><label for="p-v">Validade padrão (dias)</label><input id="p-v" inputmode="numeric" maxlength="3" value="' + (+p.validade || 7) + '"></div></div>' +
      '<div class="field"><label for="p-g">Forma de pagamento padrão</label><input id="p-g" maxlength="120" value="' + esc(p.pgto) + '"></div>' +
      '<div class="field"><label for="p-o">Observações padrão</label><textarea id="p-o" style="min-height:90px" maxlength="400">' + esc(p.obs) + '</textarea></div>' +
      '<div class="err" id="p-e"></div><button class="btn primary block" type="submit">Salvar dados</button></form>' +
      '<section class="card"><h2 style="font-size:17px">Cópia de segurança</h2><p class="help">Seus dados ficam neste aparelho. Baixe uma cópia de vez em quando e restaure em outro aparelho se precisar.</p><div class="row"><button type="button" class="btn" id="exp">Baixar cópia</button><button type="button" class="btn" id="imp">Restaurar</button></div></section>' +
      '<section class="card"><h2 style="font-size:17px">Dados de exemplo</h2><p class="help">Carrega clientes, catálogo e orçamentos de exemplo para você conhecer o app.</p><button type="button" class="btn" id="demo">Carregar exemplo</button><button type="button" class="btn danger" id="limpar">Apagar todos os dados</button></section>';
  }

  /* ---------- editor ---------- */
  function itemHtml(i, k) {
    return '<div class="item" data-ix="' + k + '"><input class="it" data-f="d" data-i="' + k + '" placeholder="Descrição do serviço ou material" maxlength="120" value="' + esc(i.d) + '" aria-label="Descrição do item ' + (k + 1) + '"><div class="g3">' +
      '<input class="it" data-f="q" data-i="' + k + '" inputmode="decimal" value="' + nv(i.q) + '" aria-label="Quantidade" placeholder="Qtd"><input class="it" data-f="u" data-i="' + k + '" maxlength="10" value="' + esc(i.u) + '" aria-label="Unidade" placeholder="un, m², h">' +
      '<input class="it" data-f="p" data-i="' + k + '" inputmode="decimal" value="' + nv(i.p) + '" aria-label="Valor unitário" placeholder="Valor (R$)"></div>' +
      '<div class="it-foot"><button type="button" class="btn small danger" data-rm="' + k + '">Remover</button><span class="lt" id="lt' + k + '">' + money(D.linha(i)) + "</span></div></div>";
  }
  function totHtml(o) {
    var t = D.total(o);
    return "<div><span>Subtotal</span><span>" + money(t.sub) + "</span></div>" + (t.desc > 0 ? "<div><span>Desconto</span><span>-" + money(t.desc) + "</span></div>" : "") + '<div class="t"><span>Total</span><b>' + money(t.total) + "</b></div>";
  }
  function viewEdit() {
    var o = st.draft;
    return '<div class="back"><button type="button" class="arrow" data-back aria-label="Voltar">‹</button><h1>' + (o.num ? "Orçamento nº " + D.num4(o.num) : "Novo orçamento") + "</h1></div>" +
      '<section class="card"><h2 style="font-size:17px">Cliente</h2><div class="field"><label for="o-cli">Nome</label><input id="o-cli" data-k="cliente" list="lcli" autocomplete="off" maxlength="80" value="' + esc(o.cliente) + '" placeholder="Nome do cliente"><datalist id="lcli">' + db.clientes.map(function (c) { return '<option value="' + esc(c.nome) + '">'; }).join("") + '</datalist></div>' +
      '<div class="row"><div class="field"><label for="o-fone">WhatsApp</label><input id="o-fone" data-k="fone" inputmode="tel" maxlength="15" value="' + esc(o.fone) + '" placeholder="(12) 99999-9999"></div><div class="field"><label for="o-end">Endereço (opcional)</label><input id="o-end" data-k="end" maxlength="100" value="' + esc(o.end) + '"></div></div>' +
      '<div class="field"><label for="o-tit">Serviço</label><input id="o-tit" data-k="titulo" maxlength="80" value="' + esc(o.titulo) + '" placeholder="Ex.: Troca do quadro de luz"></div></section>' +
      '<h2 style="font-size:18px">Itens</h2><div id="itens" style="display:flex;flex-direction:column;gap:10px">' + o.itens.map(itemHtml).join("") + "</div>" +
      '<div class="row"><button type="button" class="btn" id="addItem">+ Item</button><button type="button" class="btn" id="fromCat">Do catálogo</button></div>' +
      '<section class="card"><h2 style="font-size:17px">Desconto e condições</h2><div class="field"><label for="o-dv">Desconto</label><div class="sel-row"><select id="o-dt" data-k="dtipo" aria-label="Tipo de desconto"><option value="v"' + (o.desc.tipo === "v" ? " selected" : "") + '>R$</option><option value="p"' + (o.desc.tipo === "p" ? " selected" : "") + '>%</option></select><input id="o-dv" data-k="dval" inputmode="decimal" value="' + nv(o.desc.val) + '" placeholder="0,00"></div></div>' +
      '<div class="row"><div class="field"><label for="o-val">Validade (dias)</label><input id="o-val" data-k="validade" inputmode="numeric" maxlength="3" value="' + o.validade + '"></div></div>' +
      '<div class="field"><label for="o-pg">Forma de pagamento</label><input id="o-pg" data-k="pgto" maxlength="120" value="' + esc(o.pgto) + '"></div>' +
      '<div class="field"><label for="o-obs">Observações</label><textarea id="o-obs" data-k="obs" style="min-height:90px" maxlength="400">' + esc(o.obs) + "</textarea></div></section>" +
      '<div class="totbox" id="tot">' + totHtml(o) + '</div><div class="err" id="o-e"></div>' +
      '<button type="button" class="btn primary block" id="salvaVer">Salvar e ver orçamento</button><button type="button" class="btn block" id="salvaRasc">Salvar rascunho</button>';
  }
  function updTot() { var o = st.draft; $("tot").innerHTML = totHtml(o); o.itens.forEach(function (i, k) { var e = $("lt" + k); if (e) e.textContent = money(D.linha(i)); }); }
  function validaDraft() {
    var o = st.draft;
    if (!o.cliente.trim()) return "Informe o nome do cliente.";
    var ok = o.itens.filter(function (i) { return String(i.d).trim() && +i.p > 0; });
    if (!ok.length) return "Adicione pelo menos um item com descrição e valor.";
    return "";
  }
  function salvaDraft(ver) {
    var e = validaDraft(); if (e) { $("o-e").textContent = e; return; }
    var o = D.salvar(st.draft); st.draft = null;
    if (ver) { st.view = { t: "doc", id: o.id }; } else { st.view = null; st.tab = "orcs"; toast("Rascunho salvo"); }
    render(); window.scrollTo(0, 0);
  }

  /* ---------- documento ---------- */
  function viewDoc() {
    var o = D.achar(st.view.id); if (!o) { st.view = null; return viewPainel(); }
    var t = D.total(o), p = db.perfil;
    var acts = "";
    if (o.status === "rascunho") acts = '<button type="button" class="btn primary" id="wa">Enviar pelo WhatsApp</button>';
    else if (o.status === "enviado") acts = '<button type="button" class="btn primary" id="wa">Reenviar no WhatsApp</button><div class="sts"><button type="button" class="btn" data-st="aprovado">Cliente aprovou</button><button type="button" class="btn" data-st="recusado">Cliente recusou</button></div>';
    else if (o.status === "aprovado") acts = '<button type="button" class="btn primary" data-pago="' + (o.pago ? 0 : 1) + '">' + (o.pago ? "Desmarcar pagamento" : "Marcar como pago") + '</button><button type="button" class="btn" id="wa">Enviar de novo</button>';
    else acts = '<button type="button" class="btn primary" data-st="enviado">Reabrir como enviado</button>';
    return '<div class="back"><button type="button" class="arrow" data-back aria-label="Voltar">‹</button><h1>Orçamento nº ' + D.num4(o.num) + "</h1>" + tagSt(o) + "</div>" +
      '<section class="card"><div class="acts" style="flex-direction:column">' + acts + '</div><div class="acts"><button type="button" class="btn small" id="pdf">Gerar PDF</button><button type="button" class="btn small" id="copia">Copiar texto</button><button type="button" class="btn small" data-editar>Editar</button><button type="button" class="btn small" id="dup">Duplicar</button></div></section>' +
      '<article class="doc" id="doc"><div class="doc-h"><div><h2>' + esc(p.nome || "Seu negócio") + "</h2><small>" + [p.fone, p.cidade, p.doc].filter(Boolean).map(esc).join(" · ") + '</small></div><div class="doc-n"><b>ORÇAMENTO ' + D.num4(o.num) + "</b><small>Emitido em " + D.fmt(o.data) + "<br>Válido até " + D.fmt(D.venc(o)) + "</small></div></div>" +
      '<div class="doc-cli"><b>' + esc(o.cliente) + "</b>" + (o.fone ? esc(o.fone) + "<br>" : "") + (o.end ? esc(o.end) + "<br>" : "") + (o.titulo ? "Serviço: " + esc(o.titulo) : "") + "</div>" +
      '<table><thead><tr><th>Descrição</th><th class="r">Qtd</th><th class="r">Unit.</th><th class="r">Total</th></tr></thead><tbody>' + o.itens.map(function (i) { return "<tr><td>" + esc(i.d) + '</td><td class="r">' + D.qtd(i.q) + (i.u ? " " + esc(i.u) : "") + '</td><td class="r">' + money(i.p) + '</td><td class="r">' + money(D.linha(i)) + "</td></tr>"; }).join("") + "</tbody></table>" +
      '<div class="doc-tot"><div><span>Subtotal</span><span>' + money(t.sub) + "</span></div>" + (t.desc > 0 ? "<div><span>Desconto</span><span>-" + money(t.desc) + "</span></div>" : "") + '<div class="t"><span>Total</span><span>' + money(t.total) + "</span></div></div>" +
      (o.pgto ? '<div class="doc-n2"><b>Pagamento:</b> ' + esc(o.pgto) + "</div>" : "") + (o.obs ? '<div class="doc-n2"><b>Observações:</b> ' + esc(o.obs) + "</div>" : "") +
      '<div class="doc-ass"><div>' + esc(p.nome || "Prestador") + "</div><div>De acordo: " + esc(o.cliente) + '</div></div><div class="doc-rod">Orçamento gerado com Orça Fácil</div></article>' +
      '<button type="button" class="btn danger block" data-del="' + o.id + '">Excluir orçamento</button>';
  }

  /* ---------- render ---------- */
  function render() {
    var v = st.view, body;
    db = D.db;
    if (v && v.t === "edit") body = viewEdit(); else if (v && v.t === "doc") body = viewDoc();
    else body = st.tab === "painel" ? viewPainel() : st.tab === "orcs" ? viewOrcs() : st.tab === "catalogo" ? viewCat() : viewAjustes();
    var p = db.perfil, pend = db.orcs.filter(function (o) { return (o.status === "enviado" && (D.diasSemResposta(o) >= 3 || D.vencido(o))) || (o.status === "aprovado" && !o.pago); }).length;
    $("root").innerHTML = '<header class="top"><div class="top-in"><span class="logo" aria-hidden="true"></span><div class="brand">Orça Fácil<small>' + esc(p.nome || "Orçamentos em PDF e WhatsApp") + "</small></div></div></header>" +
      '<div class="shell' + (v ? " solo" : "") + '">' + (v ? "" : '<nav class="nav" role="tablist" aria-label="Seções">' + Object.keys(NOMES).map(function (k) { return '<button type="button" role="tab" data-tab="' + k + '" aria-selected="' + (st.tab === k) + '">' + ico(k) + NOMES[k] + (k === "painel" && pend ? '<span class="badge" aria-label="' + pend + ' pendências">' + pend + "</span>" : "") + "</button>"; }).join("") + "</nav>") + '<main class="body">' + body + "</main></div>";
  }

  /* ---------- sheets ---------- */
  var lastFocus = null;
  function abre(html) { lastFocus = document.activeElement; $("sheet").innerHTML = html; $("scrim").hidden = false; var f = $("sheet").querySelector("input,button"); if (f) f.focus(); }
  function fecha() { $("scrim").hidden = true; $("sheet").innerHTML = ""; if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {} }
  function abrirWa(o, txt) {
    if (!D.digitos(o.fone)) { toast("Informe o WhatsApp do cliente em Editar."); return false; }
    window.open(D.linkWa(o.fone, txt), "_blank", "noopener"); return true;
  }

  /* ---------- eventos ---------- */
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-tab],[data-m],[data-f],[data-abre],[data-back],[data-editar],[data-st],[data-pago],[data-paga],[data-aprova],[data-seguir],[data-rm],[data-pick],[data-editcat],[data-delcat],[data-del],[data-fecha],#novo,#novoCat,#addItem,#fromCat,#salvaVer,#salvaRasc,#wa,#pdf,#copia,#dup,#exp,#imp,#demo,#limpar");
    if (!t) { if (e.target.id === "scrim") fecha(); return; }
    var d = t.dataset, id = t.id, o;
    if (d.tab) { st.tab = d.tab; render(); window.scrollTo(0, 0); }
    else if (d.m) { st.ym = D.mesMais(st.ym, +d.m); render(); }
    else if (d.f) { st.filtro = d.f; render(); }
    else if (d.abre) { st.view = { t: "doc", id: d.abre }; render(); window.scrollTo(0, 0); }
    else if (d.back !== undefined) { if (st.view && st.view.t === "edit" && st.draft && (st.draft.cliente || st.draft.itens.some(function (i) { return i.d; })) && !confirm("Sair sem salvar este orçamento?")) return; st.view = null; st.draft = null; render(); }
    else if (d.editar !== undefined) { st.draft = JSON.parse(JSON.stringify(D.achar(st.view.id))); if (!st.draft.itens.length) st.draft.itens = [{ d: "", q: 1, u: "", p: 0 }]; st.view = { t: "edit" }; render(); window.scrollTo(0, 0); }
    else if (d.st) { D.status(st.view.id, d.st); render(); toast(d.st === "aprovado" ? "Orçamento aprovado! 🎉" : d.st === "recusado" ? "Marcado como recusado" : "Orçamento reaberto"); }
    else if (d.pago !== undefined) { D.pago(st.view.id, d.pago === "1"); render(); toast(d.pago === "1" ? "Pagamento registrado" : "Pagamento desmarcado"); }
    else if (d.paga) { D.pago(d.paga, true); render(); toast("Pagamento registrado"); }
    else if (d.aprova) { D.status(d.aprova, "aprovado"); render(); toast("Orçamento aprovado! 🎉"); }
    else if (d.seguir) { o = D.achar(d.seguir); abrirWa(o, D.textoSeguir(o)); }
    else if (id === "novo") { st.draft = D.novo(); st.view = { t: "edit" }; render(); window.scrollTo(0, 0); }
    else if (id === "addItem") { st.draft.itens.push({ d: "", q: 1, u: "", p: 0 }); render(); var els = document.querySelectorAll('.it[data-f="d"]'); if (els.length) els[els.length - 1].focus(); }
    else if (d.rm !== undefined) { st.draft.itens.splice(+d.rm, 1); if (!st.draft.itens.length) st.draft.itens.push({ d: "", q: 1, u: "", p: 0 }); render(); }
    else if (id === "fromCat") abre(sheetPick());
    else if (d.pick) { var c = db.catalogo.filter(function (x) { return x.id === d.pick; })[0]; if (c) { var its = st.draft.itens, last = its[its.length - 1]; var novo = { d: c.nome, q: 1, u: c.un || "", p: c.preco }; if (last && !String(last.d).trim() && !(+last.p > 0)) its[its.length - 1] = novo; else its.push(novo); } fecha(); render(); }
    else if (id === "salvaVer") salvaDraft(true);
    else if (id === "salvaRasc") salvaDraft(false);
    else if (id === "wa") { o = D.achar(st.view.id); if (abrirWa(o, D.texto(o)) && o.status === "rascunho") { D.status(o.id, "enviado"); render(); toast("Marcado como enviado"); } }
    else if (id === "pdf") { o = D.achar(st.view.id); var old = document.title; document.title = "Orcamento-" + D.num4(o.num) + "-" + (o.cliente || "").replace(/[^\w]+/g, "-"); window.print(); setTimeout(function () { document.title = old; }, 500); }
    else if (id === "copia") { o = D.achar(st.view.id); var tx = D.texto(o); (navigator.clipboard ? navigator.clipboard.writeText(tx) : Promise.reject()).then(function () { toast("Texto copiado"); }, function () { toast("Não foi possível copiar"); }); }
    else if (id === "dup") { st.draft = D.duplicar(st.view.id); st.view = { t: "edit" }; render(); window.scrollTo(0, 0); toast("Cópia criada. Ajuste e salve."); }
    else if (d.del) { if (confirm("Excluir este orçamento? Não dá para desfazer.")) { D.apagar(d.del); st.view = null; render(); toast("Orçamento excluído"); } }
    else if (id === "novoCat") abre(sheetCat());
    else if (d.editcat) abre(sheetCat(d.editcat));
    else if (d.delcat) { if (confirm("Excluir este item do catálogo?")) { D.apagaCat(d.delcat); fecha(); render(); toast("Item excluído"); } }
    else if (d.fecha !== undefined) fecha();
    else if (id === "exp") { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([D.exportar()], { type: "application/json" })); a.download = "orca-facil-" + D.hoje() + ".json"; document.body.appendChild(a); a.click(); a.remove(); toast("Cópia baixada"); }
    else if (id === "imp") $("arq").click();
    else if (id === "demo") { D.demo(); render(); toast("Exemplo carregado"); }
    else if (id === "limpar") { if (confirm("Apagar TODOS os dados deste aparelho? Baixe uma cópia antes, se precisar.")) { D.reset(); st.view = null; render(); toast("Dados apagados"); } }
  });
  $("arq").addEventListener("change", function () {
    var f = this.files[0]; if (!f) return; var r = new FileReader();
    r.onload = function () { try { D.importar(String(r.result)); render(); toast("Cópia restaurada"); } catch (e) { toast("Arquivo inválido"); } };
    r.readAsText(f); this.value = "";
  });
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t.id === "busca") { st.busca = t.value; var pos = t.selectionStart; render(); var b = $("busca"); b.focus(); try { b.setSelectionRange(pos, pos); } catch (x) {} return; }
    if (t.id === "p-f" || t.id === "o-fone") { t.value = D.maskFone(t.value); }
    if (!st.draft) return;
    if (t.classList.contains("it")) { var i = st.draft.itens[+t.dataset.i]; if (!i) return; var f = t.dataset.f; i[f] = f === "q" || f === "p" ? numero(t.value) : t.value; updTot(); return; }
    var k = t.dataset.k; if (!k) return;
    if (k === "dtipo") st.draft.desc.tipo = t.value; else if (k === "dval") st.draft.desc.val = numero(t.value); else if (k === "validade") st.draft.validade = Math.max(1, parseInt(t.value, 10) || 1); else if (k === "fone") st.draft.fone = t.value; else st.draft[k] = t.value;
    if (k === "dtipo" || k === "dval") updTot();
  });
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "o-cli" && st.draft) {
      var c = db.clientes.filter(function (x) { return x.nome.toLowerCase() === t.value.trim().toLowerCase(); })[0];
      if (c) { if (!st.draft.fone && c.fone) { st.draft.fone = c.fone; $("o-fone").value = c.fone; } if (!st.draft.end && c.end) { st.draft.end = c.end; $("o-end").value = c.end; } }
    }
  });
  document.addEventListener("submit", function (e) {
    e.preventDefault(); var f = e.target;
    if (f.id === "fCat") {
      var n = $("c-n").value.trim(), p = numero($("c-p").value);
      if (!n) { $("c-e").textContent = "Informe o nome."; return; }
      if (!(p > 0)) { $("c-e").textContent = "Informe um valor maior que zero."; return; }
      D.salvaCat({ id: f.dataset.id || D.uid(), nome: n, un: $("c-u").value.trim(), preco: p }); fecha(); render(); toast("Item salvo");
    } else if (f.id === "fPerfil") {
      var v = parseInt($("p-v").value, 10);
      if (!(v >= 1 && v <= 365)) { $("p-e").textContent = "A validade deve ficar entre 1 e 365 dias."; return; }
      var p2 = db.perfil; p2.nome = $("p-n").value.trim(); p2.fone = $("p-f").value.trim(); p2.doc = $("p-d").value.trim(); p2.cidade = $("p-c").value.trim(); p2.validade = v; p2.pgto = $("p-g").value.trim(); p2.obs = $("p-o").value.trim();
      D.save(); render(); toast("Dados salvos");
    }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("scrim").hidden) fecha(); });

  render();
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) navigator.serviceWorker.register("sw.js").catch(function () {});
})();
