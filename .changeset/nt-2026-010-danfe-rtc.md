---
'@nfewizard/danfe': minor
---

DANFE da NF-e (modelo 55) no leiaute da NT 2026.010 v1.00 (Reforma Tributária). Quando o XML traz `IBSCBS`, `IS` ou os totais `IBSCBSTot`/`ISTot`, o PDF ganha o bloco "Total do IBS / CBS / IS", o `CRT` no quadro do emitente (com a área reservada do tipo de regime de apuração, sem conteúdo) e a grade de itens com bases, alíquotas e valores de ICMS, IBS UF, IBS Município, CBS, IS e IPI, além do `cClassTrib`. A alíquota impressa é a efetiva (`pAliqEfet`) quando há `gRed` e a vigente nos demais casos. XML sem os grupos da Reforma Tributária mantém o leiaute clássico. Linhas facultativas (FCP, FCP retido por ST, DIFAL, FCP UF destino, ICMS monofásico) e o quadro do ISSQN aparecem só quando existem no XML. Com `ide.tpImp = 2` e dados da Reforma Tributária, o PDF sai em paisagem. O QR Code ampliado aguarda NT futura.
