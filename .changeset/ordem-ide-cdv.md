---
'@nfewizard/shared': patch
'nfewizard-io': patch
'@nfewizard/nfce': patch
---

Corrige a rejeição pelo schema ("conteúdo inválido começando com tpAmb. Era esperado um dos cDV") quando o `ide` da NF-e ou da NFC-e não traz `cDV` ou `verProc`. A lib calcula esses campos, mas eles iam para o fim do objeto e o xml2js os gravava depois do `indPres`/`procEmi`. O novo `ordenarIde` (shared) coloca os filhos de `ide` na ordem do leiaute, como o CT-e já faz com `ordenarIde`.
