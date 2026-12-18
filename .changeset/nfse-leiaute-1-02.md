---
"@nfewizard/types": minor
"@nfewizard/shared": minor
"@nfewizard/nfse": minor
---

feat(nfse): suporte ao leiaute 1.02 da NFS-e (NT SE/CGNFS-e 009, XSD `esquemas-xsd-v1.02-20261208`). A DPS e o pedRegEvento passam a sair com `versao="1.02"` (a produção restrita só aceita esta versão, erro E1235), vinda de `nfse.versao` (padrão `'1.02'`; `'1.01'` mantém o leiaute antigo; outros valores, como a versão do aplicativo documentada antes, viram `'1.02'` com aviso). Na DPS 1.02: `finNFSe` e `indDest`/`dest` no `infDPS` (ainda aceitos no `IBSCBS` da entrada), `xDescServ` no fim do `cServ`, `vAjusteBC` no lugar de `vDedRed`, e no `IBSCBS` o `CST`/`cClassTrib` sobem para `trib` e o `gReeRepRes` deixa de existir; novos campos tipados (`bensMoveis`, `condominios`, `imovel` 1.02, `vAjusteBC`). XSDs 1.02 em `shared/resources/schemas/nfse`, com a validação de schema escolhendo o XSD pelo `versao` do XML. Na produção, o leiaute 1.02 usa a base `https://sefin.nfse.gov.br/v2`. Closes #155
