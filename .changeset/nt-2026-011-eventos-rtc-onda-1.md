---
'@nfewizard/types': minor
'@nfewizard/shared': minor
'nfewizard-io': minor
---

Eventos RTC da NT 2026.011 v1.01, onda 1 (homologação 11/01/2027, produção 18/01/2027), NF-e modelo 55: 211122 (Apropriação de Crédito de CBS em devolução de venda anterior a março/2027 — regra 2P21-70 v1.01, autorizado no Ambiente Nacional), 211134 (Aceite de crédito de nota de débito, SVRS) e 412150/412154 (Desembaraço Fiscal em área incentivada, autor Fisco, SVRS). Novos métodos `NFE_ApropriacaoCreditoCBSDevolucao`, `NFE_AceiteCreditoNotaDebito`, `NFE_ApresentacaoDesembaracoAreaIncentivada` e `NFE_ConclusaoDesembaracoAreaIncentivada` (também aceitos por `NFE_RecepcaoEvento`), tipos em `TipoEvento`, roteamento automático AN/SVRS (inclusive do cancelamento 110001 pelo `tpEventoAut`, regra P23-10 v1.01) e schemas `e211122/e211134/e412150/e412154_v1.00.xsd` montados do leiaute da NT até a conferência com os arquivos oficiais do Pacote de Liberação nº 010i. Ref. #150 (fatia onda 1).
