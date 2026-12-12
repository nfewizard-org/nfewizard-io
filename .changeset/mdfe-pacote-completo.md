---
'@nfewizard/mdfe': minor
'@nfewizard/shared': minor
'@nfewizard/types': minor
'@nfewizard/danfe': minor
---

Novo pacote `@nfewizard/mdfe` com o MDF-e (modelo 58, MOC 3.00b / schemas PL_MDFe_300b_NT012025_1.05) completo: autorização síncrona (GZip + Base64) para os modais rodoviário, aéreo, aquaviário e ferroviário, com chave de acesso/DV (inclusive CNPJ alfanumérico), QR Code e contingência off-line (tpEmis=2, 168 h); consultas de status, situação e não encerrados; eventos de cancelamento, encerramento, inclusão de condutor, inclusão de DF-e, pagamento da operação, confirmação do serviço e alteração do pagamento; e distribuição DFe. Todos os serviços usam a SVRS (Ambiente Nacional).

`@nfewizard/shared` ganha URLs, métodos SOAP, schemas (MDF-e, modais, eventos e distribuição) e o parser de XML do MDF-e; `@nfewizard/types` ganha os tipos gerados dos XSDs oficiais em `@nfewizard/types/mdfe`; `@nfewizard/danfe` ganha o DAMDFE (`MDFE_GerarDamdfe` e `MDFeGerarDamdfe`), a partir do JSON da lib ou do XML `mdfeProc`.
