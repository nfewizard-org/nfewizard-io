# Changelog

## [2026-12-11]

### Feat

- **`@nfewizard/mdfe` — novo pacote de MDF-e (modelo 58, MOC 3.00b)**
  - Facade `MDFEWizard` com autorização síncrona (GZip + Base64) para os modais rodoviário, aéreo, aquaviário e ferroviário, validando o MDF-e e o `infModal` contra os XSD oficiais (`PL_MDFe_300b_NT012025_1.05`).
  - Chave de acesso com módulo 11 (inclusive CNPJ alfanumérico), QR Code e contingência off-line (`tpEmis=2`, QR Code com `sign`, prazo de 168 h) via `MDFE_GerarXml` e `MDFE_TransmitirContingencia`.
  - Consultas de status do serviço, situação por chave e MDF-e não encerrados.
  - Eventos: cancelamento (110111), encerramento (110112), inclusão de condutor (110114), inclusão de DF-e (110115), pagamento da operação (110116), confirmação do serviço (110117) e alteração do pagamento (110118).
  - Distribuição DFe por último NSU e por NSU, com descompactação dos `docZip`.
  - Documentação em `DOCS_MDFE.md` e exemplo executável em `examples/MDFe`.
  - Todos os serviços usam a SVRS (Ambiente Nacional). ⚠️ As `action` SOAP e o envelope da distribuição foram inferidos do MOC (os WSDL exigem certificado de cliente): valide em homologação antes de usar em produção.

- **`@nfewizard/danfe` — DAMDFE**
  - Adiciona `MDFE_GerarDamdfe` e `MDFeGerarDamdfe`, a partir do JSON da lib ou do XML `mdfeProc`: código de barras, QR Code, protocolo, aviso de homologação, mensagem de contingência, quadro por modal, seguro, lacres, observações e documentos vinculados por município com paginação.

- **`@nfewizard/shared` / `@nfewizard/types` — suporte a MDF-e**
  - `shared`: URLs da SVRS, métodos SOAP, schemas (MDF-e, modais, eventos e distribuição) e `convertXmlMdfeProcToJson`; `verificaRejeicao` passa a aceitar os cStat 132 e 134 do MDF-e.
  - `types`: tipos gerados dos XSD oficiais em `@nfewizard/types/mdfe`.

## [2026-08-23]

### Feat

- **`@nfewizard/dce` — módulo experimental de DCe adicionado ao monorepo**
  - Adiciona o pacote `@nfewizard/dce` com a facade `DCEWizard`, `DCE_Autorizacao` e `DCE_AutorizacaoZip`.
  - O módulo já está disponível para uso em testes/homologação e foi validado com testes do pacote e checagem de tipos.
  - ⚠️ Aviso de BETA: este módulo ainda está em teste e pode sofrer alterações na API, no retorno do serviço ou na serialização XML conforme a evolução dos schemas e dos endpoints da SEFAZ/PR.
  - Documento de uso e exemplo foram adicionados ao README do monorepo para orientar integração inicial.

## [2026-08-08]

### Fix

- **`@nfewizard/nfse` — Propagação de complemento em erros de autorização NFSe (`E1235`/`E0322`)**
  - A facade pública de NFSe passa a preservar os metadados estruturados do erro ao repropagar exceções, incluindo `nfseErrorDetail.codigo`, `nfseErrorDetail.descricao`, `nfseErrorDetail.complemento` e `nfseErrorDetail.statusHttp`.
  - Melhora a rastreabilidade no fluxo `NFSE_Autorizacao`, mantendo a mensagem com contexto do método sem perder os detalhes retornados pela SEFIN.

- **`@nfewizard/nfse` — Logs de erro da autorização com contexto ampliado**
  - O log de falha de autorização em `NFSeAutorizacaoService` passa a incluir `codigo`, `complemento` e `statusHttp`, facilitando diagnóstico de falhas de schema da DPS.

## [1.1.2] - 2026-08-01

### Fix

