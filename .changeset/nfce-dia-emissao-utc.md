---
'@nfewizard/nfce': patch
---

Corrige o dia de emissão usado no QR Code da NFC-e em contingência offline (`tpEmis` 9) em servidores UTC. `diaEmissao` usava `new Date(dhEmi).getDate()`, que retorna o dia no fuso do servidor: entre 21:00 e 23:59 BRT o dia já é o seguinte em UTC, e o hash do QR Code deixava de corresponder ao documento. Passa a extrair o dia diretamente da string ISO, como já ocorre em `anoMesEmissao`.
