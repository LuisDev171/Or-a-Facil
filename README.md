# Orça Fácil

App para autônomos e pequenas empresas (eletricista, pintor, técnico, marceneiro, designer) criarem **orçamentos profissionais**, gerarem **PDF** e enviarem pelo **WhatsApp** em poucos toques. Funciona no celular como app (PWA), sem instalar nada e sem servidor.

## Como fica

| Painel | Orçamentos | Documento (PDF) | Pago |
|:-:|:-:|:-:|:-:|
| <img src="prints/1painel.jpg" width="200"> | <img src="prints/4lista.jpg" width="200"> | <img src="prints/7doc.jpg" width="200"> | <img src="prints/8pago.jpg" width="200"> |

## O que faz

- **Orçamento completo:** cliente, serviço, itens com quantidade e unidade, desconto (R$ ou %), validade, forma de pagamento e observações. Numeração automática (0001, 0002...).
- **PDF:** botão "Gerar PDF" abre a impressão com o documento limpo (escolha "Salvar como PDF").
- **WhatsApp:** abre a conversa com o cliente e a mensagem pronta (itens, total, validade). Também dá para copiar o texto.
- **Acompanhamento:** rascunho, enviado, aprovado, recusado e pago. O painel mostra quanto foi aprovado no mês, quanto está aguardando resposta e quanto falta receber.
- **Cobrar resposta:** orçamentos enviados há 3 dias ou mais sem resposta aparecem com um botão que envia um lembrete educado no WhatsApp.
- **Catálogo** de serviços e materiais para montar orçamentos mais rápido, clientes lembrados automaticamente, duplicar orçamento, cópia de segurança (baixar e restaurar) e dados de exemplo.

## Como abrir

**Direto no VS Code:** instale a extensão *Live Server*, clique com o botão direito em `index.html` e escolha *Open with Live Server*.

**Publicar (Netlify):** arraste a pasta do projeto em *Add new site > Deploy manually*. Para atualizar depois, use *Deploys* e arraste a pasta de novo (o endereço continua o mesmo, e os dados dos usuários também).

## Estrutura

```
index.html          tela única do app
css/style.css       estilos (inclui o layout de impressão do PDF)
js/data.js          dados e regras (cálculo, textos de WhatsApp, backup)
js/app.js           interface
sw.js, manifest     funcionamento offline e instalação como app
supabase.sql        modelo para a versão em nuvem (ainda não ligado)
```

## Limitações (seja transparente com o cliente)

- Os dados ficam **no navegador do aparelho**. Trocar de celular ou limpar o navegador apaga tudo, a menos que a pessoa baixe a cópia de segurança (Ajustes > Baixar cópia).
- O PDF é gerado pela impressão do navegador, então o nome do arquivo e o visual dependem do aparelho. Não há envio automático do PDF: no WhatsApp vai o texto do orçamento.
- Não há login, vários usuários ou sincronização entre aparelhos. O `supabase.sql` já tem o modelo (com RLS por usuário) para a próxima fase.
- O app não emite nota fiscal nem cobra pagamentos.

## Próximos passos sugeridos

1. Login e sincronização com Supabase (cada cliente seu com a própria conta).
2. Logo do negócio no PDF e assinatura digital do cliente por link.
3. Link público do orçamento para o cliente aprovar com um toque.
4. Cobrança por Pix junto do orçamento aprovado.

Feito por Luis Dev · (12) 99249-8702 · @luisrlq171