- **`nfewizard-io` 1.1.2 — Destinatário estrangeiro em autorização**
  - Corrige `NFE_Autorizacao` para aceitar `dest.idEstrangeiro` sem exigir CPF/CNPJ brasileiro quando o destinatário é estrangeiro.
  - Preserva `idEstrangeiro` no payload/XML para operações com exterior/importação, sem alterar o fluxo de validação para documentos nacionais válidos.

## [1.0.5] - 2026-08-01

### Fix

- **`@nfewizard/nfce` 1.0.5 — Destinatário estrangeiro em autorização**
  - Alinha `NFCE_Autorizacao` ao mesmo comportamento de `idEstrangeiro`, permitindo emissão sem CPF/CNPJ brasileiro em cenários de comprador estrangeiro.
  - Mantém a compatibilidade com a validação normal de CPF/CNPJ para destinatários nacionais.

## [2026-07-09]

### Feat

- **`@nfewizard/shared` / `@nfewizard/types` / `@nfewizard/nfse` — Perfis experimentais de assinatura XMLDSig para DPS (SEFIN E0714)**
  - Adiciona a opção `lib.assinaturaDPS` para operações de NFS-e (DPS), com os perfis:
    - `legado` (C14N + SHA-1 + RSA-SHA1)
    - `sha256-exc-c14n` (EXC-C14N + SHA-256 + RSA-SHA256)
    - `sha256-c14n` (C14N + SHA-256 + RSA-SHA256)
    - `sha1-exc-c14n` (EXC-C14N + SHA-1 + RSA-SHA1)
  - Mantém compatibilidade retroativa: quando não informado, o padrão continua `legado`.
  - A configuração é marcada como **experimental/provisória** para investigação do erro `E0714` na SEFIN Nacional.

- **`@nfewizard/nfse` — Retorno da autorização com resumo normalizado**
  - Passa a extrair e normalizar campos-chave do XML autorizado (ex.: `cStat`, `xMotivo`, `nNFSe`, `dhProc`) para facilitar troubleshooting e observabilidade.
  - Salva retorno estruturado com metadados adicionais (`sucesso`, `statusHttp`, `codigoRetorno`, `mensagemRetorno`) quando habilitado o armazenamento de retorno.

### Fix

- **`@nfewizard/shared` 1.1.3 — Header SOAPAction em UFs SOAP 1.1 (HTTP 500 Client.NoSOAPAction)**
  - Corrige `BaseNFE.callWebService` para enviar `SOAPAction` quando o `Content-Type` for SOAP 1.1 (`text/xml; charset=utf-8`).
  - Para SOAP 1.2 (`application/soap+xml`), passa a incluir `action` no próprio `Content-Type`, removendo duplicações quando já houver `action` previamente definido.
  - Resolve falhas HTTP 500 com fault `Client.NoSOAPAction` em UFs que exigem SOAP 1.1 (ex.: PE) nas operações que utilizam `@nfewizard/shared`.

- **`@nfewizard/shared` — Normalização de retorno para logs em fluxos NFSe (REST)**
  - Melhora a padronização de códigos e mensagens de retorno em `BaseNFSe`, incluindo tratamento consistente de `erros/Erros`, `alertas/Alertas`, `cStat`, `codigoRetorno` e `mensagemRetorno`.
  - Uniformiza o payload salvo em log/retorno para facilitar análise de rejeições e erros não catalogados.

- **`@nfewizard/shared` — Parser com suporte dedicado ao retorno de autorização NFS-e**
  - Atualiza `XmlParser` para tratar explicitamente `NFSeAutorizacao`/`NFSEAutorizacao`, com fallback robusto para `NFSe`/`infNFSe`.

- **`@nfewizard/shared` — Atualização de cadeia de certificados (CA)**
  - Atualiza certificado raiz/intermediário utilizado no bundle de CAs do projeto para manter compatibilidade com os endpoints atuais.

## [2026-07-02]

### Fix

