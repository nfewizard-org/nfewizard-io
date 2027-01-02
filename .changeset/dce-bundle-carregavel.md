---
'@nfewizard/dce': patch
---

Corrige o pacote publicado, que não carregava nem com `import` (`exports is not defined in ES module scope`) nem com `require` (`Cannot find module './DCEWizard.js'`). O build do Rollup forçava `module: 'NodeNext'` e gerava CommonJS sem empacotar os arquivos internos; passa a usar a mesma configuração dos demais pacotes. Não há mudança de API.
