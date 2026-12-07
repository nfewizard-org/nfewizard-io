---
"@nfewizard/shared": patch
"nfewizard-io": patch
"@nfewizard/nfce": patch
---

fix(nfe,nfce): posiciona `ide/cDV` na ordem do leiaute (entre `tpEmis` e `tpAmb`). A lib calculava o `cDV` depois de montar o `ide` e o acrescentava no fim do grupo, o que o XSD rejeitava ("Era esperado um dos cDV"). Novo helper `ordenarIde` em `@nfewizard/shared`. Closes #147