- **`@nfewizard/nfse` 1.0.3 — Normalização do XML da DPS antes da serialização**
  - `dhEmi`: normalizado para offset de Brasília (`AAAA-MM-DDThh:mm:ss-03:00`). Valores em UTC com `Z` ou com qualquer outro offset são convertidos automaticamente antes da serialização.
  - `dCompet`: normalizado para o formato `AAAA-MM-DD` conforme o tipo `TSData` do schema NT 2025.002 v1.01. Entradas no formato `AAAAMMDD` são convertidas automaticamente.
  - `endNac`: a ordem de serialização de `cMun` e `CEP` agora segue o schema (`cMun` antes de `CEP`), independente da ordem informada no payload.
  - `cServ`: a ordem de serialização segue a sequência do `TCCServ` do XSD (`cTribNac` → `cTribMun` → `xDescServ` → `cNBS` → `cIntContrib`), independente da ordem informada no payload.
  - Validação de consistência temporal: lança erro se `dCompet` for posterior a `dhEmi` no fuso de Brasília, prevenindo rejeição E0015.

- **`@nfewizard/types` 1.0.6 — Documentação de tipos corrigida**
  - `InfDPS.dhEmi`: comentário corrigido para refletir o formato correto com offset (`AAAA-MM-DDThh:mm:ss-03:00`).
  - `InfDPS.dCompet`: comentário corrigido de `AAAAMMDD` para `AAAA-MM-DD`.
  - `EnderecoNacional`: ordem dos campos no tipo ajustada para refletir a sequência do schema (`cMun` antes de `CEP`).

- **`@nfewizard/shared` 1.1.2 — Cadeia de CAs do servidor SEFIN Nacional**
  - Adicionado suporte a CAs customizadas via diretório `resources/certs/` para resolver a cadeia `GlobalSign Root R46` → `SERPRO AR46`, que não está no trust store padrão do Node 24.
  - Em ambiente de homologação sem CAs customizadas, `rejectUnauthorized` é desabilitado automaticamente, eliminando a necessidade de `NODE_TLS_REJECT_UNAUTHORIZED=0`.

---

## [1.0.4] - 2026-06-08

### Feat

- **`NFE_SchemaValidate` — Validação de schema pública** (`nfewizard-io`, `@nfewizard/nfse`, `@nfewizard/shared`)
  - Novo método `NFE_SchemaValidate(xml, metodo, validator?)` exposto na facade `NFeWizard` e em `@nfewizard/shared` como função standalone.
  - Retorna `SchemaValidationResult` com campos `success`, `message`, `errors[]` (humanizados + raw), `report` (multilinha estilo SEFAZ-RS) e `tableRows` (pronto para `console.table`).
  - Relatório e tabela são impressos automaticamente no console em sucesso **e** em falha.
  - Em caso de erro, o `Error` lançado carrega `err.errors`, `err.report` e `err.tableRows` para inspeção programática.
  - Novo tipo exportado `SchemaValidateMethod` (union literal) restringe o parâmetro `metodo` aos valores mapeados em `SchemaLoader`.
  - Novos tipos exportados: `SchemaValidationIssue`, `SchemaValidationResult` — disponíveis em `@nfewizard/shared`, `@nfewizard/types/shared`, `nfewizard-io` e `@nfewizard/nfce`.
  - Para `NFeAutorizacao`/`NFEAutorizacao`: se o XML passado começar com `<NFe>` (sem envelope `<enviNFe>`), o envelope é adicionado automaticamente antes da validação XSD.
  - Seleção de validador por ordem de prioridade: argumento explícito → `lib.useForSchemaValidation` do config → `validateSchemaJsBased` (padrão, sem JDK).

- **`NFE_Autorizacao` / `NFCE_Autorizacao` aceitam XML string**
  - Além do objeto tipado `NFe`, o método de autorização agora aceita diretamente uma string XML (com ou sem o envelope `<enviNFe versao="4.00">`).
  - Sem breaking change: o comportamento anterior (objeto tipado) é preservado.

### Fix

- **Distribuição DFe (NF-e e CT-e): evita sobrescrita de arquivos no `pathXMLDistribuicao`**
  - Ajusta a nomenclatura dos arquivos descompactados para incluir tipo do documento e NSU, evitando colisões quando múltiplos `docZip` da mesma chave são retornados no mesmo lote.
  - Novo padrão de nome:
    - resumo: `<chave>-res-<nsu>.xml`
    - documento processado: `<chave>-proc-<nsu>.xml`
    - evento: `<chave>-event-<tpEvento>-<nsu>.xml`
  - Campos de nome são sanitizados para filesystem e, na ausência de NSU, é usado fallback determinístico por índice (`idx-<index>`).

- **Retorno de autorização (NF-e/NFC-e): normalização da estrutura de `protNFe`/`infProt`**
  - Ajusta a montagem da tag `protNFe` para garantir os atributos `xmlns` e `versao`.
  - Ajusta a tag `infProt` para garantir o atributo `Id` com prefixo `ID` seguido do número do protocolo (`nProt`).
  - Aplica o mesmo padrão também no fluxo de contingência da NFC-e.
---

## [1.0.3] - 2026-04-23

### Feat
- **Leiaute da NF-e (Modelo 55 e 65) - Reforma Tributária - [NT 2025.002 v1.31 → v1.35]**
  - Atualiza Grupo UB - Informações dos tributos IBS / CBS e Imposto Seletivo
    - Corrige estrutura do Grupo `gCredPresIBSZFM` (UB131-UB134)
      - Adiciona campo `competApur` (UB132) - Ano e mês de referência do período de apuração
      - Renomeia campos para numeração correta (UB131-UB134, antes UB109-UB111)
      - Torna campo `vCredPresIBSZFM` (UB134) obrigatório
    - Atualiza referência do campo `gCredPresIBSZFM` na interface `IBSCBS` (UB131)
    - Atualiza documentação de `gIBSCBSMono` (UB13-40): validação em produção a partir de 04/01/2027; implementação em homologação postergada (NT v1.35)
    - Atualiza documentação de `gMonoPadrao` (UB84a-10): idem acima
    - Atualiza documentação de `gMonoReten` (UB90-10): idem acima
    - Atualiza documentação de `gMonoRet` (UB94-10): idem acima
    - Atualiza documentação de `gMonoDif` (UB99-10): idem acima
    - Atualiza documentação de `gCBS.pCBS` (UB56-10): alíquota zero permitida em operações entre emitente e destinatário na mesma área incentivada (ZFM/ALC) para NCM não restrito (NT v1.33)
    - Atualiza documentação de `gIBSUF.gRed` (UB26-20): `gRed` exigido somente quando `pIBSUF > 0` (NT v1.34)
    - Atualiza documentação de `gIBSMun.gRed` (UB45-20): `gRed` exigido somente quando `pIBSMun > 0` (NT v1.34)
    - Atualiza documentação de `gCBS.gRed` (UB64-20): `gRed` exigido somente quando `pCBS > 0` (NT v1.34)
  - Atualiza Grupo Q - PIS
    - Atualiza documentação de `PIS` (Q01-20): não exigido para `finNFe=5`, `finNFe=6` e `tpOperGov=2` (NT v1.31)
  - Atualiza Grupo S - COFINS
    - Atualiza documentação de `COFINS` (S01-20): não exigido para `finNFe=5`, `finNFe=6` e `tpOperGov=2` (NT v1.31)

### Fix
- **Aplicados diversos FIX para vulnerabilidades conhecidas**

## [1.0.0]

### Modularização do Projeto

A partir da versão 1.0.0, o projeto **NFeWizard-io** foi modularizado em pacotes menores para melhor manutenibilidade, otimização de bundle e separação de responsabilidades.

## [0.5.5] - 2025-12-17

### Feat
- **Leiaute da NF-e (Modelo 55 e 65) - Reforma Tributária - [NT 2025.002 v1.30]**
  - Atualiza Grupo B - Identificação da Nota Fiscal eletrônica
    - Adiciona campo `indDoacao` (UB14a) - Indicador de natureza da operação de doação
  - Atualiza Grupo UB - Informações dos tributos IBS / CBS e Imposto Seletivo
    - Adiciona Grupo `gAjusteCompet` (UB112-UB115) - Ajuste de Competência do IBS/CBS
    - Adiciona Grupo `gEstornoCred` (UB116-UB118) - Estorno de Crédito do IBS/CBS
    - Adiciona Grupo `gCredPresOper` (UB119-UB130) - Crédito Presumido da Operação
    - Reestrutura grupos `gIBSCredPres` e `gCBSCredPres` para nível de operação
    - Remove grupos de crédito presumido do nível de item (UB73-82) conforme NT
  - Atualiza Grupo W03 - Total da NF-e - IBS / CBS / IS
    - Adiciona Grupo `gEstornoCred_Totais` (W59e-W59g) - Total do Estorno de Crédito
    - Adiciona campo `vNFTot` (W60) - Valor total da NF-e incluindo IBS/CBS/IS
  - Padroniza todos os campos numéricos para aceitar `number | string`
  - Padroniza nomenclatura de tipos (tipo = nome do campo)

### Changed
- **Tipagem TypeScript:**
  - Atualiza tipo `IBSCBS` com novos grupos de ajuste, estorno e crédito presumido
  - Atualiza tipo `IBSCBSTot` com grupo de estorno e valor total da NF-e
  - Melhora consistência de tipos com suporte a valores string em campos numéricos

## [0.5.47] - 2025-12-13

### Fix
- **NFCe**
  - Altera validação de xNome do dest para evitar posicionamento indevido da tag

## [0.5.46] - 2025-11-06

### Feat
- **NFCe**
  - Alteração das URLs Ceará/CE para servidor virtual do RS.

## [0.5.45] - 2025-10-31

### Feat
- **NFe** **NFCe**
  - Passa a considerar o campo Id informando em infNFe. Previamente era sempre gerado um novo Id e dv para a Nota.

## [0.5.43] - 2025-10-29

### Fix
- **EPEC**
  - Torna o campo IE opcional no evento EPEC

## [0.5.41] - 2025-10-13

### Fix
- **NF-e / NFC-e Inutilização**
  - Adiciona suporte para modelo de NFCe na classe NFEInutilizacaoService

## [0.5.4] - 2025-10-10

### Feat
- **CT-e - Conhecimento de Transporte Eletrônico**
  - Implementa módulo completo de Distribuição de CT-e
  - Adiciona suporte para consulta de CT-e por NSU (`CTE_DistribuicaoDFePorNSU`)
  - Adiciona suporte para consulta de CT-e por último NSU (`CTE_DistribuicaoDFePorUltNSU`)
  - Implementa serviços de comunicação com webservices da SEFAZ para CT-e
  - Adiciona configuração de URLs dos webservices de CT-e (produção e homologação)
  - Implementa descompactação e processamento de documentos CT-e (proc, res, event)
  - Adiciona suporte para salvamento automático de documentos CT-e na pasta de distribuição
  - Atualiza XmlParser para reconhecer formatos de resposta CT-e
  - Atualiza XmlBuilder para suportar tag `cteDadosMsg` no envelope SOAP
  - Adiciona tipos e interfaces específicas para CT-e: `DFePorNSUCTe`, `DFePorUltimoNSUCTe`, `ConsultaCTe`
  - Implementa DistribuicaoHandler específico para CT-e com suporte a `chCTe`, `resCTe` e `procEventoCTe`

## [0.5.0] - 2025-08-31

### Feat
- **Leiaute da NF-e (Modelo 55 e 65) - Reforma Tributária - [NT 2025.002 v1.10]**
  - Atualiza Grupo B - Identificação da Nota Fiscal eletrônica
  - Atualiza Grupo N01 - ICMS Normal e ST
  - Atualiza Grupo W03 - Total da NF-e - IBS / CBS / I
  - Adiciona Grupo BB - Grupo de notas de antecipação de pagamento
  - Adiciona Grupo I - Produtos e Serviços da NF-e
  - Adiciona Grupo UB - Informações dos tributos IBS / CBS e Imposto Seletivo
  - Adiciona Grupo VB - Identificação da Nota Fiscal eletrônica
  - Adiciona Grupo VC - Referenciamento de item de outro Documento Fiscal Eletrônico - DF-e
  - Atualiza Schemas XML NF-e/NFC-e - Schema dos eventos da NT 2025.002 v.1.20
  - Atualiza Schemas XML NF-e/NFC-e - Pacote de Liberação nº 010b v. 1.21 (Novo leiaute da NF-e, NT 2025.002 v.1.20, NT 2024.003 e NT 2025.001)
  - Adiciona validação para CNPJ alfanumérico - NTC 2025.001
  - Atualiza URL-QRCode - Atualizada URL-QRCode para Goias

## [0.4.7] - 2025-08-14

### Fix
- **Rollup Config**
  - Externaliza libxmljs2.

## [0.4.6] - 2025-08-08

### Feat
- **Utility Module**
  - Altera método `verificaRejeicao` para buscar Rejeição em todos os níveis do XML.

## [0.4.5] - 2025-08-03

### Fixed
- **Utility Module**
  - Substitui libxmljs por libxmljs2, sanando problema de compatibilidade com node v24.

## [0.4.4] - 2025-07-06

### Fixed
- **package**
  - Corrige versão para build

## [0.4.3] - 2025-07-06

### Fixed
- **NFCEGerarDanfe**
  - Correções no Layout do DANFE NFC-e

## [0.4.0] - 2025-06-27

### Fixed
- **NFeWizardService**
  - Retorna propagação de erro aos métodos do NFeWizardService

## [0.3.29] - 2025-06-26

### Added
- **Sistema de Logs Estruturado:**
  - Implementado sistema de logs estruturado com suporte a JSONL (JSON Lines)
  - Logs separados por tipo: `app.jsonl`, `error.jsonl`, `http.jsonl`
  - Rotação automática de arquivos de log com controle de tamanho
  - Logs contextuais com informações detalhadas para debug
  - Suporte a diferentes níveis de log (info, error, http)

- **Sistema de Tratamento de Erros (EM DESENVOLVIMENTO):**
  - Criada classe `NFeError` para erros contextuais estruturados
  - Implementado sistema de captura e log automático de erros
  - Tratamento específico para erros de Axios, XML e rejeições SEFAZ
  - Context enrichment com informações técnicas detalhadas

- **Ferramentas de Debug:**
  - Configuração completa de debug para VS Code com suporte TypeScript
  - Arquivo `src/debug.ts` para facilitar testes durante desenvolvimento
  - Breakpoints funcionais com source maps

- **Documentação de Contribuição:**
  - Guia completo de contribuição (`CONTRIBUTING.md`)
  - Instruções detalhadas para setup do ambiente de desenvolvimento
  - Padrões de código e boas práticas documentados
  - Templates para Pull Requests e Issues

### Changed
- **Logging de Requisições HTTP:**
  - Logs HTTP agora incluem métricas de performance (duração, tamanho)
  - Informações detalhadas sobre headers, URLs e status codes

- **Tratamento de Erros nos Services NFe:**
  - Melhorado tratamento de exceções com contexto detalhado
  - Logs automáticos com stack trace e informações técnicas
  - Preservação do erro original com context enrichment

### Fixed
- Logs estruturados agora mantêm formato consistente entre console e arquivo

### Technical Improvements
- Transport customizado para Winston com suporte a JSONL
- Filtros de log por nível e contexto
- Sistema de debug não-intrusivo que não afeta produção

## [0.3.28] - 2025-06-26

### Changed
- Adiciona ICMS61 ao método mountICMS.

## [0.3.27] - 2025-06-26

### Changed
- Adiciona tratativas para emissão de NFCe com combustíveis e lubrificantes.

## [0.3.25] - 2025-06-11

### Fixed
- Corrige geração de código de barras para Danfe NFe
- Corrige exception ao utilizar o método de distribuição DFe quando não há novos documentos a serem retornados.

## [0.3.14] - 2025-03-27

### Fixed
- Ajusta método de captura de URl's para NFCe
- Ajusta URLs de Consulta de Protocolo

## [0.3.2] - 2025-01-21

### Fixed
- Remove criação do arquivo teste.xsd

## [0.3.1] - 2025-01-15

### Fixed
- Diversos ajustes na emissão de NFC-e

### Changed
- Altera estrutura de pastas da lib (existem mais alterações estruturais por vir)
- Build alterada para  gerar arquivos cjs e esm
- Ajustes no package.json para tratar a importação correta de cjs e esm por ambiente

## [0.2.3] - [0.2.4] - 2024-11-14

### Fixed
- Corrige definição do método wsdl e action soap para consulta protocolo
- Ajusta posicionamento, exibição e geração de DANFE NFCe

## [0.2.2] - 2024-11-14

### Fixed
- Corrige definição do método wsdl e action soap
- Atualizados schemas de validação XSD

## [0.2.0] - [0.2.1] - 2024-11-07


### Changed
- Externaliza libxmljs
- Finaliza ajustes para funcionamento em ambiente lambda
  

## [0.1.9] - 2024-11-07

### Changed
- **Carregamento do Ambiente:**
  - Adicionada propriedade useForSchemaValidation (config - lib - useForSchemaValidation). Caso 'validateSchemaJsBased' chama um método que não utiliza JAVA para validar o xml. Caso 'validateSchemaJavaBased' chama um método baseado em JAAVA para validar o xml.

- **Validação de XML:**
  - Adicionado método de *validateSchemaJsBased* e *validateSchemaJavaBased* para validação do XML condicionado à propriedade *useForSchemaValidation* na configuração do ambiente.

## [0.1.3] - [0.1.8] - 2024-11-05

### Fixed
- Alterado arquivo rollup.config.js para manter a build CJS como padrão.

### Changed
  
- **Carregamento do Ambiente:**
  - Adicionada flag useOpenSSL (config - lib - useOpenSSL). Caso true utiliza a lib PEM para leitura do certificado digital. Caso false utiliza node-forge. (Permite trabalhar em ambientes sem o openssl) - Default true.

- **Leitura de certificado:**
  - Adicionado método de *loadCertificateWithNodeForge* para leitura do certificado sem utilização do OpenSSL.
  - Alterado nome do método de *loadCertificate* para *loadCertificateWithPEM* - utiliza OpenSSL.

## [0.1.2] - 2024-10-30

### Fixed
- Corrigidos problemas de tipagem que impediam a *build* e a geração de DANFE.

### Changed
- **Build e Exportação:**
  - Adicionado método de *build* com Rollup, incluindo suporte para exportação em formato CJS.
  - Adicionada exportação de todos os tipos e interfaces relacionadas a NFe.
  
- **Geração de XML e DANFE:**
  - Implementados métodos para geração automática dos grupos tributários ICMS, PIS e COFINS na criação do XML de NFe e NFCe.
  - Adicionada geração de QR Code para DANFE NFC-e em versão beta.
  - Exportados os métodos para geração automática dos grupos ICMS, PIS e COFINS.

## [0.1.0] - 2024-09-05

### Changed
- Criada classe para Autorização de NFCe.
- Efetuados testes para Autorização de NFCe normal e em contingência (tpEmis = 9).

### Fixed
- Remove texto fixado no campo natOp na geração da DANFE NFe.
- Efetua parse do valor modFrete para number na definição do remetente (frete) da DANFE NFe.
- Corrige definição de URL dos WebServices que deveriam apontar para outro estado.

## [0.0.9] - 2024-08-05

### Fixed
- Corrigida criação de diretório para armazenamento temporário do código de barras na geração da DANFE.

## [0.0.8] - 2024-08-03

### Changed
- Atualizada tipagem NFe para indicar que o autXML deve vir logo após o dest.

### Fixed
- Alterado nome do campo autXml para autXML.
